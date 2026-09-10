"use client";

import React from "react";
import WorkroomLayout from "./components/layout/WorkroomLayout";

interface PageProps {
    params: Promise<{ orderId: string }>;
}

export default function WorkroomPage({ params: paramsPromise }: PageProps) {
    const params = React.use(paramsPromise);

    return <WorkroomLayout orderId={params.orderId} />;
}
