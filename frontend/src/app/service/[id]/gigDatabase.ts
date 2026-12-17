// ─── Freelance Gig Mock Database ────────────────────────────────────────────
// Each entry matches the freelancer IDs (1-24) used in LandingPage.tsx.
// In production this would be fetched from the backend via /api/gigs/:id

export interface GigPackage {
    title: string;
    desc: string;
    price: string;
    delivery: string;
    revisions: string;
    features: string[];
    isPopular?: boolean;
}

export interface GigData {
    id: string;
    title: string;
    valueProposition: string;
    category: string;
    subCategory: string;
    rating: number;
    reviews: number;
    ordersInQueue: number;
    images: string[];
    seller: {
        name: string;
        avatar: string;
        level: string;
        isChoice: boolean;
        joined: string;
        country: string;
        avgResponse: string;
        languages: string[];
        description: string;
    };
    packages: { basic: GigPackage; standard: GigPackage; premium: GigPackage };
    sections: {
        about: { title: string; desc: string };
        deliverables: string[];
        process: { step: number; title: string; desc: string }[];
        faqs: { q: string; a: string }[];
        testimonials: { id: number; name: string; avatar: string; role: string; rating: number; date: string; text: string }[];
    };
}

// ─── Shared content blocks (reused across entries) ───────────────────────────
const UX_PROCESS = [
    { step: 1, title: "Requirement Discussion", desc: "We chat about your business goals, target audience, and feature requirements." },
    { step: 2, title: "Wireframes & UX", desc: "I map out the user journey and basic screen layouts to ensure logic is perfect." },
    { step: 3, title: "Visual UI Design", desc: "I bring the wireframes to life with premium colors, typography, and styling." },
    { step: 4, title: "Final Delivery & Handoff", desc: "You receive clean Figma files, ready to be coded by your developers." },
];

const DEV_PROCESS = [
    { step: 1, title: "Scoping & Architecture", desc: "We define tech stack, architecture, and key milestones for your project." },
    { step: 2, title: "Setup & Foundation", desc: "I scaffold the project, configure CI/CD, and set up environments." },
    { step: 3, title: "Development Sprints", desc: "Core features are built iteratively with regular progress updates." },
    { step: 4, title: "Testing & Launch", desc: "Comprehensive testing followed by deployment to your production environment." },
];

const UX_FAQS = [
    { q: "Can you match my existing brand guidelines?", a: "Absolutely. Just share your logo, brand colors, and guidelines, and I will ensure the design aligns perfectly with your brand identity." },
    { q: "What if I need more screens than the package offers?", a: "No problem! We can create a custom order. Feel free to message me with your exact requirements." },
    { q: "How do revisions work?", a: "A revision covers minor tweaks to the delivered design. It does not cover a complete redesign or adding new screens." },
    { q: "What files will I receive?", a: "You will receive a Figma file with the design, prototype, and all exportable assets. You will have full ownership." },
];

const DEV_FAQS = [
    { q: "What technologies do you use?", a: "I specialise in React, Next.js, Node.js, TypeScript, and PostgreSQL / MongoDB — chosen based on project needs." },
    { q: "Do you provide source code ownership?", a: "Yes. Upon final payment you receive full source code ownership with no license restrictions." },
    { q: "Can you work with an existing codebase?", a: "Absolutely. I am comfortable joining mid-project, reviewing existing code, and extending it cleanly." },
    { q: "Do you provide post-delivery support?", a: "Yes, I offer a 7-day bug-fix period after delivery at no additional cost." },
];

const REVIEWS_A = [
    { id: 1, name: "John Smith", avatar: "https://i.pravatar.cc/150?u=50", role: "CEO at TechFlow", rating: 5, date: "2 weeks ago", text: "Absolutely incredible work. Totally understood our complex requirements and delivered a beautifully simple result. Highly recommended." },
    { id: 2, name: "Sarah Lee", avatar: "https://i.pravatar.cc/150?u=51", role: "Product Manager", rating: 5, date: "1 month ago", text: "Very fast delivery and premium quality. The files were perfectly organized which our developers loved." },
    { id: 3, name: "Mark V.", avatar: "https://i.pravatar.cc/150?u=52", role: "Startup Founder", rating: 4.9, date: "2 months ago", text: "Great communication and great output. Iterated on feedback very quickly. Will definitely work together again." },
];

