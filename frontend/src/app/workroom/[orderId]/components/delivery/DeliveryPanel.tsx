"use client";

import React from "react";
import { useWorkroomStore } from "../../store/workroomStore";
import DeliverySubmitView from "./DeliverySubmitView";
import DeliveryReviewView from "./DeliveryReviewView";
import AwaitingSubmissionView from "./AwaitingSubmissionView";
import AwaitingApprovalView from "./AwaitingApprovalView";

interface Props {
    isClient: boolean;
    status: string;
    onSuccess?: () => void;
    onOpenFilesTab?: () => void;
}

export default function DeliveryPanel({ isClient, status, onSuccess, onOpenFilesTab }: Props) {
    const { order } = useWorkroomStore();

    if (!order) return null;

    const isPendingSubmission = status === "in_progress" || status === "revision_requested";
    const isUnderReview = status === "under_review" || status === "delivered" || status === "completed";

    if (isPendingSubmission) {
        if (isClient) {
            return <AwaitingSubmissionView deadline={order.deadline} />;
        }
        return <DeliverySubmitView />;
    }

    if (isUnderReview) {
        if (isClient) {
            return <DeliveryReviewView onSuccess={onSuccess} />;
        }
        return (
            <AwaitingApprovalView 
                deliveryUrl={order.deliveryUrl}
                deliveryFiles={order.deliveryFiles}
                deliveryNote={order.deliveryNote}
                submittedAt={order.deliveredAt}
                onViewFiles={onOpenFilesTab}
            />
        );
    }

    return null;
}
