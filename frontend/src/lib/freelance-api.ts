import apiClient from './api-client';
import { Gig, SellerProfile, FreelanceProject, Proposal } from '@/types/freelance';

export const freelanceApi = {
    // User Profile
    getUserProfile: async () => {
        const response = await apiClient.get<any>('/users/profile');
        return response.data;
    },
    updateUserProfile: async (data: {
        firstName?: string; lastName?: string;
        professionalHeadline?: string; bio?: string;
        location?: string; website?: string; bannerUrl?: string;
        avatar?: string; languages?: string[]; skills?: string[];
        phone?: string;
        timezone?: string;
        dob?: string;
        gender?: string;
        email?: string;
        employerData?: {
            companyName?: string;
            companyWebsite?: string;
            industry?: string;
            aboutCompany?: string;
        };
        privacySettings?: any;
    }) => {
        const response = await apiClient.patch<any>('/users/profile', data);
        return response.data;
    },
    register: async (data: {
        email: string;
        password: string;
        firstName: string;
        lastName?: string;
        phoneNumber?: string;
        role?: 'CLIENT' | 'FREELANCER';
    }) => {
        const response = await apiClient.post<any>('/auth/register', data);
        return response.data?.data || response.data;
    },
    checkEmail: async (email: string): Promise<{ exists: boolean; message?: string }> => {
        const response = await apiClient.post<any>('/users/check-email', { email });
        return response.data?.data || response.data;
    },
    checkPhone: async (phone: string): Promise<{ exists: boolean; message?: string }> => {
        const response = await apiClient.post<any>('/users/check-phone', { phone });
        return response.data?.data || response.data;
    },
    sendEmailOtp: async (email: string): Promise<{ success: boolean; isSandbox: boolean; message: string }> => {
        const response = await apiClient.post<any>('/users/me/send-email-otp', { email });
        return response.data?.data || response.data;
    },
    verifyEmailOtp: async (email: string, otp: string): Promise<{ success: boolean }> => {
        const response = await apiClient.post<any>('/users/me/verify-email-otp', { email, otp });
        return response.data?.data || response.data;
    },
    sendPhoneOtp: async (phone: string): Promise<{ success: boolean; isSandbox: boolean; message: string }> => {
        const response = await apiClient.post<any>('/users/me/send-phone-otp', { phone });
        return response.data?.data || response.data;
    },
    verifyPhoneOtp: async (phone: string, otp: string): Promise<{ success: boolean }> => {
        const response = await apiClient.post<{ success: boolean }>('/users/me/verify-phone-otp', { phone, otp });
        return response.data;
    },
    sendAccountRemovalOtp: async (): Promise<{ success: boolean; maskedPhone?: string; devOtp?: string; message: string }> => {
        const response = await apiClient.post<any>('/users/me/send-removal-otp');
        return response.data;
    },
    verifyAccountRemovalOtp: async (otp: string): Promise<{ success: boolean }> => {
        const response = await apiClient.post<any>('/users/me/verify-removal-otp', { otp });
        return response.data;
    },
    completeClientOnboarding: async (data: {
        companyName: string;
        industry?: string;
        companyWebsite?: string;
        aboutCompany?: string;
        companyLogo?: string;
    }): Promise<any> => {
        const response = await apiClient.patch('/users/me/client-onboarding', data);
        return response.data;
    },
    getMyRoles: async (): Promise<string[]> => {
        const response = await apiClient.get<string[]>('/users/me/roles');
        return Array.isArray(response.data) ? response.data : [];
    },

    // Gigs
    getGigs: async (params: any = {}) => {
        const response = await apiClient.get<{ gigs: Gig[], total: number, page: number, limit: number }>('/freelance/gigs', { params });
        return response.data;
    },
    getGig: async (id: string) => {
        const response = await apiClient.get<Gig>(`/freelance/gigs/${id}`);
        return response.data;
    },
    createGig: async (data: any) => {
        const response = await apiClient.post<Gig>('/freelance/gigs', data);
        return response.data;
    },
    updateGig: async (id: string, data: any) => {
        const response = await apiClient.patch<Gig>(`/freelance/gigs/${id}`, data);
        return response.data;
    },
    deleteGig: async (id: string) => {
        const response = await apiClient.delete<any>(`/freelance/gigs/${id}`);
        return response.data;
    },
    publishGig: async (id: string) => {
        const response = await apiClient.patch<Gig>(`/freelance/gigs/${id}/publish`);
        return response.data;
    },
    getMyGigs: async () => {
        const response = await apiClient.get<any>('/freelance/gigs/me');
        return Array.isArray(response.data) ? response.data : (response.data?.gigs || []);
    },
    getSavedGigs: async () => {
        const response = await apiClient.get<Gig[]>('/freelance/gigs/me/saved');
        return response.data;
    },
    saveGig: async (gigId: string) => {
        const response = await apiClient.post<{ saved: boolean }>(`/freelance/gigs/${gigId}/save`);
        return response.data;
    },
    unsaveGig: async (gigId: string) => {
        const response = await apiClient.delete<{ saved: boolean }>(`/freelance/gigs/${gigId}/save`);
        return response.data;
    },

    // Seller Profiles
    getSellerProfile: async (userId: string) => {
        try {
            const response = await apiClient.get<SellerProfile>(`/freelance/sellers/${userId}/profile`);
            return response.data;
        } catch {
            return null as any;
        }
    },
    getMyProfile: async () => {
        const response = await apiClient.get<SellerProfile>('/freelance/sellers/me/profile');
        return response.data;
    },
    updateMyProfile: async (data: any) => {
        const response = await apiClient.patch<SellerProfile>('/freelance/sellers/me/profile', data);
        return response.data;
    },
    deleteMySellerProfile: async () => {
        const response = await apiClient.delete<any>('/freelance/sellers/me/profile');
        return response.data;
    },
    requestSellerProfileDeletion: async (reason?: string) => {
        const response = await apiClient.post<{ success: boolean; message: string; activeOrders?: number }>('/freelance/sellers/me/request-deletion', { reason });
        return response.data;
    },
    getMyClientProfile: async () => {
        const response = await apiClient.get<any>('/freelance/clients/me/profile');
        return response.data;
    },
    updateMyClientProfile: async (data: any) => {
        const response = await apiClient.patch<any>('/freelance/clients/me/profile', data);
        return response.data;
    },
    addPortfolioItem: async (data: any) => {
        const response = await apiClient.post<SellerProfile>('/freelance/sellers/me/portfolio', data);
        return response.data;
    },
    removePortfolioItem: async (id: string) => {
        const response = await apiClient.delete<SellerProfile>(`/freelance/sellers/me/portfolio/${id}`);
        return response.data;
    },
    updatePortfolioItem: async (id: string, data: any) => {
        const response = await apiClient.patch<SellerProfile>(`/freelance/sellers/me/portfolio/${id}`, data);
        return response.data;
    },
    getOnboardingStatus: async () => {
        const response = await apiClient.get<any>('/freelance/sellers/me/onboarding');
        return response.data;
    },
    getClientOnboardingStatus: async () => {
        const response = await apiClient.get<any>('/freelance/clients/me/onboarding');
        return response.data;
    },
    savePayoutMethod: async (data: { method: 'upi' | 'bank'; upiId?: string; accountNumber?: string; ifsc?: string; holderName?: string }) => {
        const response = await apiClient.patch<any>('/freelance/sellers/me/payout-method', data);
        return response.data;
    },
    removePayoutMethod: async () => {
        const response = await apiClient.delete<{ message: string }>('/freelance/sellers/me/payout-method');
        return response.data;
    },
    deleteMyProfile: async () => {
        const response = await apiClient.delete<any>('/freelance/sellers/me/profile');
        return response.data;
    },
    getRecommendedTalent: async () => {
        const response = await apiClient.get<SellerProfile[]>('/freelance/sellers/recommended/top');
        return response.data;
    },
    getTopRatedTalent: async () => {
        const response = await apiClient.get<SellerProfile[]>('/freelance/sellers/top-rated');
        return response.data;
    },
    getSavedSellerIds: async () => {
        const response = await apiClient.get<string[]>('/freelance/sellers/me/saved/ids');
        return response.data;
    },
    getSavedSellers: async () => {
        const response = await apiClient.get<any[]>('/freelance/sellers/me/saved');
        return response.data;
    },
    saveSeller: async (sellerId: string) => {
        const response = await apiClient.post<{ saved: boolean }>(`/freelance/sellers/${sellerId}/save`);
        return response.data;
    },
    unsaveSeller: async (sellerId: string) => {
        const response = await apiClient.delete<{ saved: boolean }>(`/freelance/sellers/${sellerId}/save`);
        return response.data;
    },

    // Projects
    getProjects: async (params: any = {}) => {
        const response = await apiClient.get<{ projects: FreelanceProject[], total: number, page: number, limit: number }>('/freelance/projects', { params });
        return response.data;
    },
    getProject: async (id: string) => {
        const response = await apiClient.get<FreelanceProject>(`/freelance/projects/${id}`);
        return response.data;
    },
    createProject: async (data: any) => {
        const response = await apiClient.post<FreelanceProject>('/freelance/projects', data);
        return response.data;
    },
    getMyProjects: async () => {
        const response = await apiClient.get<FreelanceProject[]>('/freelance/projects/me');
        return response.data;
    },
    updateProject: async (id: string, data: any) => {
        const response = await apiClient.patch<FreelanceProject>(`/freelance/projects/${id}`, data);
        return response.data;
    },
    deleteProject: async (id: string) => {
        const response = await apiClient.delete<any>(`/freelance/projects/${id}`);
        return response.data;
    },
    closeProject: async (id: string) => {
        const response = await apiClient.patch<any>(`/freelance/projects/${id}/close`);
        return response.data;
    },
    getClientStats: async (clientId: string) => {
        try {
            const response = await apiClient.get<any>(`/freelance/projects/clients/${clientId}/stats`);
            return response.data;
        } catch {
            return { totalProjects: 0, totalSpent: 0 };
        }
    },
    getClientProfile: async (clientId: string) => {
        try {
            const response = await apiClient.get<any>(`/freelance/clients/${clientId}/profile`);
            return response.data;
        } catch {
            return null;
        }
    },
    getMarketplaceAggregations: async () => {
        const response = await apiClient.get<{ categories: { name: string, count: number }[], skills: { name: string, count: number }[] }>('/freelance/projects/stats/marketplace-aggregations');
        return response.data;
    },
    getRecommendedClients: async () => {
        const response = await apiClient.get<any[]>('/freelance/projects/recommended-clients');
        return response.data;
    },
    getSavedProjectIds: async () => {
        const response = await apiClient.get<string[]>('/freelance/projects/me/saved/ids');
        return response.data;
    },
    getSavedProjects: async () => {
        const response = await apiClient.get<any[]>('/freelance/projects/me/saved');
        return response.data;
    },
    saveProject: async (projectId: string) => {
        const response = await apiClient.post<{ saved: boolean }>(`/freelance/projects/${projectId}/save`);
        return response.data;
    },
    unsaveProject: async (projectId: string) => {
        const response = await apiClient.delete<{ saved: boolean }>(`/freelance/projects/${projectId}/save`);
        return response.data;
    },

    // Proposals
    submitProposal: async (projectId: string, data: any) => {
        const response = await apiClient.post<Proposal>('/freelance/proposals', { ...data, projectId });
        return response.data;
    },
    getProjectProposals: async (projectId: string) => {
        const response = await apiClient.get<Proposal[]>(`/freelance/proposals/projects/${projectId}`);
        return response.data;
    },
    getProposal: async (id: string) => {
        const response = await apiClient.get<Proposal>(`/freelance/proposals/${id}`);
        return response.data;
    },
    getMyProposals: async () => {
        const response = await apiClient.get<Proposal[]>('/freelance/proposals/me');
        return response.data;
    },
    acceptProposal: async (id: string, paymentInfo?: { rzpOrderId?: string; rzpPaymentId?: string }) => {
        const response = await apiClient.patch<any>(`/freelance/proposals/${id}/accept`, paymentInfo || {});
        return response.data;
    },
    withdrawProposal: async (id: string) => {
        const response = await apiClient.patch(`/freelance/proposals/${id}/withdraw`);
        return response.data;
    },
    updateProposal: async (id: string, data: any) => {
        const response = await apiClient.patch(`/freelance/proposals/${id}`, data);
        return response.data;
    },

    // Contracts
    getMyContracts: async (role: 'client' | 'freelancer', status?: string, page = 1, limit = 20) => {
        const response = await apiClient.get<any>('/freelance/contracts', { params: { role, status, page, limit } });
        return response.data;
    },
    getContract: async (id: string) => {
        const response = await apiClient.get<any>(`/freelance/contracts/${id}`);
        return response.data;
    },
    getContractLedger: async (id: string) => {
        const response = await apiClient.get<any[]>(`/freelance/contracts/${id}/ledger`);
        return response.data;
    },
    getContractActivity: async (id: string) => {
        const response = await apiClient.get<any[]>(`/freelance/contracts/${id}/activity`);
        return response.data;
    },
    proposeContractAmendment: async (id: string, data: { description: string; priceDelta?: number; deadlineDaysDelta?: number }) => {
        const response = await apiClient.post<any>(`/freelance/contracts/${id}/amendments`, data);
        return response.data;
    },

    // Orders & Workroom
    getClientOrders: async (page = 1, limit = 20) => {
        const response = await apiClient.get<{ data: any[]; total: number; page: number; limit: number; totalPages: number }>('/freelance/orders/me', { params: { role: 'client', page, limit } });
        return response.data;
    },
    createOrderFromGig: async (data: { gigId: string; selectedPackage: string; requirements: string }) => {
        const response = await apiClient.post('/freelance/orders/from-gig', data);
        return response.data;
    },
    /** Phase 1: Client requests the Gig */
    requestOrder: async (data: { gigId: string; packageType: string; requirements: string; clientDeadline: string; projectTitle: string }) => {
        const response = await apiClient.post('/freelance/orders/request', data);
        return response.data;
    },
    /** Phase 3: Seller Accepts/Declines the Order */
    acceptOrder: async (orderId: string) => {
        const response = await apiClient.patch(`/freelance/orders/${orderId}/accept`);
        return response.data;
    },
    declineOrder: async (orderId: string) => {
        const response = await apiClient.patch(`/freelance/orders/${orderId}/decline`);
        return response.data;
    },
    // New Payment Flows
    initializeGigPayment: async (data: { gigId: string; packageKey: string; requirements: string; orderTitle?: string }) => {
        const response = await apiClient.post('/freelance/payments/checkout/gigs', data);
        return response.data;
    },
    /** Phase 4: Fund Escrow for an accepted order */
    async initializeOrderPayment(orderId: string): Promise<any> {
        return (await apiClient.post(`/freelance/payments/checkout/orders/${orderId}`)).data;
    },

    async cancelOrderRequest(orderId: string): Promise<any> {
        return (await apiClient.patch(`/freelance/orders/${orderId}/cancel-request`)).data;
    },
    initializeProposalPayment: async (data: { proposalId: string }) => {
        const response = await apiClient.post('/freelance/payments/checkout/proposals', data);
        return response.data;
    },
    verifyFreelancePayment: async (data: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
        orderId: string;
    }) => {
        const response = await apiClient.post('/freelance/payments/verify', data);
        return response.data;
    },
    getSellerOrders: async (page = 1, limit = 20) => {
        const response = await apiClient.get<{ data: any[]; total: number; page: number; limit: number; totalPages: number }>('/freelance/orders/me', { params: { role: 'seller', page, limit } });
        return response.data;
    },
    getSellerAnalytics: async () => {
        const response = await apiClient.get<any>('/freelance/orders/me/analytics');
        return response.data;
    },
    getGigAnalytics: async (gigId: string) => {
        const response = await apiClient.get<any>(`/freelance/orders/gigs/${gigId}/analytics`);
        return response.data;
    },
    getOrderDetails: async (orderId: string) => {
        const response = await apiClient.get<any>(`/freelance/orders/${orderId}`);
        return response.data;
    },
    updateMilestone: async (orderId: string, data: any) => {
        const response = await apiClient.patch(`/freelance/orders/${orderId}/milestones`, data);
        return response.data;
    },
    submitDelivery: async (orderId: string, data: any) => {
        const response = await apiClient.post(`/freelance/orders/${orderId}/deliver`, data);
        return response.data;
    },
    requestRevision: async (orderId: string, data: any) => {
        const response = await apiClient.post(`/freelance/orders/${orderId}/revision`, data);
        return response.data;
    },
    completeOrder: async (orderId: string) => {
        const response = await apiClient.patch(`/freelance/orders/${orderId}/complete`);
        return response.data;
    },
    releaseMilestone: async (orderId: string, milestoneId: string) => {
        const response = await apiClient.post(`/freelance/orders/${orderId}/milestones/${milestoneId}/release`);
        return response.data;
    },


    claimFunds: async (orderId: string) => {
        const response = await apiClient.post(`/freelance/orders/claim-payout`, { orderId });
        return response.data;
    },

    submitRequirements: async (orderId: string, data: { requirementsText: string }) => {
        const response = await apiClient.post(`/freelance/orders/${orderId}/requirements`, data);
        return response.data;
    },

    // Session-based order APIs
    proposeSessionSlots: async (orderId: string, data: { proposedTimes: string[]; durationMinutes: number }) => {
        const response = await apiClient.post(`/freelance/orders/${orderId}/session/propose`, data);
        return response.data;
    },
    confirmSessionSlot: async (orderId: string, data: { selectedTime: string }) => {
        const response = await apiClient.post(`/freelance/orders/${orderId}/session/confirm`, data);
        return response.data;
    },
    startSession: async (orderId: string) => {
        const response = await apiClient.patch(`/freelance/orders/${orderId}/session/start`);
        return response.data;
    },
    endSession: async (orderId: string) => {
        const response = await apiClient.patch(`/freelance/orders/${orderId}/session/end`);
        return response.data;
    },

    sendMessage: async (orderId: string, data: { text?: string; role: 'client' | 'freelancer'; milestoneId?: string; attachments?: any[] }) => {
        const response = await apiClient.post(`/freelance/orders/${orderId}/messages/${data.role}`, {
            text: data.text || "",
            milestoneId: data.milestoneId,
            attachments: data.attachments
        });
        return response.data;
    },

    // Reviews
    submitReview: async (data: { orderId: string; rating: number; comment: string; reviewType: 'client_to_freelancer' | 'freelancer_to_client' }) => {
        const response = await apiClient.post('/freelance/reviews', data);
        return response.data;
    },
    getReviewsForUser: async (userId: string) => {
        const response = await apiClient.get<any[]>(`/freelance/reviews/users/${userId}`);
        return response.data;
    },
    getReviewsForGig: async (gigId: string) => {
        const response = await apiClient.get<any[]>(`/freelance/reviews/gigs/${gigId}`);
        return response.data;
    },
    checkReviewed: async (orderId: string, reviewType: string) => {
        try {
            const response = await apiClient.get<{ hasReviewed: boolean }>(`/freelance/reviews/check?orderId=${orderId}&reviewType=${reviewType}`);
            return response.data;
        } catch {
            return { hasReviewed: false };
        }
    },

    // Disputes
    raiseDispute: async (data: { orderId: string; reason: string; description: string }) => {
        const response = await apiClient.post('/freelance/disputes', data);
        return response.data;
    },
    getDisputeForOrder: async (orderId: string) => {
        try {
            const response = await apiClient.get<any>(`/freelance/disputes/orders/${orderId}`);
            return response.data;
        } catch {
            return null;
        }
    },
    getDisputes: async (page = 1, limit = 20) => {
        const response = await apiClient.get<{ data: any[]; total: number; page: number; limit: number; totalPages: number }>('/freelance/disputes', { params: { page, limit } });
        return response.data;
    },
    getAllDisputes: async () => {
        const response = await apiClient.get<{ data: any[] }>('/freelance/disputes', { params: { limit: 100 } });
        return response.data.data;
    },
    addDisputeMessage: async (disputeId: string, text: string) => {
        const response = await apiClient.post(`/freelance/disputes/${disputeId}/message`, { text });
        return response.data;
    },
    resolveDispute: async (disputeId: string, resolution: string, comment: string, refundPercent?: number) => {
        const response = await apiClient.patch(`/freelance/disputes/${disputeId}/resolve`, { resolution, comment, refundPercent });
        return response.data;
    },


    // Ledger & Wallet
    getLedgerBalance: async () => {
        const response = await apiClient.get<{ balance: number }>('/freelance/ledger/balance');
        return response.data;
    },
    getLedgerHistory: async () => {
        const response = await apiClient.get<any[]>('/freelance/ledger/history');
        return response.data;
    },

    // Notifications
    getNotifications: async () => {
        const response = await apiClient.get<any[]>('/notifications');
        return response.data;
    },
    markNotificationAsRead: async (id: string) => {
        const response = await apiClient.patch(`/notifications/${id}/read`);
        return response.data;
    },
    markAllNotificationsAsRead: async () => {
        const response = await apiClient.patch('/notifications/read-all');
        return response.data;
    },
    deleteNotification: async (id: string) => {
        const response = await apiClient.delete(`/notifications/${id}`);
        return response.data;
    },
    deleteAllNotifications: async () => {
        const response = await apiClient.delete('/notifications');
        return response.data;
    },

    // Wallet & Balance
    getWalletBalance: async (params: { status?: string; search?: string; days?: number; page?: number; limit?: number } = {}) => {
        const response = await apiClient.get<{ availableBalance: number, pendingBalance: number, transactions: any[], total?: number, totalPages?: number, page?: number }>('/freelance/ledger/wallet', { params });
        return response.data;
    },
    requestWithdrawal: async (data: { amount: number; upi?: string; accountNumber?: string; ifsc?: string; bankName?: string }) => {
        const response = await apiClient.post<{ success: boolean; message: string; newBalance: number }>('/freelance/ledger/withdraw', data);
        return response.data;
    },

    // Client Refund Account (UPI / bank for dispute refunds)
    getRefundAccount: async () => {
        const response = await apiClient.get<{ refundAccount: any }>('/users/me/refund-account');
        return response.data;
    },
    saveRefundAccount: async (data: {
        accountType: 'upi' | 'bank';
        upiId?: string;
        accountNumber?: string;
        ifsc?: string;
        bankName?: string;
        holderName?: string;
    }) => {
        const response = await apiClient.patch<{ refundAccount: any }>('/users/me/refund-account', data);
        return response.data;
    },
    removeRefundAccount: async () => {
        const response = await apiClient.delete('/users/me/refund-account');
        return response.data;
    },

    // File Uploads
    uploadImage: async (file: File) => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await apiClient.post<{ url: string; publicId: string }>('/freelance/gigs/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },
    /**
     * Upload a gig video DIRECTLY to Cloudinary (browser → Cloudinary).
     *
     * Why direct upload?  The old approach (browser → backend → Cloudinary) kept
     * the HTTP connection open for the entire Cloudinary transfer, hitting the
     * dev-server proxy's 30-second timeout for large files.
     *
     * New flow (no timeout risk, real progress updates):
     *   1. GET /freelance/gigs/video-upload-signature  → instant signed payload
     *   2. POST file directly to Cloudinary's API      → returns secure_url
     *
     * @param file       The video File object from the <input>
     * @param onProgress Optional callback — receives 0-100 percentage
     */
    uploadVideo: async (
        file: File,
        onProgress?: (pct: number) => void,
    ): Promise<{ url: string; publicId: string }> => {
        // Step 1: get a short-lived signed upload payload from our backend (< 50ms)
        const sigRes = await apiClient.get<{
            cloudName: string;
            apiKey: string;
            folder: string;
            timestamp: number;
            signature: string;
            uploadUrl: string;
        }>('/freelance/gigs/video-upload-signature');

        const { cloudName, apiKey, folder, timestamp, signature, uploadUrl } = sigRes.data;

        // Step 2: upload directly to Cloudinary — no backend involved, no timeout risk
        return new Promise<{ url: string; publicId: string }>((resolve, reject) => {
            const fd = new FormData();
            fd.append('file', file);
            fd.append('api_key', apiKey);
            fd.append('timestamp', String(timestamp));
            fd.append('signature', signature);
            fd.append('folder', folder);

            const xhr = new XMLHttpRequest();

            if (onProgress) {
                xhr.upload.addEventListener('progress', (e) => {
                    if (e.lengthComputable) {
                        onProgress(Math.round((e.loaded / e.total) * 100));
                    }
                });
            }

            xhr.addEventListener('load', () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const data = JSON.parse(xhr.responseText);
                        resolve({ url: data.secure_url, publicId: data.public_id });
                    } catch {
                        reject(new Error('Cloudinary returned an unexpected response.'));
                    }
                } else {
                    try {
                        const err = JSON.parse(xhr.responseText);
                        reject(new Error(err?.error?.message || `Cloudinary upload failed (HTTP ${xhr.status})`));
                    } catch {
                        reject(new Error(`Cloudinary upload failed (HTTP ${xhr.status})`));
                    }
                }
            });

            xhr.addEventListener('error', () => reject(new Error('Network error during video upload.')));
            xhr.addEventListener('abort', () => reject(new Error('Video upload was cancelled.')));

            xhr.open('POST', uploadUrl);
            xhr.send(fd);
        });
    },

    /** Upload a delivery attachment — accepts any file type (code, zip, images, etc.) */
    uploadDeliveryFile: async (file: File) => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await apiClient.post<{ url: string; publicId: string }>('/freelance/orders/upload-delivery', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },
    // Support Tickets
    createSupportTicket: async (data: { category: string; message: string; type: 'email' | 'chat' }) => {
        const response = await apiClient.post('/support-tickets', data);
        return response.data;
    },
    replySupportTicket: async (ticketId: string, message: string) => {
        const response = await apiClient.post(`/support-tickets/${ticketId}/reply`, { message });
        return response.data;
    },
    getMySupportTickets: async () => {
        const response = await apiClient.get<any[]>('/support-tickets/me');
        return response.data;
    },
    getAllSupportTickets: async () => {
        const response = await apiClient.get<any[]>('/support-tickets/all');
        return response.data;
    },
};
