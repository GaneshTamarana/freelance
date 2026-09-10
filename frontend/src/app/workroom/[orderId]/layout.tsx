import React from "react";
import { E2EEProvider } from "@/providers/e2ee/E2EEProvider";

export default function WorkroomLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <E2EEProvider>
            <div className="flex flex-col h-screen overflow-hidden bg-[#F8F9FD]">
                {children}
            </div>
        </E2EEProvider>
    );
}