const REVIEWS_B = [
    { id: 1, name: "Priya Menon", avatar: "https://i.pravatar.cc/150?u=60", role: "Head of Design, Razorpay", rating: 5, date: "3 weeks ago", text: "Exceptional designer. Clean, modern output with a great eye for spacing and hierarchy. Will hire again." },
    { id: 2, name: "Liam O'Brien", avatar: "https://i.pravatar.cc/150?u=61", role: "CTO, NovaSaaS", rating: 4.9, date: "5 weeks ago", text: "Delivered ahead of schedule with stunning results. Best freelancer I've worked with on FreelanceHub." },
    { id: 3, name: "Aisha Khan", avatar: "https://i.pravatar.cc/150?u=62", role: "Marketing Lead", rating: 5, date: "2 months ago", text: "Proactive, communicative, and extremely talented. The deliverables exceeded our expectations." },
];

// ─── Image pools per category ────────────────────────────────────────────────
const UI_IMGS = [
    "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80",
    "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=80",
    "https://images.unsplash.com/photo-1557821552-47d0515ea147?w=1200&q=80",
    "https://images.unsplash.com/photo-1618761714954-0b8cd0026356?w=1200&q=80",
    "https://images.unsplash.com/photo-1542892994-0cfb02ee96de?w=1200&q=80",
];
const DEV_IMGS = [
    "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=80",
    "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&q=80",
    "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=1200&q=80",
    "https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=1200&q=80",
    "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=80",
];
const BRAND_IMGS = [
    "https://images.unsplash.com/photo-1600132806370-bf17e65e942f?w=1200&q=80",
    "https://images.unsplash.com/photo-1626785774573-4b79931433da?w=1200&q=80",
    "https://images.unsplash.com/photo-1572044162444-ad60f128bdea?w=1200&q=80",
    "https://images.unsplash.com/photo-1558655146-d09347e92766?w=1200&q=80",
    "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=1200&q=80",
];
const VIDEO_IMGS = [
    "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&q=80",
    "https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?w=1200&q=80",
    "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=1200&q=80",
    "https://images.unsplash.com/photo-1516321497487-e288fb19713f?w=1200&q=80",
    "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=1200&q=80",
];

// ─── Helper: build a full GigData from minimal info ─────────────────────────
function makeGig(
    id: number,
    sellerName: string,
    sellerAvatar: string,
    sellerLevel: string,
    rating: number,
    reviews: number,
    title: string,
    valueProp: string,
    category: string,
    subCategory: string,
    images: string[],
    basicPrice: string,
    stdPrice: string,
    premPrice: string,
    basicFeatures: string[],
    stdFeatures: string[],
    premFeatures: string[],
    aboutDesc: string,
    deliverables: string[],
    process: typeof UX_PROCESS,
    faqs: typeof UX_FAQS,
    testimonials: typeof REVIEWS_A,
    isChoice = false,
    country = "India",
    joined = "May 2021",
): GigData {
    return {
        id: String(id),
        title,
        valueProposition: valueProp,
        category,
        subCategory,
        rating,
        reviews,
        ordersInQueue: Math.max(1, Math.round(reviews / 80)),
        images,
        seller: {
            name: sellerName,
            avatar: sellerAvatar,
            level: sellerLevel + " Seller",
            isChoice,
            joined,
            country,
            avgResponse: "1 hour",
            languages: ["English (Fluent)", "Hindi (Native)"],
            description: aboutDesc,
        },
        packages: {
            basic: {
                title: "Starter",
                desc: basicFeatures[0] ?? "Entry-level deliverable",
                price: basicPrice,
                delivery: "2 Days Delivery",
                revisions: "1 Revision",
                features: basicFeatures,
            },
            standard: {
                title: "Standard",
                desc: stdFeatures[0] ?? "Core deliverable",
                price: stdPrice,
                delivery: "4 Days Delivery",
                revisions: "3 Revisions",
                features: stdFeatures,
                isPopular: true,
            },
            premium: {
                title: "Premium",
                desc: premFeatures[0] ?? "Full deliverable",
                price: premPrice,
                delivery: "7 Days Delivery",
                revisions: "Unlimited Revisions",
                features: premFeatures,
            },
        },
        sections: {
            about: { title: "About This Service", desc: aboutDesc },
            deliverables,
            process,
            faqs,
            testimonials,
        },
    };
}

