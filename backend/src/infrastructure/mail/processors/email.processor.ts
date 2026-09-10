import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { EmailService } from '../email.service.js';

@Processor('email')
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(private readonly emailService: EmailService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing email job ${job.id} of type ${job.name}`);

    try {
      switch (job.name) {
        case 'order-receipt':
          return await this.emailService.sendOrderReceiptInternal(
            job.data.to,
            job.data.order,
            job.data.user,
          );
        case 'account-removal':
          return await this.emailService.sendAccountRemovalNoticeInternal(
            job.data.to,
            job.data.userName,
          );
        case 'invite':
          return await this.emailService.sendInviteEmailInternal(
            job.data.to,
            job.data.role,
            job.data.inviteLink,
          );
        case 'meeting-invite':
          return await this.emailService.sendMeetingInviteInternal(
            job.data.to,
            job.data.meeting,
            job.data.host,
          );
        case 'freelance-notification':
          return await this.emailService.sendFreelanceNotificationInternal(
            job.data.to,
            job.data.payload,
          );
        case 'admin-notification':
          return await this.emailService.sendAdminNotificationInternal(
            job.data.subject,
            job.data.message,
          );
        default:
          this.logger.warn(`Unknown job name: ${job.name}`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to process email job ${job.id}: ${error.message}`,
      );
      throw error;
    }
  }
}
