// ─────────────────────────────────────────────────────────────────────────────
// categoryDatabase.ts  — single source of truth for all 13 category tab pages
// Route: /category/[slug]
// ─────────────────────────────────────────────────────────────────────────────

export interface CategoryMeta {
    slug: string;
    name: string;
    tagline: string;
    stat: string;
    statLabel: string;
    heroGradient: string;
    accentColor: string;
    icon: string; // emoji
}

export interface MegaMenuSection {
    title: string;
    items: string[];
}

export const CATEGORY_META: CategoryMeta[] = [
    {
        slug: "graphics-design",
        name: "Graphics & Design",
        tagline: "From logos to landing pages — hire world-class creatives.",
        stat: "82,000+",
        statLabel: "Design services",
        heroGradient: "from-violet-600 to-purple-400",
        accentColor: "#7C3AED",
        icon: "🎨"
    },
    {
        slug: "programming-tech",
        name: "Programming & Tech",
        tagline: "Build anything — web apps, APIs, mobile, blockchain & more.",
        stat: "60,000+",
        statLabel: "Tech services",
        heroGradient: "from-[#673DE6] to-indigo-500",
        accentColor: "#673DE6",
        icon: "💻"
    },
    {
        slug: "digital-marketing",
        name: "Digital Marketing",
        tagline: "Grow faster with SEO, paid ads, social & content experts.",
        stat: "45,000+",
        statLabel: "Marketing services",
        heroGradient: "from-orange-500 to-pink-400",
        accentColor: "#EA580C",
        icon: "📈"
    },
    {
        slug: "video-animation",
        name: "Video & Animation",
        tagline: "Explainers, motion graphics, reels & 3D — all in one place.",
        stat: "38,000+",
        statLabel: "Video services",
        heroGradient: "from-red-500 to-rose-300",
        accentColor: "#DC2626",
        icon: "🎬"
    },
    {
        slug: "writing-translation",
        name: "Writing & Translation",
        tagline: "Expert copywriters, ghostwriters and translators worldwide.",
        stat: "29,000+",
        statLabel: "Writing services",
        heroGradient: "from-emerald-600 to-teal-400",
        accentColor: "#059669",
        icon: "✍️"
    },
    {
        slug: "music-audio",
        name: "Music & Audio",
        tagline: "Beats, voice-overs, podcasts, mixing & mastering — on demand.",
        stat: "22,000+",
        statLabel: "Audio services",
        heroGradient: "from-pink-500 to-fuchsia-400",
        accentColor: "#EC4899",
        icon: "🎵"
    },
    {
        slug: "business",
        name: "Business",
        tagline: "Virtual assistants, project managers & business consultants.",
        stat: "34,000+",
        statLabel: "Business services",
        heroGradient: "from-slate-700 to-slate-500",
        accentColor: "#334155",
        icon: "💼"
    },
    {
        slug: "finance",
        name: "Finance",
        tagline: "Accounting, financial modelling, tax & wealth management pros.",
        stat: "18,000+",
        statLabel: "Finance services",
        heroGradient: "from-green-600 to-lime-400",
        accentColor: "#16A34A",
        icon: "💰"
    },
    {
        slug: "ai-services",
        name: "AI Services",
        tagline: "Custom GPT apps, AI agents, prompt engineering & more.",
        stat: "12,000+",
        statLabel: "AI services",
        heroGradient: "from-indigo-600 to-violet-400",
        accentColor: "#4F46E5",
        icon: "🤖"
    },
    {
        slug: "personal-growth",
        name: "Personal Growth",
        tagline: "Life coaches, fitness trainers, career counselors & more.",
        stat: "9,000+",
        statLabel: "Growth services",
        heroGradient: "from-yellow-500 to-amber-300",
        accentColor: "#D97706",
        icon: "🌱"
    },
    {
        slug: "consulting",
        name: "Consulting",
        tagline: "Strategy, marketing, legal and IT consultants on demand.",
        stat: "15,000+",
        statLabel: "Consulting services",
        heroGradient: "from-[#673DE6] to-purple-400",
        accentColor: "#673DE6",
        icon: "🧠"
    },
    {
        slug: "data",
        name: "Data",
        tagline: "Data engineers, scientists and analysts for every project.",
        stat: "20,000+",
        statLabel: "Data services",
        heroGradient: "from-teal-600 to-cyan-300",
        accentColor: "#0D9488",
        icon: "📊"
    },
    {
        slug: "photography",
        name: "Photography",
        tagline: "Product, portrait, event and drone photography worldwide.",
        stat: "11,000+",
        statLabel: "Photo services",
        heroGradient: "from-rose-600 to-orange-300",
        accentColor: "#E11D48",
        icon: "📸"
    },
    {
        slug: "lifestyle",
        name: "Lifestyle",
        tagline: "Life coaching, fitness, astrology & more to improve your life.",
        stat: "14,000+",
        statLabel: "Lifestyle services",
        heroGradient: "from-amber-400 to-orange-300",
        accentColor: "#F59E0B",
        icon: "✨"
    },
    {
        slug: "education-tutoring",
        name: "Education & Tutoring",
        tagline: "Expert tutoring & academic support tailored to your journey.",
        stat: "12,000+",
        statLabel: "Education experts",
        heroGradient: "from-[#673DE6] to-purple-400",
        accentColor: "#673DE6",
        icon: "🎓"
    },
    {
        slug: "architecture-3d",
        name: "Architecture & 3D",
        tagline: "3D architectural rendering, interior design & building floorplans.",
        stat: "16,000+",
        statLabel: "Architecture pros",
        heroGradient: "from-amber-600 to-orange-400",
        accentColor: "#D97706",
        icon: "🏛️"
    },
    {
        slug: "data-analytics",
        name: "Data & Analytics",
        tagline: "Power BI dashboards, SQL databases & data science solutions.",
        stat: "24,000+",
        statLabel: "Data experts",
        heroGradient: "from-teal-600 to-cyan-300",
        accentColor: "#0D9488",
        icon: "📊"
    },
    {
        slug: "cybersecurity-it",
        name: "Cybersecurity & IT",
        tagline: "Penetration testing, security audits & network infrastructure.",
        stat: "14,000+",
        statLabel: "Security experts",
        heroGradient: "from-[#562FD4] to-indigo-500",
        accentColor: "#562FD4",
        icon: "🛡️"
    },
    {
        slug: "cloud-devops",
        name: "Cloud & DevOps",
        tagline: "AWS, Docker, Kubernetes & CI/CD pipeline automation.",
        stat: "19,000+",
        statLabel: "DevOps pros",
        heroGradient: "from-[#673DE6] to-purple-400",
        accentColor: "#673DE6",
        icon: "☁️"
    },
    {
        slug: "mobile-apps",
        name: "Mobile App Dev",
        tagline: "iOS, Android, React Native & Flutter mobile app solutions.",
        stat: "35,000+",
        statLabel: "Mobile developers",
        heroGradient: "from-indigo-600 to-[#673DE6]",
        accentColor: "#673DE6",
        icon: "📱"
    },
    {
        slug: "web-development",
        name: "Web Development",
        tagline: "Custom Next.js, React, Node.js & full-stack web applications.",
        stat: "52,000+",
        statLabel: "Web developers",
        heroGradient: "from-[#673DE6] to-indigo-500",
        accentColor: "#673DE6",
        icon: "🌐"
    },
    {
        slug: "game-development",
        name: "Game Development",
        tagline: "Unity 3D, Unreal Engine, game assets & 3D character design.",
        stat: "11,000+",
        statLabel: "Game developers",
        heroGradient: "from-purple-600 to-pink-500",
        accentColor: "#9333EA",
        icon: "🎮"
    },
    {
        slug: "legal-services",
        name: "Legal Services",
        tagline: "Contract drafting, trademark registration & GDPR compliance.",
        stat: "9,500+",
        statLabel: "Legal advisors",
        heroGradient: "from-slate-800 to-zinc-600",
        accentColor: "#1E293B",
        icon: "⚖️"
    },
    {
        slug: "hr-recruiting",
        name: "HR & Recruiting",
        tagline: "Talent acquisition, employee handbooks & HR policies.",
        stat: "8,000+",
        statLabel: "HR specialists",
        heroGradient: "from-emerald-600 to-teal-500",
        accentColor: "#059669",
        icon: "👥"
    },
    {
        slug: "photography-media",
        name: "Photography & Media",
        tagline: "Product photography, photo retouching & media editing.",
        stat: "13,000+",
        statLabel: "Photo experts",
        heroGradient: "from-rose-600 to-orange-400",
        accentColor: "#E11D48",
        icon: "📸"
    },
    {
        slug: "lifestyle-wellness",
        name: "Lifestyle & Wellness",
        tagline: "Fitness coaching, nutrition plans & personal growth advisory.",
        stat: "10,000+",
        statLabel: "Wellness coaches",
        heroGradient: "from-amber-500 to-yellow-400",
        accentColor: "#D97706",
        icon: "✨"
    },
    {
        slug: "sales-lead-gen",
        name: "Sales & Lead Gen",
        tagline: "B2B outreach, lead generation & sales funnel optimization.",
        stat: "21,000+",
        statLabel: "Sales experts",
        heroGradient: "from-[#673DE6] to-indigo-500",
        accentColor: "#673DE6",
        icon: "📈"
    },
    {
        slug: "engineering-cad",
        name: "Engineering & CAD",
        tagline: "PCB design, mechanical engineering & 3D CAD modeling.",
        stat: "12,000+",
        statLabel: "Engineers",
        heroGradient: "from-slate-700 to-[#673DE6]",
        accentColor: "#334155",
        icon: "⚙️"
    }
];