// ─── UI / UX entries (IDs 1, 2, 3, 4, 9, 10, 11, 12, 17, 18, 19, 20) ───────
const UX_DELIVERABLES = [
    "Pixel-perfect Figma source files",
    "Clickable interactive prototypes",
    "Fully organized layers with Auto-Layouts",
    "Design system basics (Colors, Typography)",
    "Developer-ready handoff assets",
];
const UX_BASIC_F = ["1 Page/Screen", "Source File (Figma)", "Interactive Mockup", "Auto Layouts"];
const UX_STD_F = ["Up to 3 Pages/Screens", "Source File (Figma)", "Interactive Mockup", "Auto Layouts", "Design System Basics"];
const UX_PREM_F = ["Up to 10 Pages/Screens", "Source File (Figma)", "Interactive Mockup", "Auto Layouts", "Design System Basics", "Developer Handover"];

const SIKANDER_DESC = "I am a professional UX/UI designer with 5+ years of experience creating modern, premium SaaS and mobile app designs. I focus on aesthetic, conversion-optimized interfaces that follow top UX laws.";
const NABEE_DESC = "Full-service UX/UI designer specialising in Figma. I deliver clean wireframes, polished prototypes, and pixel-perfect handoff files that developers love.";
const ZAINAB_DESC = "Product designer with a data-driven approach. I combine user research with stunning visual design to create interfaces that are as functional as they are beautiful.";
const MOMEYNAH_DESC = "I specialise in web and mobile wireframing with a focus on user flows and interaction design. My prototypes are indistinguishable from the final product.";

// ─── Dev entries (IDs 5, 6, 13, 14, 21, 22) ─────────────────────────────────
const DEV_DELIVERABLES = [
    "Complete, documented source code on GitHub",
    "Deployed live URL (Vercel / Railway / AWS)",
    "REST API documentation (Swagger / Postman collection)",
    "CI/CD pipeline configuration",
    "7-day post-delivery bug-fix support",
];

const ALEX_TITLE = "I will build a custom React, Next.js website or complex SaaS platform";
const ALEX_DESC = "Full-stack engineer with 6+ years building high-performance SaaS products. I write clean, testable code and deliver production-ready applications on time.";
const ALEX_BASIC_F = ["Single Page App", "React + Next.js", "Responsive Design", "Source Code on GitHub"];
const ALEX_STD_F = ["Up to 5 Pages", "React + Next.js", "REST API Integration", "Auth (NextAuth)", "Source Code", "Vercel Deploy"];
const ALEX_PREM_F = ["Full SaaS Platform", "Next.js + Node.js", "Database Design", "Auth + RBAC", "Stripe Payments", "CI/CD Pipeline", "Source Code"];

const DAVID_TITLE = "I will develop robust backend systems and REST APIs in Node.js";
const DAVID_DESC = "Backend specialist with deep expertise in Node.js, Express, and cloud infrastructure. I build scalable, secure APIs that handle millions of requests.";
const DAVID_BASIC_F = ["REST API (5 endpoints)", "Node.js + Express", "MongoDB / PostgreSQL", "Postman Collection"];
const DAVID_STD_F = ["REST API (15 endpoints)", "Node.js + Express", "Database Design", "JWT Auth", "Postman Docs", "Railway Deploy"];
const DAVID_PREM_F = ["Full Backend System", "Node.js + TypeScript", "Database + Migrations", "JWT + RBAC Auth", "Full API Docs", "CI/CD + Docker", "1 Month Support"];

// ─── Brand entries (IDs 7, 15, 23) ───────────────────────────────────────────
const BRAND_DELIVERABLES = [
    "Primary & secondary logo (SVG, PNG, PDF)",
    "Full brand colour palette with hex/CMYK codes",
    "Typography system (web + print fonts)",
    "Brand guidelines PDF (30+ pages)",
    "Social media kit (profile, cover, post templates)",
];
const OLIVIA_TITLE = "I will design an unforgettable brand identity and logo guidelines";
const OLIVIA_DESC = "Brand strategist and visual designer with 7 years crafting identities for startups and Fortune 500 companies. I deliver logos that tell a story and guidelines that scale.";
const OLIVIA_BASIC_F = ["Logo Design (3 concepts)", "SVG + PNG Files", "2 Revisions"];
const OLIVIA_STD_F = ["Logo + Brand Kit", "SVG + PNG + PDF", "Colour Palette", "Typography System", "5 Revisions"];
const OLIVIA_PREM_F = ["Full Brand Identity", "Logo + Guidelines PDF", "Social Media Kit", "Business Card Design", "Unlimited Revisions"];
const BRAND_PROCESS = [
    { step: 1, title: "Brand Discovery", desc: "We explore your values, audience, competitors, and visual preferences." },
    { step: 2, title: "Mood Board & Concepts", desc: "I present 3 creative directions before committing to full design." },
    { step: 3, title: "Design & Refine", desc: "Your chosen concept is refined until it perfectly represents your brand." },
    { step: 4, title: "Final Asset Delivery", desc: "You receive all files in every format you need, plus usage guidelines." },
];
const BRAND_FAQS = [
    { q: "How many logo concepts will I receive?", a: "You receive 3 distinct concepts at the start. We then refine your favourite until you're 100% satisfied." },
    { q: "What file formats do you deliver?", a: "SVG, AI, EPS, PDF (vector), plus PNG at multiple resolutions for web and print use." },
    { q: "Do I own the logo after purchase?", a: "Yes. Upon delivery you own full commercial rights to the logo and all brand assets." },
    { q: "Can you animate the logo?", a: "Yes — animated versions are available as an add-on. Message me for a custom quote." },
];

