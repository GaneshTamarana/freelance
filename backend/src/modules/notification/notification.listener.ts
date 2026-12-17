import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationService } from './notification.service.js';
import { NotificationGateway } from './notification.gateway.js';
import { NotificationType } from '../../database/schemas/notification.schema.js';
import { EmailService } from '../../infrastructure/mail/email.service.js';
import { UsersService } from '../users/users.service.js';
import { ConfigService } from '@nestjs/config';
import { PushNotificationService } from './push-notification.service.js';

@Injectable()
export class NotificationListener {
  private readonly logger = new Logger(NotificationListener.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly notificationGateway: NotificationGateway,
    private readonly emailService: EmailService,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    private readonly pushService: PushNotificationService,
  ) {}

  private async trySendEmail(
    recipientId: string,
    title: string,
    message: string,
    route?: string,
    isSecurityAlert: boolean = false,
  ) {
    try {
      const user = await this.usersService.findById(recipientId);
      if (user && user.email) {
        const pref = (user as any).notificationPreferences;
        let canSend = true;

        if (pref && pref.channels && pref.channels.email === false) {
          canSend = false;
        }

        if (isSecurityAlert) {
          canSend = true; // Security always defaults to email regardless of preference
        }

        if (canSend) {
          const frontendUrl =
            this.configService.get('FRONTEND_URL') || 'http://localhost:3000';
          await this.emailService.sendFreelanceNotification(user.email, {
            title,
            message,
            actionUrl: route ? `${frontendUrl}${route}` : undefined,
          });
        }
      }
    } catch (e) {
      this.logger.error(
        `Failed to send fallback email to ${recipientId}: ${e.message}`,
      );
    }
  }

  @OnEvent('proposal.received')
  async handleProposalReceived(payload: {
    recipientId: string;
    projectTitle: string;
    projectId: string;
    freelancerId: string;
  }) {
    this.logger.log(
      `Event [proposal.received] for project ${payload.projectTitle}`,
    );

    const notification = await this.notificationService.create({
      recipientId: payload.recipientId,
      title: 'New Proposal Received',
      message: `A freelancer has applied for your project: "${payload.projectTitle}"`,
      type: NotificationType.PROPOSAL_RECEIVED,
      data: { projectTitle: payload.projectTitle, projectId: payload.projectId },
    });

    this.notificationGateway.emitNotification(
      payload.recipientId,
      notification,
    );

    await this.pushService.sendToUser(payload.recipientId, {
      title: 'New Proposal Received',
      body: `A freelancer has applied for "${payload.projectTitle}"`,
      type: 'activity',
      entityId: payload.recipientId,
    });

    await this.trySendEmail(
      payload.recipientId,
      'New Proposal Received',
      `Review the new proposal for "${payload.projectTitle}" on FREELANCEHUB.`,
    );
  }

  @OnEvent('proposal.accepted')
  async handleProposalAccepted(payload: {
    freelancerId: string;
    clientId: string;
    projectTitle: string;
    orderId: string;
  }) {
    this.logger.log(
      `Event [proposal.accepted] received for order ${payload.orderId}`,
    );

    // Notify freelancer their proposal was accepted
    const notification = await this.notificationService.create({
      recipientId: payload.freelancerId,
      title: 'Congratulations! Your Proposal was Accepted',
      message: `Your bid for "${payload.projectTitle}" has been accepted. Workroom is ready!`,
      type: NotificationType.PROPOSAL_ACCEPTED,
      data: { orderId: payload.orderId },
    });

    this.notificationGateway.emitNotification(
      payload.freelancerId,
      notification,
    );

    await this.pushService.sendToUser(payload.freelancerId, {
      title: 'Proposal Accepted! 🚀',
      body: `Your bid for "${payload.projectTitle}" has been accepted. Click to start!`,
      type: 'activity',
      activityId: payload.orderId,
    });

    // Email Fallback
    await this.trySendEmail(
      payload.freelancerId,
      'Proposal Accepted!',
      `Your bid for "${payload.projectTitle}" has been accepted. Navigate to the workroom to start your project.`,
      `/dashboard/freelance/workroom/${payload.orderId}`,
    );
  }

