"use client";

import React from "react";

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 5,
  columns = 5,
  className = "",
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading table records..."
      className={`w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-2xs ${className}`}
    >
      {/* Table Header Skeleton */}
      <div className="bg-slate-50/80 dark:bg-zinc-800/60 border-b border-slate-200 dark:border-zinc-800 px-6 py-3.5 flex items-center justify-between gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <div
            key={`th-${i}`}
            className="h-4 bg-slate-200 dark:bg-zinc-700 rounded-md animate-pulse motion-reduce:animate-none"
            style={{ width: `${Math.max(60, 100 - i * 10)}px` }}
          />
        ))}
      </div>

      {/* Table Rows Skeleton */}
      <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={`tr-${rowIndex}`}
            className="px-6 py-4 flex items-center justify-between gap-4"
          >
            {Array.from({ length: columns }).map((_, colIndex) => (
              <div
                key={`td-${rowIndex}-${colIndex}`}
                className="h-3.5 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse motion-reduce:animate-none"
                style={{
                  width:
                    colIndex === 0
                      ? "140px"
                      : colIndex === columns - 1
                      ? "80px"
                      : `${Math.max(50, 90 - colIndex * 10)}px`,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
