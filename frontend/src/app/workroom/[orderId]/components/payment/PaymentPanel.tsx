"use client";

import React from "react";
import ClientPaymentView from "./ClientPaymentView";
import AwaitingClientPaymentView from "./AwaitingClientPaymentView";

interface Props {
    isClient: boolean;
    orderId: string;
    totalAmount: string;
    onStatusChange: () => void;
}

export default function PaymentPanel({ isClient, orderId, totalAmount, onStatusChange }: Props) {
    if (isClient) {
        return (
            <ClientPaymentView 
                orderId={orderId}
                totalAmount={totalAmount}
                onStatusChange={onStatusChange}
            />
        );
    }
    return <AwaitingClientPaymentView />;
}
