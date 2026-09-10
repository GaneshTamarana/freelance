"use client";

import React, { useState } from "react";
import { Calendar, Clock, Plus, Trash2, CheckCircle2, Loader2, Video } from "lucide-react";
import { motion } from "framer-motion";
import { freelanceApi } from "@/lib/freelance-api";
import { useWorkroomStore } from "../../store/workroomStore";
import { toast } from "sonner";
import { format } from "date-fns";

interface Props {
    onStatusChange: () => void;
}

// ─── Seller view: propose 1-3 time slots ────────────────────────────────────
function SellerProposeSlotsPanel({ orderId, onStatusChange }: { orderId: string; onStatusChange: () => void }) {
    const [slots, setSlots] = useState<string[]>([""]);
    const [duration, setDuration] = useState(60);
    const [loading, setLoading] = useState(false);

    const addSlot = () => {
        if (slots.length < 3) setSlots([...slots, ""]);
    };

    const removeSlot = (i: number) => {
        setSlots(slots.filter((_, idx) => idx !== i));
    };

    const updateSlot = (i: number, value: string) => {
        const updated = [...slots];
        updated[i] = value;
        setSlots(updated);
    };

    const handleSubmit = async () => {
        const validSlots = slots.filter(Boolean);
        if (validSlots.length === 0) {
            toast.error("Please add at least one time slot.");
            return;
        }
        setLoading(true);
        try {
            await freelanceApi.proposeSessionSlots(orderId, {
                proposedTimes: validSlots.map((s) => new Date(s).toISOString()),
                durationMinutes: duration,
            });
            toast.success("Time slots sent to client!");
            onStatusChange();
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to propose slots.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[32px] p-8 border border-black/[0.03] shadow-xl shadow-black/5 flex flex-col gap-6"
        >
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Calendar size={20} />
                </div>
                <div>
                    <h3 className="text-sm font-black text-[#0A1F44] uppercase tracking-widest">Schedule Session</h3>
                    <p className="text-[10px] font-medium text-gray-400 mt-0.5">Propose up to 3 available time slots</p>
                </div>
            </div>

            <div className="space-y-3">
                {slots.map((slot, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <input
                            type="datetime-local"
                            value={slot}
                            onChange={(e) => updateSlot(i, e.target.value)}
                            min={new Date().toISOString().slice(0, 16)}
                            className="flex-1 h-12 px-4 rounded-2xl border border-gray-100 bg-gray-55 text-[12px] font-bold text-gray-750 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                        />
                        {slots.length > 1 && (
                            <button
                                onClick={() => removeSlot(i)}
                                className="w-10 h-10 rounded-xl border border-rose-100 text-rose-455 hover:bg-rose-50 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                            >
                                <Trash2 size={14} />
                            </button>
                        )}
                    </div>
                ))}
                {slots.length < 3 && (
                    <button
                        onClick={addSlot}
                        className="w-full h-10 rounded-2xl border border-dashed border-indigo-200 text-indigo-500 text-[10px] font-black uppercase tracking-widest hover:bg-indigo-50/50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Plus size={14} />
                        Add Another Slot
                    </button>
                )}
            </div>

            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Session Duration</label>
                <select
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full h-12 px-4 rounded-2xl border border-gray-100 bg-gray-55 text-[12px] font-bold text-gray-750 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                >
                    {[30, 45, 60, 90, 120].map((d) => (
                        <option key={d} value={d}>{d} minutes</option>
                    ))}
                </select>
            </div>

            <button
                onClick={handleSubmit}
                disabled={loading || slots.every((s) => !s)}
                className="h-14 bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Calendar size={16} />}
                Send Slots to Client
            </button>
        </motion.div>
    );
}

// ─── Client view: pick a time slot ──────────────────────────────────────────
function ClientPickSlotPanel({ orderId, proposedTimes, durationMinutes, onStatusChange }: {
    orderId: string;
    proposedTimes: string[];
    durationMinutes?: number;
    onStatusChange: () => void;
}) {
    const [selected, setSelected] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleConfirm = async () => {
        if (!selected) return;
        setLoading(true);
        try {
            await freelanceApi.confirmSessionSlot(orderId, { selectedTime: selected });
            toast.success("Session time confirmed!");
            onStatusChange();
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to confirm slot.");
        } finally {
            setLoading(false);
        }
    };

    if (!proposedTimes || proposedTimes.length === 0) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-[32px] p-8 border border-black/[0.03] shadow-xl shadow-black/5 flex flex-col items-center text-center gap-4"
            >
                <div className="w-16 h-16 rounded-[28px] bg-amber-50 flex items-center justify-center text-amber-400">
                    <Clock size={28} />
                </div>
                <h3 className="text-sm font-black text-[#0A1F44] uppercase tracking-widest">Awaiting Time Slots</h3>
                <p className="text-[11px] font-medium text-gray-400 leading-relaxed max-w-[260px]">
                    The tutor/consultant will propose available time slots shortly. You'll be notified to confirm.
                </p>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[32px] p-8 border border-black/[0.03] shadow-xl shadow-black/5 flex flex-col gap-6"
        >
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Calendar size={20} />
                </div>
                <div>
                    <h3 className="text-sm font-black text-[#0A1F44] uppercase tracking-widest">Pick Your Slot</h3>
                    <p className="text-[10px] font-medium text-gray-400 mt-0.5">
                        Session duration: {durationMinutes || 60} minutes
                    </p>
                </div>
            </div>

            <div className="space-y-3">
                {proposedTimes.map((time) => {
                    const date = new Date(time);
                    const isSelected = selected === time;
                    return (
                        <button
                            key={time}
                            onClick={() => setSelected(time)}
                            className={`w-full p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                                isSelected
                                    ? "border-indigo-400 bg-indigo-50 shadow-md shadow-indigo-100"
                                    : "border-gray-100 bg-gray-55 hover:border-indigo-200 hover:bg-indigo-50/30"
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-[13px] font-black text-gray-900">{format(date, "EEE, MMM dd, yyyy")}</p>
                                    <p className="text-[11px] font-bold text-gray-400 mt-0.5">{format(date, "hh:mm a")}</p>
                                </div>
                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                    isSelected ? "border-indigo-600 bg-indigo-600" : "border-gray-300"
                                }`}>
                                    {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>

            <button
                onClick={handleConfirm}
                disabled={!selected || loading}
                className="h-14 bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                Confirm This Slot
            </button>
        </motion.div>
    );
}

// ─── Awaiting client confirmation (seller waits) ─────────────────────────────
function SellerAwaitingConfirmPanel() {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[32px] p-8 border border-black/[0.03] shadow-xl shadow-black/5 flex flex-col items-center text-center gap-4"
        >
            <div className="w-16 h-16 rounded-[28px] bg-amber-50 flex items-center justify-center text-amber-400">
                <Clock size={28} />
            </div>
            <h3 className="text-sm font-black text-[#0A1F44] uppercase tracking-widest">Awaiting Client</h3>
            <p className="text-[11px] font-medium text-gray-400 leading-relaxed max-w-[260px]">
                Your proposed time slots have been sent. Waiting for the client to confirm a slot.
            </p>
            <div className="w-full mt-2 p-4 bg-amber-50/50 rounded-2xl border border-amber-100/50 flex items-center gap-3">
                <Video size={16} className="text-amber-500 shrink-0" />
                <p className="text-[10px] font-bold text-amber-700 text-left leading-relaxed">
                    A Jitsi meeting link will be auto-generated once the client confirms.
                </p>
            </div>
        </motion.div>
    );
}

// ─── Main export ─────────────────────────────────────────────────────────────
export default function SessionSchedulingPanel({ onStatusChange }: Props) {
    const { order } = useWorkroomStore();
    if (!order) return null;

    const isClient = order.isClient;
    const orderId = order._id!;
    const sessionDetails = (order as any).sessionDetails;
    const hasProposedTimes = sessionDetails?.proposedTimes?.length > 0;

    if (!isClient) {
        // Seller: if no proposed times yet → propose; else → await confirmation
        return hasProposedTimes
            ? <SellerAwaitingConfirmPanel />
            : <SellerProposeSlotsPanel orderId={orderId} onStatusChange={onStatusChange} />;
    }

    // Client: show slots to pick from
    return (
        <ClientPickSlotPanel
            orderId={orderId}
            proposedTimes={sessionDetails?.proposedTimes || []}
            durationMinutes={sessionDetails?.durationMinutes}
            onStatusChange={onStatusChange}
        />
    );
}
