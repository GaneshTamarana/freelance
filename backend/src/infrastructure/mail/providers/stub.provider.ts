import { Logger } from '@nestjs/common';
import { IMailProvider, MailOptions } from '../mail-provider.interface.js';

export class StubMailProvider implements IMailProvider {
  private readonly logger = new Logger('StubMailProvider');

  async sendMail(options: MailOptions): Promise<any> {
    this.logger.log('--- 📨 STUB MAIL SENT 📨 ---');
    this.logger.log(`To: ${options.to}`);
    this.logger.log(`Subject: ${options.subject}`);
    
    if (options.text) {
      this.logger.log(`Text: ${options.text}`);
    }

    if (options.html) {
      // Find all links in the HTML
      const links: string[] = [];
      const linkRegex = /href="([^"]+)"/g;
      let match;
      while ((match = linkRegex.exec(options.html)) !== null) {
        links.push(match[1]);
      }
      
      if (links.length > 0) {
        this.logger.log(`Detected Links: ${links.join(', ')}`);
      }

      // Try to find OTP codes in HTML
      const otpMatch = options.html.match(/>\s*([0-9]{4,8})\s*</);
      if (otpMatch && otpMatch[1]) {
        this.logger.log(`Detected OTP Code: ${otpMatch[1]}`);
      } else {
        // Log a text snippet from the HTML if no plain text was provided
        const textSnippet = options.html
          .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .substring(0, 300);
        this.logger.log(`Snippet: ${textSnippet}...`);
      }
    }
    this.logger.log('------------------------------');
    return { messageId: `stub-${Date.now()}` };
  }

  async verify(): Promise<boolean> {
    return true;
  }

  getName(): string {
    return 'Stub (Development)';
  }
}

