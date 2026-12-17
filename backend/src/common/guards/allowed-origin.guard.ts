import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Env } from '../../config/env.js';

@Injectable()
export class AllowedOriginGuard implements CanActivate {
  private readonly allowed: string[];

  constructor(config: ConfigService<Env, true>) {
    this.allowed = config.get('CORS_ORIGINS', { infer: true });
  }

  canActivate(context: ExecutionContext): boolean {
    const origin = context.switchToHttp().getRequest<Request>().headers.origin;
    if (origin && !this.allowed.includes(origin)) {
      throw new ForbiddenException({ code: 'FORBIDDEN_ORIGIN', message: 'Origin not allowed' });
    }
    return true;
  }
}