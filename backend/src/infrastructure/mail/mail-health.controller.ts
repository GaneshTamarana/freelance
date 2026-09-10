import { Controller, Get } from '@nestjs/common';
import { EmailService } from './email.service.js';

@Controller('health/mail')
export class MailHealthController {
  constructor(private readonly emailService: EmailService) {}

  @Get()
  async check() {
    return this.emailService.getStatus();
  }
}