// ─── Video & Animation entries (IDs 8, 16, 24) ────────────────────────────────
const VIDEO_DELIVERABLES = [
    "Full HD 1080p / 4K video file (MP4)",
    "Project source file (After Effects / Premiere Pro)",
    "Subtitle/caption file (.srt)",
    "3 video format exports (YouTube, Instagram, LinkedIn)",
    "Background music licensing included",
];
const WILLIAM_TITLE = "I will create engaging 2D/3D motion graphics and explainer videos";
const WILLIAM_DESC = "Motion designer and video editor with 5+ years animating brand stories. I create scroll-stopping videos that drive engagement and communicate your message clearly.";
const WILLIAM_BASIC_F = ["30-second video", "2D Animation", "1 Revision", "MP4 Export", "Background Music"];
const WILLIAM_STD_F = ["60-second video", "2D/3D Mix", "Stock Footage", "3 Revisions", "HD + 4K Export", "SRT Subtitles"];
const WILLIAM_PREM_F = ["2-minute video", "Full 3D Animation", "Custom Illustrations", "Voiceover Sync", "Unlimited Revisions", "All Format Exports", "Source Files"];
const VIDEO_PROCESS = [
    { step: 1, title: "Brief & Script", desc: "We define the message, audience, tone, and write a script together." },
    { step: 2, title: "Storyboard & Style Frames", desc: "Key scenes are visualised before any animation begins." },
    { step: 3, title: "Animation Production", desc: "The full video is animated with sound, music, and motion graphics." },
    { step: 4, title: "Review & Final Export", desc: "After your feedback and revisions, you receive all final video files." },
];
const VIDEO_FAQS = [
    { q: "Do you write the script?", a: "I can help with script writing, or you can provide your own. Both approaches are included in the package." },
    { q: "Can I provide my own voiceover?", a: "Yes — you can record it yourself, or I can source a professional voiceover artist as an add-on." },
    { q: "What style of animation do you specialise in?", a: "I work in flat 2D, whiteboard, motion typography, and basic 3D composite styles." },
    { q: "What software do you use?", a: "After Effects, Premiere Pro, and Cinema 4D Lite for 3D elements." },
];


// ─── Database ────────────────────────────────────────────────────────────────
export const GIG_DATABASE: Record<string, GigData> = {};