export const CATEGORY_ALIASES: Record<string, string> = {
    // Marketing aliases
    "marketing": "digital-marketing",
    "digital-marketing": "digital-marketing",
    "seo": "digital-marketing",
    "social-media": "digital-marketing",
    "ads": "digital-marketing",

    // Architecture aliases
    "architecture": "architecture-3d",
    "architecture-3d": "architecture-3d",
    "interior-design": "architecture-3d",
    "3d-architecture": "architecture-3d",
    "cad": "engineering-cad",

    // Programming & Tech aliases
    "tech": "programming-tech",
    "programming": "programming-tech",
    "programming-tech": "programming-tech",
    "coding": "programming-tech",
    "software": "programming-tech",
    "web-dev": "web-development",
    "web-development": "web-development",
    "mobile-app": "mobile-apps",
    "mobile-apps": "mobile-apps",
    "mobile-app-dev": "mobile-apps",
    "game-dev": "game-development",
    "game-development": "game-development",
    "cybersecurity": "cybersecurity-it",
    "cybersecurity-it": "cybersecurity-it",
    "cloud": "cloud-devops",
    "devops": "cloud-devops",
    "cloud-devops": "cloud-devops",

    // Design aliases
    "design": "graphics-design",
    "graphics": "graphics-design",
    "graphics-design": "graphics-design",
    "ui-ux": "graphics-design",
    "logo": "graphics-design",

    // Video & Audio aliases
    "video": "video-animation",
    "animation": "video-animation",
    "video-animation": "video-animation",
    "music": "music-audio",
    "audio": "music-audio",
    "music-audio": "music-audio",

    // Writing aliases
    "writing": "writing-translation",
    "translation": "writing-translation",
    "writing-translation": "writing-translation",
    "copywriting": "writing-translation",

    // Data aliases
    "data": "data-analytics",
    "data-analytics": "data-analytics",
    "analytics": "data-analytics",

    // AI aliases
    "ai": "ai-services",
    "ai-services": "ai-services",

    // Finance & Business aliases
    "finance": "finance",
    "finance-accounting": "finance",
    "accounting": "finance",
    "business": "business",
    "consulting": "consulting",
    "legal": "legal-services",
    "legal-services": "legal-services",
    "hr": "hr-recruiting",
    "hr-recruiting": "hr-recruiting",
    "recruiting": "hr-recruiting",
    "sales": "sales-lead-gen",
    "sales-lead-gen": "sales-lead-gen",

    // Photography & Lifestyle
    "photography": "photography-media",
    "photography-media": "photography-media",
    "photo": "photography-media",
    "lifestyle": "lifestyle-wellness",
    "lifestyle-wellness": "lifestyle-wellness",
    "wellness": "lifestyle-wellness",
    "education": "education-tutoring",
    "tutoring": "education-tutoring",
    "education-tutoring": "education-tutoring",
    "growth": "personal-growth",
    "personal-growth": "personal-growth"
};

