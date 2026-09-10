import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ClientProfilesService } from './client-profiles.service.js';

@Injectable()
export class ClientProfilesListener {
  private readonly logger = new Logger(ClientProfilesListener.name);

  constructor(private readonly service: ClientProfilesService) {}

  @OnEvent('client.onboarding.completed')
  async handleClientOnboardingCompleted(payload: {
    userId: string;
    companyName: string;
    industry?: string;
    companyWebsite?: string;
    aboutCompany?: string;
    companyLogo?: string;
  }) {
    this.logger.log(`Received client.onboarding.completed event for user ${payload.userId}`);
    await this.service
      .completeClientOnboarding(payload.userId, payload)
      .catch((err) => {
        this.logger.error(
          `Failed to sync client profile onboarding on event: ${err.message}`,
        );
      });
  }
}
