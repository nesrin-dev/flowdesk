import { z } from 'zod';

const trimSlashes = (v: string) => v.replace(/^\/+|\/+$/g, '');
const httpUrl = z.string().regex(/^https?:\/\/\S+$/, 'must start with http:// or https://');

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    API_PREFIX: z.string().min(1).default('api/v1').transform(trimSlashes),

    APP_URL: httpUrl.default('http://localhost:4200').transform((v) => v.replace(/\/+$/, '')),
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:4200')
      .transform((v) => v.split(',').map((o) => o.trim()).filter(Boolean)),

    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\/\S+$/, 'must be a postgresql:// URL'),

    JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
    JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),

    MAIL_HOST: z.string().optional().transform((v) => v || undefined),
    MAIL_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    MAIL_SECURE: z.string().default('false').transform((v) => v === 'true'),
    MAIL_USER: z.string().optional().transform((v) => v || undefined),
    MAIL_PASSWORD: z.string().optional().transform((v) => v || undefined),
    MAIL_FROM: z.string().default('FlowDesk <no-reply@flowdesk.local>'),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production') {
      if (!env.MAIL_HOST) {
        ctx.addIssue({ code: 'custom', path: ['MAIL_HOST'], message: 'is required in production' });
      }
      if (!env.APP_URL.startsWith('https://')) {
        ctx.addIssue({ code: 'custom', path: ['APP_URL'], message: 'must use https in production' });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  return result.data;
}