  @OnEvent('delivery.submitted')
  async handleDeliverySubmitted(payload: {
    clientId: string;
    orderId: string;
    projectTitle: string;
  }) {
    this.logger.log(
      `Event [delivery.submitted] received for order ${payload.orderId}`,
    );

    // Workroom Pulse is now the primary channel for delivery submissions
    /*
    const notification = await this.notificationService.create({
      recipientId: payload.clientId,
      title: 'Action Required: New Delivery for Review',
      message: `The freelancer has submitted work for "${payload.projectTitle}". Review it now!`,
      type: NotificationType.DELIVERY_SUBMITTED,
      data: { orderId: payload.orderId },
    });

    this.notificationGateway.emitNotification(payload.clientId, notification);
    */

    await this.pushService.sendToUser(payload.clientId, {
      title: 'New Delivery Received',
      body: `Work for "${payload.projectTitle}" is ready for your review.`,
      type: 'activity',
      activityId: payload.orderId,
    });

    // Email Fallback
    await this.trySendEmail(
      payload.clientId,
      'New Delivery Received',
      `Your freelancer has submitted work for "${payload.projectTitle}". Please review it within 3 days for auto-acceptance.`,
      `/dashboard/freelance/workroom/${payload.orderId}`,
    );
  }

  @OnEvent('order.status_updated')
  async handleOrderStatusUpdated(payload: {
    recipientId: string;
    orderId: string;
    status: string;
    projectTitle: string;
  }) {
    this.logger.log(
      `Event [order.status_updated] to ${payload.status} for order ${payload.orderId}`,
    );

    const isMessage = payload.status === 'new_message';
    const isMessageOrRevision =
      isMessage || payload.status === 'revision_requested';

    if (!isMessageOrRevision) {
      const notification = await this.notificationService.create({
        recipientId: payload.recipientId,
        title: 'Project Status Update',
        message: `The status of "${payload.projectTitle}" has changed to **${payload.status.replace(/_/g, ' ')}**.`,
        type: NotificationType.ORDER_UPDATE,
        data: { orderId: payload.orderId, status: payload.status },
      });

      this.notificationGateway.emitNotification(
        payload.recipientId,
        notification,
      );
    }

    await this.pushService.sendToUser(payload.recipientId, {
      title: isMessage ? 'New Message' : 'Project Updated',
      body: isMessage
        ? `New message for "${payload.projectTitle}"`
        : `Order "${payload.projectTitle}" is now ${payload.status.replace(/_/g, ' ')}`,
      type: isMessage ? 'message' : 'activity',
      entityId: payload.orderId,
    });

    if (!isMessage) {
      // Email Fallback only for status updates, not for every chat message
      await this.trySendEmail(
        payload.recipientId,
        'Project Status Updated',
        `The project "${payload.projectTitle}" is now ${payload.status.replace(/_/g, ' ')}.`,
        `/dashboard/freelance/workroom/${payload.orderId}`,
      );
    }
  }

  @OnEvent('seller.level_up')
  async handleSellerLevelUp(payload: { freelancerId: string; level: string }) {
    this.logger.log(
      `Event [seller.level_up] to ${payload.level} for freelancer ${payload.freelancerId}`,
    );

    const levelDisplayName = payload.level.replace(/_/g, ' ').toUpperCase();
    const notification = await this.notificationService.create({
      recipientId: payload.freelancerId,
      title: '🚀 Seller Level Up!',
      message: `Amazing work! You've been promoted to **${levelDisplayName}**.`,
      type: NotificationType.LEVEL_UP,
    });

    this.notificationGateway.emitNotification(
      payload.freelancerId,
      notification,
    );

    await this.pushService.sendToUser(payload.freelancerId, {
      title: 'Level Up! 🚀',
      body: `Congratulations! You are now a ${levelDisplayName} seller.`,
      type: 'activity',
    });

    // Email Fallback
    await this.trySendEmail(
      payload.freelancerId,
      'You have a new Level!',
      `Congratulations! You've been promoted to ${payload.level.replace(/_/g, ' ').toUpperCase()}. Check your dashboard for new perks.`,
      `/dashboard/freelance/seller`,
    );
  }

  @OnEvent('escrow.payment_received')
  async handlePaymentReceived(payload: {
    recipientId: string;
    orderId: string;
    amount: number;
    projectTitle: string;
  }) {
    this.logger.log(
      `Event [escrow.payment_received] for order ${payload.orderId}`,
    );

    const notification = await this.notificationService.create({
      recipientId: payload.recipientId,
      title: '💰 Payment Received & Escrowed',
      message: `The client has funded your project "${payload.projectTitle}". Funds worth ₹${payload.amount} are now secured in escrow.`,
      type: NotificationType.PAYMENT_RECEIVED,
      data: { orderId: payload.orderId },
    });

    this.notificationGateway.emitNotification(
      payload.recipientId,
      notification,
    );

    await this.pushService.sendToUser(payload.recipientId, {
      title: 'Payment Secured 💰',
      body: `₹${payload.amount} has been funded for "${payload.projectTitle}".`,
      type: 'activity',
      entityId: payload.orderId,
    });
  }
}
