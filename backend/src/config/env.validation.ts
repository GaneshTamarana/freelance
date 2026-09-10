import { z } from 'zod';

// Helper to validate and coerce port numbers within valid range (1-65535)
const portSchema = (defaultPort: number) =>
  z.preprocess(
    (val) => {
      if (val === undefined || val === '') return defaultPort;
      return val;
    },
    z.coerce
      .number()
      .int()
      .min(1, 'Port must be between 1 and 65535')
      .max(65535, 'Port must be between 1 and 65535'),
  );

// Helper to preprocess clean placeholder/empty strings to undefined for optional/conditional fields
const cleanStringSchema = (innerSchema: z.ZodTypeAny = z.string()) =>
  z.preprocess((val) => {
    if (typeof val !== 'string') return undefined;
    const cleaned = val.replace(/"/g, '').trim();
    if (!cleaned || cleaned === 'PLACEHOLDER') return undefined;
    return cleaned;
  }, innerSchema.optional());

const _envSchema = z.object({
  NODE_ENV: z
    .enum(['local', 'development', 'staging', 'production', 'test'])
    .default('development'),
  PORT: portSchema(3000),
  MONGODB_URI: cleanStringSchema(),
  MONGODB_URI_PROD: cleanStringSchema(),
  REDIS_URL: cleanStringSchema(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: portSchema(6379),
  GEMINI_API_KEY: z.string().min(1),
  AI_PRIMARY_MODEL: z.string().min(1).default('gemini-2.5-flash'),
  AI_FALLBACK_MODEL: z.string().min(1).default('gemini-2.5-pro'),
  AI_MAX_RETRIES: z.preprocess(
    (val) => val ?? '3',
    z.coerce.number().int().min(0),
  ),
  AI_TIMEOUT_MS: z.preprocess(
    (val) => val ?? '30000',
    z.coerce.number().int().min(1),
  ),
  JWT_SECRET: z.string().min(1),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  BACKEND_URL: z.string().url().default('http://localhost:4000'),
  FREELANCE_URL: z.string().url().default('http://localhost:3001'),
  CORS_ORIGIN: z.string().optional(),

  // Cloudinary (Optional in dev, required in production/staging)
  CLOUDINARY_CLOUD_NAME: cleanStringSchema(),
  CLOUDINARY_API_KEY: cleanStringSchema(),
  CLOUDINARY_API_SECRET: cleanStringSchema(),

  // Mux (Optional in dev, required in production/staging)
  MUX_TOKEN_ID: cleanStringSchema(),
  MUX_TOKEN_SECRET: cleanStringSchema(),
  MUX_SIGNING_KEY: cleanStringSchema(),
  MUX_PRIVATE_KEY: cleanStringSchema(),

  // Twilio
  TWILIO_ACCOUNT_SID: cleanStringSchema(),
  TWILIO_AUTH_TOKEN: cleanStringSchema(),
  TWILIO_VERIFY_SERVICE_SID: cleanStringSchema(),

  // Razorpay (Optional in dev, required in production/staging)
  RAZORPAY_KEY_ID: cleanStringSchema(),
  RAZORPAY_KEY_SECRET: cleanStringSchema(),
  RAZORPAY_WEBHOOK_SECRET: cleanStringSchema(),

  // PII Encryption (Optional in dev, required in production/staging)
  PII_ENCRYPTION_KEY: cleanStringSchema(),

  // Mail
  MAIL_HOST: cleanStringSchema(),
  MAIL_PORT: portSchema(587),
  MAIL_USER: cleanStringSchema(),
  MAIL_PASS: cleanStringSchema(),

  // LiveKit
  LIVEKIT_URL: cleanStringSchema(),
  LIVEKIT_HOST: cleanStringSchema(),
  LIVEKIT_API_KEY: cleanStringSchema(),
  LIVEKIT_API_SECRET: cleanStringSchema(),

  // Firebase Admin SDK
  FIREBASE_PROJECT_ID: cleanStringSchema(),
  FIREBASE_CLIENT_EMAIL: cleanStringSchema(),
  FIREBASE_PRIVATE_KEY: cleanStringSchema(),
  FIREBASE_STORAGE_BUCKET: cleanStringSchema(),

  // Upstash Redis
  UPSTASH_REDIS_REST_URL: cleanStringSchema(z.string().url()),
  UPSTASH_REDIS_REST_TOKEN: cleanStringSchema(),

  // Deepgram
  DEEPGRAM_API_KEY: cleanStringSchema().default(''),
});

// Enforce environment-aware dependency validation using a unified superRefine block
export const envSchema = _envSchema.superRefine((data, ctx) => {
  const isProductionLike =
    data.NODE_ENV === 'production' || data.NODE_ENV === 'staging';

  // 1. Database Connection String validation
  if (isProductionLike) {
    if (!data.MONGODB_URI_PROD) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MONGODB_URI_PROD'],
        message: 'MONGODB_URI_PROD is required in production environment',
      });
    }
  } else {
    if (!data.MONGODB_URI) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MONGODB_URI'],
        message: `MONGODB_URI is required in ${data.NODE_ENV} environment`,
      });
    }
  }

  // 2. Production-only Service Dependencies validation
  if (isProductionLike) {
    // Cloudinary configuration
    if (!data.CLOUDINARY_CLOUD_NAME) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CLOUDINARY_CLOUD_NAME'],
        message: 'CLOUDINARY_CLOUD_NAME is required in production environment',
      });
    }
    if (!data.CLOUDINARY_API_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CLOUDINARY_API_KEY'],
        message: 'CLOUDINARY_API_KEY is required in production environment',
      });
    }
    if (!data.CLOUDINARY_API_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CLOUDINARY_API_SECRET'],
        message: 'CLOUDINARY_API_SECRET is required in production environment',
      });
    }

    // Mux configuration
    if (!data.MUX_TOKEN_ID) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MUX_TOKEN_ID'],
        message: 'MUX_TOKEN_ID is required in production environment',
      });
    }
    if (!data.MUX_TOKEN_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MUX_TOKEN_SECRET'],
        message: 'MUX_TOKEN_SECRET is required in production environment',
      });
    }

    // Razorpay configuration
    if (!data.RAZORPAY_KEY_ID) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['RAZORPAY_KEY_ID'],
        message: 'RAZORPAY_KEY_ID is required in production environment',
      });
    }
    if (!data.RAZORPAY_KEY_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['RAZORPAY_KEY_SECRET'],
        message: 'RAZORPAY_KEY_SECRET is required in production environment',
      });
    }
    if (!data.RAZORPAY_WEBHOOK_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['RAZORPAY_WEBHOOK_SECRET'],
        message:
          'RAZORPAY_WEBHOOK_SECRET is required in production environment',
      });
    }

    // PII Encryption configuration
    if (!data.PII_ENCRYPTION_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['PII_ENCRYPTION_KEY'],
        message: 'PII_ENCRYPTION_KEY is required in production environment',
      });
    }
  }
});

