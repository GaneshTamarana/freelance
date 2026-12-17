"use client";

import React, { useState, useMemo, Suspense } from "react";
import { useSearchParamState } from "@/hooks/useSearchParamState";
import { AiSearchIndicator } from "@/components/ui/AiSearchIndicator";
import { motion, AnimatePresence } from "framer-motion";
import {
    Search, ChevronRight, ChevronDown,
    MessageSquare, Shield, CreditCard,
    User, Briefcase, X,
    Send, AlertCircle, HelpCircle, Paperclip,
    SlidersHorizontal, BookOpen, ExternalLink, ArrowRight, Mail, FileQuestion, FileText, LayoutGrid, ShieldCheck, Clock
} from "lucide-react";
import { useRouter } from "next/navigation";
import { freelanceApi } from "@/lib/freelance-api";
import MarketplaceHeader from "@/app/_shared/MarketplaceHeader";
import SharedFooter from "@/app/_shared/SharedFooter";
import { useSocket } from "@/context/ChatSocketContext";

function SupportPageContent() {
    const router = useRouter();
    const { value: searchQuery, setValue: setSearchQuery } = useSearchParamState({ param: "q", debounceMs: 400 });
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [isContactOpen, setIsContactOpen] = useState(false);
    const [contactMessage, setContactMessage] = useState("");
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [openFaq, setOpenFaq] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [supportTab, setSupportTab] = useState<'email' | 'chat'>('email');
    // Chat states
    const { socket, isConnected } = useSocket();
    const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
    const [chatInput, setChatInput] = useState("");
    const [chatMessages, setChatMessages] = useState<any[]>([]);

    // Auto-scroll ref
    const chatEndRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages]);

    React.useEffect(() => {
        const loadExistingChat = async () => {
            try {
                const tickets = await freelanceApi.getMySupportTickets();
                const activeChat = tickets.find((t: any) => t.category === "Live Chat" && t.status !== "closed" && t.status !== "resolved");
                if (activeChat) {
                    const extractedId = activeChat._id || activeChat.id;
                    setActiveTicketId(typeof extractedId === 'string' ? extractedId : extractedId.toString());

                    const historyMessages = (activeChat.history || [])
                        .filter((h: any) => h.note && !h.note.startsWith('Status changed'))
                        .map((h: any, idx: number) => {
                            const isUser = h.note.startsWith('User Reply: ') || h.note === 'Ticket created';
                            const text = h.note.replace('User Reply: ', '').replace('Reply: ', '');
                            return {
                                id: `hist-${idx}`,
                                text: text === 'Ticket created' ? activeChat.message : text,
                                sender: isUser ? 'user' : 'agent',
                                time: new Date(h.at).toLocaleTimeString()
                            };
                        });

                    if (historyMessages.length > 0) {
                        setChatMessages(historyMessages);
                        setIsChatOpen(true);
                    }
                }
            } catch (err) {
                console.error("Failed to load existing chat", err);
            }
        };
        loadExistingChat();
    }, []);

    React.useEffect(() => {
        if (isChatOpen && chatMessages.length === 0) {
            setChatMessages([{ id: 1, text: "Hello there! I'm an Agent from the FreelanceHub team. How can I assist you today?", sender: "agent", time: new Date().toLocaleTimeString() }]);
        }
    }, [isChatOpen, chatMessages.length]);

    React.useEffect(() => {
        if (!socket || !isConnected || !activeTicketId) return;

        socket.emit('support:join', { ticketId: activeTicketId });

        const onMessage = (data: { ticketId: string; message: any }) => {
            if (data.ticketId === activeTicketId) {
                setChatMessages(prev => {
                    if (data.message.sender === 'User' || data.message.sender === 'user') {
                        return prev;
                    }

                    const mapped = {
                        id: data.message.id || Date.now().toString(),
                        text: data.message.text,
                        sender: data.message.sender === 'Support' ? 'agent' : 'user',
                        time: data.message.time || new Date().toLocaleTimeString()
                    };

                    if (prev.some(m => m.id === mapped.id)) {
                        return prev;
                    }
                    return [...prev, mapped];
                });
            }
        };

        const onStatus = (data: { ticketId: string; status: string }) => {
            if (data.ticketId === activeTicketId && (data.status === 'resolved' || data.status === 'closed')) {
                setIsChatOpen(false);
                setActiveTicketId(null);
            }
        };

        socket.on('support:message', onMessage);
        socket.on('support:status', onStatus);

        return () => {
            socket.emit('support:leave', { ticketId: activeTicketId });
            socket.off('support:message', onMessage);
            socket.off('support:status', onStatus);
        };
    }, [socket, isConnected, activeTicketId]);

    const faqs = [
        { q: "How do I hire a freelancer?", a: "To hire a freelancer, browse our services or post a project brief. Once you find a freelancer you like, click 'Contact' or 'Hire' to start the process.", cat: "I'M A CLIENT" },
        { q: "Is my payment secure?", a: "Yes, FreelanceHub uses institutional-grade security for all transactions. Funds are held in escrow and only released when you approve the work.", cat: "BILLING & PAYMENTS" },
        { q: "How can I become a seller?", a: "Click on your avatar and select 'Become a Seller'. Follow the onboarding steps to set up your profile and start offering services.", cat: "I'M A SELLER" },
        { q: "How do I withdraw my earnings?", a: "Go to your Earnings dashboard. Once your pending clears (typically 3-7 days), you can withdraw via Bank Transfer or UPI.", cat: "BILLING & PAYMENTS" },
        { q: "What should I do in a dispute?", a: "If you have a disagreement, try to resolve it through the workroom first. If that fails, click 'Raise a Dispute' to involve our mediation team.", cat: "TRUST AND SAFETY" },
        { q: "Can I cancel an order?", a: "Orders can be cancelled by mutual agreement. If work has started, a partial refund may be issued based on progress.", cat: "TRUST AND SAFETY" }
    ];

    const supportCategories = [
        { title: "I'M A CLIENT", icon: User },
        { title: "I'M A SELLER", icon: Briefcase },
        { title: "TRUST AND SAFETY", icon: Shield },
        { title: "BILLING & PAYMENTS", icon: CreditCard }
    ];

    const filteredFaqs = useMemo(() => {
        return faqs.filter(f => {
            const matchesSearch = f.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
                f.a.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesCat = !selectedCategory || f.cat.toUpperCase() === selectedCategory.toUpperCase();
            return matchesSearch && matchesCat;
        });
    }, [searchQuery, selectedCategory]);

    const handleContactSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const form = e.target as HTMLFormElement;
        const category = (form.querySelector('select') as HTMLSelectElement).value;
        const message = (form.querySelector('textarea') as HTMLTextAreaElement).value;

        try {
            setSubmitting(true);
            await freelanceApi.createSupportTicket({
                category,
                message,
                type: 'email'
            });
            setIsContactOpen(false);
            setContactMessage("");
            alert("Support request sent! We'll get back to you shortly.");
        } catch (error: any) {
            console.error("Error submitting support ticket:", error);
            alert("Failed to send support request. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleChatSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!chatInput.trim()) return;

        const currentInput = chatInput;
        const newMessage = {
            id: Date.now(),
            text: currentInput,
            sender: "user",
            time: new Date().toLocaleTimeString()
        };
        setChatMessages(prev => [...prev, newMessage]);
        setChatInput("");

        try {
            if (!activeTicketId) {
                const ticket = await freelanceApi.createSupportTicket({
                    category: "Live Chat",
                    message: currentInput,
                    type: 'chat'
                });
                const newId = ticket._id || ticket.id;
                setActiveTicketId(typeof newId === 'string' ? newId : newId.toString());
            } else {
                await freelanceApi.replySupportTicket(activeTicketId, currentInput);
            }
        } catch (error) {
            console.error("Error sending chat message:", error);
        }
    };

    return (
        <div className="min-h-screen bg-[#FAFBFF] dark:bg-zinc-950 font-sans flex flex-col font-plus-jakarta mt-15">
            <MarketplaceHeader
                showSearch={false}
                title="Help Center"
                onBack={() => router.push('/')}
            />

            <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 pt-8 pb-24">

                {/* Hero Section */}
                <div className="bg-gradient-to-br from-[#EEF2FC] via-[#E8EDFA] to-[#DDE3F5] border border-white/60 rounded-[32px] p-10 md:p-14 lg:py-10 lg:px-20 mb-16 relative overflow-hidden flex flex-col md:flex-row items-center justify-between shadow-sm">

                    {/* Background decorations */}
                    <div className="absolute top-0 right-0 bottom-0 left-0 overflow-hidden pointer-events-none">
                        {/* Wavy line / curve (simulated with large rounded div) */}
                        <div className="absolute top-1/2 right-0 w-[800px] h-[800px] border border-indigo-200/50 rounded-full translate-x-[20%] -translate-y-1/2 opacity-60" />
                        <div className="absolute top-1/2 right-0 w-[600px] h-[600px] border border-indigo-200/50 rounded-full translate-x-[15%] -translate-y-1/2 opacity-60" />
                    </div>

                    <div className="relative z-10 w-full max-w-xl text-left">
                        <h1 className="text-display-h1 lg:text-[56px] font-extrabold text-[#111827] tracking-tight leading-[1.15] mb-5">
                            How can we<br />
                            <span className="text-[#635BFF]">help you</span> today?
                        </h1>
                        <p className="text-slate-500 text-body-reg mb-10 max-w-sm">
                            Find answers, get support, and manage your account with ease.
                        </p>

                        <div className="w-full max-w-md relative flex items-center bg-white rounded-full p-2 shadow-sm border border-slate-200/60">
                            <Search className="absolute left-6 text-indigo-500" size={20} />
                            <input
                                type="text"
                                placeholder="Search for answers, topics, keywords..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-transparent border-none py-3 pl-14 pr-16 text-slate-900 text-sm font-medium outline-none placeholder:text-slate-400"
                            />
                            <button className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#635BFF] hover:bg-indigo-700 active:scale-95 transition-all rounded-full flex items-center justify-center shadow-md">
                                <ArrowRight className="text-white w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* 3D Illustration Mockup */}
                    <div className="hidden md:flex relative z-10 w-[340px] h-[340px] items-center justify-center mr-8">
                        {/* Glass circle background */}
                        <div className="absolute inset-0 bg-white/20 backdrop-blur-xl border border-white/60 rounded-full shadow-[0_8px_32px_rgba(99,91,255,0.05)]" />

                        <div className="relative w-full h-full flex items-center justify-center">
                            {/* Back Icon (Question Mark) */}
                            <div className="absolute top-[25%] right-[20%] w-[110px] h-[110px] bg-white rounded-3xl rotate-[15deg] shadow-[0_15px_35px_rgba(0,0,0,0.06)] border border-slate-100 flex items-center justify-center z-10 transition-transform hover:rotate-[10deg] duration-500">
                                <div className="w-12 h-12 rounded-full bg-[#635BFF] flex items-center justify-center shadow-inner">
                                    <span className="text-white text-2xl font-bold font-sans">?</span>
                                </div>
                            </div>

                            {/* Front Icon (Chat Bubble) */}
                            <div className="absolute bottom-[20%] left-[20%] w-[130px] h-[130px] bg-gradient-to-tr from-[#554ce8] to-[#7b75ff] rounded-[32px] rotate-[-10deg] shadow-[0_20px_40px_rgba(99,91,255,0.3)] border border-[#7b75ff] flex items-center justify-center z-20 transition-transform hover:rotate-[-5deg] duration-500">
                                <MessageSquare className="text-white w-14 h-14" strokeWidth={2.5} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filter Bar */}
                <div className="flex flex-col md:flex-row md:items-center gap-3 mb-8 overflow-x-auto pb-2 scrollbar-hide pt-4">
                    <span className="text-[15px] font-bold text-slate-900 dark:text-zinc-100 whitespace-nowrap mr-3">Filter by topic</span>

                    <button
                        onClick={() => setSelectedCategory(null)}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all ${!selectedCategory
                            ? 'bg-[#635BFF] text-white shadow-md shadow-indigo-500/20'
                            : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                            }`}
                    >
                        <LayoutGrid size={16} /> All topics
                    </button>

                    {[
                        { title: "I'm a Client", icon: User, activeColor: "text-indigo-600 bg-indigo-50 border-indigo-200", iconColor: "text-indigo-500 bg-indigo-50", match: "I'M A CLIENT" },
                        { title: "I'm a Seller", icon: Briefcase, activeColor: "text-indigo-600 bg-indigo-50 border-indigo-200", iconColor: "text-indigo-500 bg-indigo-50", match: "I'M A SELLER" },
                        { title: "Trust & Safety", icon: Shield, activeColor: "text-indigo-600 bg-indigo-50 border-indigo-200", iconColor: "text-indigo-500 bg-indigo-50", match: "TRUST & SAFETY" },
                        { title: "Billing & Payments", icon: CreditCard, activeColor: "text-indigo-600 bg-indigo-50 border-indigo-200", iconColor: "text-indigo-500 bg-indigo-50", match: "BILLING & PAYMENTS" },
                        // { title: "Announcements", icon: AlertCircle, activeColor: "text-indigo-600 bg-indigo-50 border-indigo-200", iconColor: "text-indigo-500 bg-indigo-50", match: "ANNOUNCEMENTS" }
                    ].map((cat) => (
                        <button
                            key={cat.title}
                            onClick={() => setSelectedCategory(cat.match === "ANNOUNCEMENTS" ? null : cat.match)}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all border ${selectedCategory === cat.match
                                ? `${cat.activeColor} shadow-sm`
                                : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                                }`}
                        >
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${selectedCategory === cat.match ? 'bg-white/50' : cat.iconColor}`}>
                                <cat.icon size={14} className={selectedCategory === cat.match ? "" : cat.iconColor.split(' ')[0]} />
                            </div>
                            {cat.title}
                        </button>
                    ))}
                </div>

                {/* Popular articles & Contact Support */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-20">
                    <div className="lg:col-span-2">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-heading-h4 font-bold text-slate-900 dark:text-zinc-50 tracking-tight">Popular articles</h2>
                        </div>

                        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col">
                            {filteredFaqs.length > 0 ? filteredFaqs.slice(0, 6).map((faq, i) => (
                                <div key={faq.q} className="border-b border-slate-200/80 dark:border-zinc-800 last:border-none">
                                    <button
                                        onClick={() => setOpenFaq(openFaq === i ? null : i)}
                                        className="w-full flex items-center justify-between p-5 text-left cursor-pointer outline-none hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors group"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-500 flex items-center justify-center flex-shrink-0">
                                                <Mail size={16} />
                                            </div>
                                            <h3 className="text-body-sm font-bold text-slate-900 dark:text-zinc-50 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                                {faq.q}
                                            </h3>
                                        </div>
                                        <ChevronRight size={18} className={`text-slate-400 group-hover:text-indigo-500 transition-all duration-300 ${openFaq === i ? 'rotate-90 text-indigo-500' : ''}`} />
                                    </button>
                                    <AnimatePresence>
                                        {openFaq === i && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: "auto", opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="overflow-hidden"
                                            >
                                                <div className="px-5 pb-5 pt-1 pl-[68px] text-slate-500 dark:text-zinc-400 text-sm font-medium leading-relaxed">
                                                    {faq.a}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            )) : (
                                <div className="p-16 flex flex-col items-center justify-center text-center text-slate-500 dark:text-zinc-400">
                                    <FileQuestion className="w-12 h-12 mb-4 text-slate-300 dark:text-zinc-600" />
                                    <p className="text-base font-bold text-slate-900 dark:text-zinc-50">No matching articles found</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Can't find what you're looking for card */}
                    <div className="lg:col-span-1 mt-0 lg:mt-[52px]">
                        <div className="bg-[#F6F5FF] dark:bg-indigo-900/20 rounded-3xl p-8 flex flex-col items-center text-center h-full border border-indigo-50 dark:border-indigo-800/30 relative overflow-hidden">
                            <h3 className="text-xl font-bold text-slate-900 dark:text-zinc-50 mb-3 relative z-10">
                                Can't find what<br />you're looking for?
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-zinc-400 mb-8 relative z-10">
                                Our support team is here<br />to help you out.
                            </p>

                            <div className="flex-1 flex items-center justify-center mb-8 relative z-10">
                                <div className="w-32 h-32 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg border-4 border-indigo-200">
                                    <MessageSquare size={48} className="text-white" />
                                </div>
                            </div>

                            <button onClick={() => setIsContactOpen(true)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-md active:scale-95 relative z-10">
                                Contact Support
                            </button>
                        </div>
                    </div>
                </div>

                {/* Still need help? */}
                <div className="w-full mx-auto mb-2 pt-4">
                    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col">
                        <div className="p-12 md:p-16 lg:py-10 flex flex-col md:flex-row md:items-center justify-center md:gap-8 lg:gap-16">

                            {/* Left column */}
                            <div className="md:w-6/12 md:pr-20 mb-10 md:mb-0">
                                <span className="inline-block bg-[#F4F2FF] dark:bg-indigo-900/30 text-[#635BFF] dark:text-indigo-400 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-6">
                                    WE'RE HERE TO HELP
                                </span>
                                <h2 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-zinc-50 mb-4 tracking-tight">
                                    Still need help?
                                </h2>
                                <p className="text-slate-500 dark:text-zinc-400 text-base font-medium mb-4 leading-relaxed">
                                    Choose the best way to reach our support team. We're dedicated to providing you with the best possible assistance for any issues or questions you might have.
                                </p>
                                <p className="text-slate-500 dark:text-zinc-400 text-base font-medium leading-relaxed">
                                    Whether you need immediate help via live chat or prefer to send a detailed email, our expert team is ready and waiting to ensure your FreelanceHub experience is seamless and successful.
                                </p>
                            </div>

                            {/* Right Column - Stacked Support Options */}
                            <div className="md:w-5/12 flex flex-col gap-6 w-full">

                                {/* Email Support Card */}
                                <div className="border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-5 flex flex-col gap-6 bg-white dark:bg-zinc-900/50 shadow-sm transition-all hover:shadow-md">
                                    <div className="flex flex-row items-center text-left gap-5">
                                        <div className="w-14 h-14 rounded-2xl bg-[#F4F2FF] dark:bg-indigo-900/30 text-[#635BFF] flex items-center justify-center flex-shrink-0">
                                            <Mail size={32} strokeWidth={1.5} />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-50 mb-1">Email Support</h3>
                                            <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium">Send us a message and we'll get back to you within 24 hours.</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-center w-full dark:border-zinc-800/80">
                                        <button onClick={() => setIsContactOpen(true)} className="w-full sm:w-auto bg-[#635BFF] hover:bg-indigo-700 text-white font-bold text-[13px] py-3 px-8 rounded-md transition-all flex items-center justify-center gap-2 shadow-sm group mt-4">
                                            <Mail size={16} /> Send an email <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                                        </button>
                                    </div>
                                </div>

                                {/* Live Chat Card */}
                                <div className="border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-5 flex flex-col gap-6 bg-white dark:bg-zinc-900/50 shadow-sm transition-all hover:shadow-md">
                                    <div className="flex flex-row items-center text-left gap-5">
                                        <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] dark:bg-emerald-900/30 text-emerald-600 flex items-center justify-center flex-shrink-0">
                                            <MessageSquare size={32} strokeWidth={1.5} />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-50 mb-1">Live Chat</h3>
                                            <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium">Chat with our support agents in real-time for immediate help.</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-center w-full dark:border-zinc-800/80">
                                        <button onClick={() => setIsChatOpen(true)} className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[13px] py-3 px-8 rounded-md transition-all flex items-center justify-center gap-2 shadow-sm group mt-4">
                                            <MessageSquare size={16} /> Start live chat <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                                        </button>
                                    </div>
                                </div>

                            </div>
                        </div>

                        {/* Footer Strip */}
                        <div className="bg-[#F8F9FE] dark:bg-zinc-950 p-5 px-8 md:px-12 flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 dark:border-zinc-800">
                            <div className="flex items-center gap-2.5 text-[13px] text-slate-500 dark:text-zinc-400 font-medium mb-3 sm:mb-0">
                                <ShieldCheck size={18} className="text-[#635BFF] dark:text-indigo-400" strokeWidth={2} />
                                Your conversations are secure and private.
                            </div>
                            <div className="flex items-center gap-2.5 text-[13px] text-slate-500 dark:text-zinc-400 font-medium">
                                <Clock size={18} className="text-[#635BFF] dark:text-indigo-400" strokeWidth={2} />
                                Support is available <span className="text-[#635BFF] font-bold">24/7</span>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            <SharedFooter />

            {/* Contact Us Modal */}
            <AnimatePresence>
                {isContactOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-10">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsContactOpen(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white dark:bg-zinc-900 w-full max-w-[540px] rounded-2xl shadow-xl border border-slate-200/80 dark:border-zinc-800 relative overflow-hidden flex flex-col z-[101]"
                        >
                            <div className="p-8 md:p-10 relative">

                                <div className="flex items-center gap-5 mb-6">
                                    <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center border border-indigo-100 dark:border-indigo-800/30 flex-shrink-0">
                                        <FileText size={26} strokeWidth={2.5} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 mb-1.5">Submit a ticket</h2>
                                        <p className="text-slate-500 dark:text-zinc-400 font-medium text-[15px]">Share your details and we'll reach out shortly.</p>
                                    </div>
                                </div>

                                {/* Divider with purple accent */}
                                <div className="flex w-full mb-8">
                                    <div className="h-[3px] w-16 bg-indigo-600 rounded-l-full"></div>
                                    <div className="h-[3px] flex-1 bg-slate-100 dark:bg-zinc-800 rounded-r-full"></div>
                                </div>

                                <form onSubmit={handleContactSubmit} className="space-y-6">
                                    <div className="space-y-5">
                                        <div>
                                            <label className="block text-[13px] font-bold text-slate-800 dark:text-zinc-200 mb-2">Issue category</label>
                                            <div className="relative">
                                                <select className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-md px-4 py-2.5 text-slate-900 dark:text-zinc-50 text-sm font-medium outline-none focus:border-indigo-500 transition-all appearance-none shadow-sm cursor-pointer">
                                                    <option>Account Support</option>
                                                    <option>Billing & Payments</option>
                                                    <option>Technical Issues</option>
                                                    <option>Safety Concerns</option>
                                                </select>
                                                <ChevronDown size={20} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                            <div>
                                                <label className="block text-[13px] font-bold text-slate-800 dark:text-zinc-200 mb-2">Full name</label>
                                                <input type="text" placeholder="Julianne Smith" required className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-md px-4 py-2.5 text-slate-900 dark:text-zinc-50 text-sm font-medium outline-none focus:border-indigo-500 transition-all shadow-sm" />
                                            </div>
                                            <div>
                                                <label className="block text-[13px] font-bold text-slate-800 dark:text-zinc-200 mb-2">Email address</label>
                                                <input type="email" placeholder="j.smith@freelancehub.com" required className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-md px-4 py-2.5 text-slate-900 dark:text-zinc-50 text-sm font-medium outline-none focus:border-indigo-500 transition-all shadow-sm" />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-[13px] font-bold text-slate-800 dark:text-zinc-200 mb-2">Message</label>
                                            <div className="relative">
                                                <textarea
                                                    rows={4}
                                                    value={contactMessage}
                                                    onChange={(e) => setContactMessage(e.target.value)}
                                                    maxLength={2000}
                                                    placeholder="How can we help you today?"
                                                    required
                                                    className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-md px-4 py-2.5 pb-7 text-slate-900 dark:text-zinc-50 text-sm font-medium outline-none focus:border-indigo-500 transition-all resize-none shadow-sm"
                                                />
                                                <span className="absolute bottom-3 right-4 text-xs font-medium text-slate-400 pointer-events-none">
                                                    {contactMessage.length}/2000
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 mt-8 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setIsContactOpen(false)}
                                            className="w-full py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 font-bold text-[15px] rounded-md hover:bg-slate-50 dark:hover:bg-zinc-800 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-sm"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="w-full py-2.5 bg-[#4F46E5] text-white font-bold text-[15px] rounded-md hover:bg-indigo-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-md shadow-indigo-600/20"
                                        >
                                            Submit ticket
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Support Chat Modal */}
            <AnimatePresence>
                {isChatOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-10">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsChatOpen(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white dark:bg-zinc-900 w-full max-w-3xl h-[80vh] max-h-[750px] rounded-md shadow-lg border border-slate-200/80 dark:border-zinc-800 relative overflow-hidden flex flex-col z-[101]"
                        >
                            <div className="p-6 border-b border-slate-200/80 dark:border-zinc-800 flex items-center justify-between flex-shrink-0">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold relative">
                                        A
                                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-zinc-900 rounded-full" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-900 dark:text-zinc-50">Support Agent</h3>
                                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Typically replies in 5 mins</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsChatOpen(false)}
                                    className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-zinc-50 transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 bg-slate-50 dark:bg-zinc-950/50">
                                {chatMessages.map(msg => (
                                    <div key={msg.id} className={`flex gap-3 ${msg.sender === "user" ? "flex-row-reverse" : ""}`}>
                                        <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-slate-400 bg-slate-200 dark:bg-zinc-800 text-xs font-bold">
                                            {msg.sender === "agent" ? "A" : "U"}
                                        </div>
                                        <div className={`space-y-1 ${msg.sender === "user" ? "text-left break-all" : ""}`}>
                                            <div className={`px-4 py-3 rounded-md text-sm shadow-sm ${msg.sender === "agent"
                                                ? "bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-tl-sm text-slate-700 dark:text-zinc-300"
                                                : "bg-indigo-600 text-white rounded-tr-sm"
                                                }`}>
                                                <p className="leading-relaxed max-w-sm">
                                                    {msg.text}
                                                </p>
                                            </div>
                                            <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium mx-1">{msg.sender === "agent" ? "Agent" : "You"} • {msg.time}</p>
                                        </div>
                                    </div>
                                ))}
                                <div ref={chatEndRef} />
                            </div>

                            <div className="p-4 border-t border-slate-200/80 dark:border-zinc-800 flex-shrink-0 bg-white dark:bg-zinc-900">
                                <form onSubmit={handleChatSubmit} className="relative flex items-center gap-2">
                                    <div className="relative flex-1">
                                        <input
                                            type="text"
                                            placeholder="Type a message..."
                                            value={chatInput}
                                            onChange={(e) => setChatInput(e.target.value)}
                                            className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-md py-2.5 pl-10 pr-4 text-slate-900 dark:text-zinc-50 font-medium outline-none focus:border-indigo-400 transition-all text-sm"
                                        />
                                        <button type="button" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300 transition-colors">
                                            <Paperclip size={16} />
                                        </button>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={!chatInput.trim()}
                                        className="w-10 h-10 flex-shrink-0 bg-indigo-600 rounded-md flex items-center justify-center text-white shadow-sm hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-50"
                                    >
                                        <Send size={16} className="-ml-0.5" />
                                    </button>
                                </form>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default function SupportPage() {
    return (
        <Suspense fallback={null}>
            <SupportPageContent />
        </Suspense>
    );
}
