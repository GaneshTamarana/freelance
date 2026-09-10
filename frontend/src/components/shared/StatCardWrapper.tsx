import React from 'react';

/**
 * A shared layout wrapper for top-level summary statistics cards.
 * Ensures consistent responsive grid behavior across Client and Seller dashboards
 * without forcing unified data models.
 * 
 * Layout:
 * - Mobile (< lg): 2 columns, compact gap
 * - Desktop (>= lg): 4 columns, larger gap
 */
export default function StatCardWrapper({ children }: { children: React.ReactNode }) {
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
            {children}
        </div>
    );
}
