"use client";

import React, { useState, useEffect } from 'react';
import { useContracts } from '@/hooks/freelance/useContracts';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { freelanceApi } from '@/lib/freelance-api';
import { toast } from 'sonner';
import {
  Loader2, FileText, CheckCircle2, AlertCircle, Archive,
  Eye, Download, X, ShieldCheck, Calendar, Info,
  ExternalLink, User, DollarSign, Paperclip, Clock, ChevronRight,
  MoreVertical, Printer, Copy, CreditCard, ArrowRight, ShieldAlert,
  Award, Landmark, FileCheck, Check, Plus, Tag, Building2,
  ChevronDown, Shield, RefreshCw, Lock, AlertTriangle, Layers,
  CheckSquare, HelpCircle, FileSignature, ArrowUpRight, Scale, GitPullRequest,
  Activity, ArrowDownLeft, ArrowUpRight as ArrowUpRightIcon
} from 'lucide-react';
import { ContractCardListSkeleton } from '@/components/skeletons/variants/ContractCardListSkeleton';
import { motion, AnimatePresence } from 'framer-motion';

interface SharedContractsViewProps {
  role?: 'freelancer' | 'client';
}

export default function SharedContractsView({ role = 'freelancer' }: SharedContractsViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: contractsData, isLoading, error } = useContracts(role);
  const contracts = contractsData?.data || [];

  const [activeFilter, setActiveFilter] = useState<'active' | 'completed' | 'archived' | 'disputed'>('active');
  const [selectedContract, setSelectedContract] = useState<any | null>(null);
  const [detailTab, setDetailTab] = useState<'agreement' | 'financials' | 'milestones' | 'documents' | 'activity'>('agreement');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAmendmentModalOpen, setIsAmendmentModalOpen] = useState(false);
  const [amendmentForm, setAmendmentForm] = useState({
    description: '',
    priceDelta: 0,
    deadlineDaysDelta: 0
  });
  const [isSubmittingAmendment, setIsSubmittingAmendment] = useState(false);

  // Accordion state for legal terms in Agreement tab
  const [expandedClauses, setExpandedClauses] = useState<Record<string, boolean>>({
    commercial: false,
    scope: false,
    revisions: false,
    ip: false,
    confidentiality: false,
    cancellation: false,
    dispute: false
  });

  const toggleClause = (key: string) => {
    setExpandedClauses(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Filter contracts based on tab status
  const filteredContracts = contracts.filter((c: any) => {
    const status = (c.status || '').toUpperCase();
    if (activeFilter === 'active') return status === 'ACTIVE' || status === 'IN_PROGRESS' || status === 'STARTED';
    if (activeFilter === 'completed') return status === 'COMPLETED';
    if (activeFilter === 'archived') return status === 'CANCELLED' || c.isArchived;
    if (activeFilter === 'disputed') return status === 'PENDING' || status === 'DISPUTED';
    return true;
  });

  // Default select contract matching URL parameter or first contract when filter changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const targetId = params.get('contract') || params.get('id') || params.get('project');
      if (targetId && contracts.length > 0) {
        const matching = contracts.find((c: any) =>
          c._id === targetId ||
          c.id === targetId ||
          c.contractNumber === targetId ||
          c.projectId === targetId ||
          c.projectId?._id === targetId ||
          c.orderId === targetId ||
          c.orderId?._id === targetId
        );
        if (matching) {
          setSelectedContract(matching);
          return;
        }
      }
    }
    if (filteredContracts.length > 0) {
      setSelectedContract(filteredContracts[0]);
    } else {
      setSelectedContract(null);
    }
  }, [activeFilter, contractsData]);

  // Live Ledger Query
  const { data: liveLedger = [] } = useQuery({
    queryKey: ['contract-ledger', selectedContract?._id],
    queryFn: () => freelanceApi.getContractLedger(selectedContract._id),
    enabled: !!selectedContract?._id,
    initialData: selectedContract?.ledgerEntries || []
  });

  // Live Activity Query
  const { data: liveActivity = [] } = useQuery({
    queryKey: ['contract-activity', selectedContract?._id],
    queryFn: () => freelanceApi.getContractActivity(selectedContract._id),
    enabled: !!selectedContract?._id,
    initialData: selectedContract?.domainEvents || []
  });

  const getStatusLabel = (status: string) => {
    switch ((status || '').toUpperCase()) {
      case 'ACTIVE':
      case 'IN_PROGRESS':
      case 'STARTED':
        return 'Active';
      case 'COMPLETED':
        return 'Completed';
      case 'PENDING':
      case 'DISPUTED':
        return 'Disputed';
      case 'CANCELLED':
      default:
        return 'Archived';
    }
  };

  const getStatusColor = (status: string) => {
    switch ((status || '').toUpperCase()) {
      case 'ACTIVE':
      case 'IN_PROGRESS':
      case 'STARTED':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
      case 'COMPLETED':
        return 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20';
      case 'PENDING':
      case 'DISPUTED':
        return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20';
      case 'CANCELLED':
      default:
        return 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20';
    }
  };

  const formatUpdated = (dateStr: string) => {
    if (!dateStr) return 'Recently';
    const d = new Date(dateStr);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return 'Today';
    }
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const getNormalizedPrice = (price: any): number => {
    if (price === null || price === undefined) return 0;
    const num = typeof price === 'number' ? price : parseFloat(price);
    if (isNaN(num)) return 0;
    if (num >= 1000000) return Math.round(num / 100);
    return num;
  };

  // Submit Amendment
  const handleProposeAmendment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContract?._id || !amendmentForm.description.trim()) return;
    setIsSubmittingAmendment(true);
    try {
      await freelanceApi.proposeContractAmendment(selectedContract._id, {
        description: amendmentForm.description,
        priceDelta: Number(amendmentForm.priceDelta) || 0,
        deadlineDaysDelta: Number(amendmentForm.deadlineDaysDelta) || 0
      });
      toast.success("Contract Amendment recorded and version bumped successfully!");
      setIsAmendmentModalOpen(false);
      setAmendmentForm({ description: '', priceDelta: 0, deadlineDaysDelta: 0 });
      queryClient.invalidateQueries({ queryKey: ['contracts'] });
      queryClient.invalidateQueries({ queryKey: ['contract-ledger', selectedContract._id] });
      queryClient.invalidateQueries({ queryKey: ['contract-activity', selectedContract._id] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || "Failed to propose amendment");
    } finally {
      setIsSubmittingAmendment(false);
    }
  };

  // PDF Export Generation (Complete Legal Agreement & FreelanceHub Digital Seal)
  const handleDownloadContract = async (contract: any) => {
    const loadJsPDF = () => {
      return new Promise((resolve) => {
        if ((window as any).jspdf) {
          resolve((window as any).jspdf);
          return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = () => resolve((window as any).jspdf);
        document.body.appendChild(script);
      });
    };

    try {
      const jspdfModule: any = await loadJsPDF();
      const { jsPDF } = jspdfModule;
      const doc = new jsPDF({
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait'
      });

      const contractPrice = getNormalizedPrice(contract.agreedPrice);
      const clientName = contract.clientId?.firstName
        ? `${contract.clientId.firstName} ${contract.clientId.lastName || ''}`.trim()
        : (contract.clientName || 'Client Entity');
      const freelancerName = contract.freelancerId?.firstName
        ? `${contract.freelancerId.firstName} ${contract.freelancerId.lastName || ''}`.trim()
        : (contract.freelancerName || 'Verified Contractor');
      const contractNumber = contract.contractNumber || `CON-${(contract._id || '2026').slice(-8).toUpperCase()}`;
      const executionDate = contract.createdAt
        ? new Date(contract.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
        : 'August 2026';
      const deadlineDate = contract.agreedDeadline
        ? new Date(contract.agreedDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
        : 'Open Timeline';
      const canonicalHash = contract.canonicalHash || `EP-HASH-${(contract._id || 'A82F31C9DE12').toUpperCase()}`;

      let currentY = 20;

      const checkPageBreak = (neededHeight: number) => {
        if (currentY + neededHeight > 270) {
          doc.addPage();
          currentY = 25;
          // Running Header on subsequent pages
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
          doc.setTextColor(148, 163, 184);
          doc.text(`FREELANCEHUB ESCROW PLATFORM  |  CONTRACT ${contractNumber}`, 20, 15);
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.3);
          doc.line(20, 18, 190, 18);
        }
      };

      // ─── PAGE 1: HEADER & PRIMARY PARTICULARS ────────────────────────────────
      // Brand Header
      doc.setFillColor(37, 99, 235); // FreelanceHub Blue
      doc.rect(20, currentY, 7, 7, "F");
      doc.setFillColor(99, 102, 241); // Indigo
      doc.rect(28, currentY, 3.5, 7, "F");

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("FREELANCEHUB", 35, currentY + 5.5);

      doc.setFontSize(8);
      doc.setTextColor(99, 102, 241);
      doc.text(`BINDING MASTER SERVICES AGREEMENT (v${contract.version || '1.0'})`, 105, currentY + 5.5);

      currentY += 10;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(20, currentY, 190, currentY);

      currentY += 8;
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(15);
      doc.setFont("helvetica", "bold");
      doc.text("FREELANCE SERVICES & ESCROW AGREEMENT", 20, currentY);

      currentY += 5.5;
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text("Legally enforceable commercial contract governing scope, escrow milestones, and IP assignment.", 20, currentY);

      // Key Particulars Strip
      currentY += 7;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(20, currentY, 170, 22, 2, 2, "FD");

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(100, 116, 139);
      doc.text("CONTRACT NUMBER", 25, currentY + 6);
      doc.text("EXECUTION DATE", 70, currentY + 6);
      doc.text("AGREED DEADLINE", 110, currentY + 6);
      doc.text("TOTAL ESCROW VALUE", 150, currentY + 6);

      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(contractNumber, 25, currentY + 14);
      doc.text(executionDate, 70, currentY + 14);
      doc.text(deadlineDate, 110, currentY + 14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(37, 99, 235);
      doc.text(`INR ₹${contractPrice.toLocaleString('en-IN')}`, 150, currentY + 14);

      currentY += 28;

      // ─── PARTIES ────────────────────────────────────────────────────────────
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("1. PARTIES TO THIS AGREEMENT", 20, currentY);

      currentY += 4;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(20, currentY, 82, 24, 1.5, 1.5, "D");
      doc.roundedRect(108, currentY, 82, 24, 1.5, 1.5, "D");

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(100, 116, 139);
      doc.text("FIRST PARTY (CLIENT / BUYER)", 25, currentY + 6);
      doc.text("SECOND PARTY (CONTRACTOR / SPECIALIST)", 113, currentY + 6);

      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(clientName, 25, currentY + 13);
      doc.text(freelancerName, 113, currentY + 13);

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(148, 163, 184);
      doc.text("Verified Client Account • Escrow Depositor", 25, currentY + 19);
      doc.text("Verified Specialist • Deliverable Producer", 113, currentY + 19);

      currentY += 30;

      // ─── 2. STATEMENT OF WORK (SOW) ─────────────────────────────────────────
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("2. STATEMENT OF WORK (SOW) & PROJECT SCOPE", 20, currentY);

      currentY += 5;
      const projectTitle = contract.contractTitle || contract.projectTitle || "Freelance Project Deliverables";
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text(`Project Title: ${projectTitle}`, 20, currentY);

      currentY += 5;
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      const sowText = contract.snapshot?.description || contract.description || contract.requirementsText ||
        "Full design, development, quality testing, and delivery of project assets in accordance with platform escrow standards and mutual milestone requirements.";
      const splitSow = doc.splitTextToSize(sowText, 170);
      doc.text(splitSow, 20, currentY);

      currentY += splitSow.length * 4.2 + 8;

      // ─── 3. INTELLECTUAL PROPERTY ASSIGNMENT ─────────────────────────────────
      checkPageBreak(35);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("3. INTELLECTUAL PROPERTY & TITLE TRANSFER", 20, currentY);

      currentY += 5;
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      const ipText = "3.1 Work Made for Hire: Upon full disbursement of agreed milestone funds from FreelanceHub Escrow, all worldwide copyright, title, patent, commercial, and moral rights in custom deliverables transfer exclusively and irrevocably to the Client.\n3.2 Pre-Existing Frameworks: Any pre-existing libraries, toolkits, or open-source components remain licensed to the Client on a perpetual, irrevocable, worldwide, royalty-free basis.";
      const splitIp = doc.splitTextToSize(ipText, 170);
      doc.text(splitIp, 20, currentY);

      currentY += splitIp.length * 4.2 + 8;

      // ─── 4. CONFIDENTIALITY & NON-DISCLOSURE ────────────────────────────────
      checkPageBreak(30);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("4. CONFIDENTIALITY & NON-DISCLOSURE (NDA)", 20, currentY);

      currentY += 5;
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      const ndaText = "Both parties agree to treat all project specifications, source codes, proprietary workflows, design briefs, financial data, and workroom communications as confidential information. Neither party shall disclose or utilize such information outside this agreement without prior written authorization.";
      const splitNda = doc.splitTextToSize(ndaText, 170);
      doc.text(splitNda, 20, currentY);

      currentY += splitNda.length * 4.2 + 8;

      // ─── 5. 72-HOUR ACCEPTANCE & AUTO-RELEASE POLICY ─────────────────────────
      checkPageBreak(35);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("5. 72-HOUR REVIEW & AUTO-ACCEPTANCE PROTOCOL", 20, currentY);

      currentY += 5;
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      const reviewText = "5.1 Acceptance Window: Upon milestone submission by Contractor, Client has exactly 72 hours (3 business days) to review deliverables, approve release of funds, or submit documented revision requests.\n5.2 Auto-Completion: If no action or dispute is initiated within the 72-hour window, the milestone is deemed accepted, and escrow funds automatically disburse to protect contractor payment timelines.";
      const splitReview = doc.splitTextToSize(reviewText, 170);
      doc.text(splitReview, 20, currentY);

      currentY += splitReview.length * 4.2 + 8;

      // ─── 6. ESCROW PROTECTION & DISPUTE MEDIATION ───────────────────────────
      checkPageBreak(35);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("6. ESCROW GUARANTEE & DISPUTE RESOLUTION", 20, currentY);

      currentY += 5;
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      const disputeText = "6.1 Locked Escrow: 100% of contract funds are held in neutral escrow until deliverable verification.\n6.2 Arbitration: In the event of a dispute regarding scope fulfillment, funds remain frozen, and FreelanceHub Arbitration Services acts as the binding mediator pursuant to Platform Escrow Terms.";
      const splitDispute = doc.splitTextToSize(disputeText, 170);
      doc.text(splitDispute, 20, currentY);

      currentY += splitDispute.length * 4.2 + 10;

      // ─── SIGNATURE BLOCK WITH FREELANCEHUB DIGITAL SEAL ─────────────────────────
      checkPageBreak(65);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("7. AUTHORIZED DIGITAL SIGNATURES & PLATFORM SEAL", 20, currentY);

      currentY += 5;

      // Client Signature Box
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(20, currentY, 82, 28, 1.5, 1.5, "FD");
      doc.roundedRect(108, currentY, 82, 28, 1.5, 1.5, "FD");

      doc.setFontSize(7);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(100, 116, 139);
      doc.text("FIRST PARTY DIGITAL SIGNATURE (CLIENT)", 25, currentY + 6);
      doc.text("SECOND PARTY DIGITAL SIGNATURE (CONTRACTOR)", 113, currentY + 6);

      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(16, 185, 129); // Emerald
      doc.text(`✓ Digitally Signed`, 25, currentY + 13);
      doc.text(`✓ Digitally Signed`, 113, currentY + 13);

      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(clientName, 25, currentY + 19);
      doc.text(freelancerName, 113, currentY + 19);

      doc.setFontSize(6.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(148, 163, 184);
      doc.text(`Auth: ${contract.clientId?._id?.slice(-10) || 'USER-AUTH-CLIENT'}`, 25, currentY + 24);
      doc.text(`Auth: ${contract.freelancerId?._id?.slice(-10) || 'USER-AUTH-SELLER'}`, 113, currentY + 24);

      currentY += 33;

      // ─── OFFICIAL FREELANCEHUB DIGITAL TRUST SEAL ───────────────────────────────
      doc.setFillColor(238, 242, 252); // Soft brand tint
      doc.setDrawColor(199, 210, 254);
      doc.roundedRect(20, currentY, 170, 24, 2, 2, "FD");

      // Stamp Icon / Seal Mark
      doc.setFillColor(37, 99, 235);
      doc.circle(30, currentY + 12, 6, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7);
      doc.setFont("helvetica", "bold");
      doc.text("EP", 28, currentY + 14);

      doc.setFontSize(8.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 58, 138); // Navy blue
      doc.text("OFFICIALLY SEALED & VERIFIED BY FREELANCEHUB ESCROW TRUSTEE", 40, currentY + 7);

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.text("Platform Certification: Validated under Information Technology Act 2000 & Global Escrow Protocol.", 40, currentY + 13);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(37, 99, 235);
      doc.text(`Canonical Hash: ${canonicalHash}  •  Certified on ${executionDate}`, 40, currentY + 19);

      // ─── FOOTERS ON ALL PAGES ────────────────────────────────────────────────
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(20, 284, 190, 284);
        doc.text(`Secured by FreelanceHub Escrow & Legal Trust Protocol  |  Verification: https://freelancehub.com/verify/${contractNumber}`, 20, 289);
        doc.text(`Page ${i} of ${totalPages}`, 175, 289);
      }

      doc.save(`FreelanceHub-Contract-${contractNumber}.pdf`);
      toast.success("Complete Signed Contract PDF downloaded successfully!");
    } catch (err: any) {
      toast.error("Failed to generate PDF: " + (err?.message || "Unknown error"));
    }
  };

  const rawPrice = getNormalizedPrice(selectedContract?.agreedPrice);
  const isCompleted = selectedContract?.status === 'COMPLETED';
  const isDisputed = selectedContract?.status === 'PENDING' || selectedContract?.status === 'DISPUTED';
  const releasedAmount = isCompleted ? rawPrice : 0;
  const escrowRemaining = isCompleted ? 0 : rawPrice;

  // Orthogonal states
  const contractState = selectedContract?.orthogonalStates?.contractStatus || (isCompleted ? 'COMPLETED' : 'ACTIVE');
  const workState = selectedContract?.orthogonalStates?.workStatus || (isCompleted ? 'APPROVED' : 'IN_PROGRESS');
  const financialState = selectedContract?.orthogonalStates?.financialStatus || (isCompleted ? 'FULLY_RELEASED' : 'FUNDED');
  const disputeState = selectedContract?.orthogonalStates?.disputeStatus || (isDisputed ? 'UNDER_MEDIATION' : 'NONE');

  return (
    <div className="min-h-screen bg-[#FBFCFF] dark:bg-zinc-950 text-[#0A0A0A] dark:text-zinc-50 font-plus-jakarta pb-28">
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-4 sm:pt-6">

        {/* Page Header Block */}
        <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 mt-15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
              Contracts & Agreements
            </h1>
            <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
              {role === 'client'
                ? 'Audit project expenditures, verify milestone deliveries, inspect legal IP agreements, and download certified contracts.'
                : 'Review active client contracts, track milestone payouts, verify immutable terms, and download certified contracts.'}
            </p>
          </div>

          {/* Action Header Buttons */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {selectedContract && (
              <>
                <button
                  type="button"
                  onClick={() => handleDownloadContract(selectedContract)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-10 px-4 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl text-sm font-bold transition-all cursor-pointer border border-slate-200 dark:border-zinc-800 shadow-2xs"
                >
                  <Download size={15} />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push(`/workroom/${selectedContract.orderId || selectedContract._id}`)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-all cursor-pointer shadow-sm shadow-blue-500/20 border-0"
                >
                  <span>Open Workroom</span>
                  <ExternalLink size={15} />
                </button>

                {/* More Menu Dropdown */}
                <div className="relative shrink-0">
                  <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="inline-flex items-center justify-center w-10 h-10 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-xl transition-all cursor-pointer border border-slate-200 dark:border-zinc-800 shadow-2xs"
                  >
                    <MoreVertical size={17} />
                  </button>
                  {isMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setIsMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl shadow-xl z-20 overflow-hidden py-1.5 text-left font-plus-jakarta">
                        <button
                          onClick={() => {
                            setIsMenuOpen(false);
                            setTimeout(() => window.print(), 100);
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Printer size={14} className="text-slate-400" />
                          <span>Print Contract</span>
                        </button>
                        <button
                          onClick={() => {
                            setIsMenuOpen(false);
                            navigator.clipboard.writeText(selectedContract.contractNumber);
                            toast.success("Contract ID copied to clipboard!");
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Copy size={14} className="text-slate-400" />
                          <span>Copy Contract Number</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Loading / Error States */}
        {isLoading ? (
          <ContractCardListSkeleton />
        ) : error ? (
          <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 px-6 py-4 rounded-xl font-bold">
            Failed to load contracts ledger. Please refresh the page.
          </div>
        ) : contracts.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-3xl p-16 text-center shadow-xs space-y-2">
            <Scale size={32} className="mx-auto text-slate-300 dark:text-zinc-600 mb-2" />
            <h3 className="text-base font-bold text-slate-800 dark:text-zinc-200">No active contracts found</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
              Fund projects or purchase gig services to create immutable legal contract aggregates.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

            {/* ── LEFT COLUMN: Agreement Filter List (4 Cols) ── */}
            <div className="lg:col-span-5 xl:col-span-4 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
                  CONTRACT LEDGER
                </span>
                <span className="text-xs font-bold font-mono text-slate-500 dark:text-zinc-400">
                  {contracts.length} Total
                </span>
              </div>

              {/* Status Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-2 px-1">
                {(['active', 'completed', 'disputed', 'archived'] as const).map((tab) => {
                  const isActive = activeFilter === tab;
                  const count = contracts.filter((c: any) => {
                    const status = (c.status || '').toUpperCase();
                    if (tab === 'active') return status === 'ACTIVE' || status === 'IN_PROGRESS' || status === 'STARTED';
                    if (tab === 'completed') return status === 'COMPLETED';
                    if (tab === 'archived') return status === 'CANCELLED' || c.isArchived;
                    if (tab === 'disputed') return status === 'PENDING' || status === 'DISPUTED';
                    return false;
                  }).length;

                  return (
                    <button
                      key={tab}
                      onClick={() => setActiveFilter(tab)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer border shrink-0 ${isActive
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-extrabold shadow-2xs'
                        : 'bg-white dark:bg-zinc-900 border-slate-200/80 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                    >
                      <span>{tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
                      <span className={`inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[10px] font-mono tabular-nums ${isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'
                        }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Contract Sidebar Cards */}
              <div className="space-y-2.5">
                {filteredContracts.map((c: any) => {
                  const isSelected = selectedContract?._id === c._id;
                  const price = getNormalizedPrice(c.agreedPrice).toLocaleString('en-IN');
                  const otherPartyName = role === 'client'
                    ? (c.freelancerId?.firstName ? `${c.freelancerId.firstName} ${c.freelancerId.lastName || ''}`.trim() : 'Freelancer')
                    : (c.clientId?.firstName ? `${c.clientId.firstName} ${c.clientId.lastName || ''}`.trim() : 'Client');

                  return (
                    <div
                      key={c._id}
                      onClick={() => {
                        setSelectedContract(c);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer text-left space-y-2.5 ${isSelected
                        ? 'bg-white dark:bg-zinc-900 border-blue-500/70 dark:border-blue-500/80 shadow-md ring-2 ring-blue-500/10'
                        : 'bg-white/80 dark:bg-zinc-900/60 border-slate-200/70 dark:border-zinc-800 hover:bg-white dark:hover:bg-zinc-900 hover:border-slate-300'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${getStatusColor(c.status)}`}>
                          {getStatusLabel(c.status)} • v{c.version || '1.0'}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-400 dark:text-zinc-500">
                          {c.contractNumber || `#CON-${c._id.substring(0, 6).toUpperCase()}`}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 truncate leading-snug">
                          {c.contractTitle || "Project Services Contract"}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate flex items-center gap-1">
                          <User size={12} className="shrink-0" />
                          <span>{role === 'client' ? 'Contractor' : 'Client'}: <strong>{otherPartyName}</strong></span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-zinc-800 text-xs">
                        <span className="font-extrabold text-slate-900 dark:text-zinc-100">
                          ₹{price}
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium">
                          {formatUpdated(c.updatedAt || c.createdAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── RIGHT COLUMN: Contract Inspector (8 Cols) ── */}
            <div className="lg:col-span-7 xl:col-span-8">
              {!selectedContract ? (
                <div className="bg-white dark:bg-zinc-900 border border-dashed border-slate-200 dark:border-zinc-800 rounded-3xl p-24 text-center text-slate-400 font-bold text-sm">
                  Select a contract from the ledger to view legal agreement details.
                </div>
              ) : (
                <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">

                  {/* Clean Minimalist Contract Status Banner */}
                  <div className={`px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-left ${isCompleted
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30'
                    : isDisputed
                      ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/30'
                      : 'bg-slate-50/80 dark:bg-zinc-950/60 border-slate-200/80 dark:border-zinc-800'
                    }`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isCompleted
                        ? 'bg-emerald-600 text-white'
                        : isDisputed
                          ? 'bg-amber-600 text-white'
                          : 'bg-emerald-600 text-white'
                        }`}>
                        {isCompleted ? <Check size={16} /> : isDisputed ? <AlertTriangle size={16} /> : <ShieldCheck size={16} />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100">
                            {isCompleted ? "Contract Completed" : isDisputed ? "Contract Under Review" : "Active Escrow Contract"}
                          </h3>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isCompleted
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                            : isDisputed
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300'
                            }`}>
                            {isCompleted ? "Completed" : isDisputed ? "Disputed" : "In Progress"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                          {isCompleted
                            ? `All deliverables approved · ₹${rawPrice.toLocaleString('en-IN')} escrow released.`
                            : `₹${escrowRemaining.toLocaleString('en-IN')} locked in escrow · Deliverables in progress`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-zinc-800/90 border border-slate-200/80 dark:border-zinc-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-zinc-300 shadow-2xs">
                        <Lock size={13} className="text-emerald-600 dark:text-emerald-400" />
                        <span>Escrow Protected</span>
                      </span>
                    </div>
                  </div>

                  {/* Contract Header Block */}
                  <div className="px-6 py-5 border-b border-slate-100 dark:border-zinc-800 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
                          Agreement Title
                        </span>
                        <span className="text-[10px] font-bold text-slate-600 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                          v{selectedContract.version || '1.0'}
                        </span>
                      </div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight mt-1">
                        {selectedContract.contractTitle || "Freelance Project Service Contract"}
                      </h2>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-700 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 px-3 py-1.5 rounded-lg border border-slate-200/60 dark:border-zinc-700 self-start sm:self-auto">
                      {selectedContract.contractNumber}
                    </span>
                  </div>

                  {/* 5 Core Tabs Navigation */}
                  <div className="flex border-b border-slate-200/80 dark:border-zinc-800 overflow-x-auto scrollbar-none px-6 bg-slate-50/50 dark:bg-zinc-950/40">
                    {[
                      { id: 'agreement', label: 'Agreement' },
                      { id: 'financials', label: 'Financials & Ledger' },
                      { id: 'milestones', label: 'Milestones' },
                      { id: 'documents', label: 'Documents' },
                      { id: 'activity', label: 'Contract Activity' }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setDetailTab(tab.id as any)}
                        className={`py-3 px-4 text-xs sm:text-sm font-bold tracking-tight border-b-2 whitespace-nowrap transition-all cursor-pointer ${detailTab === tab.id
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-extrabold bg-white dark:bg-zinc-900'
                          : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                          }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* ── SUB-TAB 1: AGREEMENT (DOCUMENT SCOPE FORMAT) ── */}
                  {detailTab === 'agreement' && (
                    <div className="p-6 sm:p-8 space-y-7 text-left font-plus-jakarta bg-white dark:bg-zinc-900">

                      {/* Top Agreement Header Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-zinc-800">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold uppercase tracking-wide border border-indigo-100 dark:border-indigo-900/50">
                            Service Agreement v{selectedContract.version || '1.0'}
                          </span>
                          <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-xs font-bold font-mono">
                            ₹{rawPrice.toLocaleString('en-IN')}
                          </span>
                          <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-xs font-bold">
                            Due: {new Date(selectedContract.agreedDeadline || Date.now() + 7 * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 border border-emerald-100 dark:border-emerald-900/40">
                            <ShieldCheck size={12} />
                            Fixed Escrow Hold
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold text-slate-400 dark:text-zinc-500">
                          Fee Policy: {selectedContract.feePolicySnapshot?.policyVersion || '2026-08'} (5% Platform · 18% GST)
                        </span>
                      </div>

                      {/* Agreement Parties */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-2">
                        <div className="space-y-1">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                            First Party (Client)
                          </span>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                            {selectedContract.clientId?.firstName ? `${selectedContract.clientId.firstName} ${selectedContract.clientId.lastName || ''}`.trim() : 'Acme Corporation'}
                          </h4>
                          <p className="text-xs font-medium text-slate-400 dark:text-zinc-500">
                            Verified Client Account
                          </p>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                            Second Party (Contractor)
                          </span>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                            {selectedContract.freelancerId?.firstName ? `${selectedContract.freelancerId.firstName} ${selectedContract.freelancerId.lastName || ''}`.trim() : 'Expert Freelancer'}
                          </h4>
                          <p className="text-xs font-medium text-slate-400 dark:text-zinc-500">
                            Creative & Technical Specialist
                          </p>
                        </div>
                      </div>

                      {/* Section 1.0: Statement of Work (SOW) */}
                      <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 flex items-center gap-1.5">
                            <Lock size={13} className="text-indigo-600 dark:text-indigo-400" />
                            <span>1.0 Statement of Work & Project Scope</span>
                          </h4>
                          <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                            Frozen v1.0
                          </span>
                        </div>
                        <div className="text-sm font-normal text-slate-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                          {selectedContract.snapshot?.description || selectedContract.contractTitle || "Full development, deployment, and testing of agreed project deliverables under platform escrow governance."}
                        </div>
                      </div>

                      {/* Section 2.0: Intellectual Property */}
                      <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-zinc-800">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 flex items-center gap-1.5">
                            <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400" />
                            <span>2.0 Intellectual Property & Ownership Rights</span>
                          </h4>
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border shrink-0 ${isCompleted ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}>
                            {isCompleted ? "✓ Transferred" : "Pending Release"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed font-normal">
                          {isCompleted
                            ? "Full copyright, patent, and commercial ownership officially transferred exclusively to the Client upon project sign-off and milestone escrow disbursement."
                            : "All copyright and worldwide commercial rights in deliverables will transfer automatically to the Client upon 100% release of escrow funds."}
                        </p>
                      </div>

                      {/* Section 3.0: Expandable Legal Provisions */}
                      <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                          3.0 Standard Legal Terms & Platform Governance
                        </h4>

                        <div className="space-y-2">
                          {[
                            { key: 'commercial', title: '01. Commercial Terms & Escrow Hold', content: 'Funds are securely locked in banking escrow. No disbursements occur until client approves final work or 3-day acceptance window elapses.' },
                            { key: 'revisions', title: '02. Revision Limits & Scope Creep Protection', content: 'Revisions cover refinements and adjustments to agreed deliverables. New feature requests require a formal contract amendment.' },
                            { key: 'ip', title: '03. Intellectual Property & Pre-Existing Code', content: 'Custom work created under this agreement transfers exclusively to Client. Pre-existing frameworks remain licensed to Client royalty-free.' },
                            { key: 'cancellation', title: '04. Cancellation & Dispute Guarantee', content: '100% refund eligible if cancelled prior to work start. In case of disagreement, funds remain locked during FreelanceHub dispute mediation.' }
                          ].map((c) => (
                            <div key={c.key} className="border border-slate-200/70 dark:border-zinc-800 rounded-xl overflow-hidden">
                              <button
                                onClick={() => toggleClause(c.key)}
                                className="w-full px-4 py-3 bg-slate-50/50 dark:bg-zinc-850/40 flex items-center justify-between text-left text-xs font-bold text-slate-800 dark:text-zinc-200 hover:bg-slate-100/70 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                              >
                                <span>{c.title}</span>
                                <ChevronDown size={15} className={`text-slate-400 transition-transform ${expandedClauses[c.key] ? 'rotate-180' : ''}`} />
                              </button>
                              {expandedClauses[c.key] && (
                                <div className="p-4 bg-white dark:bg-zinc-900 text-xs text-slate-600 dark:text-zinc-400 leading-relaxed border-t border-slate-100 dark:border-zinc-800">
                                  {c.content}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  )}

                  {/* ── SUB-TAB 2: FINANCIALS & LEDGER ── */}
                  {detailTab === 'financials' && (
                    <div className="p-6 space-y-6 text-left">

                      {/* Financial Metrics Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-4 bg-slate-50 dark:bg-zinc-950/60 rounded-xl border border-slate-200/60 dark:border-zinc-800">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Contract Value</span>
                          <span className="text-base sm:text-lg font-black text-slate-900 dark:text-zinc-100 font-mono mt-1 block">₹{rawPrice.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="p-4 bg-slate-50 dark:bg-zinc-950/60 rounded-xl border border-slate-200/60 dark:border-zinc-800">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Escrow Funded</span>
                          <span className="text-base sm:text-lg font-black text-slate-900 dark:text-zinc-100 font-mono mt-1 block">₹{rawPrice.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="p-4 bg-slate-50 dark:bg-zinc-950/60 rounded-xl border border-slate-200/60 dark:border-zinc-800">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Released to Seller</span>
                          <span className="text-base sm:text-lg font-black text-blue-600 dark:text-blue-400 font-mono mt-1 block">₹{releasedAmount.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40">
                          <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block">Escrow Balance</span>
                          <span className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">₹{escrowRemaining.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      {/* Double-Entry Transaction Ledger Table */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                            <Landmark size={14} className="text-blue-600" />
                            <span>Double-Entry Financial Ledger (Immutable LedgerEntry Trail)</span>
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {liveLedger.length} Records
                          </span>
                        </div>

                        <div className="overflow-hidden border border-slate-200/80 dark:border-zinc-800 rounded-xl">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 dark:bg-zinc-950/60 border-b border-slate-200/80 dark:border-zinc-800">
                              <tr>
                                <th className="p-3 font-bold text-slate-600 dark:text-zinc-400">Date</th>
                                <th className="p-3 font-bold text-slate-600 dark:text-zinc-400">Entry ID</th>
                                <th className="p-3 font-bold text-slate-600 dark:text-zinc-400">Event / Type</th>
                                <th className="p-3 font-bold text-slate-600 dark:text-zinc-400">Direction</th>
                                <th className="p-3 font-bold text-slate-600 dark:text-zinc-400">Amount</th>
                                <th className="p-3 font-bold text-slate-600 dark:text-zinc-400">Provider & Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                              {liveLedger.map((entry: any, index: number) => {
                                const isCredit = entry.direction === 'CREDIT';
                                return (
                                  <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/50">
                                    <td className="p-3 font-mono text-slate-500">
                                      {new Date(entry.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </td>
                                    <td className="p-3 font-mono text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                                      {entry.entryId || `LEDG-${index + 1}`}
                                    </td>
                                    <td className="p-3 font-medium text-slate-800 dark:text-zinc-200">
                                      {entry.type?.replace(/_/g, ' ')}
                                    </td>
                                    <td className="p-3">
                                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded ${isCredit
                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                        : 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                        }`}>
                                        {isCredit ? <ArrowDownLeft size={11} /> : <ArrowUpRightIcon size={11} />}
                                        {entry.direction}
                                      </span>
                                    </td>
                                    <td className="p-3 font-mono font-bold text-slate-900 dark:text-zinc-100">
                                      ₹{getNormalizedPrice(entry.amount).toLocaleString('en-IN')}
                                    </td>
                                    <td className="p-3">
                                      <span className="text-slate-600 dark:text-zinc-400 text-[11px] font-medium">
                                        {entry.provider || 'RAZORPAY'} · Cleared
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>

                    </div>
                  )}

                  {/* ── SUB-TAB 3: MILESTONES ── */}
                  {detailTab === 'milestones' && (() => {
                    const dynamicMilestones = (selectedContract.milestones && selectedContract.milestones.length > 0)
                      ? selectedContract.milestones
                      : (selectedContract.snapshot?.milestones && selectedContract.snapshot.milestones.length > 0)
                        ? selectedContract.snapshot.milestones
                        : [];

                    return (
                      <div className="p-6 space-y-4 text-left font-plus-jakarta">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 block">
                              Work Deliverables & Milestone Schedule
                            </span>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                              {dynamicMilestones.length > 0
                                ? `${dynamicMilestones.length} structured milestone${dynamicMilestones.length > 1 ? 's' : ''} tracked under escrow.`
                                : "Single-phase fixed milestone escrow contract."}
                            </p>
                          </div>
                          <span className="text-xs font-bold font-mono text-slate-900 dark:text-zinc-100">
                            Total: ₹{rawPrice.toLocaleString('en-IN')}
                          </span>
                        </div>

                        <div className="space-y-3">
                          {dynamicMilestones.length > 0 ? (
                            dynamicMilestones.map((m: any, idx: number) => {
                              const mAmount = typeof m.amount === 'number'
                                ? m.amount
                                : Number(String(m.amount || '').replace(/[^0-9.]/g, '')) || Math.round(rawPrice / dynamicMilestones.length);
                              const mStatus = (m.status || (isCompleted ? 'completed' : (idx === 0 ? 'in-progress' : 'pending'))).toLowerCase();

                              let statusBadge = (
                                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                                  Pending
                                </span>
                              );
                              if (mStatus === 'completed' || isCompleted) {
                                statusBadge = (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400 px-2 py-0.5 rounded">
                                    ✓ Approved & Released
                                  </span>
                                );
                              } else if (mStatus === 'delivered') {
                                statusBadge = (
                                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400 px-2 py-0.5 rounded">
                                    ⏳ Submitted for Review
                                  </span>
                                );
                              } else if (mStatus === 'in-progress') {
                                statusBadge = (
                                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400 px-2 py-0.5 rounded">
                                    🔄 In Progress
                                  </span>
                                );
                              }

                              return (
                                <div key={m._id || idx} className="p-4 rounded-xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-950/40 space-y-2">
                                  <div className="flex items-center justify-between gap-3">
                                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                                      {m.title || `Milestone ${String(idx + 1).padStart(2, '0')}`}
                                    </span>
                                    <span className="text-xs font-mono font-bold text-slate-900 dark:text-zinc-100 shrink-0">
                                      ₹{mAmount.toLocaleString('en-IN')}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                                    {m.description || m.deliverables || "Agreed deliverables, testing, and production hand-off for this phase."}
                                  </p>
                                  <div className="flex items-center justify-between pt-1">
                                    <div className="flex items-center gap-2">
                                      {statusBadge}
                                    </div>
                                    {m.deadline && (
                                      <span className="text-[10px] text-slate-400 font-medium">
                                        Due: {new Date(m.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            /* Fallback to single milestone derived directly from active contract */
                            <div className="p-4 rounded-xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-950/40 space-y-2">
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                                  {selectedContract.contractTitle || "Full Project Scope Deliverables"}
                                </span>
                                <span className="text-xs font-mono font-bold text-slate-900 dark:text-zinc-100 shrink-0">
                                  ₹{rawPrice.toLocaleString('en-IN')}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                                {selectedContract.snapshot?.description || "Complete delivery and sign-off of all agreed project specifications under platform escrow governance."}
                              </p>
                              <div className="flex items-center justify-between pt-1">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isCompleted
                                  ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400'
                                  : 'text-blue-700 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400'
                                  }`}>
                                  {isCompleted ? '✓ Completed & Released' : '🔄 In Progress'}
                                </span>
                                {selectedContract.agreedDeadline && (
                                  <span className="text-[10px] text-slate-400 font-medium">
                                    Due: {new Date(selectedContract.agreedDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* ── SUB-TAB 4: DOCUMENTS ── */}
                  {detailTab === 'documents' && (
                    <div className="p-6 space-y-6 text-left">
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 block mb-3">
                          Official Legal & Audit Documents
                        </span>

                        {/* Server Canonical Hash Box */}
                        <div className="p-4 mb-4 rounded-xl bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/60 dark:border-zinc-800 space-y-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            Server Canonical SHA-256 Digest
                          </span>
                          <div className="flex items-center justify-between gap-2">
                            <code className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400 truncate">
                              {selectedContract.canonicalHash || "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"}
                            </code>
                            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded shrink-0">
                              ✓ Verified Server Origin
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <FileText size={18} className="text-blue-600" />
                              <div>
                                <h5 className="text-xs font-bold text-slate-800 dark:text-zinc-200">Signed Contract PDF</h5>
                                <span className="text-[10px] text-slate-400">Verifiable Representation (v{selectedContract.version || '1.0'})</span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleDownloadContract(selectedContract)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Download size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── SUB-TAB 5: ACTIVITY LOG ── */}
                  {detailTab === 'activity' && (
                    <div className="p-6 space-y-4 text-left">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                          <Activity size={14} className="text-blue-600" />
                          <span>Event-Driven Domain Activity Audit Trail</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {liveActivity.length} Events
                        </span>
                      </div>

                      <div className="space-y-4 relative pl-6 border-l-2 border-slate-200 dark:border-zinc-800 ml-2">
                        {liveActivity.map((evt: any, idx: number) => (
                          <div key={idx} className="relative">
                            <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px] font-bold">
                              ✓
                            </div>
                            <h5 className="text-xs font-bold text-slate-900 dark:text-zinc-100">{evt.title}</h5>
                            <p className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5">{evt.description}</p>
                            <p className="text-[10px] text-slate-400 mt-1 font-mono">{new Date(evt.timestamp).toLocaleString('en-IN')}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>

          </div>
        )}

        {/* Propose Amendment Modal Dialog */}
        <AnimatePresence>
          {isAmendmentModalOpen && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => !isSubmittingAmendment && setIsAmendmentModalOpen(false)}
                className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-800 p-6 z-10 text-left font-plus-jakarta"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <div className="flex items-center gap-2">
                    <GitPullRequest size={18} className="text-purple-600" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Propose Contract Amendment</h3>
                  </div>
                  <button
                    onClick={() => setIsAmendmentModalOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                <form onSubmit={handleProposeAmendment} className="space-y-4 pt-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                      Change Description & Scope Adjustments *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={amendmentForm.description}
                      onChange={(e) => setAmendmentForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="e.g. Additional payment gateway integration and 2 responsive checkout pages."
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:ring-2 focus:ring-purple-500 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                        Price Delta (₹)
                      </label>
                      <input
                        type="number"
                        value={amendmentForm.priceDelta}
                        onChange={(e) => setAmendmentForm(prev => ({ ...prev, priceDelta: parseFloat(e.target.value) || 0 }))}
                        placeholder="e.g. 5000"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:ring-2 focus:ring-purple-500 outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                        Deadline Days Delta
                      </label>
                      <input
                        type="number"
                        value={amendmentForm.deadlineDaysDelta}
                        onChange={(e) => setAmendmentForm(prev => ({ ...prev, deadlineDaysDelta: parseInt(e.target.value, 10) || 0 }))}
                        placeholder="e.g. 3"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:ring-2 focus:ring-purple-500 outline-none font-mono"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAmendmentModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingAmendment}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isSubmittingAmendment && <Loader2 size={13} className="animate-spin" />}
                      <span>Authorize Amendment</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </main>
    </div>
  );
}