export const MEGA_MENUS: Record<string, MegaMenuSection[][]> = {
    "Graphics & Design": [
        [
            { title: "Logo & Brand Identity", items: ["Logo Design", "Brand Style Guides", "Business Cards & Stationery", "Fonts & Typography", "Art Direction", "Logo Maker Tool"] },
            { title: "Art & Illustration", items: ["Illustration", "AI Artists", "AI Avatar Design", "Portraits & Caricatures", "Comic Illustration", "Cartoon Illustration", "Storyboards"] }
        ],
        [
            { title: "Web & App Design", items: ["Website Design", "App Design", "UX Design", "Landing Page Design", "Icon Design"] },
            { title: "Product & Gaming", items: ["Industrial & Product Design", "Character Modeling", "Game Art", "Graphics for Streamers"] },
            { title: "Print Design", items: ["Brochure Design", "Flyer Design", "Packaging & Label Design", "Poster Design", "Catalog Design", "Menu Design", "Invitation Design"] }
        ],
        [
            { title: "Books & eBooks", items: ["Book Design", "Book Covers", "Book Layout Design", "Children's Book Illustration", "Comic Book Illustration"] },
            { title: "Visual Design", items: ["Image Editing", "AI Image Editing", "Presentation Design", "Resume Design", "Infographic Design", "Vector Tracing"] },
            { title: "Marketing Design", items: ["Social Media Design", "Email Design", "Web Banners", "Signage Design", "Billboard Design", "Trade Show Booths"] }
        ],
        [
            { title: "Architecture & Building Design", items: ["Architecture & Interior Design", "Landscape Design", "Building Engineering", "Lighting Design"] },
            { title: "Fashion & Merchandise", items: ["T-Shirts & Merchandise", "Fashion Design", "Jewelry Design"] },
            { title: "3D Design", items: ["3D Architecture", "3D Industrial Design", "3D Fashion & Garment", "3D Printing Characters", "3D Landscape", "3D Game Assets", "3D Jewelry Design", "3D Rendering"] }
        ]
    ],
    "Programming & Tech": [
        [
            { title: "Software Development", items: ["Web Development", "Mobile App Development", "Desktop Applications", "Game Development", "AI Software Development", "APIs & Integrations"] },
            { title: "QA & Review", items: ["QA & Testing", "Code Review"] }
        ],
        [
            { title: "Website Builders", items: ["WordPress", "Shopify", "Wix", "Webflow", "Squarespace", "Custom Website"] },
            { title: "Application Security", items: ["Cybersecurity & Data Protection", "Vulnerability Assessment", "Penetration Testing"] }
        ],
        [
            { title: "Data", items: ["Data Engineering", "Data Science & AI", "Data Analytics", "Data Visualization", "Databases", "Data Processing"] },
            { title: "Cloud & Cyber Security", items: ["Cloud Computing", "DevOps & MLOps", "Server Management", "IT Support"] }
        ],
        [{ title: "Misc", items: ["Blockchain & Cryptocurrency", "NFT Development", "Bot Development", "Electronics Engineering", "Support & IT", "Convert Files"] }]
    ],
    "Digital Marketing": [
        [{ title: "Search", items: ["Search Engine Optimization (SEO)", "Search Engine Marketing (SEM)", "Local SEO", "E-Commerce SEO", "Video SEO"] }],
        [{ title: "Social", items: ["Social Media Marketing", "Paid Social Media", "Influencer Marketing", "Community Management"] }],
        [{ title: "Content", items: ["Content Marketing", "Video Marketing", "Email Marketing", "Guest Posting", "Podcast Marketing"] }],
        [{ title: "Industry & Strategies", items: ["Marketing Strategy", "Web Analytics", "Public Relations", "Crowdfunding", "Affiliate Marketing"] }]
    ],
    "Video & Animation": [
        [{ title: "Editing & Post-Production", items: ["Video Editing", "Visual Effects", "Video Color Grading", "Subtitles & Captions", "Intro & Outro Videos"] }],
        [{ title: "Animation", items: ["Character Animation", "2D Animation", "3D Animation", "Whiteboard Animation", "Logo Animation"] }],
        [{ title: "Social & Marketing", items: ["Social Media Videos", "UGC Videos", "Corporate Videos", "App & Website Previews", "Real Estate Promos"] }],
        [{ title: "Other", items: ["Live Action Explainers", "Lottie & Web Animation", "E-Commerce Product Videos", "Unboxing Videos"] }]
    ],
    "Writing & Translation": [
        [{ title: "Content Writing", items: ["Articles & Blog Posts", "Website Content", "Product Descriptions", "Grant Writing", "Technical Writing"] }],
        [{ title: "Editing & Critique", items: ["Proofreading & Editing", "AI Content Editing", "Beta Reading"] }],
        [{ title: "Business & Marketing", items: ["Copywriting", "Email Copy", "Sales Copy", "Social Media Copy", "Podcast Writing"] }],
        [{ title: "Translation & Transcripts", items: ["Translation", "Localization", "Transcription", "Cover Letters", "Resumes"] }]
    ],
    "Music & Audio": [
        [{ title: "Music Production", items: ["Producers & Composers", "Beat Making", "Singer-Songwriters", "Mixing & Mastering"] }],
        [{ title: "Voice Over", items: ["Voice Over", "AI Voice Over", "Dubbing/Voice Acting"] }],
        [{ title: "Audio & Sound", items: ["Sound Design", "Audio Editing", "Podcast Production", "Audiobook Production"] }],
        [{ title: "Music Lessons", items: ["Online Music Lessons", "Singing Lessons", "DJ Mixing"] }]
    ],
    "Business": [
        [{ title: "Business Operations", items: ["Virtual Assistant", "Data Entry", "Project Management", "Supply Chain Management"] }],
        [{ title: "Business Consulting", items: ["Business Consulting", "Market Research", "Business Plans", "Legal Consulting"] }],
        [{ title: "Sales & Customer Care", items: ["Sales", "Customer Care", "CRM Management", "Lead Generation"] }],
        [{ title: "Other", items: ["Event Management", "Human Resources", "Career Counseling"] }]
    ],
    "Finance": [
        [{ title: "Accounting", items: ["Accounting & Bookkeeping", "Tax Consulting", "Financial Forecasting"] }],
        [{ title: "Personal Finance", items: ["Personal Finance Planning", "Wealth Management"] }],
        [{ title: "Corporate Finance", items: ["Financial Modeling", "Corporate Valuation", "Fundraising Consulting"] }],
        [{ title: "Trading", items: ["Algorithmic Trading", "Crypto Trading Advice", "Trading Bots"] }]
    ],
    "AI Services": [
        [{ title: "AI Development", items: ["AI Applications", "AI Agents", "Custom GPT Apps", "AI Integration"] }],
        [{ title: "AI Art & Audio", items: ["AI Artists", "AI Music", "AI Voice Over", "AI Video Generation"] }],
        [{ title: "AI Text & Data", items: ["AI Content Editing", "Prompt Engineering", "Data Science & AI"] }],
        [{ title: "AI Consulting", items: ["AI Strategy", "AI Audits", "AI Lessons"] }]
    ],
    "Personal Growth": [
        [{ title: "Life & Career", items: ["Life Coaching", "Career Counseling", "Resume Writing", "Interview Preparation"] }],
        [{ title: "Health & Wellness", items: ["Fitness Training", "Nutrition Coaching", "Mental Health Coaching", "Mindfulness & Meditation"] }],
        [{ title: "Hobbies & Leisure", items: ["Arts & Crafts Lessons", "Cooking Lessons", "Gaming Coaching", "Travel Planning"] }],
        [{ title: "Spirituality", items: ["Astrology & Reading", "Energy Healing", "Spiritual Counseling"] }]
    ],
    "Consulting": [
        [{ title: "Business & Strategy", items: ["Business Consulting", "Market Research", "Startup Consulting", "Management Consulting"] }],
        [{ title: "Marketing & Sales", items: ["Marketing Consulting", "Sales Consulting", "Brand Consulting"] }],
        [{ title: "Tech & IT", items: ["IT Consulting", "Cybersecurity Consulting", "Software Architecture Consulting"] }],
        [{ title: "Other Consulting", items: ["Legal Consulting", "Financial Consulting", "HR Consulting"] }]
    ],
    "Data": [
        [{ title: "Data Analysis", items: ["Data Analytics", "Data Visualization", "Dashboards", "Business Intelligence"] }],
        [{ title: "Data Science", items: ["Machine Learning", "Data Modeling", "Statistical Analysis", "Deep Learning"] }],
        [{ title: "Data Engineering", items: ["Data Engineering", "Data Warehousing", "ETL Pipelines", "Big Data"] }],
        [{ title: "Management", items: ["Databases", "Data Processing", "Data Entry", "Data Cleaning"] }]
    ],
    "Photography": [
        [{ title: "Products & Lifestyle", items: ["Product Photography", "Food Photography", "Lifestyle Photography", "Fashion Photography"] }],
        [{ title: "Events & Portraits", items: ["Event Photography", "Portrait Photography", "Wedding Photography"] }],
        [{ title: "Specialized", items: ["Real Estate Photography", "Drone & Aerial Photography", "Nature Photography"] }],
        [{ title: "Post-Processing", items: ["Photo Retouching", "Color Grading", "Background Removal", "Image Restoration"] }]
    ]
};

