import { Module, Logger } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { isValidRedisUrl } from '../redis/redis-url.util.js';
import { EmailService } from './email.service.js';
import { EmailProcessor } from './processors/email.processor.js';
import { MailConfigValidator } from './mail.validation.js';
import { NodemailerProvider } from './providers/nodemailer.provider.js';
import { StubMailProvider } from './providers/stub.provider.js';
import { IMailProvider } from './mail-provider.interface.js';

import { MailHealthController } from './mail-health.controller.js';

function isRealRedisUrl(url: string | undefined): boolean {
  if (!url) return false;
  const clean = url.replace(/"/g, '').trim();
  if (!clean || clean === 'PLACEHOLDER') return false;
  return clean.startsWith('redis://') || clean.startsWith('rediss://');
}

@Module({
  imports: [
    ...(process.env.REDIS_AVAILABLE === 'true'
      ? [BullModule.registerQueue({ name: 'email' })]
      : []),
  ],
  controllers: [MailHealthController],
  providers: [
    EmailService,
    ...(process.env.REDIS_AVAILABLE === 'true' ? [EmailProcessor] : []),
    {
      provide: 'MAIL_TRANSPORTER',
      useFactory: async (
        configService: ConfigService,
      ): Promise<IMailProvider> => {
        const logger = new Logger('MailFactory');
        const user = configService.get<string>('MAIL_USER');
        const pass = configService.get<string>('MAIL_PASS');
        const host = configService.get<string>('MAIL_HOST');
        const port = configService.get<number>('MAIL_PORT');

        // 1. Check for missing credentials
        if (!user || !pass) {
          logger.warn(
            '⚠️  MAIL_USER or MAIL_PASS not configured. Using Stub/Dev mail provider.',
          );
          return new StubMailProvider();
        }

        // 2. Validate Credential Format (Fail Fast)
        try {
          MailConfigValidator.validateGmail(user, pass);
        } catch (error: any) {
          logger.error(`❌ Mail Configuration Error: ${error.message}`);
          logger.warn('Using Stub Provider due to configuration error.');
          return new StubMailProvider();
        }

        // 3. Instantiate Real Provider
        const provider = new NodemailerProvider(user, pass, host, port);

        // 4. Verify Connectivity (Avoid Crash on Failure)
        try {
          logger.log('🔄 Verifying SMTP connection...');
          await provider.verify();
        } catch (error: any) {
          logger.error(`❌ SMTP Verification Warning: ${error.message}`);
          logger.warn(
            '⚠️  Mail System will continue using NodemailerProvider and attempt transport on request.',
          );
        }

        return provider;
      },
      inject: [ConfigService],
    },
  ],
  exports: ['MAIL_TRANSPORTER', EmailService],
})
export class MailModule {}
