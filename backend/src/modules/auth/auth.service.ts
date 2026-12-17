import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  type OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from 'argon2';
import type { Env } from '../../config/env.js';
import { PrismaService } from '../../database/prisma.service.js';
import { AuthTokenType, type Prisma, UserStatus } from '../../generated/prisma/client.js';
import { MailService } from '../mail/mail.service.js';
import { toPublicUser } from '../users/users.service.js';
import {
  ARGON2_OPTIONS,
  REFRESH_REMEMBER_TTL_MS,
  REFRESH_REUSE_GRACE_MS,
  REFRESH_SESSION_TTL_MS,
  RESET_TTL_MS,
  TOKEN_COOLDOWN_MS,
  TOKEN_HOURLY_LIMIT,
  VERIFICATION_TTL_MS,
} from './auth.constants.js';
import type { EmailDto, LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth.dto.js';

export interface SessionResult {
  accessToken: string;
  expiresIn: number;
  user: { id: string; email: string; fullName: string };
  refreshToken: string;
  refreshMaxAgeMs: number | null;
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002';

const invalidToken = () =>
  new BadRequestException({
    code: 'TOKEN_INVALID_OR_EXPIRED',
    message: 'This link is invalid or has expired.',
  });
const invalidCredentials = () =>
  new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' });
const invalidSession = () =>
  new UnauthorizedException({ code: 'INVALID_SESSION', message: 'Your session is no longer valid.' });

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private dummyHash = '';

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly mail: MailService,
  ) {}

  async onModuleInit(): Promise<void> {
    // Used to keep login timing similar when the email does not exist.
    this.dummyHash = await hash(newToken(), ARGON2_OPTIONS);
  }

  // ---------- Registration and email verification ----------

  async register(dto: RegisterDto): Promise<{ message: string }> {
    // Hash first, in every case, so response time does not reveal whether the email exists.
    const passwordHash = await hash(dto.password, ARGON2_OPTIONS);
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (!existing) {
      try {
        const { user, token } = await this.prisma.$transaction(async (tx) => {
          const created = await tx.user.create({
            data: {
              email: dto.email,
              fullName: dto.fullName,
              passwordHash,
              termsAcceptedAt: new Date(),
            },
          });
          const raw = await this.createAuthToken(tx, created.id, AuthTokenType.EMAIL_VERIFICATION, VERIFICATION_TTL_MS);
          return { user: created, token: raw };
        });
        this.dispatch(() =>
          this.mail.sendVerificationEmail(user.email, user.fullName, this.link('verify-email', token)),
        );
      } catch (error) {
        if (!isUniqueViolation(error)) throw error; // concurrent duplicate: treat like "exists"
      }
    } else if (existing.status === UserStatus.PENDING_VERIFICATION) {
      this.dispatch(() => this.issueVerificationEmail(existing));
    } else if (existing.status === UserStatus.ACTIVE) {
      this.dispatch(() =>
        this.mail.sendAccountExistsEmail(
          existing.email,
          existing.fullName,
          `${this.appUrl()}/login`,
          `${this.appUrl()}/forgot-password`,
        ),
      );
    }

    return { message: 'If this email can be used, we sent a verification link to it.' };
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const record = await this.prisma.authToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!record || record.type !== AuthTokenType.EMAIL_VERIFICATION) throw invalidToken();

    const now = new Date();
    const verified = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.authToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) return false;

      await tx.user.updateMany({
        where: { id: record.userId, status: UserStatus.PENDING_VERIFICATION },
        data: { status: UserStatus.ACTIVE, emailVerifiedAt: now },
      });
      return true;
    });

    if (!verified) throw invalidToken();
    return { message: 'Email verified. You can now sign in.' };
  }

  async resendVerification(dto: EmailDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (user?.status === UserStatus.PENDING_VERIFICATION) {
      this.dispatch(() => this.issueVerificationEmail(user));
    }
    return { message: 'If this account needs verification, we sent a new link.' };
  }

  // ---------- Login, refresh, logout ----------

  async login(dto: LoginDto, userAgent?: string): Promise<SessionResult> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    const passwordOk = await verify(user?.passwordHash ?? this.dummyHash, dto.password).catch(() => false);

    if (!user || !passwordOk || user.status === UserStatus.DISABLED) throw invalidCredentials();

    // Only revealed after a correct password, so it cannot be used to discover accounts.
    if (user.status === UserStatus.PENDING_VERIFICATION) {
      throw new ForbiddenException({
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address before signing in.',
      });
    }

    return this.createSession(this.prisma, user, { rememberMe: dto.rememberMe ?? false, userAgent });
  }

  async refresh(rawToken: string | undefined, userAgent?: string): Promise<SessionResult> {
    if (!rawToken) throw invalidSession();

    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash: sha256(rawToken) },
      include: { user: true },
    });
    if (!session) throw invalidSession();

    const now = new Date();

    if (session.revokedAt) {
      // Reuse of an already-rotated token: revoke the family unless it is a near-simultaneous retry.
      if (now.getTime() - session.revokedAt.getTime() > REFRESH_REUSE_GRACE_MS) {
        await this.revokeFamily(session.familyId);
      }
      throw invalidSession();
    }

    if (session.expiresAt <= now || session.user.status !== UserStatus.ACTIVE) {
      await this.revokeFamily(session.familyId);
      throw invalidSession();
    }

    const rotated = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.refreshSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: { revokedAt: now },
      });
      if (claimed.count !== 1) return null;

      return this.createSession(tx, session.user, {
        rememberMe: session.rememberMe,
        userAgent,
        familyId: session.familyId,
        expiresAt: session.expiresAt, // absolute lifetime: rotation never extends the session
      });
    });

    if (!rotated) throw invalidSession();
    return rotated;
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const session = await this.prisma.refreshSession.findUnique({ where: { tokenHash: sha256(rawToken) } });
    if (session) await this.revokeFamily(session.familyId);
  }

  // ---------- Password reset ----------

  async forgotPassword(dto: EmailDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (user?.status === UserStatus.ACTIVE) {
      this.dispatch(async () => {
        if (!(await this.canIssueToken(user.id, AuthTokenType.PASSWORD_RESET))) return;
        const token = await this.createAuthToken(this.prisma, user.id, AuthTokenType.PASSWORD_RESET, RESET_TTL_MS);
        await this.mail.sendPasswordResetEmail(user.email, user.fullName, this.link('reset-password', token));
      });
    }

    return { message: 'If an account exists for this email, we sent password reset instructions.' };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const passwordHash = await hash(dto.password, ARGON2_OPTIONS);
    const record = await this.prisma.authToken.findUnique({ where: { tokenHash: sha256(dto.token) } });
    if (!record || record.type !== AuthTokenType.PASSWORD_RESET) throw invalidToken();

    const now = new Date();
    const done = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.authToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) return false;

      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      await tx.authToken.updateMany({
        where: { userId: record.userId, type: AuthTokenType.PASSWORD_RESET, usedAt: null },
        data: { usedAt: now },
      });
      // A password change signs the user out everywhere.
      await tx.refreshSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: now },
      });
      return true;
    });

    if (!done) throw invalidToken();
    return { message: 'Your password has been updated. You can now sign in.' };
  }

  // ---------- Helpers ----------

  private async createSession(
    db: Pick<Prisma.TransactionClient, 'refreshSession'>,
    user: { id: string; email: string; fullName: string },
    options: { rememberMe: boolean; userAgent?: string; familyId?: string; expiresAt?: Date },
  ): Promise<SessionResult> {
    const refreshToken = newToken();
    const expiresAt =
      options.expiresAt ??
      new Date(Date.now() + (options.rememberMe ? REFRESH_REMEMBER_TTL_MS : REFRESH_SESSION_TTL_MS));

    await db.refreshSession.create({
      data: {
        userId: user.id,
        familyId: options.familyId ?? randomUUID(),
        tokenHash: sha256(refreshToken),
        rememberMe: options.rememberMe,
        userAgent: options.userAgent?.slice(0, 255),
        expiresAt,
      },
    });

    return {
      accessToken: await this.jwt.signAsync({ sub: user.id }),
      expiresIn: this.config.get('JWT_ACCESS_TTL_SECONDS', { infer: true }),
      user: toPublicUser(user),
      refreshToken,
      refreshMaxAgeMs: options.rememberMe ? Math.max(0, expiresAt.getTime() - Date.now()) : null,
    };
  }

  private revokeFamily(familyId: string) {
    return this.prisma.refreshSession.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** Creates a new single-use token and invalidates earlier unused ones of the same type. */
  private async createAuthToken(
    db: Pick<Prisma.TransactionClient, 'authToken'>,
    userId: string,
    type: AuthTokenType,
    ttlMs: number,
  ): Promise<string> {
    await db.authToken.updateMany({ where: { userId, type, usedAt: null }, data: { usedAt: new Date() } });
    const token = newToken();
    await db.authToken.create({
      data: { userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ttlMs) },
    });
    return token;
  }

  /** Per-account throttle for emails that carry a token (max 3 per hour, 1 per minute). */
  private async canIssueToken(userId: string, type: AuthTokenType): Promise<boolean> {
    const recent = await this.prisma.authToken.findMany({
      where: { userId, type, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    if (recent.length >= TOKEN_HOURLY_LIMIT) return false;
    const latest = recent[0];
    return !(latest && Date.now() - latest.createdAt.getTime() < TOKEN_COOLDOWN_MS);
  }

  private async issueVerificationEmail(user: { id: string; email: string; fullName: string }): Promise<void> {
    if (!(await this.canIssueToken(user.id, AuthTokenType.EMAIL_VERIFICATION))) return;
    const token = await this.createAuthToken(
      this.prisma,
      user.id,
      AuthTokenType.EMAIL_VERIFICATION,
      VERIFICATION_TTL_MS,
    );
    await this.mail.sendVerificationEmail(user.email, user.fullName, this.link('verify-email', token));
  }

  private appUrl(): string {
    return this.config.get('APP_URL', { infer: true });
  }

  private link(path: string, token: string): string {
    return `${this.appUrl()}/${path}?token=${encodeURIComponent(token)}`;
  }

  /** Runs side effects (emails) after the response path, never leaking failures to the client. */
  private dispatch(task: () => Promise<void>): void {
    void task().catch((error: unknown) => {
      this.logger.error(`Background task failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    });
  }
}