export const ALL_FREELANCERS = [
    { id: 1, name: "Sikander", level: "Level 2", rating: 4.9, reviews: 349, title: "I will do UI UX design for SaaS, dashboard, web app, admin panel in Figma", price: "From ₹150", image: "https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=12", category: "Graphics & Design", isChoice: true },
    { id: 2, name: "Alexandra Reed", level: "Top Rated", rating: 5, reviews: 420, title: "I will build a custom React, Next.js website or complex SaaS platform", price: "From ₹850", image: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=1", category: "Programming & Tech" },
    { id: 3, name: "David Kim", level: "Top Rated", rating: 4.8, reviews: 215, title: "I will develop robust backend systems and REST APIs in Node.js", price: "From ₹500", image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=2", category: "Programming & Tech" },
    { id: 4, name: "Olivia Davis", level: "Level 2", rating: 5, reviews: 180, title: "I will design an unforgettable brand identity and logo guidelines", price: "From ₹250", image: "https://images.unsplash.com/photo-1600132806370-bf17e65e942f?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=9", category: "Graphics & Design", isChoice: true },
    { id: 5, name: "William Martin", level: "Level 1", rating: 4.8, reviews: 90, title: "I will create engaging 2D/3D motion graphics and explainer videos", price: "From ₹300", image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=18", category: "Video & Animation" },
    { id: 6, name: "Sofia Martinez", level: "Top Rated", rating: 5, reviews: 312, title: "I will create viral social media content and SEO strategy for your brand", price: "From ₹200", image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=5", category: "Digital Marketing" },
    { id: 7, name: "James Chen", level: "Level 2", rating: 4.9, reviews: 178, title: "I will write compelling blog posts, website copy and product descriptions", price: "From ₹120", image: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=7", category: "Writing & Translation" },
    { id: 8, name: "Priya Sharma", level: "Top Rated", rating: 5, reviews: 280, title: "I will produce and master your music track professionally", price: "From ₹400", image: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=20", category: "Music & Audio" },
    { id: 9, name: "Michael Brown", level: "Level 2", rating: 4.7, reviews: 143, title: "I will provide expert business consulting and market research", price: "From ₹600", image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=8", category: "Business" },
    { id: 10, name: "Emma Wilson", level: "Top Rated", rating: 5, reviews: 192, title: "I will handle your bookkeeping, tax preparation and financial reports", price: "From ₹350", image: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=3", category: "Finance" },
    { id: 11, name: "Rayan Al-Farsi", level: "Level 2", rating: 4.9, reviews: 267, title: "I will build custom AI agents, GPT apps and LLM integrations", price: "From ₹700", image: "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=22", category: "AI Services", isChoice: true },
    { id: 12, name: "Aisha Patel", level: "Level 2", rating: 4.8, reviews: 99, title: "I will be your personal life coach and help you achieve your goals", price: "From ₹180", image: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=25", category: "Personal Growth" },
    { id: 13, name: "Thomas Müller", level: "Top Rated", rating: 5, reviews: 341, title: "I will provide expert startup and business strategy consulting", price: "From ₹900", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=30", category: "Consulting" },
    { id: 14, name: "Lin Wei", level: "Top Rated", rating: 4.9, reviews: 201, title: "I will build end-to-end data pipelines and dashboards using Python & SQL", price: "From ₹550", image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=33", category: "Data" },
    { id: 15, name: "Isabella Ross", level: "Level 2", rating: 4.8, reviews: 134, title: "I will shoot stunning product and lifestyle photography for your brand", price: "From ₹320", image: "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=35", category: "Photography" },
    { id: 16, name: "Nabee", level: "Level 2", rating: 4.9, reviews: 61, title: "I will do UX UI design, app design, Figma website design, wireframes", price: "From ₹120", image: "https://images.unsplash.com/photo-1547658719-da2b51169166?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=13", category: "Graphics & Design" },
    { id: 17, name: "Zainab Ali", level: "Level 2", rating: 4.9, reviews: 161, title: "I will do product UI UX design for app, web and dashboard in Figma", price: "From ₹100", image: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=14", category: "Graphics & Design" },
    { id: 18, name: "Carlos Rivera", level: "Level 1", rating: 4.6, reviews: 55, title: "I will create a full SEO strategy and keyword research for your website", price: "From ₹160", image: "https://images.unsplash.com/photo-1432888622747-4eb9a8efef07?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=40", category: "Digital Marketing" },
    { id: 19, name: "Yuki Tanaka", level: "Level 2", rating: 4.9, reviews: 88, title: "I will translate documents, websites and apps from English to Japanese", price: "From ₹200", image: "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=42", category: "Writing & Translation" },
    { id: 20, name: "Marcus Johnson", level: "Top Rated", rating: 5, reviews: 410, title: "I will create professional corporate videos and brand storytelling content", price: "From ₹450", image: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&q=80", avatar: "https://i.pravatar.cc/150?u=45", category: "Video & Animation", isChoice: true },
];

export const CATEGORIES = CATEGORY_META.map(c => c.name);

export const FILTER_OPTIONS = {
    "Budget Range": ["Any Budget", "Under ₹500", "₹500 - ₹1000", "₹1000 - ₹5000", "₹5000 & Above", "Custom Amount"],
    "Delivery Time": ["Anytime", "Express (24h)", "Up to 3 Days", "Up to 7 Days"],
    "Seller Level": ["Any Level", "Top Rated Seller", "Level 2 Seller", "Level 1 Seller"],
    "Rating": ["Any Rating", "4.5 & Above", "4.0 & Above", "3.0 & Above"]
};

export function getCategoryBySlug(slug: string): CategoryMeta | undefined {
    if (!slug) return undefined;
    const cleanSlug = decodeURIComponent(slug).toLowerCase().trim();

    // 1. Direct match on slug
    let match = CATEGORY_META.find(c => c.slug.toLowerCase() === cleanSlug);
    if (match) return match;

    // 2. Alias lookup
    const canonicalSlug = CATEGORY_ALIASES[cleanSlug];
    if (canonicalSlug) {
        match = CATEGORY_META.find(c => c.slug.toLowerCase() === canonicalSlug);
        if (match) return match;
    }

    // 3. Match against name or normalized name
    match = CATEGORY_META.find(c => {
        const normName = nameToSlug(c.name);
        return normName === cleanSlug || c.name.toLowerCase() === cleanSlug;
    });
    if (match) return match;

    // 4. Substring / Partial match
    match = CATEGORY_META.find(c =>
        c.slug.includes(cleanSlug) ||
        cleanSlug.includes(c.slug) ||
        c.name.toLowerCase().includes(cleanSlug) ||
        cleanSlug.includes(c.name.toLowerCase())
    );
    return match;
}

export function slugToName(slug: string): string {
    return getCategoryBySlug(slug)?.name ?? slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export function nameToSlug(name: string): string {
    const match = CATEGORY_META.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (match) return match.slug;
    return name.toLowerCase().replace(/[&\s]+/g, '-').replace(/[^a-z0-9-]/g, '');
}

