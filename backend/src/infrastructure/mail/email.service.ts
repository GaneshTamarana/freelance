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

  async sendOrderReceipt(to: string, order: any, user: any) {
    if (!to) return;
    if (!this.emailQueue) {
      await this.sendOrderReceiptInternal(to, order, user);
      return;
    }
    await this.emailQueue.add('order-receipt', { to, order, user });
  }

  async sendOrderReceiptInternal(to: string, order: any, user: any) {
    if (!to) {
      console.warn('Cannot send email: No recipient address provided');
      return;
    }

    const date = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    let itemsHtml = '';
    if (order.metadata?.linkedOffer && order.metadata?.offerName) {
      itemsHtml = `
            <tr>
                <td style="padding: 12px; border-bottom: 1px solid #eee;">
                    <strong>${order.metadata.offerName}</strong><br/>
                    <span style="font-size: 11px; color: #666;">Special Enrollment Bundle</span>
                </td>
                <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">${order.currency || 'INR'} ${Number(order.amount).toFixed(2)}</td>
            </tr>
        `;
    } else {
      itemsHtml = order.items
        .map(
          (item: any) => `
              <tr>
                  <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.title}</td>
                  <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">${order.currency || 'INR'} ${Number(item.price).toFixed(2)}</td>
              </tr>
          `,
        )
        .join('');
    }

    const discountHtml = order.discountAmount
      ? `
            <tr>
                <td style="padding: 12px; border-bottom: 1px solid #eee; font-weight: bold;">Discount</td>
                <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right; color: green;">-${order.currency || 'INR'} ${order.discountAmount}</td>
            </tr>
        `
      : '';

    const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
                <div style="background: linear-gradient(to right, #1E62FF, #E056FD); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                    <h1 style="color: white; margin: 0;">Payment Receipt</h1>
                    <p style="color: rgba(255,255,255,0.9); margin-top: 10px;">Thank you for your purchase!</p>
                </div>
                
                <div style="padding: 30px; background: #fff; border: 1px solid #eee; border-top: none; border-radius: 0 0 10px 10px;">
                    <p>Hi <strong>${user.firstName}</strong>,</p>
                    <p>We have successfully received your payment. Here are your order details:</p>
                    
                    <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <p style="margin: 0 0 10px 0;"><strong>Order ID:</strong> #${order._id.toString().slice(-6).toUpperCase()}</p>
                        ${order.paymentIntentId ? `<p style="margin: 0 0 10px 0;"><strong>Payment ID:</strong> ${order.paymentIntentId}</p>` : ''}
                        <p style="margin: 0;"><strong>Date:</strong> ${date}</p>
                    </div>

                    <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                        <thead>
                            <tr style="background: #f1f1f1;">
                                <th style="padding: 12px; text-align: left; border-radius: 5px 0 0 5px;">Course</th>
                                <th style="padding: 12px; text-align: right; border-radius: 0 5px 5px 0;">Price</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${itemsHtml}
                            ${discountHtml}
                            <tr>
                                <td style="padding: 15px 12px; font-weight: bold; font-size: 18px;">Total Paid</td>
                                <td style="padding: 15px 12px; text-align: right; font-weight: bold; font-size: 18px; color: #1E62FF;">
                                    ${order.currency || 'INR'} ${order.amount}
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <p>You can now access your courses in your dashboard.</p>
                    
                    <div style="text-align: center; margin-top: 30px;">
                        <a href="${this.configService.get('FRONTEND_URL')}/dashboard/courses/my-learning" style="background: #1E62FF; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Start Learning</a>
                    </div>
                </div>

                <div style="text-align: center; margin-top: 20px; color: #888; font-size: 12px;">
                    <p>&copy; ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
                </div>
            </div>
        `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to: to,
        subject: `Payment Receipt - Order #${order._id.toString().slice(-6).toUpperCase()}`,
        html: html,
      });
      console.log(`Receipt sent to ${to}`);
    } catch (error) {
      console.error('Failed to send receipt email', error);
      throw error; // Rethrow for BullMQ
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
      TEACHER: 'a Teacher who can create and manage courses',
      MONITOR: 'a Monitor who can view courses and student progress',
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

  async sendMeetingInvite(
    to: string,
    meeting: {
      startTime: string | number | Date;
      endTime: string | number | Date;
      title: string;
      description?: string;
      meetingLink: string;
    },
    host: { firstName?: string; name?: string },
  ) {
    if (!to) return;
    if (!this.emailQueue) {
      await this.sendMeetingInviteInternal(to, meeting, host);
      return;
    }
    await this.emailQueue.add('meeting-invite', { to, meeting, host });
  }

  async sendMeetingInviteInternal(to: string, meeting: any, host: any) {
    if (!to) return;

    const dateStr = new Date(meeting.startTime).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const startTimeStr = new Date(meeting.startTime).toLocaleTimeString(
      'en-US',
      {
        hour: '2-digit',
        minute: '2-digit',
      },
    );
    const endTimeStr = new Date(meeting.endTime).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
                <div style="background: linear-gradient(to right, #6366f1, #a855f7); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                    <h1 style="color: white; margin: 0;">Meeting Invitation</h1>
                    <p style="color: rgba(255,255,255,0.9); margin-top: 10px;">${host.firstName || host.name} has invited you to a meeting</p>
                </div>
                
                <div style="padding: 30px; background: #fff; border: 1px solid #eee; border-top: none; border-radius: 0 0 10px 10px;">
                    <h2 style="color: #4f46e5; margin-top: 0;">${meeting.title}</h2>
                    <p style="color: #666;">${meeting.description || 'No description provided.'}</p>
                    
                    <div style="background: #f9fafb; padding: 20px; border-radius: 12px; margin: 25px 0; border: 1px solid #f3f4f6;">
                        <table style="width: 100%;">
                            <tr>
                                <td style="padding: 5px 0; color: #6b7280; width: 100px;"><strong>Date</strong></td>
                                <td style="padding: 5px 0;">${dateStr}</td>
                            </tr>
                            <tr>
                                <td style="padding: 5px 0; color: #6b7280;"><strong>Time</strong></td>
                                <td style="padding: 5px 0;">${startTimeStr} - ${endTimeStr}</td>
                            </tr>
                        </table>
                    </div>

                    <div style="text-align: center; margin-top: 35px;">
                        <a href="${meeting.meetingLink}" style="background: #4f46e5; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.2);">Join Meeting</a>
                    </div>
                    
                    <p style="text-align: center; margin-top: 20px; font-size: 13px; color: #9ca3af;">
                        You can also join via the meeting link: <br/>
                        <a href="${meeting.meetingLink}" style="color: #4f46e5;">${meeting.meetingLink}</a>
                    </p>
                </div>

                <div style="text-align: center; margin-top: 20px; color: #9ca3af; font-size: 12px;">
                    <p>© ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
                </div>
            </div>
        `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub Meetings" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to: to,
        subject: `Meeting Invitation: ${meeting.title}`,
        html: html,
      });
      console.log(`Meeting invite email sent to ${to}`);
    } catch (error) {
      console.error('Failed to send meeting invitation email', error);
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


  async sendRecruiterApplicationConfirmation(
    to: string,
    fullName: string,
    company: string,
  ) {
    if (!to) return;
    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
        <div style="background: linear-gradient(to right, #1E62FF, #E056FD); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Recruiter Application Received</h1>
        </div>
        <div style="padding: 30px; background: #fff; border: 1px solid #eee; border-radius: 0 0 12px 12px;">
          <p>Hello <strong>${fullName}</strong>,</p>
          <p>Thank you for applying for recruiter verification for <strong>${company}</strong> on FreelanceHub.</p>
          <div style="background: #F8F9FF; border-left: 4px solid #1E62FF; padding: 15px; margin: 20px 0; border-radius: 6px;">
            <p style="margin: 0; font-size: 14px; color: #555;">
              <strong>Application Status:</strong> Under Review<br/>
              <strong>Expected Review Time:</strong> Within 24 hours
            </p>
          </div>
          <p>Our team, assisted by automated credibility screening, is currently reviewing your credentials. You will receive an email as soon as a decision is made.</p>
          <p>If you have any questions, feel free to reply to this email or contact support at <a href="mailto:support@freelancehub.com" style="color: #1E62FF; text-decoration: none;">support@freelancehub.com</a>.</p>
          <p style="margin-top: 30px; font-size: 14px; color: #888;">Best regards,<br>The FreelanceHub Team</p>
        </div>
        <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
          <p>&copy; ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
        </div>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to,
        subject: "We've received your recruiter application — FreelanceHub",
        html,
      });
      console.log(`Recruiter confirmation email sent to ${to}`);
    } catch (error) {
      console.error('Failed to send recruiter confirmation email', error);
    }
  }

  async sendRecruiterApplicationApproved(to: string) {
    if (!to) return;
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
        <div style="background: linear-gradient(to right, #22C55E, #10B981); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">🎉 Recruiter Access Approved!</h1>
        </div>
        <div style="padding: 30px; background: #fff; border: 1px solid #eee; border-radius: 0 0 12px 12px;">
          <p>Hello,</p>
          <p>Congratulations! Your recruiter application has been approved. You are now a verified recruiter on FreelanceHub.</p>
          <p>You now have full access to job posting, applicant tracking, and our recruiter dashboard tools.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${frontendUrl}/dashboard/jobs" style="background: #22C55E; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Post Your First Job</a>
          </div>
          <p>Please review our <a href="${frontendUrl}/recruiter-guidelines" style="color: #22C55E; text-decoration: none;">Recruiter Code of Conduct and Job Posting Guidelines</a> to ensure a professional and safe environment for candidates.</p>
          <p style="margin-top: 30px; font-size: 14px; color: #888;">Best regards,<br>The FreelanceHub Team</p>
        </div>
        <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
          <p>&copy; ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
        </div>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to,
        subject: "🎉 You're now a verified recruiter on FreelanceHub",
        html,
      });
      console.log(`Recruiter approved email sent to ${to}`);
    } catch (error) {
      console.error('Failed to send recruiter approved email', error);
    }
  }

  async sendRecruiterApplicationRejected(
    to: string,
    reason: string,
    reapplyDate?: string,
  ) {
    if (!to) return;
    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
        <div style="background: linear-gradient(to right, #EF4444, #F87171); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Recruiter Application Update</h1>
        </div>
        <div style="padding: 30px; background: #fff; border: 1px solid #eee; border-radius: 0 0 12px 12px;">
          <p>Hello,</p>
          <p>Thank you for your interest in posting jobs on FreelanceHub. We have completed the review of your recruiter verification application.</p>
          <p>Regrettably, your application was not approved at this time due to the following reason(s):</p>
          <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 15px; margin: 20px 0; border-radius: 6px; color: #991B1B;">
            <p style="margin: 0; font-size: 14px; font-weight: 500;">
              ${reason || 'The provided company information or verification documents did not meet our credibility criteria.'}
            </p>
          </div>
          ${
            reapplyDate
              ? `<p>You will be eligible to reapply for recruiter verification after <strong>${reapplyDate}</strong>.</p>`
              : ''
          }
          <p>If you believe this was an error, or if you can provide additional documentation, please contact our support team at <a href="mailto:support@freelancehub.com" style="color: #EF4444; text-decoration: none;">support@freelancehub.com</a>.</p>
          <p style="margin-top: 30px; font-size: 14px; color: #888;">Best regards,<br>The FreelanceHub Team</p>
        </div>
        <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
          <p>&copy; ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
        </div>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to,
        subject: 'Update on your recruiter application — FreelanceHub',
        html,
      });
      console.log(`Recruiter rejection email sent to ${to}`);
    } catch (error) {
      console.error('Failed to send recruiter rejection email', error);
    }
  }

  async sendApplicationStatusEmail(
    to: string,
    candidateName: string,
    jobTitle: string,
    company: string,
    newStatus: string,
    previousStatus: string,
  ) {
    if (!to) return;

    const statusLabels: Record<string, string> = {
      shortlisted: 'Shortlisted ✓',
      rejected: 'Not Selected',
      interview: 'Interview Scheduled',
      offer: 'Offer Extended',
      hired: 'Hired',
    };

    const statusColors: Record<string, string> = {
      shortlisted: '#22C55E',
      rejected: '#EF4444',
      interview: '#8B5CF6',
      offer: '#F59E0B',
      hired: '#22C55E',
    };

    const statusLabel = statusLabels[newStatus] || newStatus;
    const statusColor = statusColors[newStatus] || '#6366F1';

    const statusMessages: Record<string, string> = {
      shortlisted: `Congratulations! Your application has been <strong>shortlisted</strong> for the next round. The hiring team was impressed with your profile and would like to move forward with your candidacy.`,
      rejected: `Thank you for your interest in this position. After careful consideration, we regret to inform you that your application was <strong>not selected</strong> for further consideration at this time. We encourage you to apply for other opportunities that match your skills.`,
      interview: `Great news! You've been invited to an <strong>interview</strong> for this position. The hiring team would like to speak with you further about your experience and fit for the role.`,
      offer: `Excellent news! You've received an <strong>offer</strong> for this position. The hiring team was impressed with your qualifications and would like to welcome you to the team.`,
      hired: `Congratulations! You have been <strong>hired</strong> for this position. Welcome to the team!`,
    };

    const message = statusMessages[newStatus] || `Your application status has been updated to <strong>${statusLabel}</strong>.`;

    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
        <div style="background: linear-gradient(to right, ${statusColor}, ${statusColor}CC); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Application Status Update</h1>
        </div>
        <div style="padding: 30px; background: #fff; border: 1px solid #eee; border-top: none; border-radius: 0 0 12px 12px;">
          <p>Hello <strong>${candidateName}</strong>,</p>
          <p>We have an update on your application for <strong>${jobTitle}</strong> at <strong>${company}</strong>.</p>
          
          <div style="background: #F8F9FF; border-left: 4px solid ${statusColor}; padding: 20px; margin: 20px 0; border-radius: 6px;">
            <p style="margin: 0 0 10px 0; color: #555;"><strong>New Status:</strong></p>
            <p style="margin: 0; font-size: 20px; font-weight: bold; color: ${statusColor};">${statusLabel}</p>
          </div>

          <p>${message}</p>

          ${newStatus === 'shortlisted' || newStatus === 'interview' ? `
            <p>You can expect to hear from the hiring team soon regarding next steps. Please check your email and dashboard for further communication.</p>
          ` : ''}

          <div style="text-align: center; margin: 30px 0;">
            <a href="${this.configService.get('FRONTEND_URL') || 'http://localhost:3000'}/dashboard/jobs?tab=applied" style="background: #1E62FF; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">View Application</a>
          </div>

          <p style="margin-top: 30px; font-size: 14px; color: #888;">Best regards,<br>The FreelanceHub Team</p>
        </div>
        <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
          <p>&copy; ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
        </div>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub Jobs" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to,
        subject: `Application Update: ${statusLabel} - ${jobTitle} at ${company}`,
        html,
      });
      console.log(`Application status email sent to ${to} (${statusLabel})`);
    } catch (error) {
      console.error('Failed to send application status email', error);
    }
  }

  async sendAutoApplySummary(to: string, userName: string, applied: any[]) {
    if (!to) return;

    const jobsHtml = applied
      .map(
        (job) => `
          <div style="padding: 15px; border: 1px solid #eee; border-radius: 8px; margin-bottom: 12px; background: #fafafa;">
            <strong style="font-size: 16px; color: #111827;">${job.title}</strong><br/>
            <span style="color: #4b5563; font-size: 14px;">${job.company} &middot; ${job.location} &middot; ${job.workMode}</span><br/>
            <span style="display: inline-block; margin-top: 6px; padding: 2px 8px; font-size: 11px; background: #e0f2fe; color: #0369a1; border-radius: 4px; font-weight: bold;">Match Score: ${job.matchScore}%</span>
          </div>
        `,
      )
      .join('');

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
        <div style="background: linear-gradient(to right, #3B82F6, #8B5CF6); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Auto-Apply Summary</h1>
          <p style="color: rgba(255,255,255,0.9); margin-top: 10px;">We successfully applied to some jobs for you!</p>
        </div>
        
        <div style="padding: 30px; background: #fff; border: 1px solid #eee; border-top: none; border-radius: 0 0 10px 10px;">
          <p>Hello <strong>${userName}</strong>,</p>
          <p>Here is a summary of the jobs we applied to on your behalf:</p>
          
          <div style="margin: 20px 0;">
            ${jobsHtml}
          </div>
          
          <p>You can check the status of your applications on your dashboard.</p>
        </div>
        
        <div style="text-align: center; margin-top: 20px; color: #9ca3af; font-size: 12px;">
          <p>&copy; ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
        </div>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub Jobs" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to,
        subject: `Auto-Apply Summary - Applied to ${applied.length} Jobs`,
        html,
      });
      console.log(`Auto-apply summary sent to ${to}`);
    } catch (error) {
      console.error('Failed to send auto-apply summary email', error);
    }
  }

  async sendVerificationRejectedEmail(
    to: string,
    userName: string,
    verificationType: string,
    reason: string,
  ) {
    if (!to) return;
    
    // Convert to Title Case for better readability
    const formattedType = verificationType.charAt(0).toUpperCase() + verificationType.slice(1).toLowerCase();
    
    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
        <div style="background: linear-gradient(to right, #EF4444, #F87171); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Verification Request Update</h1>
        </div>
        <div style="padding: 30px; background: #fff; border: 1px solid #eee; border-radius: 0 0 12px 12px;">
          <p>Hello <strong>${userName}</strong>,</p>
          <p>Thank you for submitting your <strong>${formattedType}</strong> verification request on FreelanceHub.</p>
          <p>After careful review of your application and submitted documents, we regret to inform you that your verification request has been <strong>rejected</strong>.</p>
          
          <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 15px; margin: 20px 0; border-radius: 6px; color: #991B1B;">
            <p style="margin: 0; font-size: 14px; font-weight: 500;">
              <strong>Reason:</strong> ${reason}
            </p>
          </div>
          
          <p>Please review the requirements for your specific role and ensure all information is accurate and up to date. You are welcome to submit updated documents once the required changes have been made.</p>
          <p>If you believe this was an error or need further assistance, please contact our support team at <a href="mailto:support@freelancehub.com" style="color: #EF4444; text-decoration: none;">support@freelancehub.com</a>.</p>
          
          <p style="margin-top: 30px; font-size: 14px; color: #888;">Best regards,<br>The FreelanceHub Verification Team</p>
        </div>
        <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
          <p>Rejected on: ${new Date().toLocaleDateString()}</p>
          <p>&copy; ${new Date().getFullYear()} FreelanceHub. All rights reserved.</p>
        </div>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"FreelanceHub Notifications" <${this.configService.get('MAIL_USER') || 'noreply@freelancehub.com'}>`,
        to,
        subject: `Update on your ${formattedType} Verification Request`,
        html,
      });
      console.log(`Verification rejection email sent to ${to}`);
    } catch (error) {
      console.error('Failed to send verification rejection email', error);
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

