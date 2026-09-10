/**
 * @/types/freelance
 *
 * Shared domain types for the Eduprova Freelance Marketplace.
 * Derived from API response shapes used across freelance-api.ts,
 * GigCard, seller workspace, and client-facing pages.
 *
 * Keep these as close to the MongoDB document shapes as practical.
 * Use `any` sparingly — prefer optional fields over `any` where shape is known.
 */

// ---------------------------------------------------------------------------
// Sub-types
// ---------------------------------------------------------------------------

export interface GigPackage {
  name?: string;
  description?: string;
  price: number;
  deliveryDays: number;
  revisions?: number;
  features?: string[];
}

export interface PortfolioItem {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  images?: string[];
  image?: string;
  showcaseImages?: string[];
  link?: string;
  tags?: string[];
  skills?: string[];
  category?: string;
  createdAt?: string;
  metrics?: { label: string; value: string }[] | any;
  clientName?: string;
  completionDate?: string;
  imageUrl?: string;
  projectUrl?: string;
}

export interface PayoutMethod {
  method: 'upi' | 'bank';
  upiId?: string;
  accountNumber?: string;
  ifsc?: string;
  holderName?: string;
}

// ---------------------------------------------------------------------------
// Gig
// ---------------------------------------------------------------------------

export interface Gig {
  _id: string;
  /** Populated seller user object (or ObjectId string when not populated) */
  sellerId?: {
    _id?: string;
    id?: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
    image?: string;
    level?: string;
  } | string;
  title: string;
  description?: string;
  category?: string;
  subCategory?: string;
  tags: string[];
  images?: string[];
  videoUrl?: string;
  coverMediaType?: 'image' | 'video';
  basicPackage?: GigPackage;
  standardPackage?: GigPackage;
  premiumPackage?: GigPackage;
  pricing?: {
    basic?: GigPackage;
    standard?: GigPackage;
    premium?: GigPackage;
  };
  startingPrice?: number;
  /** Average star rating (0–5) */
  rating?: number;
  reviewCount?: number;
  /** Order success percentage shown as a trust signal */
  successScore?: number;
  /** Number of currently active orders on this gig */
  orderCount?: number;
  status?: 'draft' | 'active' | 'paused' | 'deleted';
  isPublished?: boolean;
  createdAt?: string;
  updatedAt?: string;
  faqs?: { question: string; answer: string }[];
  requirements?: string;
}

// ---------------------------------------------------------------------------
// SellerProfile
// ---------------------------------------------------------------------------

export interface SellerProfile {
  _id?: string;
  userId?: string | {
    _id?: string;
    id?: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    avatar?: string;
    email?: string;
    roles?: string[];
    [key: string]: any;
  };
  professionalTitle?: string;
  avatar?: string;
  bannerUrl?: string;
  bio?: string;
  category?: string;
  skills: string[];
  languages: string[];
  portfolio: PortfolioItem[];
  companies?: string[];
  experienceYears?: number;
  availabilityStatus?: 'available' | 'busy' | 'away';
  isVerifiedInstructor?: boolean;
  completedOrders?: number;
  totalEarnings?: number;
  pendingEscrow?: number;
  /** Payout account details */
  payoutMethod?: PayoutMethod;
  createdAt?: string;
  updatedAt?: string;
  avgRating?: number;
  description?: string;
  hourlyRate?: number | string;
  isAvailable?: boolean;
  responseTimeHours?: number;
  cancelledOrders?: number;
  level?: string | number;
  onboarding?: {
    profileComplete?: boolean;
    step?: number;
  };
}

// ---------------------------------------------------------------------------
// FreelanceProject (client-posted job)
// ---------------------------------------------------------------------------

export interface FreelanceProject {
  _id: string;
  clientId?: string | SellerSummary;
  title: string;
  description: string;
  category?: string;
  skillsRequired: string[];
  budgetMin: number;
  budgetMax: number;
  deadline?: string;
  status?: 'open' | 'in_progress' | 'completed' | 'cancelled' | 'closed' | 'awarded' | 'assigned' | 'paused';
  proposals?: string[];
  hiredProposal?: string;
  createdAt?: string;
  updatedAt?: string;
  durationDays?: number;
  budgetType?: 'fixed' | 'hourly';
  proposalCount?: number;
  coverImage?: string;
  attachments?: (string | { url?: string; name?: string; [key: string]: any })[];
  links?: string[];
  awardedFreelancerId?: string;
  isVerified?: boolean;
  vacancies?: number;
  freelancersNeeded?: number;
  noOfVacancies?: number;
  milestones?: any[];
}

// ---------------------------------------------------------------------------
// Proposal
// ---------------------------------------------------------------------------

export interface Proposal {
  _id: string;
  projectId?: string | FreelanceProject;
  freelancerId?: string;
  coverLetter?: string;
  proposedBudget?: number;
  deliveryDays?: number;
  status?: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  createdAt?: string;
  updatedAt?: string;
}

// ---------------------------------------------------------------------------
// SellerSummary
// ---------------------------------------------------------------------------

export interface SellerSummary {
  _id?: string;
  id?: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  city?: string;
  createdAt?: string;
}

