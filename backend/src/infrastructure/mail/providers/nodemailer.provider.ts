import * as nodemailer from 'nodemailer';
import { Logger } from '@nestjs/common';
import { IMailProvider, MailOptions } from '../mail-provider.interface.js';

export class NodemailerProvider implements IMailProvider {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(NodemailerProvider.name);

  constructor(
    private readonly user: string,
    private readonly pass: string,
    private readonly host: string = 'smtp.gmail.com',
    private readonly port: number = 587,
  ) {
    this.transporter = nodemailer.createTransport({
      host: this.host,
      port: this.port,
      secure: this.port === 465, // true for 465, false for 587
      auth: {
        user: this.user,
        pass: this.pass,
      },
      tls: {
        rejectUnauthorized: true, // Enforce TLS security
        minVersion: 'TLSv1.2',
      },
      pool: true, // Use pooled connections for better performance
      maxConnections: 5,
      maxMessages: 100,
      rateLimit: 5, // Limit messages per sec to avoid blocking
    });
  }

  async verify(): Promise<boolean> {
    try {
      await this.transporter.verify();
      this.logger.log(
        `✅ SMTP Connection Verified (${this.host}:${this.port})`,
      );
      return true;
    } catch (error: any) {
      this.logger.error(`❌ SMTP Connection Failed: ${error.message}`);

      if (error.code === 'EAUTH' || error.response?.includes('535')) {
        this.logger.error(
          'Authentication failed. Please check your "App Password" configuration.\n' +
            'Make sure "Less Secure Apps" is NOT used. Use App Passwords instead.\n' +
            'Refer to: https://support.google.com/accounts/answer/185833',
        );
      }
      throw error;
    }
  }

  async sendMail(options: MailOptions): Promise<any> {
    try {
      const info = await this.transporter.sendMail(options);
      this.logger.log(`📧 Email sent: ${info.messageId} to ${options.to}`);
      return info;
    } catch (error: any) {
      this.logger.error(
        `Failed to send email to ${options.to}: ${error.message}`,
      );
      throw error;
    }
  }

  getName(): string {
    return 'Nodemailer (Gmail/SMTP)';
  }
}
