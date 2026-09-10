"use client";

import React from 'react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import './ModernDatePicker.css'; // We might need some custom overrides

interface ModernDatePickerProps {
    selected?: Date;
    onSelect: (date: Date) => void;
    placeholder?: string;
    className?: string;
    viewType?: 'default' | 'year-only';
    disabled?: boolean;
}

export function ModernDatePicker({
    selected,
    onSelect,
    placeholder = "Select Date",
    className,
    viewType = 'default',
    disabled = false
}: ModernDatePickerProps) {
    // Custom header for DatePicker if needed, but default is usually fine with some CSS

    return (
        <div className="relative w-full">
            <DatePicker
                selected={selected}
                onChange={(date: Date | null) => {
                    if (date) onSelect(date);
                }}
                showYearPicker={viewType === 'year-only'}
                dateFormat={viewType === 'year-only' ? "yyyy" : "MM/dd/yyyy"}
                placeholderText={placeholder}
                disabled={disabled}
                className={cn(
                    "w-full bg-white border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all",
                    // Default styling to match the inputs in the form
                    "h-14 rounded-[20px] px-6 text-lg font-medium",
                    className
                )}
                wrapperClassName="w-full"
                showPopperArrow={false}
            />
            <Calendar className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
        </div>
    );
}
