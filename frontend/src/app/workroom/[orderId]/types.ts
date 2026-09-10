export type MilestoneStatus = 'pending' | 'in-progress' | 'delivered' | 'revision' | 'completed' | 'released' | 'cancelled';

export type ServiceType = 'deliverable' | 'session';

export interface SessionDetails {
    proposedTimes?: string[];       // ISO strings proposed by seller
    scheduledAt?: string;           // ISO string confirmed by client
    durationMinutes?: number;
    meetingLink?: string;           // Jitsi/Whereby link
    joinedAt?: string;
    endedAt?: string;
}

export interface Milestone {
    id: string;
    title: string;
    description: string;
    status: MilestoneStatus;
    dueDate: string;
    amount: string | number;
}

export interface Message {
    id: string;
    senderId: string;
    senderName: string;
    role: 'client' | 'freelancer' | 'system';
    text: string;
    timestamp: string;
    attachments?: Attachment[];
    milestoneId?: string;
}

export interface Attachment {
    id: string;
    name: string;
    size: string;
    type: string;
    url: string;
}

export interface OrderDetails {
    orderId: string;
    projectTitle: string;
    projectDescription?: string;
    clientName: string;
    clientAvatar: string;
    clientBio?: string;
    clientCreatedAt?: string;
    freelancerName: string;
    freelancerAvatar: string;
    budget: string;
    deadline: string;
    status: 'pending_seller_acceptance' | 'awaiting_payment' | 'declined' | 'active' | 'completed' | 'cancelled' | 'disputed' | any;
    milestones: Milestone[];
    revisionsUsed?: number;
    revisionsAllowed?: number;
    requirementsText?: string;
    requirementsSubmitted?: boolean;
    deliveryUrl?: string;
    deliveryFiles?: { name: string; url: string; size: string; type: string }[];
    deliveryNote?: string;
    deliveredAt?: string;
    counterpartId?: string;
    packageType?: 'basic' | 'standard' | 'premium';
    serviceType?: ServiceType;
    sessionDetails?: SessionDetails;
    contractId?: any;
    dispute?: {
        _id?: string;
        raisedByRole: 'client' | 'freelancer';
        status: string;
        reason: string;
    };
}

export interface ActivityLog {
    id: string;
    type: 'system' | 'message' | 'delivery' | 'milestone' | 'revision';
    text: string;
    timestamp: string;
    createdAt?: string;
    user?: string;
    milestoneId?: string;
}
