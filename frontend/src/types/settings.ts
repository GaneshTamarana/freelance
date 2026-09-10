export interface AccountPrefs {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  username: string;
  language: string;
  timezone: string;
}

export interface ProfilePrefs {
  showEmail: boolean;
  showPhone: boolean;
  profileUrl: string;
  portfolioVisibility: string;
}

export interface FreelancerPrefs {
  availability: boolean;
  minProject: string;
  proposalLimits: string;
  autoReply: boolean;
  autoReplyMessage: string;
  vacationMode: boolean;
  searchVisibility: boolean;
  tier?: string;
}

export interface ClientPrefs {
  companyName: string;
  industry: string;
  companyWebsite: string;
  gstin: string;
  pan: string;
  billingAddress: string;
  invoiceDetails: string;
  defaultHiringPref: string;
  savedPayment: string;
}

export interface PaymentPrefs {
  bankAccount: string;
  upi: string;
  escrowFunding: string;
  payoutMethod: string;
  withdrawalMethod: string;
  withdrawalFrequency: string;
  transactionPrefs: string;
  taxFormsCompleted: boolean;
}

export interface WorkroomPrefs {
  autoAcceptDays: string;
  reminderHours: number;
  deliveryConfirmation: boolean;
  disputeChannel: string;
  /** Seller's preferred template when creating a gig/proposal */
  sellerDefaultContractType: string;
  /** Buyer's preferred template when posting a project brief */
  clientDefaultContractType: string;
  callRecordingEnabled: boolean;
}

export interface NotifPrefs {
  messages: { email: boolean; push: boolean; sms: boolean; sound: boolean };
  orders: { email: boolean; push: boolean; sms: boolean; sound: boolean };
  milestones: { email: boolean; push: boolean; sms: boolean; sound: boolean };
  payments: { email: boolean; push: boolean; sms: boolean; sound: boolean };
  calls: { email: boolean; push: boolean; sms: boolean; sound: boolean };
  marketing: { email: boolean; push: boolean; sms: boolean; sound: boolean };
}

export interface CommPrefs {
  camera: string;
  mic: string;
  speaker: string;
  ringtone: string;
  noiseCancel: boolean;
  videoQuality: string;
  defaultBackground: string;
  vadSensitivity: string;
}

export interface DeviceInfo {
  id: string;
  name: string;
  browser: string;
  status: string;
}

export interface SecurityPrefs {
  twoFactor: boolean;
  devices: DeviceInfo[];
  loginHistory: string;
  e2eeKeysBackedUp: boolean;
}

export interface PrivacyPrefs {
  showOnline: boolean;
  showEarnings?: boolean;
  showReviews?: boolean;
  showResponseTime?: boolean;
  searchIndexing?: boolean;
  blockedCount?: number;
  dataSharing?: boolean;
  visibility?: string;
}

export interface AdvancedPrefs {
  theme: string;
  region: string;
  aiGrammarSuggestions: boolean;
  aiInterviewCoachDefault: string;
  aiResumeLang: string;
  experimentalFeatures: boolean;
}

export interface BlockedUser {
  id: string;
  username: string;
  date?: string;
  name?: string;
  avatar?: string | null;
}
