"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import ComposeMessageModal from "@/components/messaging/ComposeMessageModal";
import {
  CheckCircle2,
  Star,
  Monitor,
  MessageSquareQuote
} from "lucide-react";

import HeroSection from "@/app/seller/profile/components/HeroSection";
import AboutMeSection from "@/app/seller/profile/components/AboutMeSection";
import ServicesSection from "@/app/seller/profile/components/ServicesSection";
import PortfolioSection from "@/app/seller/profile/components/PortfolioSection";
import EducationSection from "@/app/seller/profile/components/EducationSection";
import ExperienceSection from "@/app/seller/profile/components/ExperienceSection";
import CertificatesSection from "@/app/seller/profile/components/CertificatesSection";
import LanguagesSection from "@/app/seller/profile/components/LanguagesSection";
import IntroVideoSection from "@/app/seller/profile/components/IntroVideoSection";

interface SellerProfileViewProps {
  data: any;
  isOwnProfile?: boolean;
  initialTab?: string;
}

export default function SellerProfileView({
  data,
  isOwnProfile = false,
  initialTab = "about"
}: SellerProfileViewProps) {
  const router = useRouter();
  const [workHistoryTab, setWorkHistoryTab] = useState("completed");
  const [workHistoryCategory, setWorkHistoryCategory] = useState("All");
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);

  const p = data?.personal || {};
  const seller = data?.sellerProfile || {};
  const sellerId = p.id || p._id || (typeof seller?.userId === 'object' ? (seller.userId?._id || seller.userId?.id) : seller?.userId) || seller?._id || seller?.id;

  const displayName = p.name || p.username || (p.email ? p.email.split("@")[0] : "Seller Profile");
  const avatarUrl = seller.avatar || p.avatar || "/default-avatar.png";
  const gigsList = data?.gigs || seller.gigs || [];
  const portfolioList = seller.portfolio || data?.portfolio || [];
  const educationList = data?.education || seller.education || [];
  const certificationList = data?.certifications || seller.certifications || [];
  const experienceList = data?.experience || seller.experience || [];
  const languageList = data?.languages || seller.languages || p.languages || [];
  const contractsList = data?.contracts || seller.contracts || [];
  const reviewsList = data?.reviews || seller.reviews || [];

  const hasAboutMe = Boolean((p.bio && p.bio.trim()) || (seller.description && seller.description.trim()));
  const hasServices = gigsList.length > 0;
  const hasPortfolio = portfolioList.length > 0;
  const hasEducation = educationList.length > 0;
  const hasExperience = experienceList.length > 0;
  const hasCertifications = certificationList.length > 0;
  const hasContracts = contractsList.length > 0;
  const hasIntroVideo = Boolean(seller.introVideo || seller.introVideoLink);
  const hasLanguages = languageList.length > 0;
  const hasReviews = reviewsList.length > 0;

  const completedWorkHistory = contractsList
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

  const inProgressWorkHistory = contractsList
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

  const filteredCompletedWorkHistory = completedWorkHistory.filter((job: any) => {
    if (workHistoryCategory === "All") return true;
    return job.category?.toLowerCase() === workHistoryCategory.toLowerCase();
  });

  const filteredInProgressWorkHistory = inProgressWorkHistory.filter((job: any) => {
    if (workHistoryCategory === "All") return true;
    return job.category?.toLowerCase() === workHistoryCategory.toLowerCase();
  });

  const handleHireMe = () => {
    if (sellerId) {
      router.push(`/profile/seller/${sellerId}/hire`);
    }
  };

  const hasAnyLeftSection = hasAboutMe || hasServices || hasPortfolio || hasEducation || hasExperience || hasCertifications || hasContracts;
  const hasAnyRightSection = Boolean(hasIntroVideo || (reviewsList && reviewsList.length > 0));

  return (
    <div className="w-full flex flex-col gap-6 font-plus-jakarta antialiased">
      {/* 1. Hero Card */}
      <HeroSection
        personal={p}
        skills={data?.skills || seller.skills || []}
        languages={languageList}
        readOnly={true}
        isOwnProfile={isOwnProfile}
        onOpenMessageModal={() => setIsMessageModalOpen(true)}
        onHireMe={handleHireMe}
      />

      {/* 2. Main Columns Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-4 w-full items-start">
        <div className={`${hasAnyRightSection ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col gap-8 w-full min-w-0 bg-white dark:bg-zinc-950 border border-slate-200/80 rounded-xl shadow-2xs dark:border-zinc-800 p-6 sm:p-8`}>
          {hasAboutMe && (
            <>
              <AboutMeSection
                bio={p.bio || seller.description || ""}
                readOnly={true}
              />
              {(hasServices || hasPortfolio || hasEducation || hasExperience || hasCertifications || hasContracts) && (
                <hr className="border-slate-100 dark:border-zinc-800" />
              )}
            </>
          )}

          {hasServices && (
            <>
              <div id="services-section">
                <ServicesSection
                  gigs={gigsList}
                  readOnly={true}
                />
              </div>
              {(hasPortfolio || hasEducation || hasExperience || hasCertifications || hasContracts) && (
                <hr className="border-slate-100 dark:border-zinc-800" />
              )}
            </>
          )}

          {hasPortfolio && (
            <>
              <PortfolioSection
                portfolio={portfolioList}
                readOnly={true}
                sellerId={sellerId}
              />
              {(hasEducation || hasExperience || hasCertifications || hasContracts) && (
                <hr className="border-slate-100 dark:border-zinc-800" />
              )}
            </>
          )}

          {hasEducation && (
            <>
              <EducationSection
                education={educationList}
                readOnly={true}
              />
              {(hasExperience || hasCertifications || hasContracts) && (
                <hr className="border-slate-100 dark:border-zinc-800" />
              )}
            </>
          )}

          {hasExperience && (
            <>
              <ExperienceSection
                experience={experienceList}
                readOnly={true}
              />
              {(hasCertifications || hasContracts) && (
                <hr className="border-slate-100 dark:border-zinc-800" />
              )}
            </>
          )}

          {hasCertifications && (
            <>
              <CertificatesSection
                certifications={certificationList}
                readOnly={true}
              />
              {hasContracts && (
                <hr className="border-slate-100 dark:border-zinc-800" />
              )}
            </>
          )}

          {hasContracts && (
            <div className="flex flex-col gap-6 w-full font-plus-jakarta">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 w-full border-slate-100 pb-4">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight mb-0">Work History</h2>

                <div className="flex flex-row gap-[37.41px] items-center shrink-0">
                  <button
                    onClick={() => setWorkHistoryTab("completed")}
                    className={`pb-[9px] text-xs sm:text-sm font-bold whitespace-nowrap transition-colors border-b cursor-pointer ${
                      workHistoryTab === "completed"
                        ? "text-slate-900 dark:text-zinc-100 border-slate-900 dark:border-zinc-100"
                        : "text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    Completed jobs <span className="font-mono tabular-nums">({completedWorkHistory.length})</span>
                  </button>
                  <button
                    onClick={() => setWorkHistoryTab("in-progress")}
                    className={`pb-[9px] text-xs sm:text-sm font-bold whitespace-nowrap transition-colors border-b cursor-pointer ${
                      workHistoryTab === "in-progress"
                        ? "text-slate-900 dark:text-zinc-100 border-slate-900 dark:border-zinc-100"
                        : "text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    In progress <span className="font-mono tabular-nums">({inProgressWorkHistory.length})</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-[18.74px] w-full mt-2">
                {workHistoryTab === "completed" ? (
                  filteredCompletedWorkHistory.length > 0 ? (
                    filteredCompletedWorkHistory.map((job: any, idx: number) => (
                      <div key={job.id || idx} className="bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-md p-5 sm:p-6 flex flex-col md:flex-row justify-between items-start gap-6 w-full hover:border-slate-300 hover:shadow-sm transition-all">
                        <div className="flex flex-row items-start gap-[18.74px] flex-1 min-w-0">
                          <div className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${
                            job.iconType === "monitor" ? "bg-purple-50 dark:bg-purple-950/30" : "bg-emerald-50 dark:bg-emerald-950/30"
                          }`}>
                            {job.iconType === "monitor" ? (
                              <Monitor className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                            ) : (
                              <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </div>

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

                        <div className="flex flex-col items-end shrink-0 w-full md:w-auto mt-4 md:mt-0 justify-between self-stretch">
                          <div className="flex flex-row justify-center items-center px-3 py-1 gap-1.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-md shrink-0">
                            <div className="w-3.5 h-3.5 flex items-center justify-center bg-emerald-500 rounded-md relative">
                              <svg className="w-2 h-2 text-white fill-white" viewBox="0 0 8 8">
                                <path d="M1 4l2 2 4-4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </div>
                            <span className="text-emerald-600 dark:text-emerald-400 text-xs font-bold leading-none">Completed</span>
                          </div>
                          {job.price && (
                            <span className="font-extrabold text-slate-900 dark:text-zinc-100 text-base mt-2">{job.price}</span>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-400 text-sm font-medium py-6 text-center">No completed jobs to display.</p>
                  )
                ) : (
                  filteredInProgressWorkHistory.length > 0 ? (
                    filteredInProgressWorkHistory.map((job: any, idx: number) => (
                      <div key={job.id || idx} className="bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-md p-5 sm:p-6 flex flex-col md:flex-row justify-between items-start gap-6 w-full hover:border-slate-300 hover:shadow-sm transition-all">
                        <div className="flex flex-row items-start gap-[18.74px] flex-1 min-w-0">
                          <div className="w-12 h-12 rounded-md flex items-center justify-center shrink-0 bg-blue-50 dark:bg-blue-950/30">
                            <CheckCircle2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex flex-col gap-[2.34px] min-w-0 flex-1">
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-zinc-100 line-clamp-2">{job.title}</h3>
                            <span className="text-body-sm font-medium text-slate-500 dark:text-zinc-400">{job.category}</span>
                            <p className="text-body-sm font-medium text-slate-600 dark:text-zinc-400 leading-relaxed mt-1.5">{job.desc}</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end shrink-0 w-full md:w-auto mt-4 md:mt-0 justify-between self-stretch">
                          <div className="flex flex-row justify-center items-center px-3 py-1 gap-1.5 bg-blue-50 dark:bg-blue-950/30 rounded-md shrink-0">
                            <span className="text-blue-600 dark:text-blue-400 text-xs font-bold leading-none">In Progress</span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-400 text-sm font-medium py-6 text-center">No in-progress jobs to display.</p>
                  )
                )}
              </div>
            </div>
          )}

          {!hasAnyLeftSection && (
            <p className="text-slate-400 text-sm font-medium py-10 text-center">
              No public details added to this profile yet.
            </p>
          )}
        </div>

        {/* Right Column */}
        {hasAnyRightSection && (
          <div className="lg:col-span-4 flex flex-col gap-6 w-full min-w-0">
            {/* Intro Video Section */}
            {hasIntroVideo && (
              <div className="bg-white dark:bg-zinc-950 border border-slate-200/80 rounded-xl shadow-2xs dark:border-zinc-800 p-6">
                <IntroVideoSection
                  introVideo={seller.introVideo || ""}
                  introVideoLink={seller.introVideoLink || ""}
                  introVideoCaption={seller.introVideoCaption || ""}
                  readOnly={true}
                />
              </div>
            )}



            {/* Client Reviews Section */}
            {reviewsList.length > 0 ? (
              <div className="bg-white dark:bg-zinc-950 border border-slate-200/80 rounded-xl shadow-2xs dark:border-zinc-800 p-6 flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Reviews & Ratings</h2>
                  <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 px-2.5 py-1 rounded-md text-xs font-extrabold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{seller.avgRating ? seller.avgRating.toFixed(1) : (seller.rating ? seller.rating.toFixed(1) : "5.0")}</span>
                    <span className="text-slate-400 font-normal">({reviewsList.length})</span>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  {reviewsList.slice(0, 5).map((rev: any, idx: number) => {
                    const reviewerObj = typeof rev.reviewerId === 'object' && rev.reviewerId !== null ? rev.reviewerId : (typeof rev.reviewer === 'object' && rev.reviewer !== null ? rev.reviewer : null);
                    const cp = rev.clientProfile || rev.clientProfileData || reviewerObj?.clientProfile;

                    const reviewerName =
                      cp?.companyName?.trim() ||
                      cp?.contactPerson?.trim() ||
                      reviewerObj?.employerData?.companyName?.trim() ||
                      (reviewerObj ? `${reviewerObj.firstName || ''} ${reviewerObj.lastName || ''}`.trim() : null) ||
                      reviewerObj?.name ||
                      rev.reviewerName ||
                      rev.clientName ||
                      "Client";

                    const reviewerAvatar =
                      cp?.companyLogo ||
                      reviewerObj?.avatar ||
                      rev.reviewerAvatar ||
                      rev.clientAvatar;

                    const commentText = rev.comment || rev.reviewText;
                    const rating = typeof rev.rating === 'number' ? Math.min(Math.max(rev.rating, 1), 5) : 5;
                    const dateStr = rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : "";

                    if (!commentText) return null;

                    return (
                      <div key={rev._id || idx} className="p-4 bg-slate-50/70 dark:bg-zinc-900/60 rounded-xl border border-slate-100 dark:border-zinc-800 flex flex-col gap-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            {reviewerAvatar ? (
                              <img src={reviewerAvatar} alt={reviewerName} className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-zinc-700" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">
                                {reviewerName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="flex flex-col">
                              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">{reviewerName}</span>
                              {dateStr && <span className="text-[10px] text-slate-400 font-medium">{dateStr}</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: rating }).map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed font-medium">
                          "{commentText}"
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-zinc-950 border border-slate-200/80 rounded-xl shadow-2xs dark:border-zinc-800 p-6 flex flex-col items-center justify-center text-center gap-2 py-8">
                <div className="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">No Reviews Yet</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-xs">
                  This seller doesn't have any client reviews yet.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compose Message Modal */}
      <ComposeMessageModal
        isOpen={isMessageModalOpen}
        onClose={() => setIsMessageModalOpen(false)}
        recipientId={p.id || seller.id || data?.id}
        recipientName={displayName}
        recipientRole="freelancer"
        recipientAvatar={avatarUrl}
      />
    </div>
  );
}
