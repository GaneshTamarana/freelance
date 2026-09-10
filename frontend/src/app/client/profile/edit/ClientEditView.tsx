"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Clock,
  Sparkles,
  Briefcase,
  TrendingUp,
  HelpCircle,
  Plus,
  Pencil,
  Trash2,
  Check,
  Loader2,
  ChevronDown,
  X,
  ShieldCheck,
  Search
} from "lucide-react";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { freelanceApi } from "@/lib/freelance-api";
import { MEGA_MENUS } from "@/app/_shared/constants";

interface ClientEditViewProps {
  profileData: any;
}

export default function ClientEditView({ profileData }: ClientEditViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { update: updateSession } = useSession();

  const p = profileData?.personal || {};
  const clientProfile = profileData?.clientProfile || profileData?.buyerProfile || p.privacySettings?.clientProfile || {};

  // --- 1. PERSONAL INFORMATION STATES ---
  const [companyName, setCompanyName] = useState(clientProfile.companyName || p.name || "");
  const [contactPerson, setContactPerson] = useState(clientProfile.contactPerson || p.contactPerson || "");
  const [email, setEmail] = useState(p.email || "");
  const [phone, setPhone] = useState(clientProfile.phone || p.phone || "");
  const [website, setWebsite] = useState(clientProfile.companyWebsite || clientProfile.website || "");
  const [location, setLocation] = useState(clientProfile.location || p.location || "");
  const [companyDescription, setCompanyDescription] = useState(
    clientProfile.aboutCompany || clientProfile.companyDescription || p.bio || ""
  );

  const [hasInitialized, setHasInitialized] = useState(false);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>(clientProfile.companyLogo || p.avatar || "");

  useEffect(() => {
    if (p.id && !hasInitialized) {
      setCompanyName(clientProfile.companyName || p.name || "");
      setContactPerson(clientProfile.contactPerson || p.contactPerson || "");
      setEmail(p.email || "");
      setPhone(clientProfile.phone || p.phone || "");
      setWebsite(clientProfile.companyWebsite || clientProfile.website || "");
      setLocation(clientProfile.location || p.location || "");
      setCompanyDescription(clientProfile.aboutCompany || clientProfile.companyDescription || p.bio || "");
      if (clientProfile.companyLogo || p.avatar) {
        setAvatarPreview(clientProfile.companyLogo || p.avatar);
      }

      // Working Style
      setTimezone(clientProfile.timezone || "");
      setTempTimezone(clientProfile.timezone || "");
      setWorkingHoursStart(clientProfile.workingHoursStart || "");
      setTempStartTime(clientProfile.workingHoursStart || "");
      setWorkingHoursEnd(clientProfile.workingHoursEnd || "");
      setTempEndTime(clientProfile.workingHoursEnd || "");
      setWorkingDays(clientProfile.workingDays || "");
      setSelectedDays(() => {
        const daysStr = clientProfile.workingDays || "";
        if (daysStr && daysStr.includes(",")) {
          return daysStr.split(",").map((d: string) => d.trim()).filter(Boolean);
        }
        return [];
      });
      setCommunicationMethods(clientProfile.communicationMethods || []);
      setTempCommMethods(clientProfile.communicationMethods || []);
      setMeetingAvailability(clientProfile.meetingAvailability || "");
      setTempMeetingAvail(clientProfile.meetingAvailability || "");
      
      const ct = clientProfile.contractType || "";
      setContractType(ct);
      if (ct && ct.includes(",")) {
        setTempContractTypes(ct.split(",").map((s: string) => s.trim()).filter(Boolean));
      } else if (ct && ct.includes("&")) {
        setTempContractTypes(ct.split("&").map((s: string) => s.trim()).filter(Boolean));
      } else {
        setTempContractTypes(ct ? [ct] : []);
      }

      setPreferredResponseTime(clientProfile.preferredResponseTime || "");

      // Hiring Preferences
      const fl = clientProfile.preferredFreelancerLevel || "";
      setPreferredFreelancerLevel(fl);
      if (fl && fl.includes(",")) {
        setTempLevels(fl.split(",").map((s: string) => s.trim()).filter(Boolean));
      } else {
        setTempLevels(fl ? [fl] : []);
      }

      setBudgetRange(clientProfile.budgetRange || "");
      setTempBudget(clientProfile.budgetRange || "");

      setPreferredSkills(clientProfile.preferredSkills || []);
      setTempSkills(clientProfile.preferredSkills || []);

      setWhyFreelancersLove(clientProfile.whyFreelancersLove || []);
      
      setHasInitialized(true);
    }
  }, [p.id, hasInitialized]);

  // --- 2. WHY FREELANCERS LOVE WORKING WITH YOU ---
  const [whyFreelancersLove, setWhyFreelancersLove] = useState<string[]>(
    clientProfile.whyFreelancersLove || []
  );
  const [newWhyItem, setNewWhyItem] = useState("");
  const [isAddingWhy, setIsAddingWhy] = useState(false);
  const [editingWhyIdx, setEditingWhyIdx] = useState<number | null>(null);
  const [editingWhyVal, setEditingWhyVal] = useState("");

  // --- 3. WORKING PREFERENCES ---
  const [timezone, setTimezone] = useState(clientProfile.timezone || "");
  const [tempTimezone, setTempTimezone] = useState(clientProfile.timezone || "");
  const [searchTimezone, setSearchTimezone] = useState("");

  const [workingHoursStart, setWorkingHoursStart] = useState(clientProfile.workingHoursStart || "");
  const [tempStartTime, setTempStartTime] = useState(clientProfile.workingHoursStart || "");

  const [workingHoursEnd, setWorkingHoursEnd] = useState(clientProfile.workingHoursEnd || "");
  const [tempEndTime, setTempEndTime] = useState(clientProfile.workingHoursEnd || "");

  const [workingDays, setWorkingDays] = useState(clientProfile.workingDays || "");
  const [selectedDays, setSelectedDays] = useState<string[]>(() => {
    const daysStr = clientProfile.workingDays || "";
    if (daysStr && daysStr.includes(",")) {
      return daysStr.split(",").map((d: string) => d.trim()).filter(Boolean);
    }
    return [];
  });


  const [communicationMethods, setCommunicationMethods] = useState<string[]>(
    clientProfile.communicationMethods || []
  );
  const [tempCommMethods, setTempCommMethods] = useState<string[]>(
    clientProfile.communicationMethods || []
  );


  const [meetingAvailability, setMeetingAvailability] = useState(clientProfile.meetingAvailability || "");
  const [tempMeetingAvail, setTempMeetingAvail] = useState(clientProfile.meetingAvailability || "");


  const [contractType, setContractType] = useState(clientProfile.contractType || "");
  const [tempContractTypes, setTempContractTypes] = useState<string[]>(() => {
    const ct = clientProfile.contractType || "";
    if (ct && ct.includes(",")) {
      return ct.split(",").map((s: string) => s.trim()).filter(Boolean);
    }
    if (ct && ct.includes("&")) {
      return ct.split("&").map((s: string) => s.trim()).filter(Boolean);
    }
    return ct ? [ct] : [];
  });


  const [preferredResponseTime, setPreferredResponseTime] = useState(clientProfile.preferredResponseTime || "");

  // --- 4. HIRING PREFERENCES ---
  const [preferredFreelancerLevel, setPreferredFreelancerLevel] = useState(clientProfile.preferredFreelancerLevel || "");
  const [tempLevels, setTempLevels] = useState<string[]>(() => {
    const fl = clientProfile.preferredFreelancerLevel || "";
    if (fl && fl.includes(",")) {
      return fl.split(",").map((s: string) => s.trim()).filter(Boolean);
    }
    return fl ? [fl] : [];
  });


  const [budgetRange, setBudgetRange] = useState(clientProfile.budgetRange || "");
  const [tempBudget, setTempBudget] = useState(clientProfile.budgetRange || "");


  const [preferredSkills, setPreferredSkills] = useState<string[]>(
    clientProfile.preferredSkills || []
  );
  const [tempSkills, setTempSkills] = useState<string[]>(
    clientProfile.preferredSkills || []
  );

  const [searchSkillQuery, setSearchSkillQuery] = useState("");
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const ALL_CATEGORY_SERVICES = React.useMemo(() => {
    const itemsSet = new Set<string>([
      "UI/UX Design", "React.js", "Figma", "Node.js", "Product Design",
      "TypeScript", "Next.js", "Tailwind CSS", "Mobile App Design", "Branding",
      "Web Development", "Mobile App Development", "Logo Design", "Graphic Design",
      "SEO Optimization", "Social Media Marketing", "Content Writing", "Copywriting",
      "Video Editing", "Motion Graphics", "3D Animation", "Data Science & AI",
      "Python", "PostgreSQL", "MongoDB", "AWS", "Docker", "DevOps", "Cybersecurity",
      "WordPress", "Shopify", "Webflow", "Flutter", "React Native", "Vue.js", "Angular"
    ]);

    if (typeof MEGA_MENUS === "object" && MEGA_MENUS) {
      Object.values(MEGA_MENUS).forEach((catColumns: any) => {
        if (Array.isArray(catColumns)) {
          catColumns.forEach((col: any) => {
            if (Array.isArray(col)) {
              col.forEach((group: any) => {
                if (group?.items && Array.isArray(group.items)) {
                  group.items.forEach((itemStr: string) => {
                    const cleanItem = itemStr.split('|')[0].trim();
                    if (cleanItem) itemsSet.add(cleanItem);
                  });
                }
              });
            }
          });
        }
      });
    }

    return Array.from(itemsSet);
  }, []);

  const filteredServicesList = React.useMemo(() => {
    if (!searchSkillQuery.trim()) {
      return ALL_CATEGORY_SERVICES.slice(0, 16);
    }
    const q = searchSkillQuery.toLowerCase();
    return ALL_CATEGORY_SERVICES.filter(s => s.toLowerCase().includes(q));
  }, [searchSkillQuery, ALL_CATEGORY_SERVICES]);

  // --- SAVING LOADING STATES ---
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [savingWhy, setSavingWhy] = useState(false);
  const [savingWorking, setSavingWorking] = useState(false);
  const [savingHiring, setSavingHiring] = useState(false);

  // --- CALCULATE PROGRESS PERCENTAGE DYNAMICALLY ---
  const isPersonalComplete = !!companyName && !!contactPerson && !!email && !!phone && !!location;
  const isWorkingComplete = !!companyDescription && !!timezone && !!workingHoursStart && !!workingHoursEnd && !!workingDays && !!contractType && communicationMethods.length > 0;
  const isHiringComplete = !!preferredFreelancerLevel && !!budgetRange && preferredSkills.length > 0;

  // step status:
  const compInfoStatus = isPersonalComplete;
  const paymentStatus = true;
  const verificationStatus = true;
  const workingPrefStatus = isWorkingComplete;
  
  const hiringCount = (preferredFreelancerLevel ? 1 : 0) + (budgetRange ? 1 : 0) + (preferredSkills.length >= 3 ? 1 : 0);
  const hiringProgress = Math.round((hiringCount / 3) * 100);

  const completedStepsCount = (compInfoStatus ? 1 : 0) + (paymentStatus ? 1 : 0) + (verificationStatus ? 1 : 0) + (workingPrefStatus ? 1 : 0) + (isHiringComplete ? 1 : 0);
  const profileCompletionPct = Math.round(
    ( (compInfoStatus ? 20 : 0) + 
      (paymentStatus ? 20 : 0) + 
      (verificationStatus ? 20 : 0) + 
      (workingPrefStatus ? 20 : 0) + 
      (isHiringComplete ? 20 : (hiringProgress * 0.2)) )
  );

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Close active dropdown if clicking outside any element with relative class
      if (activeDropdown && !target.closest('.relative')) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [activeDropdown]);

  // Scroll to hash section on mount
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const timer = setTimeout(() => {
        const element = document.getElementById(hash.substring(1));
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleSaveSection = async (section: "personal" | "why" | "working" | "hiring") => {
    let setLoader: (val: boolean) => void;
    if (section === "personal") setLoader = setSavingPersonal;
    else if (section === "why") setLoader = setSavingWhy;
    else if (section === "working") setLoader = setSavingWorking;
    else setLoader = setSavingHiring;

    setLoader(true);

    try {
      const mergedClientProfile = {
        ...clientProfile,
        companyName,
        contactPerson,
        phone,
        website,
        location,
        companyDescription,
        whyFreelancersLove,
        timezone,
        workingHoursStart,
        workingHoursEnd,
        workingDays,
        communicationMethods,
        meetingAvailability,
        contractType,
        preferredResponseTime,
        preferredFreelancerLevel,
        budgetRange,
        preferredSkills
      };

      let companyLogoUrl = avatarPreview;
      if (section === "personal" && avatarFile) {
        const uploadRes = await freelanceApi.uploadImage(avatarFile);
        companyLogoUrl = uploadRes.url;
      } else if (section === "personal" && avatarPreview === "") {
        companyLogoUrl = "";
      }

      await Promise.all([
        freelanceApi.updateMyClientProfile({
          companyName,
          contactPerson,
          phone,
          companyWebsite: website,
          aboutCompany: companyDescription,
          companyLogo: companyLogoUrl,
          location,
          timezone,
          workingHoursStart,
          workingHoursEnd,
          workingDays,
          communicationMethods: Array.isArray(communicationMethods) ? communicationMethods : [],
          meetingAvailability,
          contractType,
          preferredResponseTime,
          whyFreelancersLove: Array.isArray(whyFreelancersLove) ? whyFreelancersLove : [],
          preferredFreelancerLevel,
          budgetRange,
          preferredSkills: Array.isArray(preferredSkills) ? preferredSkills : [],
        }),
        freelanceApi.updateUserProfile({
          location,
          timezone,
          phone,
          ...(section === "personal" && companyLogoUrl !== undefined ? { avatar: companyLogoUrl } : {}),
        }),
      ]);

      if (updateSession && section === "personal") {
        const nameToSync = companyName || contactPerson;
        const nameParts = (contactPerson || companyName || "").trim().split(/\s+/);
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || "";
        await updateSession({
          user: {
            image: companyLogoUrl || undefined,
            avatar: companyLogoUrl || undefined,
            name: nameToSync || undefined,
            firstName: firstName || undefined,
            lastName: lastName || undefined,
          },
        });
      }

      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      queryClient.invalidateQueries({ queryKey: ["client-profile-me"] });
      toast.success("Changes saved successfully!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save changes.");
    } finally {
      setLoader(false);
    }
  };

  const timeOptions = [
    "08:00 AM", "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
    "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM",
    "06:00 PM", "07:00 PM", "08:00 PM", "09:00 PM", "10:00 PM",
    "11:00 PM", "12:00 AM", "01:00 AM", "02:00 AM", "03:00 AM",
    "04:00 AM", "05:00 AM", "06:00 AM", "07:00 AM"
  ];

  const locationsList = [
    // Major Indian Tech & Commerce Cities
    "Mumbai, Maharashtra, India",
    "Bengaluru, Karnataka, India",
    "Delhi, NCR, India",
    "Hyderabad, Telangana, India",
    "Pune, Maharashtra, India",
    "Chennai, Tamil Nadu, India",
    "Kolkata, West Bengal, India",
    "Ahmedabad, Gujarat, India",
    "Jaipur, Rajasthan, India",
    "Kochi, Kerala, India",
    "Chandigarh, India",
    "Indore, Madhya Pradesh, India",
    "Lucknow, Uttar Pradesh, India",
    "Coimbatore, Tamil Nadu, India",
    "Bhubaneswar, Odisha, India",

    // Global Financial & Tech Hubs
    "New York, USA",
    "San Francisco, California, USA",
    "London, United Kingdom",
    "Singapore",
    "Dubai, United Arab Emirates",
    "Toronto, Ontario, Canada",
    "Sydney, New South Wales, Australia",
    "Berlin, Germany",
    "Tokyo, Japan",
    "Paris, France",
    "Amsterdam, Netherlands",
    "Zurich, Switzerland",

    // Remote Options
    "Remote, India",
    "Remote, Global / Worldwide"
  ];

  const timezonesList = [
    "IST (UTC +5:30) – India Standard Time",
    "GMT / UTC (UTC +0:00) – Greenwich Mean Time",
    "BST (UTC +1:00) – British Summer Time",
    "CET (UTC +1:00) – Central European Time",
    "EET (UTC +2:00) – Eastern European Time",
    "MSK (UTC +3:00) – Moscow Standard Time",
    "GST (UTC +4:00) – Gulf Standard Time (Dubai)",
    "PKT (UTC +5:00) – Pakistan Standard Time",
    "BST (UTC +6:00) – Bangladesh Standard Time",
    "ICT (UTC +7:00) – Indochina Time (Bangkok, Jakarta)",
    "SGT (UTC +8:00) – Singapore Standard Time",
    "CST (UTC +8:00) – China Standard Time",
    "JST (UTC +9:00) – Japan Standard Time",
    "AEST (UTC +10:00) – Australian Eastern Standard Time",
    "NZST (UTC +12:00) – New Zealand Standard Time",
    "HST (UTC -10:00) – Hawaii Standard Time",
    "AKST (UTC -9:00) – Alaska Standard Time",
    "PST / PDT (UTC -8:00 / -7:00) – Pacific Time (US & Canada)",
    "MST / MDT (UTC -7:00 / -6:00) – Mountain Time (US & Canada)",
    "CST / CDT (UTC -6:00 / -5:00) – Central Time (US & Canada)",
    "EST / EDT (UTC -5:00 / -4:00) – Eastern Time (US & Canada)",
    "AST (UTC -4:00) – Atlantic Standard Time",
    "BRT (UTC -3:00) – Brasilia Time"
  ];

  const workingDaysList = [
    "Monday to Friday",
    "Monday to Saturday",
    "Flexible Days"
  ];

  const meetingAvailsList = [
    "Mon - Fri 11 AM - 6 PM IST",
    "Mon - Fri 9 AM - 5 PM IST",
    "Weekends Optional",
    "Flexible / As needed"
  ];

  const contractTypesList = [
    "Fixed Price & Hourly",
    "Fixed Price Only",
    "Hourly Only",
    "Milestone Based"
  ];

  const responseTimesList = [
    "Within 2 hours",
    "Within 24 hours",
    "Within a few hours",
    "Same day"
  ];

  const freelancerLevelsList = [
    "Mid-level, Senior",
    "Junior, Mid-level",
    "Expert / Principal",
    "Any Experience Level"
  ];

  const budgetRangesList = [
    "₹10,000 - ₹50,000",
    "₹50,000 - ₹1,00,000",
    "₹1,00,000+",
    "Under ₹10,000"
  ];

  const allCommunicationMethods = ["Slack", "Email", "Zoom", "Google Meet", "Skype", "WhatsApp", "Phone Call"];
  const allSkills = ["UI/UX Design", "React.js", "Figma", "Node.js", "Product Design", "TypeScript", "Next.js", "Tailwind CSS", "Mobile App Design", "Branding"];

  return (
    <div className="w-full max-w-[1280px] mx-auto text-slate-800 animate-fadeIn font-plus-jakarta pb-48">
      {/* Breadcrumb & Title */}
      <div className="mb-6">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-2">
          <span className="hover:text-slate-800 cursor-pointer transition-colors" onClick={() => router.push("/client/profile")}>Profile</span>
          <span>&gt;</span>
          <span className="text-slate-905 font-semibold">Edit Profile</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-905">Edit Profile</h1>
        <p className="text-xs text-slate-500 mt-1">Update your company information and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Editor sections */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* CARD 1: PERSONAL INFORMATION (Exact Mockup Match) */}
          <div id="personal-info" className="w-full bg-white border border-[#CBD5E1] rounded-[16px] p-4 sm:p-7 shadow-[0px_2px_12px_rgba(0,0,0,0.03)] flex flex-col gap-6">
            <div className="flex items-center gap-3 w-full min-h-10 pb-1">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center text-brand-primary shrink-0">
                <User className="w-4 h-4" />
              </div>
              <h2 className="font-semibold text-lg leading-7 text-[#1E293B]">Personal Information</h2>
            </div>

            {/* Profile Avatar Upload Section */}
            <div className="flex flex-col sm:flex-row items-center gap-5 pb-4 border-b border-[#E2E8F0] w-full">
              <div className="relative w-20 h-20 rounded-full overflow-hidden border border-slate-200 shadow-sm shrink-0 bg-slate-100 flex items-center justify-center">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="font-semibold text-lg text-slate-400">
                    {companyName ? companyName[0].toUpperCase() : "C"}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1.5 items-center sm:items-start text-center sm:text-left">
                <span className="font-semibold text-sm text-[#1E293B]">Profile Image</span>
                <span className="text-xs text-[#6A7282] font-normal">Supports JPG, PNG. Max 2MB.</span>
                <div className="flex gap-2 mt-1">
                  <label className="px-3 py-1.5 bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary font-medium text-xs rounded-lg transition-colors cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                    Upload New
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > 2 * 1024 * 1024) {
                            toast.error("Avatar image must be smaller than 2MB.");
                            return;
                          }
                          setAvatarFile(file);
                          setAvatarPreview(URL.createObjectURL(file));
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                  {avatarPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarFile(null);
                        setAvatarPreview("");
                      }}
                      className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 font-['Plus_Jakarta_Sans'] font-medium text-xs rounded-lg transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
              {/* Company Name */}
              <div className="flex flex-col gap-1.5 w-full">
                <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155]">
                  Company Name <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div className="w-full h-[50px] bg-[#F8FAFC] border border-[#CBD5E1] rounded-[8px] p-3 flex items-center">
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full bg-transparent font-['Plus_Jakarta_Sans'] font-normal text-base text-[#1E293B] focus:outline-none"
                    placeholder="Aarav Consultancy"
                  />
                </div>
              </div>

              {/* Contact Person */}
              <div className="flex flex-col gap-1.5 w-full">
                <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155]">
                  Contact Person <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div className="w-full h-[50px] bg-[#F8FAFC] border border-[#CBD5E1] rounded-[8px] p-3 flex items-center">
                  <input
                    type="text"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full bg-transparent font-['Plus_Jakarta_Sans'] font-normal text-base text-[#1E293B] focus:outline-none"
                    placeholder="Aarav Mehta"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1.5 w-full">
                <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155]">
                  Email <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div className="w-full h-[50px] bg-[#F8FAFC] border border-[#CBD5E1] rounded-[8px] p-3 flex items-center">
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="w-full bg-transparent font-['Plus_Jakarta_Sans'] font-normal text-base text-[#94A3B8] cursor-not-allowed focus:outline-none"
                  />
                </div>
              </div>

              {/* Website */}
              <div className="flex flex-col gap-1.5 w-full">
                <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155]">
                  Website
                </label>
                <div className="w-full h-[50px] bg-[#F8FAFC] border border-[#CBD5E1] rounded-[8px] p-3 flex items-center">
                  <input
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full bg-transparent font-['Plus_Jakarta_Sans'] font-normal text-base text-[#1E293B] focus:outline-none"
                    placeholder="aaravconsultancy.in"
                  />
                </div>
              </div>

              {/* Location */}
              <div className="flex flex-col gap-1.5 w-full relative">
                <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155]">
                  Location <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div
                  onClick={() => setActiveDropdown(activeDropdown === "location" ? null : "location")}
                  className="w-full h-[50px] bg-white border border-[#CBD5E1] rounded-[8px] p-3 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-['Plus_Jakarta_Sans'] font-normal text-base text-[#1E293B] truncate">
                    {location || "Select location"}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#94A3B8] shrink-0 transition-transform ${activeDropdown === "location" ? "rotate-180" : ""}`} />
                </div>
                {activeDropdown === "location" && (
                  <div className="absolute left-0 top-full mt-2 z-50 w-full max-h-60 overflow-y-auto bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] p-2 flex flex-col gap-1">
                    {locationsList.map((loc) => (
                      <div
                        key={loc}
                        onClick={() => {
                          setLocation(loc);
                          setActiveDropdown(null);
                        }}
                        className={`p-2.5 rounded-lg text-sm cursor-pointer transition-colors ${
                          location === loc ? "bg-brand-primary/10 text-brand-primary font-semibold" : "hover:bg-slate-50 text-[#334155]"
                        }`}
                      >
                        {loc}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 w-full">
              <button
                type="button"
                onClick={() => router.push("/client/profile")}
                className="px-5 py-2.5 font-medium text-sm text-[#475569] hover:text-slate-900 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveSection("personal")}
                disabled={savingPersonal || !compInfoStatus}
                className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-medium text-sm rounded-[8px] transition-all cursor-pointer shadow-sm flex items-center gap-2"
              >
                {savingPersonal && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save</span>
              </button>
            </div>
          </div>

          {/* CARD 2: ABOUT & WORKING STYLE (Exact Mockup Match) */}
          <div id="working-style" className="w-full bg-white border border-[#CBD5E1] rounded-[16px] p-4 sm:p-7 shadow-[0px_2px_12px_rgba(0,0,0,0.03)] flex flex-col gap-6">
            <div className="flex items-center gap-3 w-full min-h-10 pb-1">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center text-brand-primary shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <h2 className="font-semibold text-lg leading-7 text-[#1E293B]">About & Working Style</h2>
            </div>

            {/* About field */}
            <div className="flex flex-col gap-1.5 w-full">
              <label className="font-medium text-sm leading-5 text-[#334155]">
                About <span className="text-red-500 ml-0.5">*</span>
              </label>
              <div className="relative w-full">
                <textarea
                  value={companyDescription}
                  onChange={(e) => e.target.value.length <= 500 && setCompanyDescription(e.target.value)}
                  rows={4}
                  className="w-full p-4 pb-7 bg-white border border-[#CBD5E1] rounded-[8px] text-base font-normal text-[#1E293B] focus:outline-none focus:border-brand-primary transition-all resize-none leading-relaxed"
                  placeholder="Describe your consultancy, team, and working style..."
                />
                <span className="absolute bottom-2.5 right-3 text-right text-xs font-normal text-[#94A3B8]">
                  {companyDescription.length}/500
                </span>
              </div>
            </div>

            {/* Row 1: Timezone, Working Hours, Working Days */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
              {/* Timezone */}
              <div className="flex flex-col gap-1.5 w-full relative">
                <label className="font-medium text-sm leading-5 text-[#334155]">
                  Timezone <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div className="relative w-full h-[50px]">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDropdown(activeDropdown === "timezone" ? null : "timezone");
                      setTempTimezone(timezone);
                    }}
                    className="w-full h-[50px] px-3.5 border border-[#CBD5E1] rounded-[8px] text-base font-normal text-[#1E293B] bg-white flex items-center justify-between cursor-pointer focus:outline-none focus:border-brand-primary"
                  >
                    <span className="truncate">{timezone}</span>
                    <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                  </button>

                  {activeDropdown === "timezone" && (
                    <div className="absolute left-0 top-[55px] z-50 w-full bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] flex flex-col overflow-hidden h-[280px]">
                      <div className="relative grow bg-white p-2 flex flex-col gap-2 overflow-hidden">
                        <div className="grow overflow-y-auto w-full flex flex-col gap-1 pr-1">
                          {timezonesList.map((tz) => {
                            const isSelected = (timezone || tempTimezone) === tz;
                            return (
                              <button
                                type="button"
                                key={tz}
                                onClick={() => {
                                  setTimezone(tz);
                                  setTempTimezone(tz);
                                  setActiveDropdown(null);
                                }}
                                className={`w-full px-3 py-2 rounded-md flex items-center justify-between text-sm font-normal transition-colors text-left cursor-pointer ${
                                  isSelected ? "bg-brand-primary/10 text-brand-primary font-medium" : "text-[#334155] hover:bg-slate-50"
                                }`}
                              >
                                <span className="truncate">{tz}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-brand-primary shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Working Hours */}
              <div className="flex flex-col gap-1.5 w-full">
                <label className="font-medium text-sm leading-5 text-[#334155]">
                  Working Hours <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div className="flex items-center gap-1.5 w-full h-[50px]">
                  <div className="relative flex-1 h-[50px]">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDropdown(activeDropdown === "start" ? null : "start");
                        setTempStartTime(workingHoursStart);
                      }}
                      className="w-full h-full border border-[#CBD5E1] rounded-[8px] flex items-center justify-between px-2.5 text-sm font-normal text-[#1E293B] bg-white focus:outline-none cursor-pointer"
                    >
                      <span className="truncate">{workingHoursStart}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                    </button>
                    {activeDropdown === "start" && (
                      <div className="absolute left-0 top-[55px] z-50 w-[150px] h-[260px] bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] flex flex-col overflow-hidden">
                        <div className="p-2 grow overflow-y-auto flex flex-col gap-1">
                          {timeOptions.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setWorkingHoursStart(t);
                                setActiveDropdown(null);
                              }}
                              className="w-full text-left px-2 py-1.5 text-xs text-[#334155] hover:bg-brand-primary/10 hover:text-brand-primary rounded transition-colors"
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <span className="text-[#94A3B8] font-medium text-sm">-</span>
                  <div className="relative flex-1 h-[50px]">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDropdown(activeDropdown === "end" ? null : "end");
                        setTempEndTime(workingHoursEnd);
                      }}
                      className="w-full h-full border border-[#CBD5E1] rounded-[8px] flex items-center justify-between px-2.5 text-sm font-normal text-[#1E293B] bg-white focus:outline-none cursor-pointer"
                    >
                      <span className="truncate">{workingHoursEnd}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                    </button>
                    {activeDropdown === "end" && (
                      <div className="absolute right-0 top-[55px] z-50 w-[150px] h-[260px] bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] flex flex-col overflow-hidden">
                        <div className="p-2 grow overflow-y-auto flex flex-col gap-1">
                          {timeOptions.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setWorkingHoursEnd(t);
                                setActiveDropdown(null);
                              }}
                              className="w-full text-left px-2 py-1.5 text-xs text-[#334155] hover:bg-brand-primary/10 hover:text-brand-primary rounded transition-colors"
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Working Days */}
              <div className="flex flex-col gap-1.5 w-full relative">
                <label className="font-medium text-sm leading-5 text-[#334155]">
                  Working Days <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div className="relative w-full h-[50px]">
                  <button
                    type="button"
                    onClick={() => setActiveDropdown(activeDropdown === "days" ? null : "days")}
                    className="w-full h-[50px] px-3.5 border border-[#CBD5E1] rounded-[8px] text-base font-normal text-[#1E293B] bg-white flex items-center justify-between cursor-pointer focus:outline-none"
                  >
                    <span className="truncate">{workingDays}</span>
                    <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                  </button>
                  {/* Dropdown Menu */}
                  {activeDropdown === "days" && (
                    <div className="absolute left-0 top-[55px] z-50 w-full bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] flex flex-col overflow-hidden h-[290px]">
                      <div className="p-3 flex flex-col gap-2 overflow-y-auto grow">
                        {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => {
                          const isSelected = selectedDays.includes(day);
                          return (
                            <label key={day} className="flex items-center gap-3 cursor-pointer p-1.5 hover:bg-slate-50 rounded-md">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  const newSelected = isSelected
                                    ? selectedDays.filter((d) => d !== day)
                                    : [...selectedDays, day];
                                  setSelectedDays(newSelected);

                                  if (newSelected.length === 5 && newSelected.includes("Monday") && newSelected.includes("Friday")) {
                                    setWorkingDays("Monday to Friday");
                                  } else if (newSelected.length === 6 && newSelected.includes("Monday") && newSelected.includes("Saturday")) {
                                    setWorkingDays("Monday to Saturday");
                                  } else {
                                    setWorkingDays(newSelected.join(", ") || "Flexible");
                                  }
                                }}
                                className="sr-only"
                              />
                              <div className={`w-4 h-4 rounded flex items-center justify-center ${isSelected ? "bg-brand-primary text-white" : "border border-slate-300"}`}>
                                {isSelected && <Check className="w-3 h-3" />}
                              </div>
                              <span className="text-sm font-medium text-[#334155]">{day}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Row 2: Communication Methods & Meeting Availability */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              {/* Communication Methods */}
              <div className="flex flex-col gap-1.5 w-full relative">
                <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155]">
                  Communication Methods <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div
                  onClick={() => setActiveDropdown(activeDropdown === "comm" ? null : "comm")}
                  className="w-full h-[50px] bg-white border border-[#CBD5E1] rounded-[8px] p-2.5 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-1.5 overflow-hidden">
                    {communicationMethods.map((method) => (
                      <span key={method} className="px-2.5 py-1 bg-brand-primary/10 border border-brand-primary/20 rounded-[6px] text-xs font-medium text-brand-primary flex items-center gap-1.5">
                        <span>{method}</span>
                        <X className="w-3 h-3 text-brand-primary hover:text-brand-primary-hover cursor-pointer" onClick={(e) => {
                          e.stopPropagation();
                          setCommunicationMethods(communicationMethods.filter((c) => c !== method));
                        }} />
                      </span>
                    ))}
                  </div>
                  <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                </div>
                {activeDropdown === "comm" && (
                  <div className="absolute left-0 top-full mt-2 z-50 w-full bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] p-3 flex flex-col gap-2 min-h-[220px]">
                    {allCommunicationMethods.map((m) => {
                      const isSelected = communicationMethods.includes(m);
                      return (
                        <label key={m} className="flex items-center gap-2.5 p-1.5 hover:bg-slate-50 rounded cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              if (isSelected) setCommunicationMethods(communicationMethods.filter((c) => c !== m));
                              else setCommunicationMethods([...communicationMethods, m]);
                            }}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded flex items-center justify-center ${isSelected ? "bg-brand-primary text-white" : "border border-slate-300"}`}>
                            {isSelected && <Check className="w-3 h-3" />}
                          </div>
                          <span className="text-sm font-medium text-[#334155]">{m}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Meeting Availability */}
              <div className="flex flex-col gap-1.5 w-full relative">
                <label className="font-medium text-sm leading-5 text-[#334155]">
                  Meeting Availability <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div
                  onClick={() => setActiveDropdown(activeDropdown === "meeting" ? null : "meeting")}
                  className="w-full h-[50px] bg-white border border-[#CBD5E1] rounded-[8px] p-3 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-normal text-base text-[#1E293B] truncate">
                    {meetingAvailability}
                  </span>
                  <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                </div>
                {activeDropdown === "meeting" && (
                  <div className="absolute left-0 top-full mt-2 z-50 w-full bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] p-2 flex flex-col gap-1">
                    {[
                      "Anytime",
                      "Mon – Fri, 9 AM – 5 PM IST",
                      "Mon – Fri, 10 AM – 5 PM IST",
                      "Mon – Fri, 11 AM – 6 PM IST",
                      "Mon – Fri, 1 PM – 9 PM IST"
                    ].map((opt) => (
                      <div
                        key={opt}
                        onClick={() => {
                          setMeetingAvailability(opt);
                          setActiveDropdown(null);
                        }}
                        className={`p-2.5 rounded-lg text-sm cursor-pointer transition-colors ${
                          meetingAvailability === opt ? "bg-brand-primary/10 text-brand-primary font-semibold" : "hover:bg-slate-50 text-[#334155]"
                        }`}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Row 3: Contract Type & Preferred Response Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              {/* Contract Type */}
              <div className="flex flex-col gap-1.5 w-full relative">
                <label className="font-medium text-sm leading-5 text-[#334155]">
                  Contract Type <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div
                  onClick={() => setActiveDropdown(activeDropdown === "contract" ? null : "contract")}
                  className="w-full h-[50px] bg-white border border-[#CBD5E1] rounded-[8px] p-3 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-normal text-base text-[#1E293B] truncate">
                    {contractType}
                  </span>
                  <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                </div>
                {activeDropdown === "contract" && (
                  <div className="absolute left-0 top-full mt-2 z-50 w-full bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] p-2 flex flex-col gap-1">
                    {["Fixed Price", "Hourly", "Fixed Price & Hourly", "Milestone Based"].map((ct) => (
                      <div
                        key={ct}
                        onClick={() => {
                          setContractType(ct);
                          setActiveDropdown(null);
                        }}
                        className={`p-2.5 rounded-lg text-sm cursor-pointer transition-colors ${
                          contractType === ct ? "bg-brand-primary/10 text-brand-primary font-semibold" : "hover:bg-slate-50 text-[#334155]"
                        }`}
                      >
                        {ct}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Preferred Response Time */}
              <div className="flex flex-col gap-1.5 w-full relative">
                <label className="font-medium text-sm leading-5 text-[#334155]">
                  Preferred Response Time
                </label>
                <div
                  onClick={() => setActiveDropdown(activeDropdown === "responseTime" ? null : "responseTime")}
                  className="w-full h-[50px] bg-white border border-[#CBD5E1] rounded-[8px] p-3 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-normal text-base text-[#1E293B] truncate">
                    {preferredResponseTime || "Select response time"}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#94A3B8] shrink-0 transition-transform ${activeDropdown === "responseTime" ? "rotate-180" : ""}`} />
                </div>
                {activeDropdown === "responseTime" && (
                  <div className="absolute left-0 top-full mt-2 z-50 w-full bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] p-2 flex flex-col gap-1">
                    {responseTimesList.map((rt) => (
                      <div
                        key={rt}
                        onClick={() => {
                          setPreferredResponseTime(rt);
                          setActiveDropdown(null);
                        }}
                        className={`p-2.5 rounded-lg text-sm cursor-pointer transition-colors ${
                          preferredResponseTime === rt ? "bg-brand-primary/10 text-brand-primary font-semibold" : "hover:bg-slate-50 text-[#334155]"
                        }`}
                      >
                        {rt}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 w-full">
              <button
                type="button"
                onClick={() => router.push("/client/profile")}
                className="px-5 py-2.5 font-medium text-sm text-[#475569] hover:text-slate-900 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveSection("working")}
                disabled={savingWorking || !isWorkingComplete}
                className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-medium text-sm rounded-[8px] transition-all cursor-pointer shadow-sm flex items-center gap-2"
              >
                {savingWorking && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save</span>
              </button>
            </div>
          </div>

          {/* CARD 3: WHY FREELANCERS LOVE WORKING WITH YOU (Exact Mockup Match) */}
          <div id="why-love" className="w-full bg-white border border-[#CBD5E1] rounded-[16px] p-4 sm:p-7 shadow-[0px_2px_12px_rgba(0,0,0,0.03)] flex flex-col gap-6 relative">
            <div className="flex flex-row justify-between items-start gap-4 w-full min-h-[40px] pb-1">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center text-brand-primary shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <h2 className="font-semibold text-lg leading-7 text-[#1E293B] break-words">Why Freelancers love working with you</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewWhyItem("");
                  setIsAddingWhy(true);
                  setEditingWhyIdx(null);
                }}
                className="text-brand-primary font-semibold text-xs uppercase tracking-wider hover:underline flex items-center gap-1 cursor-pointer shrink-0 mt-1.5"
              >
                <Plus className="w-4 h-4 text-brand-primary" /> ADD
              </button>
            </div>

            {/* Add / Edit Inline Box */}
            {(isAddingWhy || editingWhyIdx !== null) && (
              <div className="p-4 bg-brand-primary/5 border border-brand-primary/20 rounded-xl flex flex-col gap-3">
                <h4 className="text-xs font-bold text-brand-primary">
                  {editingWhyIdx !== null ? "Edit Highlight" : "Add New Highlight"}
                </h4>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingWhyIdx !== null ? editingWhyVal : newWhyItem}
                    onChange={(e) => editingWhyIdx !== null ? setEditingWhyVal(e.target.value) : setNewWhyItem(e.target.value)}
                    className="flex-1 min-w-0 h-[45px] px-3 bg-white border border-[#CBD5E1] rounded-lg text-sm text-[#1E293B] focus:outline-none focus:border-brand-primary"
                    placeholder="e.g. Weekly milestone payments, never delayed"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (editingWhyIdx !== null) {
                        if (!editingWhyVal.trim()) return;
                        const copy = [...whyFreelancersLove];
                        copy[editingWhyIdx] = editingWhyVal.trim();
                        setWhyFreelancersLove(copy);
                        setEditingWhyIdx(null);
                      } else {
                        if (!newWhyItem.trim()) return;
                        setWhyFreelancersLove([...whyFreelancersLove, newWhyItem.trim()]);
                        setIsAddingWhy(false);
                      }
                    }}
                    className="h-[45px] px-4 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingWhy(false);
                      setEditingWhyIdx(null);
                    }}
                    className="h-[45px] px-3 bg-white border border-slate-200 text-slate-500 hover:text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Items List (2 Column Grid) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              {whyFreelancersLove.map((item, idx) => (
                <div
                  key={idx}
                  className="w-full p-4 bg-white border border-[#CBD5E1] rounded-[10px] flex items-center group hover:border-brand-primary/30 transition-colors min-h-[64px] min-w-0 relative overflow-hidden"
                >
                  <span className="font-normal text-sm leading-5 text-[#334155] break-all w-full">
                    {item}
                  </span>
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/95 backdrop-blur-sm border border-slate-200 shadow-md p-1 rounded-lg z-10">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWhyIdx(idx);
                        setEditingWhyVal(item);
                        setIsAddingWhy(false);
                      }}
                      className="p-1.5 rounded hover:bg-brand-primary/10 text-slate-500 hover:text-brand-primary transition-colors"
                      title="Edit item"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWhyFreelancersLove(whyFreelancersLove.filter((_, i) => i !== idx));
                      }}
                      className="p-1.5 rounded hover:bg-red-50 text-slate-500 hover:text-red-600 transition-colors"
                      title="Delete item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 w-full">
              <button
                type="button"
                onClick={() => router.push("/client/profile")}
                className="px-5 py-2.5 font-medium text-sm text-[#475569] hover:text-slate-900 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveSection("why")}
                disabled={savingWhy}
                className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-medium text-sm rounded-[8px] transition-all cursor-pointer shadow-sm flex items-center gap-2"
              >
                {savingWhy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save</span>
              </button>
            </div>
          </div>

          {/* CARD 4: HIRING PREFERENCES (Exact Mockup Match) */}
          <div id="hiring-preferences" className="w-full bg-white border border-[#CBD5E1] rounded-[16px] p-4 sm:p-7 shadow-[0px_2px_12px_rgba(0,0,0,0.03)] flex flex-col gap-6">
            <div className="flex items-center gap-3 w-full min-h-10 pb-1">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center text-brand-primary shrink-0">
                <User className="w-4 h-4" />
              </div>
              <h2 className="font-semibold text-lg leading-7 text-[#1E293B]">Hiring Preferences</h2>
            </div>

            <div className="w-full flex flex-col gap-5">
              {/* Row 1: Level & Budget Range */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                {/* Preferred Freelancer Level */}
                <div className="flex flex-col gap-1.5 w-full relative">
                  <label className="font-medium text-sm leading-5 text-[#334155]">
                    Preferred Freelancer Level <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <div
                    onClick={() => setActiveDropdown(activeDropdown === "level" ? null : "level")}
                    className="w-full h-[50px] bg-white border border-[#CBD5E1] rounded-[8px] p-3 flex items-center justify-between cursor-pointer"
                  >
                    <span className="font-normal text-base text-[#1E293B] truncate">
                      {preferredFreelancerLevel}
                    </span>
                    <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                  </div>
                  {activeDropdown === "level" && (
                    <div className="absolute left-0 top-full mt-2 z-50 w-full bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] p-2 flex flex-col gap-1">
                      {freelancerLevelsList.map((lvl) => (
                        <div
                          key={lvl}
                          onClick={() => {
                            setPreferredFreelancerLevel(lvl);
                            setActiveDropdown(null);
                          }}
                          className={`p-2.5 rounded-lg text-sm cursor-pointer transition-colors ${
                            preferredFreelancerLevel === lvl ? "bg-brand-primary/10 text-brand-primary font-semibold" : "hover:bg-slate-50 text-[#334155]"
                          }`}
                        >
                          {lvl}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Budget Range (per project) */}
                <div className="flex flex-col gap-1.5 w-full relative">
                  <label className="font-medium text-sm leading-5 text-[#334155]">
                    Budget Range (per project) <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <div
                    onClick={() => setActiveDropdown(activeDropdown === "budget" ? null : "budget")}
                    className="w-full h-[50px] bg-white border border-[#CBD5E1] rounded-[8px] p-3 flex items-center justify-between cursor-pointer"
                  >
                    <span className="font-normal text-base text-[#1E293B] truncate">
                      {budgetRange}
                    </span>
                    <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                  </div>
                  {activeDropdown === "budget" && (
                    <div className="absolute left-0 top-full mt-2 z-50 w-full bg-white border border-[#E2E8F0] shadow-lg rounded-[12px] p-2 flex flex-col gap-1">
                      {budgetRangesList.map((br) => (
                        <div
                          key={br}
                          onClick={() => {
                            setBudgetRange(br);
                            setActiveDropdown(null);
                          }}
                          className={`p-2.5 rounded-lg text-sm cursor-pointer transition-colors ${
                            budgetRange === br ? "bg-brand-primary/10 text-brand-primary font-semibold" : "hover:bg-slate-50 text-[#334155]"
                          }`}
                        >
                          {br}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Row 2: Preferred Skills */}
              <div className="flex flex-col gap-1.5 w-full relative">
                <label className="font-medium text-sm leading-5 text-[#334155]">
                  Preferred Skills <span className="text-red-500 ml-0.5">*</span>
                </label>
                <div
                  onClick={() => setActiveDropdown(activeDropdown === "skills" ? null : "skills")}
                  className="w-full min-h-[50px] bg-white border border-[#CBD5E1] rounded-[8px] p-3 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {preferredSkills.map((skill) => (
                      <span key={skill} className="px-3 py-1 bg-brand-primary/10 border border-brand-primary/20 rounded-[8px] text-sm font-medium text-brand-primary flex items-center gap-2">
                        <span>{skill}</span>
                        <X className="w-3.5 h-3.5 text-brand-primary hover:text-brand-primary-hover cursor-pointer" onClick={(e) => {
                          e.stopPropagation();
                          setPreferredSkills(preferredSkills.filter((s) => s !== skill));
                        }} />
                      </span>
                    ))}
                  </div>
                  <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                </div>
                {activeDropdown === "skills" && (
                  <div className="absolute left-0 top-full mt-2 z-50 w-full bg-white border border-[#E2E8F0] shadow-xl rounded-[12px] p-3.5 flex flex-col gap-3 min-h-[240px]">
                    {/* Interactive Search Bar linked to Categories & Services */}
                    <div className="relative w-full" onClick={(e) => e.stopPropagation()}>
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchSkillQuery}
                        onChange={(e) => setSearchSkillQuery(e.target.value)}
                        placeholder="Search services or skills (e.g. Web Development, Logo Design, React)..."
                        className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-900 focus:outline-none focus:border-brand-primary transition-colors"
                      />
                      {searchSkillQuery && (
                        <X
                          className="w-4 h-4 text-slate-400 hover:text-slate-600 absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                          onClick={() => setSearchSkillQuery("")}
                        />
                      )}
                    </div>

                    {/* Filtered Services & Skills Grid */}
                    <div className="max-h-60 overflow-y-auto pr-1">
                      {filteredServicesList.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {filteredServicesList.map((s) => {
                            const isSelected = preferredSkills.includes(s);
                            return (
                              <label key={s} className="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {
                                    if (isSelected) setPreferredSkills(preferredSkills.filter((sk) => sk !== s));
                                    else setPreferredSkills([...preferredSkills, s]);
                                  }}
                                  className="sr-only"
                                />
                                <div className={`w-4 h-4 rounded flex items-center justify-center transition-all ${isSelected ? "bg-brand-primary text-white" : "border border-slate-300"}`}>
                                  {isSelected && <Check className="w-3 h-3" />}
                                </div>
                                <span className="text-sm font-medium text-[#334155] truncate">{s}</span>
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="py-4 text-center text-xs font-semibold text-slate-400">
                          No matching services found for "{searchSkillQuery}"
                        </div>
                      )}

                      {/* Option to add custom query if not in list */}
                      {searchSkillQuery.trim() && !filteredServicesList.some(s => s.toLowerCase() === searchSkillQuery.trim().toLowerCase()) && (
                        <button
                          type="button"
                          onClick={() => {
                            const custom = searchSkillQuery.trim();
                            if (!preferredSkills.includes(custom)) {
                              setPreferredSkills([...preferredSkills, custom]);
                            }
                            setSearchSkillQuery("");
                          }}
                          className="w-full mt-2 p-2 bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          + Add "{searchSkillQuery.trim()}" as custom skill/service
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 w-full">
              <button
                type="button"
                onClick={() => router.push("/client/profile")}
                className="px-5 py-2.5 font-medium text-sm text-[#475569] hover:text-slate-900 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveSection("hiring")}
                disabled={savingHiring || !isHiringComplete}
                className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-medium text-sm rounded-[8px] transition-all cursor-pointer shadow-sm flex items-center gap-2"
              >
                {savingHiring && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save</span>
              </button>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Sidebar Widgets (Matched to Figma spec) */}
        <div className="lg:col-span-4 w-full lg:max-w-[384px] lg:sticky lg:top-[96px] h-fit flex flex-col gap-6">
          
          {/* WIDGET 1: PROFILE COMPLETION */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-6 flex flex-col gap-6" style={{ height: '454px' }}>
            <h3 className="font-bold text-[16px] leading-[24px] text-[#1E293B]">Profile Completion</h3>
            
            <div className="flex items-center gap-4 h-20">
              {/* Circular Progress Gauge */}
              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-[#F1F5F9]"
                    strokeWidth="3"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-brand-primary transition-all duration-500"
                    strokeDasharray={`${profileCompletionPct}, 100`}
                    strokeWidth="3"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <span className="absolute font-['Plus_Jakarta_Sans'] font-[700] text-[18px] leading-[28px] text-[#1E293B]">{profileCompletionPct}%</span>
              </div>

              <div className="flex-1">
                <p className="font-['Plus_Jakarta_Sans'] font-[400] text-[14px] leading-[23px] text-[#64748B]">
                  Great progress! Complete your profile to attract more quality freelancers.
                </p>
              </div>
            </div>

            {/* Checklist */}
            <div className="py-2 flex flex-col gap-4">
              <div className="flex items-center justify-between h-5">
                <span className="font-normal text-[14px] leading-[20px] text-[#475569]">Company Information</span>
                {compInfoStatus ? (
                  <span className="w-5 h-5 rounded-full bg-[#22C55E] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 text-white stroke-[3]" />
                  </span>
                ) : (
                  <span className="font-bold text-[14px] leading-[20px] text-brand-primary">Pending</span>
                )}
              </div>
              <div className="flex items-center justify-between h-5">
                <span className="font-normal text-[14px] leading-[20px] text-[#475569]">Payment Setup</span>
                <span className="w-5 h-5 rounded-full bg-[#22C55E] flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-white stroke-[3]" />
                </span>
              </div>
              <div className="flex items-center justify-between h-5">
                <span className="font-normal text-[14px] leading-[20px] text-[#475569]">Verification</span>
                <span className="w-5 h-5 rounded-full bg-[#22C55E] flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-white stroke-[3]" />
                </span>
              </div>
              <div className="flex items-center justify-between h-5">
                <span className="font-normal text-[14px] leading-[20px] text-[#475569]">Working Preferences</span>
                {workingPrefStatus ? (
                  <span className="w-5 h-5 rounded-full bg-[#22C55E] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 text-white stroke-[3]" />
                  </span>
                ) : (
                  <span className="font-bold text-[14px] leading-[20px] text-brand-primary">Pending</span>
                )}
              </div>
              <div className="flex items-center justify-between h-5">
                <span className="font-normal text-[14px] leading-[20px] text-[#475569]">Hiring Preferences</span>
                {isHiringComplete ? (
                  <span className="w-5 h-5 rounded-full bg-[#22C55E] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 text-white stroke-[3]" />
                  </span>
                ) : (
                  <span className="font-bold text-[14px] leading-[20px] text-brand-primary">{hiringProgress}%</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (compInfoStatus && workingPrefStatus && isHiringComplete) {
                  toast.success("Profile is already completed!");
                } else {
                  toast.info("Please fill and save all pending fields marked with *");
                }
              }}
              className="w-full h-[48px] bg-brand-primary hover:bg-brand-primary-hover text-white rounded-lg text-[16px] font-bold leading-[24px] transition-colors cursor-pointer"
            >
              Complete Profile
            </button>
          </div>

          {/* WIDGET 2: VERIFICATION STATUS */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-6 flex flex-col gap-6">
            <h3 className="font-bold text-[16px] leading-[24px] text-[#1E293B] flex items-center gap-2">
              <svg className="w-5 h-5 text-[#22C55E]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>Verification Status</span>
            </h3>

            <div className="flex flex-col gap-4">
              {[
                { label: "Email Address", key: "email" },
                { label: "Business Verification", key: "business" },
                { label: "Payment Method", key: "payment" }
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between h-6">
                  <div className="flex items-center gap-3">
                    <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="font-normal text-[14px] leading-[20px] text-[#475569]">{item.label}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#F0FDF4] text-[10px] font-bold leading-[20px] letter-spacing-[0.5px] uppercase text-[#16A34A]">
                    VERIFIED
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* WIDGET 3: HIRING INSIGHTS */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-6 flex flex-col gap-6" style={{ height: '280px' }}>
            <h3 className="font-bold text-[16px] leading-[24px] text-[#1E293B] flex items-center gap-2">
              <svg className="w-5 h-5 text-[#334155]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              <span>Hiring Insights</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              {[
                { title: String(profileData?.clientStats?.totalProjects ?? 0), desc: "JOBS POSTED" },
                { title: String(profileData?.clientStats?.totalHires ?? 0), desc: "TOTAL HIRES" },
                { title: profileData?.clientStats?.hireRate !== undefined ? `${profileData.clientStats.hireRate}%` : "0%", desc: "HIRE RATE" },
                { title: clientProfile.preferredResponseTime || "-", desc: "AVG RESPONSE" }
              ].map((insight) => (
                <div
                  key={insight.desc}
                  className="bg-[#F8FAFC] rounded-xl flex flex-col items-center justify-center text-center"
                  style={{ height: '83px' }}
                >
                  <span className="font-bold text-[24px] leading-[32px] text-[#1E293B]">{insight.title}</span>
                  <span className="font-semibold text-[10px] leading-[15px] text-[#64748B] uppercase mt-1">{insight.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* WIDGET 4: ACCOUNT SUPPORT */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-6 flex flex-col items-start gap-3" style={{ height: '219px' }}>
            <div className="flex items-center gap-2 h-8 w-full">
              <div className="w-8 h-8 bg-brand-primary/10 rounded-full flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <h3 className="font-bold text-[16px] leading-[24px] text-[#1E293B]">Account Support</h3>
            </div>
            
            <div className="pt-1 pb-3 w-full">
              <p className="font-normal text-[14px] leading-[20px] text-[#64748B]">Need help with your account?</p>
            </div>

            <button
              type="button"
              onClick={() => router.push("/support")}
              className="w-full h-[48px] bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary font-bold text-[16px] leading-[24px] rounded-lg transition-colors cursor-pointer flex items-center justify-center"
            >
              Contact Support
            </button>
            <div className="w-full flex justify-center mt-1">
              <p className="font-normal text-[11px] leading-[16px] text-[#94A3B8] text-center">We usually reply within 24 hrs.</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