export type Env = z.infer<typeof envSchema>;

export function validate(config: Record<string, unknown>) {
  console.log(
    '🔍 [Config] Validating environment variables with updated schema...',
  );
  const result = envSchema.safeParse(config);

  if (!result.success) {
    console.error('❌ Invalid environment variables:');
    result.error.issues.forEach((issue) => {
      console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
    });
    throw new Error('Critical configuration error: Application cannot start.');
  }

  const data = result.data;

  // Concise and secure configuration logs (no secrets or connection strings logged)
  console.log(`🌐 [Config] Environment: ${data.NODE_ENV}`);

  const hasMongo =
    data.NODE_ENV === 'production' || data.NODE_ENV === 'staging'
      ? !!data.MONGODB_URI_PROD
      : !!data.MONGODB_URI;

  const hasRedisUrl = !!data.REDIS_URL;
  const hasUpstash =
    !!data.UPSTASH_REDIS_REST_URL && !!data.UPSTASH_REDIS_REST_TOKEN;
  const hasRedis = hasRedisUrl || hasUpstash;

  console.log(
    `🗄️  [Config] MongoDB configuration: ${hasMongo ? 'Present' : 'Not Present'}`,
  );
  console.log(
    `⚙️  [Config] Redis configuration: ${hasRedis ? 'Present' : 'Not Present'}`,
  );

  return data;
}
