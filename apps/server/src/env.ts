import { config } from 'dotenv';
import { expand } from 'dotenv-expand';
import * as path from 'node:path';
import { z } from 'zod';

const rootPath = path.resolve(__dirname, '..', '..', '..');
expand(
  config({
    path: path.resolve(rootPath, process.env.NODE_ENV === 'test' ? '.env.test' : '.env')
  })
);

const EnvSchema = z
  .object({
    NODE_ENV: z.string().default('development'),
    SERVER_PORT: z.coerce.number().default(5000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']),
    DATABASE_URL: z.string().url(),
    BETTER_AUTH_SECRET: z.string(),
    BETTER_AUTH_URL: z.string().url(),
    STRIPE_SECRET_KEY: z.string(),
    GOOGLE_CLIENT_ID: z.string(),
    GOOGLE_CLIENT_SECRET: z.string(),
    NEXT_PUBLIC_APP_URL: z.string().url(),
    NEXT_PUBLIC_SERVER_URL: z.string().url(),
    CORS_ORIGINS: z.string().optional(),
    RATE_LIMIT_STORE: z.enum(['memory', 'redis']).default('memory'),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().positive().default(60_000),
    RATE_LIMIT_MAX_REQUESTS: z.coerce.number().positive().default(120),
    AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().positive().default(60_000),
    AUTH_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().positive().default(30),
    REDIS_REST_URL: z.string().url().optional(),
    REDIS_REST_TOKEN: z.string().optional(),
    TRUST_PROXY_HEADERS: z.enum(['true', 'false']).default('false'),
    AI_FEATURES_ENABLED: z.enum(['true', 'false']).default('false'),
    AI_DEFAULT_PROVIDER: z.enum(['openrouter', 'openai', 'ollama', 'perplexity', 'anthropic']).optional(),
    AI_DEFAULT_MODEL: z.string().optional(),
    AI_REQUEST_TIMEOUT_MS: z.coerce.number().positive().default(30_000),
    OPENROUTER_API_KEY: z.string().optional(),
    OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
    OPENROUTER_SITE_URL: z.string().url().optional(),
    OPENROUTER_APP_NAME: z.string().optional(),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
    OLLAMA_BASE_URL: z.string().url().default('http://localhost:11434'),
    PERPLEXITY_API_KEY: z.string().optional(),
    PERPLEXITY_BASE_URL: z.string().url().default('https://api.perplexity.ai'),
    ANTHROPIC_API_KEY: z.string().optional(),
    ANTHROPIC_BASE_URL: z.string().url().default('https://api.anthropic.com'),
    RESEND_API_KEY: z.string().optional(),
    RESEND_FROM_EMAIL: z.string().email().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    MALWARE_SCAN_URL: z.string().url().optional(),
    OBJECT_STORAGE_PROVIDER: z.enum(['aws-s3', 'fil-one', 's3-compatible']).optional(),
    OBJECT_STORAGE_ENDPOINT: z.string().url().optional(),
    OBJECT_STORAGE_REGION: z.string().optional(),
    OBJECT_STORAGE_ACCESS_KEY_ID: z.string().optional(),
    OBJECT_STORAGE_SECRET_ACCESS_KEY: z.string().optional(),
    OBJECT_STORAGE_BUCKET: z.string().optional(),
    OBJECT_STORAGE_DOCUMENT_BUCKET: z.string().optional(),
    OBJECT_STORAGE_DEVICE_IMPORT_BUCKET: z.string().optional(),
    OBJECT_STORAGE_BACKUP_BUCKET: z.string().optional(),
    OBJECT_STORAGE_AUDIT_ARCHIVE_BUCKET: z.string().optional(),
    OBJECT_STORAGE_FORCE_PATH_STYLE: z.enum(['true', 'false']).optional(),
    OBJECT_STORAGE_PUBLIC_ACCESS: z.enum(['true', 'false']).optional(),
    SIGNED_URL_EXPIRES_SECONDS: z.coerce.number().positive().optional(),
    FIL_ONE_ENDPOINT: z.string().url().optional(),
    FIL_ONE_REGION: z.string().optional(),
    FIL_ONE_ACCESS_KEY_ID: z.string().optional(),
    FIL_ONE_SECRET_ACCESS_KEY: z.string().optional(),
    FIL_ONE_BUCKET: z.string().optional(),
    FIL_ONE_FORCE_PATH_STYLE: z.enum(['true', 'false']).optional(),
    DO_ENDPOINT: z.string().url().optional(),
    DO_SPACES_SECRET: z.string().optional(),
    DO_SPACES_KEY: z.string().optional(),
    DO_BUCKET: z.string().optional(),
    DO_CDN_ENDPOINT: z.string().url().optional(),
    DO_BUCKET_PUBLIC_ACCESS: z.enum(['true', 'false']).optional()
  })
  .superRefine((value, ctx) => {
    const hasNativeAwsStorage =
      value.OBJECT_STORAGE_PROVIDER === 'aws-s3' &&
      Boolean(value.OBJECT_STORAGE_REGION) &&
      Boolean(value.OBJECT_STORAGE_BUCKET || value.OBJECT_STORAGE_DOCUMENT_BUCKET);

    const hasGenericStorage =
      Boolean(value.OBJECT_STORAGE_ENDPOINT) &&
      Boolean(value.OBJECT_STORAGE_ACCESS_KEY_ID) &&
      Boolean(value.OBJECT_STORAGE_SECRET_ACCESS_KEY) &&
      Boolean(value.OBJECT_STORAGE_BUCKET || value.OBJECT_STORAGE_DOCUMENT_BUCKET);

    const hasFilOneStorage =
      Boolean(value.FIL_ONE_ENDPOINT) &&
      Boolean(value.FIL_ONE_ACCESS_KEY_ID) &&
      Boolean(value.FIL_ONE_SECRET_ACCESS_KEY) &&
      Boolean(value.FIL_ONE_BUCKET || value.OBJECT_STORAGE_BUCKET || value.OBJECT_STORAGE_DOCUMENT_BUCKET);

    const hasLegacyDoStorage =
      Boolean(value.DO_ENDPOINT) &&
      Boolean(value.DO_SPACES_KEY) &&
      Boolean(value.DO_SPACES_SECRET) &&
      Boolean(value.DO_BUCKET);

    if (!hasNativeAwsStorage && !hasGenericStorage && !hasFilOneStorage && !hasLegacyDoStorage) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Configure native AWS S3 with OBJECT_STORAGE_PROVIDER=aws-s3, region and bucket; generic OBJECT_STORAGE_* credentials; FIL_ONE_*; or legacy DO_* variables.',
        path: ['OBJECT_STORAGE_ENDPOINT']
      });
    }

    if (value.RATE_LIMIT_STORE === 'redis' && (!value.REDIS_REST_URL || !value.REDIS_REST_TOKEN)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'RATE_LIMIT_STORE=redis requires REDIS_REST_URL and REDIS_REST_TOKEN.',
        path: ['REDIS_REST_URL']
      });
    }

    if (value.AI_FEATURES_ENABLED === 'true') {
      if (!value.AI_DEFAULT_PROVIDER || !value.AI_DEFAULT_MODEL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'AI_FEATURES_ENABLED=true requires AI_DEFAULT_PROVIDER and AI_DEFAULT_MODEL.',
          path: ['AI_DEFAULT_PROVIDER']
        });
      }

      if (value.AI_DEFAULT_PROVIDER === 'openrouter' && !value.OPENROUTER_API_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'OpenRouter AI provider requires OPENROUTER_API_KEY.',
          path: ['OPENROUTER_API_KEY']
        });
      }

      if (value.AI_DEFAULT_PROVIDER === 'openai' && !value.OPENAI_API_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'OpenAI-compatible AI provider requires OPENAI_API_KEY.',
          path: ['OPENAI_API_KEY']
        });
      }

      if (value.AI_DEFAULT_PROVIDER === 'perplexity' && !value.PERPLEXITY_API_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Perplexity AI provider requires PERPLEXITY_API_KEY.',
          path: ['PERPLEXITY_API_KEY']
        });
      }

      if (value.AI_DEFAULT_PROVIDER === 'anthropic' && !value.ANTHROPIC_API_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Anthropic AI provider requires ANTHROPIC_API_KEY.',
          path: ['ANTHROPIC_API_KEY']
        });
      }
    }

    if (value.NODE_ENV === 'production') {
      if (value.RATE_LIMIT_STORE !== 'redis') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production API rate limiting requires RATE_LIMIT_STORE=redis so limits are shared across instances.',
          path: ['RATE_LIMIT_STORE']
        });
      }

      if (!value.RESEND_API_KEY || !value.RESEND_FROM_EMAIL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production email flows require RESEND_API_KEY and RESEND_FROM_EMAIL.',
          path: ['RESEND_API_KEY']
        });
      }

      if (!value.STRIPE_WEBHOOK_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production Stripe integration requires STRIPE_WEBHOOK_SECRET.',
          path: ['STRIPE_WEBHOOK_SECRET']
        });
      }
    }
  });

export type env = z.infer<typeof EnvSchema>;

const { data: env, error } = EnvSchema.safeParse(process.env);

if (error) {
  console.error('❌ Invalid env:');
  console.error(JSON.stringify(error.flatten().fieldErrors, null, 2));
  process.exit(1);
}

export default env!;
