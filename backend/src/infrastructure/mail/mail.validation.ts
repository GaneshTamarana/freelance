import { Logger } from '@nestjs/common';

export class MailConfigValidator {
  private static readonly logger = new Logger(MailConfigValidator.name);

  static validateGmail(user: string, pass: string): void {
    if (!user || !pass) {
      throw new Error('Missing MAIL_USER or MAIL_PASS');
    }

    if (!user.includes('@')) {
      this.logger.warn('MAIL_USER does not look like a valid email address.');
    }

    // Gmail App Passwords are typically 16 characters.
    // Normal passwords can be anything, but we want to encourage App Passwords.
    // If it's exactly 16 chars and no spaces, it's likely an App Password.
    // If it has spaces (often displayed as such), we should strip them before use, but here we validate.
    const cleanPass = pass.replace(/\s/g, '');

    if (cleanPass.length !== 16) {
      this.logger.warn(
        '⚠️  [SECURITY WARNING] MAIL_PASS validation:\n' +
          '   It looks like you might be using a standard password or an incorrect token.\n' +
          '   Gmail requires an "App Password" (16 chars) when 2FA is enabled (which is mandatory now).\n' +
          '   Please generate one at: https://myaccount.google.com/apppasswords\n',
      );
    } else {
      this.logger.log(
        '✅ MAIL_PASS format looks like a valid App Password (16 chars).',
      );
    }
  }
}
