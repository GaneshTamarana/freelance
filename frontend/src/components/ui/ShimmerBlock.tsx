import React from "react";

export const ShimmerBlock = ({ className, children }: { className?: string, children?: React.ReactNode }) => (
    <div className={`bg-gray-200 rounded relative overflow-hidden ${className}`}>
        <div
            className="absolute inset-0 bg-linear-to-r from-transparent via-white/60 to-transparent animate-shimmer"
            style={{ backgroundSize: '200% 100%' }}
        />
        {children}
    </div>
);
