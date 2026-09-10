// Set test environment variables BEFORE anything else loads (e.g. AppModule ESM imports)
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://localhost:27018/eduprova_test?directConnection=true';
process.env.REDIS_URL = 'redis://localhost:6380';
process.env.JWT_SECRET = 'test-jwt-secret-key-eduprova-very-long-and-secure';
process.env.PII_ENCRYPTION_KEY = '0000000000000000000000000000000000000000000000000000000000000000';
process.env.GEMINI_API_KEY = 'mock-gemini-key';
process.env.CLOUDINARY_CLOUD_NAME = 'mock-cloudinary-cloud';
process.env.CLOUDINARY_API_KEY = 'mock-cloudinary-key';
process.env.CLOUDINARY_API_SECRET = 'mock-cloudinary-secret';
process.env.MUX_TOKEN_ID = 'mock-mux-token-id';
process.env.MUX_TOKEN_SECRET = 'mock-mux-token-secret';
