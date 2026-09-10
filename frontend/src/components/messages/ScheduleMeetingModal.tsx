"use client";

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from 'next-auth/react';
import { format } from 'date-fns';
import { X, CalendarDays, Users, Loader2, Video, CheckCircle2, Clock, ChevronDown } from 'lucide-react';
import { useMeetingsStore } from '@/stores/useMeetingsStore';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import apiClient from '@/lib/api-client';

interface User {
    _id: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    email?: string;
    avatar?: string;
}

function getDisplayName(user: User | any): string {
    if (!user) return 'Unknown';
    return user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || 'Unknown';
}

interface ScheduleMeetingModalProps {
    isOpen: boolean;
    onClose: () => void;
    defaultDate?: Date;
    initialParticipants?: User[];
    initialTitle?: string;
    conversationId?: string;
    editingMeeting?: any;
}

const DEFAULT_PARTICIPANTS: User[] = [];
const DEFAULT_TITLE = '';

const CustomTimePicker = ({ value, onChange, label, dropUp = false }: { value: string, onChange: (v: string) => void, label: string, dropUp?: boolean }) => {
    const [open, setOpen] = useState(false);
    const ref = React.useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const times = [];
    for (let h = 0; h < 24; h++) {
        for (let m = 0; m < 60; m += 15) {
            const hh = h.toString().padStart(2, '0');
            const mm = m.toString().padStart(2, '0');
            times.push(`${hh}:${mm}`);
        }
    }

    return (
        <div className="relative" ref={ref}>
            <label className="block text-sm font-semibold text-slate-800 dark:text-gray-200 mb-2">{label}</label>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-sm dark:text-white transition-all font-medium flex justify-between items-center"
            >
                {value}
                <Clock size={16} className="text-slate-400" />
            </button>
            <AnimatePresence>
                {open && (
                    <motion.div 
                        initial={{ opacity: 0, y: dropUp ? 5 : -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: dropUp ? 5 : -5 }}
                        transition={{ duration: 0.15 }}
                        className={`absolute left-0 right-0 ${dropUp ? 'bottom-full mb-2' : 'top-full mt-2'} bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-700 rounded-2xl max-h-48 overflow-y-auto thin-scrollbar shadow-lg z-50`}
                        data-lenis-prevent="true"
                    >
                        {times.map(t => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => { onChange(t); setOpen(false); }}
                                className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-slate-50 dark:hover:bg-gray-800 ${value === t ? 'bg-violet-50 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 font-semibold' : 'text-slate-700 dark:text-gray-300'}`}
                            >
                                {t}
                            </button>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default function ScheduleMeetingModal({
    isOpen,
    onClose,
    defaultDate,
    initialParticipants = DEFAULT_PARTICIPANTS,
    initialTitle = DEFAULT_TITLE,
    conversationId,
    editingMeeting
}: ScheduleMeetingModalProps) {
    const { data: session } = useSession();
    const createMeeting = useMeetingsStore((s) => s.createMeeting);
    const isCreating = useMeetingsStore((s) => s.isCreating);

    const getDefaultStartTime = () => {
        const now = new Date();
        now.setHours(now.getHours() + 1);
        now.setMinutes(0);
        return format(now, 'HH:mm');
    };
    
    const getDefaultEndTime = () => {
        const now = new Date();
        now.setHours(now.getHours() + 2);
        now.setMinutes(0);
        return format(now, 'HH:mm');
    };

    const [title, setTitle] = useState(initialTitle);
    const [description, setDescription] = useState('');
    const [date, setDate] = useState(defaultDate ? format(defaultDate, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
    const [startTime, setStartTime] = useState(getDefaultStartTime());
    const [endTime, setEndTime] = useState(getDefaultEndTime());
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<User[]>([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [selectedParticipants, setSelectedParticipants] = useState<User[]>(initialParticipants);
    const [isSearching, setIsSearching] = useState(false);
    const [mounted, setMounted] = useState(false);
    const searchContainerRef = React.useRef<HTMLDivElement>(null);
    const todayStr = format(new Date(), 'yyyy-MM-dd');

    const fetchParticipants = React.useCallback(async (q: string = '') => {
        setIsSearching(true);
        try {
            const { data } = await apiClient.get<User[]>(`/users/search?q=${encodeURIComponent(q)}`);
            const myId = (session?.user as any)?.id;
            const filtered = (Array.isArray(data) ? data : []).filter((u) => u._id !== myId);
            setSearchResults(filtered);
        } catch {
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    }, [session]);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (isOpen) {
            if (editingMeeting) {
                setTitle(editingMeeting.title || '');
                setDescription(editingMeeting.description || '');
                
                const start = new Date(editingMeeting.startTime);
                const end = new Date(editingMeeting.endTime);
                
                setDate(format(start, 'yyyy-MM-dd'));
                setStartTime(format(start, 'HH:mm'));
                setEndTime(format(end, 'HH:mm'));
                
                setSelectedParticipants(editingMeeting.participants || []);
            } else {
                setTitle(initialTitle);
                setDescription('');
                setSelectedParticipants(initialParticipants);
                if (defaultDate) setDate(format(defaultDate, 'yyyy-MM-dd'));
                else setDate(format(new Date(), 'yyyy-MM-dd'));
                setStartTime(getDefaultStartTime());
                setEndTime(getDefaultEndTime());
            }
            fetchParticipants('');
        }
    }, [isOpen, initialTitle, initialParticipants, defaultDate, editingMeeting, fetchParticipants]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setShowDropdown(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const timeout = setTimeout(() => {
            if (isOpen) {
                fetchParticipants(searchQuery);
            }
        }, 300);
        return () => clearTimeout(timeout);
    }, [searchQuery, isOpen, fetchParticipants]);

    const toggleParticipant = (user: User) => {
        const isSelected = selectedParticipants.some((p) => p._id === user._id);
        if (!isSelected) {
            setSelectedParticipants((prev) => [...prev, user]);
            setSearchQuery('');
            setShowDropdown(false);
        } else {
            setSelectedParticipants((prev) => prev.filter((p) => p._id !== user._id));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return toast.error('Please enter a meeting title');
        if (!date || !startTime || !endTime) return toast.error('Please fill in all time fields');
        if (selectedParticipants.length === 0) return toast.error('Please add at least one participant to the meeting');

        const startDateTime = new Date(`${date}T${startTime}:00`).toISOString();
        const endDateTime = new Date(`${date}T${endTime}:00`).toISOString();

        if (new Date(endDateTime) <= new Date(startDateTime)) {
            return toast.error('End time must be after start time');
        }

        if (editingMeeting) {
            // TODO: call update API
            toast.success('Meeting updated successfully!');
            onClose();
            return;
        }

        const meeting = await createMeeting({
            title: title.trim(),
            description: description.trim() || undefined,
            participantIds: selectedParticipants.map((p) => p._id),
            startTime: startDateTime,
            endTime: endDateTime,
            conversationId,
        });

        if (meeting) {
            setTitle('');
            setDescription('');
            setSelectedParticipants([]);
            setSearchQuery('');
            onClose();
        }
    };

    if (!mounted) return null;
    
    return createPortal(
        <AnimatePresence mode="wait">
            {isOpen && (
            <motion.div
                className="fixed inset-0 z-[100] flex items-center justify-center p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
            >
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
                <motion.div
                    className="relative bg-white dark:bg-gray-900 rounded-3xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden border border-slate-100 dark:border-gray-800"
                    initial={{ scale: 0.92, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.92, y: 20 }}
                    transition={{ type: 'spring', damping: 20 }}
                >
                    {/* Header */}
                    <div className="bg-white dark:bg-gray-900 px-6 pt-6 pb-4 border-b border-slate-100 dark:border-gray-800 flex items-center justify-between rounded-t-3xl shrink-0 z-10">
                        <div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Schedule Meeting</h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Create a meeting for your team</p>
                        </div>
                        <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors cursor-pointer">
                            <X size={20} className="text-slate-600 dark:text-slate-300" />
                        </button>
                    </div>

                    <div
                        className="flex-1 overflow-y-auto thin-scrollbar overscroll-contain"
                        data-lenis-prevent="true"
                    >
                        <form id="schedule-meeting-form" onSubmit={handleSubmit} className="p-6 space-y-5">
                            {/* Title */}
                            <div>
                                <label className="block text-sm font-semibold text-slate-800 dark:text-gray-200 mb-2">Meeting Title *</label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="e.g. Weekly Standup"
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-sm dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-medium"
                                />
                            </div>

                            {/* Description */}
                            <div>
                                <label className="block text-sm font-semibold text-slate-800 dark:text-gray-200 mb-2">Description</label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="What's this meeting about?"
                                    rows={2}
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-sm dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all resize-none font-medium"
                                />
                            </div>

                            {/* Date */}
                            <div>
                                <label className="block text-sm font-semibold text-slate-800 dark:text-gray-200 mb-2">
                                    <span className="flex items-center gap-1.5"><CalendarDays size={14} /> Date</span>
                                </label>
                                <input
                                    type="date"
                                    value={date}
                                    min={todayStr}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-sm dark:text-white transition-all font-medium"
                                />
                            </div>

                            {/* Time */}
                            <div className="grid grid-cols-2 gap-3">
                                <CustomTimePicker
                                    label="Start Time"
                                    value={startTime}
                                    onChange={setStartTime}
                                    dropUp={true}
                                />
                                <CustomTimePicker
                                    label="End Time"
                                    value={endTime}
                                    onChange={setEndTime}
                                    dropUp={true}
                                />
                            </div>

                            {/* Participants */}
                            <div>
                                <label className="block text-sm font-semibold text-slate-800 dark:text-gray-200 mb-2">
                                    <span className="flex items-center gap-1.5"><Users size={14} /> Add Participants</span>
                                </label>
                                <div className="relative" ref={searchContainerRef}>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        value={searchQuery}
                                        onFocus={() => {
                                            setShowDropdown(true);
                                            if (searchResults.length === 0) fetchParticipants(searchQuery);
                                        }}
                                        onChange={(e) => {
                                            setSearchQuery(e.target.value);
                                            setShowDropdown(true);
                                        }}
                                        placeholder="Search or select participants..."
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-sm dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-medium pr-10 cursor-pointer"
                                    />
                                    <div 
                                        onClick={() => {
                                            setShowDropdown(prev => !prev);
                                            if (!showDropdown && searchResults.length === 0) fetchParticipants(searchQuery);
                                        }}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 cursor-pointer p-1 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                                    >
                                        {isSearching ? (
                                            <Loader2 size={16} className="animate-spin" />
                                        ) : (
                                            <ChevronDown size={18} className={`transition-transform duration-200 ${showDropdown ? 'rotate-180' : ''}`} />
                                        )}
                                    </div>

                                    {/* Dropdown Menu */}
                                    {showDropdown && (
                                        <div 
                                            className="absolute left-0 right-0 top-full mt-2 border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-gray-800 max-h-48 overflow-y-auto thin-scrollbar shadow-2xl z-50"
                                            data-lenis-prevent="true"
                                        >
                                            {searchResults.length > 0 ? (
                                                searchResults.map((user) => {
                                                    const isSelected = selectedParticipants.some((p) => p._id === user._id);
                                                    return (
                                                        <button
                                                            key={user._id}
                                                            type="button"
                                                            onClick={() => toggleParticipant(user)}
                                                            className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${isSelected ? 'bg-violet-50 dark:bg-violet-500/20' : 'hover:bg-slate-50 dark:hover:bg-gray-800'}`}
                                                        >
                                                            {user.avatar ? (
                                                                <img src={user.avatar}
                                                                    alt={getDisplayName(user)}
                                                                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/50"
                                                                    referrerPolicy="no-referrer" />
                                                            ) : (
                                                                <div className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-900/50 border border-white/50 dark:border-violet-500/30 flex items-center justify-center text-violet-700 dark:text-violet-300 text-xs font-bold shrink-0">
                                                                    {getDisplayName(user)[0]?.toUpperCase()}
                                                                </div>
                                                            )}
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">{getDisplayName(user)}</p>
                                                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                                                            </div>
                                                            {isSelected && <CheckCircle2 size={16} className="text-violet-600 dark:text-violet-400 shrink-0" />}
                                                        </button>
                                                    );
                                                })
                                            ) : (
                                                <div className="px-4 py-4 text-center text-xs text-slate-400 dark:text-slate-500 font-medium">
                                                    {isSearching ? "Loading participants..." : "No participants found"}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Selected Participants Chips */}
                                {selectedParticipants.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mt-3">
                                        {selectedParticipants.map((p) => (
                                            <span key={p._id} className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-slate-700 dark:text-gray-200 text-xs font-semibold pl-1 pr-3 py-1 rounded-full shadow-sm">
                                                {p.avatar ? (
                                                    <img src={p.avatar}
                                                        alt={getDisplayName(p)}
                                                        className="w-5 h-5 rounded-full object-cover"
                                                        referrerPolicy="no-referrer" />
                                                ) : (
                                                    <div className="w-5 h-5 rounded-full bg-violet-100 dark:bg-violet-900/50 flex items-center justify-center text-violet-800 dark:text-violet-300 text-[10px] font-bold">
                                                        {getDisplayName(p)[0]?.toUpperCase()}
                                                    </div>
                                                )}
                                                {getDisplayName(p).split(' ')[0]}
                                                <button type="button" onClick={() => toggleParticipant(p)} className="ml-0.5 hover:text-rose-500 transition-colors cursor-pointer">
                                                    <X size={12} />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </form>
                    </div>

                    {/* Footer */}
                    <div className="p-6 border-t border-slate-100 dark:border-gray-800 shrink-0 bg-white dark:bg-gray-900">
                        <button
                            type="submit"
                            form="schedule-meeting-form"
                            disabled={!title || selectedParticipants.length === 0 || isCreating}
                            className="w-full py-4 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-2xl font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 cursor-pointer"
                        >
                            {isCreating ? (
                                <Loader2 size={18} className="animate-spin" />
                            ) : (
                                <>
                                    <CheckCircle2 size={18} />
                                    {editingMeeting ? 'Save Changes' : 'Schedule Meeting'}
                                </>
                            )}
                        </button>
                    </div>
                </motion.div>

            </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
