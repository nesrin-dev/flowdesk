import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { Env } from '../../config/env.js';

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c);

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService<Env, true>) {
    const host = config.get('MAIL_HOST', { infer: true });
    const user = config.get('MAIL_USER', { infer: true });
    this.from = config.get('MAIL_FROM', { infer: true });
    this.transporter = host
      ? createTransport({
          host,
          port: config.get('MAIL_PORT', { infer: true }),
          secure: config.get('MAIL_SECURE', { infer: true }),
          auth: user ? { user, pass: config.get('MAIL_PASSWORD', { infer: true }) ?? '' } : undefined,
        })
      : null;
  }

  sendVerificationEmail(to: string, name: string, link: string): Promise<void> {
    return this.send(
      to,
      'Verify your FlowDesk email',
      `Hi ${name},\n\nConfirm your email address to activate your FlowDesk workspace:\n${link}\n\nThis link expires in 24 hours. If you did not create an account, ignore this email.`,
      `<p>Hi ${escapeHtml(name)},</p><p>Confirm your email address to activate your FlowDesk workspace:</p><p><a href="${escapeHtml(link)}">Verify my email</a></p><p>This link expires in 24 hours. If you did not create an account, ignore this email.</p>`,
    );
  }

  sendPasswordResetEmail(to: string, name: string, link: string): Promise<void> {
    return this.send(
      to,
      'Reset your FlowDesk password',
      `Hi ${name},\n\nUse this link to choose a new password:\n${link}\n\nThis link expires in 30 minutes. If you did not request it, ignore this email.`,
      `<p>Hi ${escapeHtml(name)},</p><p>Use this link to choose a new password:</p><p><a href="${escapeHtml(link)}">Reset my password</a></p><p>This link expires in 30 minutes. If you did not request it, ignore this email.</p>`,
    );
  }

  sendAccountExistsEmail(to: string, name: string, loginUrl: string, resetUrl: string): Promise<void> {
    return this.send(
      to,
      'You already have a FlowDesk account',
      `Hi ${name},\n\nSomeone tried to create a FlowDesk account with this email, but you already have one.\nSign in: ${loginUrl}\nForgot your password: ${resetUrl}\n\nIf this was not you, no action is needed.`,
      `<p>Hi ${escapeHtml(name)},</p><p>Someone tried to create a FlowDesk account with this email, but you already have one.</p><p><a href="${escapeHtml(loginUrl)}">Sign in</a> or <a href="${escapeHtml(resetUrl)}">reset your password</a>.</p><p>If this was not you, no action is needed.</p>`,
    );
  }

  private async send(to: string, subject: string, text: string, html: string): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(`[DEV MAIL - not sent] To: ${to} | Subject: ${subject}\n${text}`);
      return;
    }
    await this.transporter.sendMail({ from: this.from, to, subject, text, html });
  }
}