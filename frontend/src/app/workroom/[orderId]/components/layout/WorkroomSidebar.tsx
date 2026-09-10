"use client";

import { useWorkroomStore } from "../../store/workroomStore";
import { Clock, CheckCircle2 } from "lucide-react";
import DeliveryPanel from "../delivery/DeliveryPanel";
import DisputePanel from "../dispute/DisputePanel";
import RequirementsPanel from "../overview/RequirementsPanel";
import SellerAcceptDeclinePanel from "../overview/SellerAcceptDeclinePanel";
import PaymentPanel from "../payment/PaymentPanel";
import RequestDeclinedPanel from "../overview/RequestDeclinedPanel";
import SessionSchedulingPanel from "../session/SessionSchedulingPanel";
import SessionCountdownPanel from "../session/SessionCountdownPanel";
import SessionConfirmPanel from "../session/SessionConfirmPanel";
import AtRiskPanel from "../overview/AtRiskPanel";

interface WorkroomSidebarProps {
    onReview: () => void;
    onDispute: () => void;
    onSubmitRequirements: () => void;
    onOpenFilesTab?: () => void;
    onStatusChange: () => void;
}

export default function WorkroomSidebar({ onReview, onDispute, onSubmitRequirements, onOpenFilesTab, onStatusChange }: WorkroomSidebarProps) {
    const { order } = useWorkroomStore();

    if (!order) return null;

    const status = order.status.toLowerCase();
    const isClient = order.isClient;
    const isSession = (order as any).serviceType === 'session';

    // ─── CLIENT Views ───────────────────────────────────────────────────────
    if (isClient) {
        switch (status) {
            case 'pending_seller_acceptance':
                return null;

            case 'awaiting_payment':
                return (
                    <PaymentPanel
                        isClient={true}
                        orderId={order._id!}
                        totalAmount={order.budget}
                        onStatusChange={onStatusChange}
                    />
                );

            case 'declined':
            case 'cancelled':
            case 'canceled':
                return <RequestDeclinedPanel isClient={true} isCancelled={status.includes('cancel')} />;

            case 'pending_requirements':
                if (isSession) return <SessionSchedulingPanel onStatusChange={onStatusChange} />;
                return (
                    <RequirementsPanel 
                        isClient={true}
                        onAction={onSubmitRequirements} 
                    />
                );

            case 'in_progress':
            case 'revision_requested':
                if (isSession) return <SessionCountdownPanel onStatusChange={onStatusChange} />;
                return (
                    <DeliveryPanel 
                        isClient={true}
                        status={status}
                        onSuccess={onStatusChange}
                        onOpenFilesTab={onOpenFilesTab}
                    />
                );

            case 'under_review':
            case 'delivered':
                if (isSession) return <SessionConfirmPanel onStatusChange={onStatusChange} onReview={onReview} />;
                return (
                    <DeliveryPanel 
                        isClient={true}
                        status={status}
                        onSuccess={onStatusChange}
                        onOpenFilesTab={onOpenFilesTab}
                    />
                );

            case 'at_risk':
                return (
                    <AtRiskPanel
                        isClient={true}
                        onDispute={onDispute}
                        onOpenFilesTab={onOpenFilesTab}
                        onStatusChange={onStatusChange}
                    />
                );

            case 'disputed':
                return <DisputePanel onOpenDispute={onDispute} />;

            case 'completed':
                return null;

            default:
                return (
                    <div className="bg-gray-50/50 rounded-[32px] p-8 border border-gray-100/50 flex flex-col items-center text-center gap-4">
                        <Clock className="text-gray-300" size={24} />
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{status.replace(/_/g, ' ')}</p>
                    </div>
                );
        }
    }

    // ─── SELLER Views ───────────────────────────────────────────────────────
    if (!isClient) {
        switch (status) {
            case 'pending_seller_acceptance':
                return <SellerAcceptDeclinePanel
                            orderId={order._id!}
                            projectTitle={order.projectTitle}
                            description={order.requirementsText || ""}
                            clientName={order.clientName}
                            clientAvatar={order.clientAvatar}
                            clientBio={order.clientBio}
                            clientCreatedAt={order.clientCreatedAt}
                            onStatusChange={onStatusChange}
                        />;

            case 'awaiting_payment':
                return (
                    <PaymentPanel
                        isClient={false}
                        orderId={order._id!}
                        totalAmount={order.budget}
                        onStatusChange={onStatusChange}
                    />
                );

            case 'declined':
            case 'cancelled':
            case 'canceled':
                return <RequestDeclinedPanel isClient={false} isCancelled={status.includes('cancel')} />;

            case 'pending_requirements':
                if (isSession) return <SessionSchedulingPanel onStatusChange={onStatusChange} />;
                return (
                    <RequirementsPanel 
                        isClient={false}
                    />
                );

            case 'in_progress':
            case 'revision_requested':
                if (isSession) return <SessionCountdownPanel onStatusChange={onStatusChange} />;
                return (
                    <DeliveryPanel 
                        isClient={false}
                        status={status}
                        onSuccess={onStatusChange}
                        onOpenFilesTab={onOpenFilesTab}
                    />
                );

            case 'under_review':
            case 'delivered':
                if (isSession) return <SessionConfirmPanel onStatusChange={onStatusChange} onReview={onReview} />;
                return (
                    <DeliveryPanel 
                        isClient={false}
                        status={status}
                        onSuccess={onStatusChange}
                        onOpenFilesTab={onOpenFilesTab}
                    />
                );

            case 'at_risk':
                return (
                    <AtRiskPanel
                        isClient={false}
                        onDispute={onDispute}
                        onOpenFilesTab={onOpenFilesTab}
                        onStatusChange={onStatusChange}
                    />
                );

            case 'completed':
                return null;

            case 'disputed':
                return <DisputePanel onOpenDispute={onDispute} />;

            default:
                return (
                    <div className="bg-emerald-50 rounded-[32px] p-8 border border-emerald-100 flex flex-col items-center text-center gap-4">
                        <CheckCircle2 className="text-emerald-500" size={24} />
                        <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">{status.replace(/_/g, ' ')}</p>
                    </div>
                );
        }
    }

    return null;
}
