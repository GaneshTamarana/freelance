import { Injectable, Inject, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { IMailProvider } from './mail-provider.interface.js';

@Injectable()
export class EmailService {
  constructor(
    @Inject('MAIL_TRANSPORTER') private transporter: any,
    private configService: ConfigService,
    @Optional() @InjectQueue('email') private emailQueue: Queue | null,
  ) {}

  async getStatus(): Promise<{ status: string; provider: string }> {
    try {
      const isConnected = await (this.transporter as IMailProvider).verify();
      return {
        status: isConnected ? 'up' : 'down',
        provider: (this.transporter as IMailProvider).getName(),
      };
    } catch (error: any) {
      return {
        status: 'down',
        provider: (this.transporter as IMailProvider).getName
          ? (this.transporter as IMailProvider).getName()
          : 'unknown',
      };
    }
  }

  async sendAccountRemovalNotice(to: string, userName: string) {
    if (!to) return;
    if (!this.emailQueue) {
      await this.sendAccountRemovalNoticeInternal(to, userName);
      return;
    }
    await this.emailQueue.add('account-removal', { to, userName });
  }

  async sendAccountRemovalNoticeInternal(to: string, userName: string) {
    if (!to) return;

    const html = `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
                <div style="background: linear-gradient(to right, #0066FF, #E056FD); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 24px;">FreelanceHub Team Access</h1>
                </div>
                <div style="padding: 30px; background: #fff; border: 1px solid #eee; border-radius: 0 0 12px 12px;">
                    <p style="font-size: 16px;">Hello <strong>${userName}</strong>,</p>
                    <p>This is an official notice that your account for <strong>${to}</strong> has been removed from the FreelanceHub team by an administrator.</p>
                    <div style="background: #FFF2F2; border-left: 4px solid #FF4D4F; padding: 15px; margin: 20px 0;">
                        <p style="color: #666; font-size: 14px; margin: 0;">
                            <strong>Immediate Action Taken:</strong> Your account data has been permanently removed from our database, and your access to the dashboard has been revoked.
                        </p>
                    </div>
                    <p>If you believe this action was taken in error or if you have any questions, please contact your team administrator immediately.</p>
                    <p style="margin-top: 30px; font-size: 14px; color: #888;">Best regards,<br>The FreelanceHub System Team</p>
                </div>
                <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
                    <p>&copy; ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
                </div>
            </div>
        `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub Admin" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to: to,
        subject: 'Account Removal Notice - FreelanceHub',
        html: html,
      });
    } catch (error) {
      console.error('Failed to send removal notice email', error);
      throw error;
    }
  }

  async sendInviteEmail(to: string, role: string, inviteLink: string) {
    if (!to) return;
    if (!this.emailQueue) {
      await this.sendInviteEmailInternal(to, role, inviteLink);
      return;
    }
    await this.emailQueue.add('invite', { to, role, inviteLink });
  }

  async sendInviteEmailInternal(to: string, role: string, inviteLink: string) {
    if (!to) return;

    console.log(`Sending invite email to ${to}`);
    const roleDescriptions = {
      SUPER_ADMIN:
        'a Super Administrator with complete control over the entire platform',
      ADMIN: 'an Administrator with full access to manage the platform',
    };

    const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(90deg, #3b82f6 0%, #a855f7 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .header h1 { color: white; margin: 0; font-size: 28px; }
                    .content { background: #ffffff; padding: 40px; border: 1px solid #e0e0e0; border-top: none; }
                    .button { display: inline-block; padding: 14px 32px; background: linear-gradient(90deg, #3b82f6 0%, #a855f7 100%); color: #ffffff !important; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
                    .info-box { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #3b82f6; }
                    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🎓 Welcome to FreelanceHub</h1>
                    </div>
                    <div class="content">
                        <h2>You've been invited!</h2>
                        <p>You have been invited to join FreelanceHub as <strong>${role}</strong>.</p>
                        
                        <div class="info-box">
                            <strong>Your Role:</strong> ${roleDescriptions[role as keyof typeof roleDescriptions] || role}
                        </div>

                        <p>Click the button below to accept your invitation and set up your account:</p>
                        
                        <div style="text-align: center;">
                            <a href="${inviteLink}" class="button">Accept Invitation</a>
                        </div>
                        
                        <p style="color: #666; font-size: 14px;">
                            <strong>Important:</strong> This link will expire in 24 hours. If you don't use it before then, you'll need to request a new invitation.
                        </p>
                        
                        <p style="color: #666; font-size: 14px;">
                            If you did not expect this invitation, please ignore this email.
                        </p>
                    </div>
                    <div class="footer">
                        <p>© 2026 FreelanceHub. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>
        `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub Admin" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to: to,
        subject: `You're invited to join FreelanceHub as ${role}`,
        html: html,
      });
    } catch (error) {
      console.error('Error in sendInviteEmailInternal:', error);
      throw error;
    }
  }

  async sendFreelanceNotification(
    to: string,
    payload: { title: string; message: string; actionUrl?: string },
  ) {
    if (!to) return;
    if (!this.emailQueue) {
      await this.sendFreelanceNotificationInternal(to, payload);
      return;
    }
    await this.emailQueue.add('freelance-notification', { to, payload });
  }

  async sendFreelanceNotificationInternal(
    to: string,
    payload: { title: string; message: string; actionUrl?: string },
  ) {
    if (!to) return;

    const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
                <div style="background: #111827; padding: 40px; text-align: center; border-radius: 16px 16px 0 0;">
                    <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: -0.025em;">FreelanceHub</h1>
                </div>
                
                <div style="padding: 40px; background: #fff; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 16px 16px;">
                    <h2 style="color: #111827; margin-top: 0; font-size: 20px; font-weight: 800;">${payload.title}</h2>
                    <p style="color: #4b5563; font-size: 16px; margin-bottom: 30px;">${payload.message}</p>
                    
                    ${
                      payload.actionUrl
                        ? `
                    <div style="text-align: center; margin: 35px 0;">
                        <a href="${payload.actionUrl}" style="background: #111827; color: white; padding: 14px 32px; text-decoration: none; border-radius: 12px; font-weight: 700; display: inline-block; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em;">View Details</a>
                    </div>
                    `
                        : ''
                    }

                    <p style="font-size: 14px; color: #9ca3af; margin-top: 40px; border-top: 1px solid #f3f4f6; pt: 20px;">
                        You received this because an important event occurred in your workspace. You can manage your notification settings in your profile.
                    </p>
                </div>
            </div>
        `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to: to,
        subject: `[Freelance] ${payload.title}`,
        html: html,
      });
    } catch (error) {
      console.error('Failed to send freelance notification email', error);
      throw error;
    }
  }

  async sendAdminNotification(subject: string, message: string) {
    if (!this.emailQueue) {
      await this.sendAdminNotificationInternal(subject, message);
      return;
    }
    await this.emailQueue.add('admin-notification', { subject, message });
  }

  async sendAdminNotificationInternal(subject: string, message: string) {
    const adminEmail =
      this.configService.get('ADMIN_EMAIL') || 'admin@freelancehub.com';
    const html = `
        <div style="font-family: sans-serif; padding: 20px;">
            <h2>System Notification: ${subject}</h2>
            <p>${message}</p>
        </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub System" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to: adminEmail,
        subject: `[System Notification] ${subject}`,
        html: html,
      });
    } catch (error) {
      console.error('Failed to send admin notification email', error);
      throw error;
    }
  }

  async sendPasswordResetEmail(
    to: string,
    userName: string,
    resetLink: string,
  ) {
    if (!to) return;

    const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(90deg, #3b82f6 0%, #a855f7 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .header h1 { color: white; margin: 0; font-size: 28px; }
                    .content { background: #ffffff; padding: 40px; border: 1px solid #e0e0e0; border-top: none; }
                    .button { display: inline-block; padding: 14px 32px; background: linear-gradient(90deg, #3b82f6 0%, #a855f7 100%); color: #ffffff !important; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
                    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>FreelanceHub</h1>
                    </div>
                    <div class="content">
                        <h2>Reset your password</h2>
                        <p>Hi ${userName},</p>
                        <p>We received a request to reset your password. Click the button below to choose a new password:</p>
                        
                        <div style="text-align: center;">
                            <a href="${resetLink}" class="button">Reset Password</a>
                        </div>
                        
                        <p style="color: #666; font-size: 14px;">
                            <strong>Important:</strong> This link will expire in 15 minutes. If you didn't request a password reset, you can safely ignore this email.
                        </p>
                    </div>
                    <div class="footer">
                        <p>© ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>
        `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to: to,
        subject: 'Reset your FreelanceHub password',
        html: html,
      });
      console.log(`Password reset email sent to ${to}`);
    } catch (error) {
      console.error('Failed to send password reset email', error);
    }
  }

  async sendOtpEmail(to: string, otp: string): Promise<boolean> {
    if (!to) return false;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 550px; margin: 0 auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 25px;">
          <h2 style="color: #4f46e5; margin: 0; font-size: 24px; font-weight: 800;">FreelanceHub Platform</h2>
          <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Security Verification Code</p>
        </div>
        <div style="background: linear-gradient(135deg, #6366f1 0%, #3b82f6 100%); padding: 24px; border-radius: 14px; text-align: center; color: white;">
          <p style="margin: 0 0 10px 0; font-size: 14px; opacity: 0.9;">Your 6-Digit Email Verification Code is:</p>
          <div style="font-size: 36px; font-weight: 900; letter-spacing: 8px; font-family: monospace; background: rgba(255, 255, 255, 0.15); padding: 12px 20px; border-radius: 10px; display: inline-block; text-shadow: 0 2px 4px rgba(0,0,0,0.2);">
            ${otp}
          </div>
          <p style="margin: 12px 0 0 0; font-size: 12px; opacity: 0.8;">This code will expire in 5 minutes.</p>
        </div>
        <p style="color: #64748b; font-size: 13px; margin-top: 25px; text-align: center;">
          If you did not request this verification code, please ignore this message.
        </p>
        <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 11px; text-align: center; margin: 0;">
          &copy; ${new Date().getFullYear()} FreelanceHub. All rights reserved.
        </p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub Verification" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to,
        subject: `${otp} is your FreelanceHub verification code`,
        html,
      });
      console.log(`[EmailService] OTP email successfully sent via Nodemailer to ${to}`);
      return true;
    } catch (error: any) {
      console.error('[EmailService] Failed to send OTP email via Nodemailer:', error.message);
      throw error;
    }
  }
}

