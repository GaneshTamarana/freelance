export class FreelancerProfileSummaryDto {
  user: {
    _id: string;
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    avatar?: string;
    bannerUrl?: string;
    professionalHeadline?: string;
    bio?: string;
    location?: string;
    roles: string[];
    freelancerVerificationStatus?: string;
  };
  sellerProfile: any;
  socialCounts: {
    followers: number;
    following: number;
  };
}

export class ClientProfileSummaryDto {
  user: {
    _id: string;
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    avatar?: string;
    bannerUrl?: string;
    professionalHeadline?: string;
    bio?: string;
    location?: string;
    roles: string[];
  };
  clientStats: any;
  socialCounts: {
    followers: number;
    following: number;
  };
}
