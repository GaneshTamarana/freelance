"use client";

import React from "react";
import ClientRequirementsView from "./ClientRequirementsView";
import AwaitingRequirementsView from "./AwaitingRequirementsView";

interface Props {
    isClient: boolean;
    onAction?: () => void;
}

export default function RequirementsPanel({ isClient, onAction }: Props) {
    if (isClient) {
        return <ClientRequirementsView onAction={onAction} />;
    }
    return <AwaitingRequirementsView />;
}
