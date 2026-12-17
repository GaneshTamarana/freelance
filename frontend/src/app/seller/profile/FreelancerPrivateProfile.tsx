"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Clock,
  CheckCircle2,
  Star,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Briefcase,
  Loader2,
  Monitor,
  TrendingUp,
  MessageSquareQuote,
  BriefcaseBusiness,
  Clock3,
  Wallet,
  Zap,
} from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";
import { PrivateProfileSkeleton } from "@/components/skeletons/variants/PrivateProfileSkeleton";

// Import extracted components
import AboutMeSection from "./components/AboutMeSection";
import EducationSection from "./components/EducationSection";
import ExperienceSection from "./components/ExperienceSection";
import CertificatesSection from "./components/CertificatesSection";
import LanguagesSection from "./components/LanguagesSection";
import HeroSection from "./components/HeroSection";
import ServicesSection from "./components/ServicesSection";
import PortfolioSection from "./components/PortfolioSection";
import IntroVideoSection from "./components/IntroVideoSection";

export default function FreelancerPrivateProfile() {
  const router = useRouter();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>(null);

  // Work History section states
  const [workHistoryTab, setWorkHistoryTab] = useState("completed");
  const [workHistoryCategory, setWorkHistoryCategory] = useState("All");

  // Profile Visibility states
  const [showLocation, setShowLocation] = useState(true);
  const [showLocalTime, setShowLocalTime] = useState(true);
  const [showSkillsState, setShowSkillsState] = useState(true);
  const [showWorkHistoryState, setShowWorkHistoryState] = useState(true);
  
  // Track video editing state
  const [isVideoEditing, setIsVideoEditing] = useState(false);

  useEffect(() => {
    document.title = "Private Profile | FreelanceHub Seller";
  }, []);

  const fetchAllData = async () => {
    try {
      const userData = await freelanceApi.getUserProfile();
      const userId = userData?.id || userData?._id;

      const [sellerData, reviewsData, gigsData, contractsData, savedProjectsData] = await Promise.all([
        freelanceApi.getMyProfile().catch(() => null),
        freelanceApi.getReviewsForUser(userId).catch(() => []),
        freelanceApi.getMyGigs().catch(() => []),
        freelanceApi.getMyContracts('freelancer').catch(() => null),
        freelanceApi.getSavedProjects().catch(() => []),
      ]);

      const sd = sellerData as any;

      const personal = {
        name: `${userData.firstName || ""} ${userData.lastName || ""}`.trim() || session?.user?.name || "Freelancer User",
        title: userData.professionalHeadline || sd?.professionalTitle || "",
        location: userData.location || sd?.location || (userData.city ? `${userData.city}${userData.state ? `, ${userData.state}` : ''}` : userData.country || sd?.city || ""),
        email: userData.email,
        avatar: sd?.avatar || userData.avatar || "/default-avatar.png",
        phone: userData.phone || "",
        dob: userData.dob || "",
        gender: userData.gender || "",
        timezone: sd?.timezone || "(GMT+05:30) Kolkata",
        hourlyRate: sd?.hourlyRate || "0",
        workStatus: sd?.isAvailable !== undefined ? sd.isAvailable : true,
        createdAt: userData.createdAt || sd?.createdAt || "",
        privacySettings: userData.privacySettings || sd?.privacySettings || {},
      };

      const bio = sd?.description || userData.bio || "";
      const skills = sd?.skills || [];

      const languages = sd?.languages?.length
        ? sd.languages.map((l: any) => {
          if (typeof l === 'object') return l;
          const parts = l.split(" (");
          return { name: parts[0], level: parts[1] ? parts[1].replace(")", "") : "Fluent" };
        })
        : [];

      const education = sd?.education || [];
      const certifications = sd?.certifications || [];
      const experience = sd?.experience || [];

      let localSavedList: any[] = [];
      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem("saved_projects");
          if (raw && raw.trim() && raw !== "undefined") {
            localSavedList = JSON.parse(raw);
            if (!Array.isArray(localSavedList)) localSavedList = [];
          }
        } catch (e) { }
      }

      const mergedSavedMap = new Map<string, any>();
      ((savedProjectsData as any[]) || []).forEach((p: any) => {
        const pId = p._id || p.id;
        if (pId) mergedSavedMap.set(String(pId), p);
      });
      localSavedList.forEach((p: any) => {
        const pId = p._id || p.id;
        if (pId && !mergedSavedMap.has(String(pId))) {
          mergedSavedMap.set(String(pId), p);
        }
      });

      setProfileData({
        personal,
        sellerProfile: sd,
        bio,
        skills,
        languages,
        education,
        certifications,
        experience,
        introVideo: sd?.introVideo || "",
        introVideoLink: sd?.introVideoLink || "",
        introVideoCaption: sd?.introVideoCaption || "",
        gigs: gigsData || [],
        reviews: reviewsData || [],
        contracts: contractsData?.data || [],
        savedProjects: Array.from(mergedSavedMap.values()),
      });
    } catch {
      toast.error("Failed to load profile data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Initialize visibility settings from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      setShowLocation(localStorage.getItem("vis_location") !== "false");
      setShowLocalTime(localStorage.getItem("vis_localtime") !== "false");
      setShowSkillsState(localStorage.getItem("vis_skills") !== "false");
      setShowWorkHistoryState(localStorage.getItem("vis_workhistory") !== "false");
    }
  }, []);

  // Visibility toggles
  const handleToggleLocation = () => {
    const val = !showLocation;
    setShowLocation(val);
    localStorage.setItem("vis_location", String(val));
    toast.success("Location visibility updated");
  };

  const handleToggleLocalTime = () => {
    const val = !showLocalTime;
    setShowLocalTime(val);
    localStorage.setItem("vis_localtime", String(val));
    toast.success("Local time visibility updated");
  };

  const handleToggleSkills = () => {
    const val = !showSkillsState;
    setShowSkillsState(val);
    localStorage.setItem("vis_skills", String(val));
    toast.success("Skills visibility updated");
  };

  const handleToggleWorkHistory = () => {
    const val = !showWorkHistoryState;
    setShowWorkHistoryState(val);
    localStorage.setItem("vis_workhistory", String(val));
    toast.success("Work history visibility updated");
  };

  if (loading || !profileData) {
    return <PrivateProfileSkeleton />;
  }

  const p = profileData.personal;
  const seller = profileData.sellerProfile || {};

  const services = (profileData.gigs || []).map((gig: any) => ({
    id: gig._id || gig.id,
    title: gig.title,
    price: gig.basicPackage?.price ? `₹${gig.basicPackage.price.toLocaleString('en-IN')}` : (gig.startingPrice ? `₹${gig.startingPrice.toLocaleString('en-IN')}` : "₹0"),
    image: gig.coverImage || (gig.images?.[0]) || "https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=200&auto=format&fit=crop"
  }));

  const portfolio = (profileData.sellerProfile?.portfolio || []).map((item: any) => ({
    id: item._id || item.id,
    title: item.title,
    category: item.category ? item.category.toUpperCase() : "PROJECT",
    description: item.description || "",
    tags: item.metrics?.map((m: any) => m.label) || [],
    price: item.projectUrl || "",
    duration: item.completionDate ? new Date(item.completionDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : "",
    image: item.imageUrl || (item.images?.[0]) || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=500&auto=format&fit=crop"
  }));

  const contracts = profileData.contracts || [];

  const dbCompletedJobs = contracts
    .filter((c: any) => c.status === "COMPLETED")
    .map((c: any) => {
      const category = c.snapshot?.category || "Web Development";
      const amount = c.agreedPrice ? (c.agreedPrice >= 1000000 ? Math.round(c.agreedPrice / 100) : c.agreedPrice) : (c.budget || 0);
      return {
        id: c._id || c.id,
        title: c.contractTitle || c.snapshot?.title || "Project Delivery",
        category: category,
        desc: c.snapshot?.description || "",
        tags: c.snapshot?.skills || c.snapshot?.tags || [category],
        status: "COMPLETED",
        price: `₹${amount.toLocaleString('en-IN')}`,
        type: c.contractType === "FIXED" ? "Fixed Price" : c.contractType || "Fixed Price",
        date: c.completedAt ? new Date(c.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : (c.updatedAt ? new Date(c.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ""),
        iconType: category === "UI/UX Design" ? "monitor" : "check"
      };
    });

  const completedWorkHistory = dbCompletedJobs;

  const dbInProgressJobs = contracts
    .filter((c: any) => c.status === "ACTIVE" || c.status === "PENDING")
    .map((c: any) => {
      const category = c.snapshot?.category || "Web Development";
      const amount = c.agreedPrice ? (c.agreedPrice >= 1000000 ? Math.round(c.agreedPrice / 100) : c.agreedPrice) : (c.budget || 0);
      return {
        id: c._id || c.id,
        title: c.contractTitle || c.snapshot?.title || "Active Project",
        category: category,
        desc: c.snapshot?.description || "",
        tags: c.snapshot?.skills || c.snapshot?.tags || [category],
        status: "ACTIVE",
        price: `₹${amount.toLocaleString('en-IN')}`,
        type: c.contractType === "FIXED" ? "Fixed Price" : c.contractType || "Fixed Price",
        date: c.startedAt ? new Date(c.startedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : (c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ""),
        iconType: "check"
      };
    });

  const inProgressWorkHistory = dbInProgressJobs;

  const filteredCompletedWorkHistory = completedWorkHistory.filter((job: any) => {
    if (workHistoryCategory === "All") return true;
    return job.category?.toLowerCase() === workHistoryCategory.toLowerCase();
  });

  const filteredInProgressWorkHistory = inProgressWorkHistory.filter((job: any) => {
    if (workHistoryCategory === "All") return true;
    return job.category?.toLowerCase() === workHistoryCategory.toLowerCase();
  });

  const memberSince = p.createdAt
    ? new Date(p.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : "April 2026";

  const jobSuccessRate = seller.completedOrders > 0 ? "100%" : "--";
  const completedJobsCount = seller.completedOrders || 0;
  const ratingValue = seller.avgRating ? seller.avgRating.toFixed(1) : "0.0";
  const reviewsCountVal = seller.reviewCount !== undefined ? seller.reviewCount : 0;
  const totalHoursWorked = seller.completedOrders ? (seller.completedOrders * 12) : 0;
  const totalEarningsVal = seller.totalEarnings
    ? (seller.totalEarnings >= 100 ? `₹${(seller.totalEarnings / 100).toLocaleString()}` : `₹${seller.totalEarnings}`)
    : "₹0";
  const responseTimeVal = seller.responseTimeHours ? `${seller.responseTimeHours} hr${seller.responseTimeHours > 1 ? 's' : ''}` : "1 hr";

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-zinc-950 font-plus-jakarta pb-12 pt-16 md:pt-20">
      <div className="max-w-[1440px] w-full mx-auto px-2 sm:px-6 md:px-8 lg:px-10 flex flex-col gap-6 pt-0 pb-8">

        {/* Hero Card */}
        <HeroSection
          personal={p}
          skills={profileData.skills}
          languages={profileData.languages}
          onRefresh={fetchAllData}
          showLocation={showLocation}
          showLocalTime={showLocalTime}
          showSkillsState={showSkillsState}
          showWorkHistoryState={showWorkHistoryState}
          onToggleLocation={handleToggleLocation}
          onToggleLocalTime={handleToggleLocalTime}
          onToggleSkills={handleToggleSkills}
          onToggleWorkHistory={handleToggleWorkHistory}
        />

        {/* Main Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-4 w-full items-start">

          {/* Left Column */}
          <div className="lg:col-span-8 flex flex-col gap-8 w-full min-w-0 bg-white dark:bg-zinc-950 border border-slate-200/80 rounded-xl shadow-2xs dark:border-zinc-800 p-6 sm:p-8">

            <AboutMeSection
              bio={profileData.bio || ""}
              onSave={async (newBio: string) => {
                await freelanceApi.updateMyProfile({ description: newBio });
                setProfileData((prev: any) => ({ ...prev, bio: newBio }));
              }}
            />

            <hr className="border-slate-100" />

            {/* Services */}
            <ServicesSection
              gigs={profileData.gigs || []}
              onRefresh={fetchAllData}
            />

            <hr className="border-slate-100" />

            {/* Portfolio */}
            <PortfolioSection
              portfolio={profileData.sellerProfile?.portfolio || []}
              onRefresh={fetchAllData}
            />

            <hr className="border-slate-100" />

            {/* Education */}
            <EducationSection
              education={profileData.education || []}
              onUpdate={(updatedList) => {
                setProfileData((prev: any) => ({ ...prev, education: updatedList }));
              }}
            />

            <hr className="border-slate-100" />

            {/* Experience */}
            <ExperienceSection
              experience={profileData.experience || []}
              onUpdate={(updatedList) => {
                setProfileData((prev: any) => ({ ...prev, experience: updatedList }));
              }}
            />

            <hr className="border-slate-100" />

            {/* Certifications */}
            <CertificatesSection
              certifications={profileData.certifications || []}
              onUpdate={(updatedList) => {
                setProfileData((prev: any) => ({ ...prev, certifications: updatedList }));
              }}
            />

            {/* Work History */}
            {showWorkHistoryState && (
              <>
                <hr className="border-slate-100" />
                <div className="flex flex-col gap-6 w-full font-plus-jakarta">

                  {/* Heading 3 Container */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 w-full border-slate-100 pb-4">
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight mb-0">Work History</h2>

                    {/* Tabs Frame */}
                    <div className="flex flex-row gap-[37.41px] items-center shrink-0">
                      <button
                        onClick={() => setWorkHistoryTab("completed")}
                        className={`pb-[9px] text-xs sm:text-sm font-bold whitespace-nowrap transition-colors border-b cursor-pointer ${workHistoryTab === "completed"
                          ? "text-slate-900 dark:text-zinc-100 border-slate-900 dark:border-zinc-100"
                          : "text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-zinc-100"
                          }`}
                      >
                        Completed jobs <span className="font-mono tabular-nums">({completedWorkHistory.length})</span>
                      </button>
                      <button
                        onClick={() => setWorkHistoryTab("in-progress")}
                        className={`pb-[9px] text-xs sm:text-sm font-bold whitespace-nowrap transition-colors border-b cursor-pointer ${workHistoryTab === "in-progress"
                          ? "text-slate-900 dark:text-zinc-100 border-slate-900 dark:border-zinc-100"
                          : "text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-zinc-100"
                          }`}
                      >
                        In progress <span className="font-mono tabular-nums">({inProgressWorkHistory.length})</span>
                      </button>
                    </div>
                  </div>

                  {/* Project Cards List */}
                  <div className="flex flex-col gap-[18.74px] w-full mt-2">
                    {workHistoryTab === "completed" ? (
                      filteredCompletedWorkHistory.length > 0 ? (
                        filteredCompletedWorkHistory.map((job: any, idx: number) => (
                          <div key={job.id || idx} className="bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-md p-5 sm:p-6 flex flex-col md:flex-row justify-between items-start gap-6 w-full hover:border-slate-300 hover:shadow-sm transition-all">
                            {/* Left Info: Icon + Text */}
                            <div className="flex flex-row items-start gap-[18.74px] flex-1 min-w-0">
                              {/* Icon Wrapper */}
                              <div className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${job.iconType === "monitor" ? "bg-purple-50 dark:bg-purple-950/30" : "bg-emerald-50 dark:bg-emerald-950/30"
                                }`}>
                                {job.iconType === "monitor" ? (
                                  <Monitor className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                                ) : (
                                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                                )}
                              </div>

                              {/* Job Text Content */}
                              <div className="flex flex-col gap-[2.34px] min-w-0 flex-1">
                                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-zinc-100 line-clamp-2">{job.title}</h3>
                                <span className="text-body-sm font-medium text-slate-500 dark:text-zinc-400">{job.category}</span>
                                <p className="text-body-sm font-medium text-slate-600 dark:text-zinc-400 leading-relaxed mt-1.5">{job.desc}</p>
                                {job.tags && job.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-2 mt-4">
                                    {job.tags.map((t: string) => (
                                      <span key={t} className="bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 text-xs font-bold px-3 py-1 rounded-md">
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Right Stats Container */}
                            <div className="flex flex-col items-end shrink-0 w-full md:w-auto mt-4 md:mt-0 justify-between self-stretch">
                              {/* Completed Status Badge */}
                              <div className="flex flex-row justify-center items-center px-3 py-1 gap-1.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-md shrink-0">
                                <div className="w-3.5 h-3.5 flex items-center justify-center bg-emerald-500 rounded-md relative">
                                  <svg className="w-2 h-2 text-white fill-white" viewBox="0 0 8 8">
                                    <path d="M1 4l2 2 4-4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                </div>
                                <span className="text-emerald-600 dark:text-emerald-400 text-xs font-bold leading-none">Completed</span>
                              </div>

                              {/* Price */}
                              <div className="flex flex-col items-end mt-2">
                                <span className="font-mono tabular-nums text-base sm:text-lg font-black text-slate-900 dark:text-zinc-50 leading-none">{job.price}</span>
                                <span className="text-xs font-bold text-slate-400 mt-1">{job.type}</span>
                              </div>

                              {/* Duration / Date */}
                              <span className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-zinc-400 mt-4">{job.date}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                          <Briefcase className="w-10 h-10 text-slate-300 mb-3" />
                          <p className="text-[#64748B] font-bold text-sm">No completed contracts found in this category</p>
                        </div>
                      )
                    ) : (
                      filteredInProgressWorkHistory.length > 0 ? (
                        filteredInProgressWorkHistory.map((job: any, idx: number) => (
                          <div key={job.id || idx} className="bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-md p-5 sm:p-6 flex flex-col md:flex-row justify-between items-start gap-6 w-full hover:border-slate-300 hover:shadow-sm transition-all">
                            {/* Left Info: Icon + Text */}
                            <div className="flex flex-row items-start gap-[18.74px] flex-1 min-w-0">
                              {/* Icon Wrapper */}
                              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/30 rounded-md flex items-center justify-center shrink-0">
                                <Briefcase className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                              </div>

                              {/* Job Text Content */}
                              <div className="flex flex-col gap-[2.34px] min-w-0 flex-1">
                                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-zinc-100 line-clamp-2">{job.title}</h3>
                                <span className="text-body-sm font-medium text-slate-500 dark:text-zinc-400">{job.category}</span>
                                <p className="text-body-sm font-medium text-slate-600 dark:text-zinc-400 leading-relaxed mt-1.5">{job.desc}</p>
                                {job.tags && job.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-2 mt-4">
                                    {job.tags.map((t: string) => (
                                      <span key={t} className="bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 text-xs font-bold px-3 py-1 rounded-md">
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Right Stats Container */}
                            <div className="flex flex-col items-end shrink-0 w-full md:w-auto mt-4 md:mt-0 justify-between self-stretch">
                              {/* In Progress Status Badge */}
                              <div className="flex flex-row justify-center items-center px-3 py-1 gap-1.5 bg-blue-50 dark:bg-blue-950/30 rounded-md shrink-0">
                                <div className="w-3.5 h-3.5 flex items-center justify-center bg-blue-600 rounded-md relative animate-pulse">
                                  <Clock className="w-2.5 h-2.5 text-white" />
                                </div>
                                <span className="text-blue-600 dark:text-blue-400 text-xs font-bold leading-none">In Progress</span>
                              </div>

                              {/* Price */}
                              <div className="flex flex-col items-end mt-2">
                                <span className="font-mono tabular-nums text-base sm:text-lg font-black text-slate-900 dark:text-zinc-50 leading-none">{job.price}</span>
                                <span className="text-xs font-bold text-slate-400 mt-1">{job.type}</span>
                              </div>

                              {/* Duration / Date */}
                              <span className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-zinc-400 mt-4">{job.date}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                          <Clock className="w-10 h-10 text-slate-300 mb-3" />
                          <p className="text-[#64748B] font-bold text-sm">No active contracts found in this category</p>
                        </div>
                      )
                    )}
                  </div>

                </div>
              </>
            )}

          </div>

          {/* Right Column */}
          <div className={`lg:col-span-4 flex flex-col gap-8 w-full min-w-0 h-fit bg-white dark:bg-zinc-950 border border-slate-200/80 rounded-xl shadow-2xs dark:border-zinc-800 p-6 sm:p-8 ${!isVideoEditing ? "lg:sticky lg:top-[88px]" : ""}`}>

            {/* Intro Video */}
            <IntroVideoSection
              introVideo={profileData.introVideo || ""}
              introVideoLink={profileData.introVideoLink || ""}
              introVideoCaption={profileData.introVideoCaption || ""}
              onRefresh={fetchAllData}
              onEditChange={setIsVideoEditing}
            />

            <hr className="border-slate-100" />

            {/* Profile Completion */}
            {(() => {
              const personalData = profileData?.personal || {};
              const bioData = profileData?.bio || "";
              const skillsData = profileData?.skills || [];
              let compScore = 0;
              if (personalData.title) compScore += 20;
              if (bioData && bioData.length >= 15) compScore += 20;
              if (skillsData && skillsData.length > 0) compScore += 20;
              if (personalData.hourlyRate && personalData.hourlyRate !== "0") compScore += 20;
              if (personalData.avatar && !personalData.avatar.includes("default-avatar")) compScore += 20;
              const finalPct = compScore > 0 ? compScore : 60;

              return (
                <div className="flex flex-col gap-5 w-full">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight mb-0">Profile Completion</h3>
                  <div className="flex items-center gap-4">
                    <div className="relative w-[52px] h-[52px] shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <path className="text-slate-100 dark:text-zinc-800" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                        <path className="text-[#0066FF]" strokeWidth="3" strokeDasharray={`${finalPct}, 100`} strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-zinc-50">{finalPct}%</div>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                        {finalPct >= 80 ? "Great Progress!" : finalPct >= 50 ? "Almost There!" : "Profile Incomplete"}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-400 leading-normal mt-0.5">
                        {finalPct >= 100 ? "Your profile is 100% complete." : "Complete your profile to earn more visibility."}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Stats */}
            <hr className="border-slate-100" />
            <div className="w-full rounded-[18px] border border-[#E2E5EA] bg-white p-[25px] font-plus-jakarta">
              {/* Member Since */}
              <div className="mb-[18px] flex items-center gap-[10px]">
                <Calendar className="h-[16px] w-[16px] text-[#4B4B4B]" />

                <span className="text-[14px] font-normal leading-[20px] text-[#4B4B4B]">
                  Member since {memberSince}
                </span>
              </div>
              {/* Main Stats */}
              <div className="grid grid-cols-2 gap-[16px]">
                {/* Job Success */}
                <div className="h-[73px] rounded-[17px] border border-[#EDF0F4] bg-[#FCFCFD] px-[14px] py-[11px]">
                  <div className="flex items-center gap-[4px]">
                    <span className="text-[23px] font-bold font-mono tabular-nums leading-[28px] text-[#273247]">
                      {jobSuccessRate}
                    </span>
                  </div>

                  <p className="mt-[2px] text-[10px] font-normal uppercase leading-[14px] text-[#6B7280]">
                    Job Success
                  </p>
                </div>

                {/* Jobs */}
                <div className="h-[73px] rounded-[17px] border border-[#EDF0F4] bg-[#FCFCFD] px-[14px] py-[11px]">
                  <span className="text-[23px] font-bold font-mono tabular-nums leading-[28px] text-[#273247]">
                    {completedJobsCount}
                  </span>

                  <p className="mt-[2px] text-[10px] font-normal uppercase leading-[14px] text-[#6B7280]">
                    Jobs
                  </p>
                </div>

                {/* Rating */}
                <div className="h-[73px] rounded-[17px] border border-[#EDF0F4] bg-[#FCFCFD] px-[14px] py-[11px]">
                  <div className="flex items-center gap-[4px]">
                    <span className="text-[23px] font-bold font-mono tabular-nums leading-[28px] text-[#273247]">
                      {ratingValue}
                    </span>

                    <Star className="h-[11px] w-[11px] fill-[#FF8A3D] text-[#FF8A3D]" />
                  </div>

                  <p className="mt-[2px] text-[10px] font-normal uppercase leading-[14px] text-[#6B7280]">
                    {reviewsCountVal} Reviews
                  </p>
                </div>

                {/* Hours */}
                <div className="h-[73px] rounded-[17px] border border-[#EDF0F4] bg-[#FCFCFD] px-[14px] py-[11px]">
                  <span className="text-[23px] font-bold font-mono tabular-nums leading-[28px] text-[#273247]">
                    {totalHoursWorked}
                  </span>

                  <p className="mt-[2px] text-[10px] font-normal uppercase leading-[14px] text-[#6B7280]">
                    Hours
                  </p>
                </div>
              </div>

              {/* Total Earnings */}
              <div className="mt-[16px] flex h-[57px] items-center justify-between rounded-[17px] border border-[#EDF0F4] bg-[#FCFCFD] px-[17px]">
                <span className="text-[10px] font-normal uppercase leading-[14px] text-[#6B7280]">
                  Total Earnings
                </span>

                <span className="text-[20px] font-bold font-mono tabular-nums leading-[25px] text-[#273247]">
                  {totalEarningsVal}
                </span>
              </div>

              {/* Response Time */}
              <div className="mt-[16px] flex h-[57px] items-center justify-between rounded-[17px] border border-[#EDF0F4] bg-[#FCFCFD] px-[17px]">
                <span className="text-[10px] font-normal uppercase leading-[14px] text-[#6B7280]">
                  Response Time
                </span>

                <span className="text-[20px] font-bold font-mono tabular-nums leading-[25px] text-[#273247]">
                  {responseTimeVal}
                </span>
              </div>
            </div>

            {/* Client Success Stories */}
            <hr className="border-slate-100" />
            <div className="flex flex-col gap-5 w-full font-plus-jakarta">
              <div className="flex items-center justify-between w-full">
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight mb-0">
                  Client Success Stories
                </h3>
              </div>

              <div className="flex flex-col gap-4 w-full">
                {(() => {
                  const rawStories = (profileData.reviews?.length > 0)
                    ? profileData.reviews
                    : ((profileData.sellerProfile as any)?.successStories || []);

                  const validStories = rawStories.filter((story: any) => {
                    const text = (story.quote || story.comment || story.reviewText || "").trim();
                    return text.length > 5 && !["hfdgdg", "test", "asdf", "qwerty"].includes(text.toLowerCase());
                  });

                  if (validStories.length === 0) {
                    return (
                      <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium italic py-2">
                        No client reviews or success stories yet.
                      </p>
                    );
                  }

                  return validStories.map((story: any, i: number) => {
                    const avatar = story.avatar || story.clientAvatar || story.reviewerAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80";
                    const clientName = story.name || story.reviewerName || story.clientName || "Verified Client";
                    const clientRole = story.role || story.clientRole || "Client";
                    const reviewText = story.quote || story.comment || story.reviewText;

                    return (
                      <div
                        key={i}
                        className="bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-lg p-4 flex flex-col justify-between gap-3 shadow-2xs w-full min-w-0"
                      >
                        <div className="flex items-center justify-between w-full gap-2 min-w-0">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={avatar}
                              alt={clientName}
                              className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-100 dark:border-zinc-800"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80";
                              }}
                            />
                            <div className="flex flex-col justify-center min-w-0">
                              <h4 className="text-sm font-extrabold text-slate-900 dark:text-zinc-100 tracking-tight truncate">
                                {clientName}
                              </h4>
                              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400 truncate">
                                {clientRole}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 text-[#F59E0B] shrink-0">
                            {[...Array(Math.min(5, Math.max(1, story.rating || 5)))].map((_, sIdx) => (
                              <Star key={sIdx} className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                            ))}
                          </div>
                        </div>

                        <p className="text-body-sm font-medium italic leading-relaxed text-slate-600 dark:text-zinc-400 line-clamp-3">
                          "{reviewText}"
                        </p>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
