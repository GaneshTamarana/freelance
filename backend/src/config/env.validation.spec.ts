import { describe, it, expect } from '@jest/globals';
import { validate } from './env.validation.js';

describe('Environment Validation', () => {
  const validConfig = {
    NODE_ENV: 'development',
    PORT: '3000',
    MONGODB_URI: 'mongodb://localhost:27017/test',
    REDIS_URL: 'redis://localhost:6379',
    GEMINI_API_KEY: 'test-key',
    AI_PRIMARY_MODEL: 'gemini-2.5-flash',
    AI_FALLBACK_MODEL: 'gemini-2.5-flash',
    AI_MAX_RETRIES: '3',
    AI_TIMEOUT_MS: '30000',
    JWT_SECRET: 'test-secret',
    FRONTEND_URL: 'http://localhost:3000',
    DEEPGRAM_API_KEY: 'test-key',
    CLOUDINARY_CLOUD_NAME: 'test',
    CLOUDINARY_API_KEY: 'test',
    CLOUDINARY_API_SECRET: 'test',
    MUX_TOKEN_ID: 'test',
    MUX_TOKEN_SECRET: 'test',
  };

  it('should validate a correct configuration', () => {
    const result = validate(validConfig);
    expect(result.PORT).toBe(3000);
    expect(result.AI_MAX_RETRIES).toBe(3);
  });

  it('should throw on missing mandatory field', () => {
    const invalidConfig: Record<string, unknown> = { ...validConfig };
    delete invalidConfig.GEMINI_API_KEY;
    expect(() => validate(invalidConfig)).toThrow(
      'Critical configuration error',
    );
  });

  it('should throw when dev URI is missing in development', () => {
    const invalidConfig = { ...validConfig };
    delete (invalidConfig as any).MONGODB_URI;
    expect(() => validate(invalidConfig)).toThrow(
      'Critical configuration error',
    );
  });

  it('should use default values for optional fields', () => {
    const minimalConfig = {
      MONGODB_URI: 'mongodb://localhost:27017/test',
      GEMINI_API_KEY: 'test-key',
      JWT_SECRET: 'test-secret',
    };
    const result = validate(minimalConfig);
    expect(result.NODE_ENV).toBe('development');
    expect(result.PORT).toBe(3000);
    // REDIS_URL is undefined when not configured (no localhost fallback)
    expect(result.REDIS_URL).toBeUndefined();
  });

  it('should treat PLACEHOLDER as missing (no Redis URL)', () => {
    const cfg = { ...validConfig, REDIS_URL: 'PLACEHOLDER' };
    const result = validate(cfg);
    expect(result.REDIS_URL).toBeUndefined();
  });

  it('should transform numeric strings to numbers', () => {
    const result = validate(validConfig);
    expect(typeof result.PORT).toBe('number');
    expect(typeof result.AI_MAX_RETRIES).toBe('number');
  });

  // --- New Tests for Refactored Logic ---

  describe('Numeric Port Validation (1-65535)', () => {
    it('should throw if PORT is out of range', () => {
      const cfg = { ...validConfig, PORT: '70000' };
      expect(() => validate(cfg)).toThrow('Critical configuration error');
    });

    it('should throw if PORT is less than 1', () => {
      const cfg = { ...validConfig, PORT: '0' };
      expect(() => validate(cfg)).toThrow('Critical configuration error');
    });

    it('should throw if REDIS_PORT is out of range', () => {
      const cfg = { ...validConfig, REDIS_PORT: '99999' };
      expect(() => validate(cfg)).toThrow('Critical configuration error');
    });

    it('should throw if MAIL_PORT is out of range', () => {
      const cfg = { ...validConfig, MAIL_PORT: '-5' };
      expect(() => validate(cfg)).toThrow('Critical configuration error');
    });

    it('should parse valid port values correctly', () => {
      const cfg = { ...validConfig, PORT: '8080', REDIS_PORT: '6379', MAIL_PORT: '465' };
      const result = validate(cfg);
      expect(result.PORT).toBe(8080);
      expect(result.REDIS_PORT).toBe(6379);
      expect(result.MAIL_PORT).toBe(465);
    });
  });

  describe('Environment-Aware Database & Service Requirements', () => {
    it('should allow missing production-only keys in development', () => {
      const devConfig = {
        NODE_ENV: 'development',
        PORT: '3000',
        MONGODB_URI: 'mongodb://localhost:27017/dev',
        GEMINI_API_KEY: 'test-key',
        JWT_SECRET: 'test-secret',
      };
      // No Cloudinary, Mux, Razorpay, or PII keys
      const result = validate(devConfig);
      expect(result.MONGODB_URI).toBe('mongodb://localhost:27017/dev');
      expect(result.CLOUDINARY_CLOUD_NAME).toBeUndefined();
    });

    it('should require MONGODB_URI_PROD and production services in production', () => {
      const prodConfig = {
        NODE_ENV: 'production',
        PORT: '3000',
        MONGODB_URI_PROD: 'mongodb://localhost:27017/prod',
        GEMINI_API_KEY: 'test-key',
        JWT_SECRET: 'test-secret',
        CLOUDINARY_CLOUD_NAME: 'prod-cloud',
        CLOUDINARY_API_KEY: 'key',
        CLOUDINARY_API_SECRET: 'secret',
        MUX_TOKEN_ID: 'mux-id',
        MUX_TOKEN_SECRET: 'mux-secret',
        RAZORPAY_KEY_ID: 'razor-id',
        RAZORPAY_KEY_SECRET: 'razor-secret',
        RAZORPAY_WEBHOOK_SECRET: 'razor-webhook',
        PII_ENCRYPTION_KEY: 'pii-encryption-key-string-32chars',
      };

      const result = validate(prodConfig);
      expect(result.MONGODB_URI_PROD).toBe('mongodb://localhost:27017/prod');
      expect(result.MONGODB_URI).toBeUndefined();
      expect(result.CLOUDINARY_CLOUD_NAME).toBe('prod-cloud');
    });

    it('should throw in production if MONGODB_URI_PROD is missing', () => {
      const prodConfig = {
        NODE_ENV: 'production',
        PORT: '3000',
        // MONGODB_URI_PROD is missing, but MONGODB_URI is provided
        MONGODB_URI: 'mongodb://localhost:27017/dev',
        GEMINI_API_KEY: 'test-key',
        JWT_SECRET: 'test-secret',
        CLOUDINARY_CLOUD_NAME: 'prod-cloud',
        CLOUDINARY_API_KEY: 'key',
        CLOUDINARY_API_SECRET: 'secret',
        MUX_TOKEN_ID: 'mux-id',
        MUX_TOKEN_SECRET: 'mux-secret',
        RAZORPAY_KEY_ID: 'razor-id',
        RAZORPAY_KEY_SECRET: 'razor-secret',
        RAZORPAY_WEBHOOK_SECRET: 'razor-webhook',
        PII_ENCRYPTION_KEY: 'pii-encryption-key-string-32chars',
      };

      expect(() => validate(prodConfig)).toThrow('Critical configuration error');
    });

    it('should throw in production if a required service key (e.g. Razorpay) is missing', () => {
      const prodConfig = {
        NODE_ENV: 'production',
        PORT: '3000',
        MONGODB_URI_PROD: 'mongodb://localhost:27017/prod',
        GEMINI_API_KEY: 'test-key',
        JWT_SECRET: 'test-secret',
        CLOUDINARY_CLOUD_NAME: 'prod-cloud',
        CLOUDINARY_API_KEY: 'key',
        CLOUDINARY_API_SECRET: 'secret',
        MUX_TOKEN_ID: 'mux-id',
        MUX_TOKEN_SECRET: 'mux-secret',
        // Razorpay missing
        PII_ENCRYPTION_KEY: 'pii-encryption-key-string-32chars',
      };

      expect(() => validate(prodConfig)).toThrow('Critical configuration error');
    });
  });
});

