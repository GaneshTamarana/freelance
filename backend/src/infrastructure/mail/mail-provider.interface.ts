export interface MailOptions {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  from?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: any[];
}

export interface IMailProvider {
  sendMail(options: MailOptions): Promise<any>;
  verify(): Promise<boolean>;
  getName(): string;
}
