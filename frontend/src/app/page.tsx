import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Navbar from "./freelance-landing/components/Navbar";
import HeroSection from "./freelance-landing/components/HeroSection";
import TrustBar from "./freelance-landing/components/TrustBar";
import PlatformSection from "./freelance-landing/components/PlatformSection";
import CategoriesSection from "./freelance-landing/components/CategoriesSection";
import TopFreelancersSection from "./freelance-landing/components/TopFreelancersSection";
import ForFreelancersSection from "./freelance-landing/components/ForFreelancersSection";
import StepsSection from "./freelance-landing/components/StepsSection";
import TrustFeaturesSection from "./freelance-landing/components/TrustFeaturesSection";
import Footer from "./freelance-landing/components/Footer";

export const metadata = {
    title: "FreelanceHub – Find the Right Expert. Pay Only When You're Satisfied.",
    description: "Connect with verified freelancers in development, design, writing, and marketing. Pay securely only after work is completed and approved.",
};

export default async function Home() {
    let session: Session | null = null;
    try {
        session = await getServerSession(authOptions);
    } catch (err) {
        console.error("[Home] Failed to resolve server session:", err);
    }

    if (session) {
        const roles: string[] = (session.user as any)?.roles ?? [];
        const hasFreelancer = roles.some(
            (r: string) => r.toLowerCase() === 'freelancer' || r.toLowerCase() === 'seller'
        ) || (session.user as any)?.role?.toLowerCase() === 'freelancer' || (session.user as any)?.role?.toLowerCase() === 'seller';
        const hasClient = roles.some(
            (r: string) => r.toLowerCase() === 'client'
        ) || (session.user as any)?.role?.toLowerCase() === 'client';

        if (hasFreelancer) {
            redirect('/seller/marketplace');
        }
        if (hasClient) {
            redirect('/client/marketplace');
        }
        // Users with no roles (fresh registration, not yet onboarded) are allowed
        // to view the landing page. Onboarding is only enforced when they try to
        // access protected routes (/seller/*, /client/*) via proxy.ts middleware.
    }

    return (
        <div className="fl-page">
            <Navbar />
            <HeroSection />
            <TrustBar />
            <PlatformSection />
            <CategoriesSection />
            <TopFreelancersSection />
            <ForFreelancersSection />
            <StepsSection />
            <TrustFeaturesSection />
            <Footer />
        </div>
    );
}

