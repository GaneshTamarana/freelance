"use client";

import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { Calendar as CalendarIcon, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, setHours, setMinutes, setSeconds } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { ScrollArea } from './scroll-area';

interface AdvancedDateTimePickerProps {
    value?: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    minDate?: Date;
}

export function AdvancedDateTimePicker({
    value,
    onChange,
    placeholder = "Select Date & Time",
    className,
    minDate = new Date()
}: AdvancedDateTimePickerProps) {
    const [selectedDate, setSelectedDate] = useState<Date | null>(value ? new Date(value) : null);
    const [open, setOpen] = useState(false);

    // Initial value syncing
    useEffect(() => {
        if (value && !selectedDate) {
            setSelectedDate(new Date(value));
        }
    }, [value]);

    // Auto-scroll to selected time when popover opens
    useEffect(() => {
        if (open && selectedDate) {
            const h = selectedDate.getHours();
            const m = selectedDate.getMinutes();
            
            // Short delay to ensure popover transition and scroll content are ready
            const timer = setTimeout(() => {
                document.getElementById(`hour-${h}`)?.scrollIntoView({ block: 'center', behavior: 'auto' });
                document.getElementById(`minute-${m}`)?.scrollIntoView({ block: 'center', behavior: 'auto' });
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [open]);

    const handleConfirm = () => {
        if (selectedDate) {
            onChange(selectedDate.toISOString());
            setOpen(false);
        }
    };

    const handleToday = () => {
        const today = new Date();
        if (selectedDate) {
            const result = new Date(today);
            result.setHours(selectedDate.getHours());
            result.setMinutes(selectedDate.getMinutes());
            setSelectedDate(result);
        } else {
            setSelectedDate(today);
        }
    };

    const handleClear = () => {
        setSelectedDate(null);
        onChange("");
        setOpen(false);
    };

    const updateTime = (type: 'hour' | 'minute', val: number) => {
        const current = selectedDate || new Date();
        let newDate = new Date(current);
        if (type === 'hour') newDate = setHours(newDate, val);
        else newDate = setMinutes(newDate, val);
        newDate = setSeconds(newDate, 0); 
        setSelectedDate(newDate);
    };

    const pad = (n: number) => (n < 10 ? `0${n}` : n);
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const minutes = Array.from({ length: 60 }, (_, i) => i);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button 
                    type="button"
                    className={cn(
                        "flex items-center justify-between w-full h-11 bg-[#F8F9FA] border border-transparent rounded-[12px] px-4 text-slate-800 text-[14px] font-medium hover:border-[#4E39E6]/30 transition-all cursor-pointer group outline-none focus:ring-2 focus:ring-[#4E39E6]/10 focus:border-[#4E39E6]",
                        className
                    )}
                >
                    <span className={cn(
                        "truncate",
                        !selectedDate && "text-slate-400 font-normal"
                    )}>
                        {selectedDate ? format(selectedDate, 'MMM d, yyyy - HH:mm') : placeholder}
                    </span>
                    <CalendarIcon size={16} className="text-slate-400 group-hover:text-[#4E39E6] transition-colors" />
                </button>
            </PopoverTrigger>
            <PopoverContent 
                data-lenis-prevent
                className="w-auto p-0 bg-white border border-slate-200 shadow-2xl rounded-[14px] overflow-hidden z-[500] max-h-[350px]" 
                align="start"
            >
                <div className="flex flex-col md:flex-row bg-white relative items-stretch">
                    {/* Date Section - Master Height */}
                    <div className="p-1.5 border-r border-slate-100 flex flex-col">
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest px-1.5 pb-1 pt-0.5">Select Date</div>
                        <div className="scale-[0.88] origin-top-left -mb-4 -mr-5">
                            <DatePicker
                                selected={selectedDate}
                                onChange={(date: Date | null) => {
                                    if (date) {
                                        const withTime = new Date(date);
                                        if (selectedDate) {
                                            withTime.setHours(selectedDate.getHours());
                                            withTime.setMinutes(selectedDate.getMinutes());
                                        }
                                        setSelectedDate(withTime);
                                    }
                                }}
                                inline
                                minDate={minDate}
                                calendarClassName="!border-0 !font-sans !p-0"
                            />
                        </div>
                    </div>

                    {/* Time Section - Precision Fixed Height */}
                    <div className="p-1.5 bg-slate-50/50 flex flex-col min-w-[84px] gap-1">
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest px-1 pt-0.5">Time</div>
                        <div 
                            className="flex gap-0.5 h-[136px] bg-white border border-slate-100 rounded-lg p-0.5 shadow-inner overflow-hidden" 
                            data-lenis-prevent
                            onWheel={(e) => e.stopPropagation()}
                            onTouchMove={(e) => e.stopPropagation()}
                        >
                            {/* Hours Column */}
                            <div 
                                className="flex-1 w-9 overflow-y-auto scrollbar-hide py-0.5 overscroll-contain" 
                                data-lenis-prevent
                                onWheel={(e) => e.stopPropagation()}
                            >
                                <div className="flex flex-col gap-0.5">
                                    {hours.map((h) => (
                                        <button
                                            id={`hour-${h}`}
                                            key={h}
                                            type="button"
                                            onClick={() => updateTime('hour', h)}
                                            className={cn(
                                                "h-6 flex shrink-0 items-center justify-center text-[11px] font-medium rounded-md transition-all",
                                                selectedDate?.getHours() === h
                                                    ? "bg-[#4E39E6] text-white shadow-sm"
                                                    : "text-slate-500 hover:bg-slate-100"
                                            )}
                                        >
                                            {pad(h)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="w-[1px] h-full bg-slate-100/50 py-1" />

                            {/* Minutes Column */}
                            <div 
                                className="flex-1 w-9 overflow-y-auto scrollbar-hide py-0.5 overscroll-contain" 
                                data-lenis-prevent
                                onWheel={(e) => e.stopPropagation()}
                            >
                                <div className="flex flex-col gap-0.5">
                                    {minutes.map((m) => (
                                        <button
                                            id={`minute-${m}`}
                                            key={m}
                                            type="button"
                                            onClick={() => updateTime('minute', m)}
                                            className={cn(
                                                "h-6 flex shrink-0 items-center justify-center text-[11px] font-medium rounded-md transition-all",
                                                selectedDate?.getMinutes() === m
                                                    ? "bg-[#4E39E6] text-white shadow-sm"
                                                    : "text-slate-500 hover:bg-slate-100"
                                            )}
                                        >
                                            {pad(m)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-1.5 pb-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 px-3">
                    <div className="flex gap-0.5">
                        <button 
                            type="button"
                            onClick={handleClear}
                            className="px-1.5 py-0.5 text-[9px] font-bold text-slate-400 hover:text-red-500 transition-colors uppercase"
                        >
                            Clear
                        </button>
                        <button 
                            type="button"
                            onClick={handleToday}
                            className="px-1.5 py-0.5 text-[9px] font-bold text-[#4E39E6] hover:bg-violet-50 rounded-md transition-colors uppercase"
                        >
                            Today
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        className="flex items-center gap-1 px-3 py-1 bg-[#4E39E6] text-white text-[10px] font-bold rounded-[6px] shadow-lg shadow-indigo-200 hover:scale-[1.02] active:scale-95 transition-all"
                    >
                        <Check size={10} />
                        Confirm
                    </button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