// IDs that map to each unique seller (the 8 unique sellers repeat across ids 1-8, 9-16, 17-24)
const BASE_ENTRIES: [number, string, string, string, number, number, string, string, string, string, string[], string, string, string, string[], string[], string[], string, string[], typeof UX_PROCESS, typeof UX_FAQS, typeof REVIEWS_A, boolean][] = [
    // [id, name, avatar, level, rating, reviews, title, valueProp, cat, subCat, imgs, basicP, stdP, premP, basicF, stdF, premF, desc, deliverables, process, faqs, reviews, isChoice]
    [1, "Sikander", "https://i.pravatar.cc/150?u=12", "Level 2", 4.9, 349, "I will do UI UX design for SaaS, dashboard, web app, admin panel in Figma", "Transforming complex workflows into clean, intuitive, and high-converting user interfaces.", "Graphics & Design", "UI / UX Design", UI_IMGS, "₹150", "₹400", "₹1,200", UX_BASIC_F, UX_STD_F, UX_PREM_F, SIKANDER_DESC, UX_DELIVERABLES, UX_PROCESS, UX_FAQS, REVIEWS_A, true],
    [2, "Nabee", "https://i.pravatar.cc/150?u=13", "Level 2", 4.9, 61, "I will do UX UI design, app design, Figma website design, wireframes, prototypes", "Crafting seamless digital experiences from wireframe to polished prototype.", "Graphics & Design", "UI / UX Design", UI_IMGS, "₹120", "₹320", "₹980", UX_BASIC_F, UX_STD_F, UX_PREM_F, NABEE_DESC, UX_DELIVERABLES, UX_PROCESS, UX_FAQS, REVIEWS_B, false],
    [3, "Zainab Ali", "https://i.pravatar.cc/150?u=14", "Level 2", 4.9, 161, "I will do product UI UX design app, web, dashboard in Figma", "Research-backed design that drives real user engagement and business outcomes.", "Graphics & Design", "UI / UX Design", UI_IMGS, "₹100", "₹300", "₹900", UX_BASIC_F, UX_STD_F, UX_PREM_F, ZAINAB_DESC, UX_DELIVERABLES, UX_PROCESS, UX_FAQS, REVIEWS_A, false],
    [4, "Momeynah", "https://i.pravatar.cc/150?u=15", "Level 2", 4.9, 105, "I will design wireframes, app UI UX design, web design prototype in Figma", "From rough concept to pixel-perfect prototype — fast, clean, and developer-ready.", "Graphics & Design", "UI / UX Design", UI_IMGS, "₹80", "₹250", "₹750", UX_BASIC_F, UX_STD_F, UX_PREM_F, MOMEYNAH_DESC, UX_DELIVERABLES, UX_PROCESS, UX_FAQS, REVIEWS_B, false],
    [5, "Alexandra Reed", "https://i.pravatar.cc/150?u=1", "Top Rated", 5, 420, ALEX_TITLE, "Full-stack excellence — from pixel-perfect UI to rock-solid backend architecture.", "Programming & Tech", "App & Web Development", DEV_IMGS, "₹850", "₹2,200", "₹5,500", ALEX_BASIC_F, ALEX_STD_F, ALEX_PREM_F, ALEX_DESC, DEV_DELIVERABLES, DEV_PROCESS, DEV_FAQS, REVIEWS_A, false],
    [6, "David Kim", "https://i.pravatar.cc/150?u=2", "Top Rated", 4.8, 215, DAVID_TITLE, "Scalable, secure, and well-documented backends that grow with your business.", "Programming & Tech", "Backend Development", DEV_IMGS, "₹500", "₹1,400", "₹3,800", DAVID_BASIC_F, DAVID_STD_F, DAVID_PREM_F, DAVID_DESC, DEV_DELIVERABLES, DEV_PROCESS, DEV_FAQS, REVIEWS_B, false],
    [7, "Olivia Davis", "https://i.pravatar.cc/150?u=9", "Level 2", 5, 180, OLIVIA_TITLE, "Brands that stand out, scale up, and leave a lasting impression on every screen.", "Graphics & Design", "Brand Identity", BRAND_IMGS, "₹250", "₹650", "₹1,800", OLIVIA_BASIC_F, OLIVIA_STD_F, OLIVIA_PREM_F, OLIVIA_DESC, BRAND_DELIVERABLES, BRAND_PROCESS, BRAND_FAQS, REVIEWS_A, true],
    [8, "William Martin", "https://i.pravatar.cc/150?u=18", "Level 1", 4.8, 90, WILLIAM_TITLE, "Stunning motion design that turns your message into memorable moving content.", "Video & Animation", "Motion Graphics", VIDEO_IMGS, "₹300", "₹750", "₹2,000", WILLIAM_BASIC_F, WILLIAM_STD_F, WILLIAM_PREM_F, WILLIAM_DESC, VIDEO_DELIVERABLES, VIDEO_PROCESS, VIDEO_FAQS, REVIEWS_B, false],
];

// Register IDs 1-8, 9-16, 17-24 (same sellers repeat with same data, matching LandingPage)
BASE_ENTRIES.forEach(([id, name, avatar, level, rating, reviews, title, valueProp, cat, subCat, imgs, bp, sp, pp, bf, sf, pf, desc, del, proc, faqs, revs, isChoice]) => {
    for (let offset = 0; offset < 24; offset += 8) {
        const actualId = id + offset;
        if (actualId > 24) break; // safety guard
        GIG_DATABASE[String(actualId)] = makeGig(actualId, name, avatar, level, rating, reviews, title, valueProp, cat, subCat, imgs, bp, sp, pp, bf, sf, pf, desc, del, proc, faqs, revs, isChoice);
    }
});

/** Look up a gig by its string/number ID. Returns undefined if not found. */
export function getGigById(id: string | number): GigData | undefined {
    return GIG_DATABASE[String(id)];
}
