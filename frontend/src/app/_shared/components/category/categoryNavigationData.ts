import {
  Code2, PenTool, Bot, Edit3, Megaphone, Briefcase, Clapperboard, Wallet, Headphones, Music,
  Database, ShieldCheck, Cloud, Smartphone, Globe, Gamepad2, Building2, Scale, Users, GraduationCap,
  Camera, HeartHandshake, TrendingUp, Cpu, LucideIcon
} from "lucide-react";

export interface ServiceGroup {
  id: string;
  title: string;
  badge?: string;
  services: string[];
}

export interface MainCategory {
  name: string;
  slug: string;
  desc: string;
  icon: LucideIcon;
  popularServices: string[];
  groups: ServiceGroup[];
}

export const CATEGORY_EXPLORER_DATA: MainCategory[] = [
  {
    name: "Graphics & Design",
    slug: "graphics-design",
    desc: "UI/UX, Logos & Art",
    icon: PenTool,
    popularServices: ["Logo Design", "Website Design", "UX Design", "Illustration", "Social Media Design"],
    groups: [
      {
        id: "logo-branding",
        title: "Logo & Brand Identity",
        services: ["Logo Design", "Brand Style Guides", "Business Cards & Stationery", "Fonts & Typography", "Art Direction", "Logo Maker Tool", "Brand Style Books"]
      },
      {
        id: "web-app",
        title: "Web & App Design",
        services: ["Website Design", "App Design", "UX Design", "Landing Page Design", "Icon Design", "E-commerce Design", "Design Systems", "Figma Design Systems", "Micro-Animations & Lottie"]
      },
      {
        id: "spatial-ar-vr",
        title: "Spatial & AR/VR Design",
        badge: "NEW",
        services: ["Apple Vision Pro UI", "AR Filter Design", "Metaverse Virtual Spaces", "Spatial Product Mockups"]
      },
      {
        id: "illustration",
        title: "Art & Illustration",
        services: ["Illustration", "AI Avatar Design", "Portraits & Caricatures", "Comic Illustration", "Cartoon Illustration", "Storyboards", "NFT Art Collection"]
      },
      {
        id: "print-design",
        title: "Print Design",
        services: ["Brochure Design", "Flyer Design", "Packaging & Label Design", "Poster Design", "Catalog Design", "Menu Design", "Invitation Design"]
      },
      {
        id: "product-design",
        title: "Product & Gaming",
        services: ["Industrial & Product Design", "Character Modeling", "Game Art", "Graphics for Streamers", "3D Product Packaging"]
      },
      {
        id: "architecture",
        title: "Architecture & Building",
        services: ["Architecture & Interior Design", "Landscape Design", "Building Engineering", "Lighting Design", "3D Architecture Floorplans"]
      },
      {
        id: "3d-design",
        title: "3D Design",
        services: ["3D Architecture", "3D Industrial Design", "3D Fashion & Garment", "3D Printing Characters", "3D Rendering", "3D Assets"]
      },
      {
        id: "fashion",
        title: "Fashion & Merchandise",
        services: ["T-Shirts & Merchandise", "Fashion Design", "Jewelry Design", "Tech Pack Design", "Apparel Mockups"]
      },
      {
        id: "visual-design",
        title: "Visual Design",
        services: ["Image Editing", "AI Image Editing", "Presentation Design", "Resume Design", "Infographic Design", "Vector Tracing", "Canva Template Design"]
      },
      {
        id: "marketing-design",
        title: "Marketing Design",
        services: ["Social Media Design", "Email Design", "Web Banners", "Signage Design", "Billboard Design", "Trade Show Booths"]
      }
    ]
  },
  {
    name: "Programming & Tech",
    slug: "programming-tech",
    desc: "Web, Software & Coding",
    icon: Code2,
    popularServices: ["Web Development", "Python", "React", "WordPress", "Custom APIs"],
    groups: [
      {
        id: "software-dev",
        title: "Software & Web Development",
        services: ["Web Development", "Mobile App Development", "Desktop Applications", "Game Development", "APIs & Integrations", "Frontend Development", "Backend Development", "Flutter & React Native", "Rust & Go Backend", "Microservices & WebSockets", "Next.js 15 Fullstack"]
      },
      {
        id: "website-builders",
        title: "Website Builders & CMS",
        services: ["WordPress", "Shopify", "Wix", "Webflow", "Squarespace", "Custom Website", "Framer Website"]
      },
      {
        id: "ai-coding",
        title: "AI & Machine Learning Tech",
        services: ["AI App Development", "Custom GPTs", "LLM Fine-tuning", "Computer Vision", "Chatbot Integration", "RAG Systems", "AI Agent Pipelines"]
      },
      {
        id: "cybersecurity",
        title: "Cybersecurity & Security",
        badge: "HOT",
        services: ["Web App Pentesting", "Vulnerability Assessment", "Smart Contract Security Audits", "Cloud Security Hardening", "SOC 2 Readiness"]
      },
      {
        id: "qa-devops",
        title: "QA, DevOps & Cloud",
        services: ["QA & Software Testing", "Code Review", "Cybersecurity & Pentesting", "Cloud & DevOps", "Databases & SQL", "Kubernetes & Docker", "Terraform & IaC"]
      },
      {
        id: "emerging-tech",
        title: "Blockchain & Hardware",
        services: ["Blockchain & Crypto", "NFT Smart Contracts", "Bot Development", "Electronics Engineering", "Arduino & Raspberry Pi", "Web3 dApp Development"]
      }
    ]
  },
  {
    name: "AI Services",
    slug: "ai-services",
    desc: "LLMs, Prompts & ML",
    icon: Bot,
    popularServices: ["Custom GPTs", "Midjourney Prompts", "AI Agents", "AI Automation"],
    groups: [
      {
        id: "ai-dev",
        title: "AI Development & Agents",
        services: ["AI Applications", "Autonomous AI Agents", "Custom GPT Apps", "AI API Integration", "LangChain & LlamaIndex", "Pinecone & Vector Databases", "ComfyUI Workflows", "Claude 3.5 & GPT-4o Apps"]
      },
      {
        id: "ai-voice-telephony",
        title: "AI Voice & Telephony",
        badge: "TRENDING",
        services: ["AI Phone Call & Voice Bots", "Custom Voice Cloning", "ElevenLabs Speech Synthesis", "Real-Time Voice Assistants"]
      },
      {
        id: "ai-art-media",
        title: "AI Creative Media",
        services: ["Midjourney & Stable Diffusion", "AI Video Generation", "AI Voice Over", "AI Music & Audio", "AI Avatars", "Deepfake Detection & Watermarking", "Midjourney v6 Master Prompts"]
      },
      {
        id: "ai-text-data",
        title: "AI Content & Fine-Tuning",
        services: ["Prompt Engineering", "Dataset Preparation", "Model Fine-tuning", "AI Content Editing", "RAG Pipeline Build", "LLaMA 3 Fine-tuning"]
      },
      {
        id: "ai-consulting",
        title: "AI Strategy & Consulting",
        services: ["AI Strategy & Workflow", "AI Security & Compliance", "AI Tool Training", "Enterprise AI Audits"]
      }
    ]
  },
  {
    name: "Digital Marketing",
    slug: "digital-marketing",
    desc: "SEO, Social & Ads",
    icon: Megaphone,
    popularServices: ["SEO Optimization", "Social Media Marketing", "Google Ads", "Meta Ads"],
    groups: [
      {
        id: "seo",
        title: "Search Engine Optimization",
        services: ["Search Engine Optimization (SEO)", "Technical SEO", "Local SEO", "E-Commerce SEO", "Keyword Research", "Link Building", "Programmatic SEO", "Google Business Profile (GBP)"]
      },
      {
        id: "social-media",
        title: "Social Media & Influencer",
        services: ["Social Media Marketing", "Paid Social Ads", "Influencer Marketing", "Community Management", "Short-Form Video Strategy", "TikTok Organic Growth"]
      },
      {
        id: "paid-ads",
        title: "Paid Advertising & SEM",
        services: ["Google Ads (PPC)", "Meta / Facebook Ads", "TikTok Ads", "Retargeting Campaigns", "Ad Copy & Funnels", "Meta Conversions API (CAPI)", "Pinterest & LinkedIn Ads"]
      },
      {
        id: "growth-cro",
        title: "Growth Hacking & ASO",
        badge: "HIGH ROI",
        services: ["App Store Optimization (ASO)", "Conversion Rate Optimization (CRO)", "Marketing Automation & Zapier", "Viral Referral Campaigns", "Email Deliverability Audit"]
      },
      {
        id: "content-email",
        title: "Content & Email Marketing",
        services: ["Content Marketing Strategy", "Email Marketing", "Klaviyo Automation", "Newsletter Design", "Guest Posting"]
      }
    ]
  },
  {
    name: "Writing & Translation",
    slug: "writing-translation",
    desc: "Articles, Copy & Translation",
    icon: Edit3,
    popularServices: ["Blog Posts", "Copywriting", "Proofreading", "Translation", "Resume Writing"],
    groups: [
      {
        id: "content-writing",
        title: "Content Writing",
        services: ["Articles & Blog Posts", "Website Content", "Product Descriptions", "Technical Writing", "Grant Writing", "Ghostwriting", "Whitepapers & E-books", "VSL & Video Scripts"]
      },
      {
        id: "copywriting",
        title: "Sales Copywriting",
        services: ["Sales Page Copy", "Ad Copy", "Email Copywriting", "Social Media Copy", "Brand Voice & Messaging", "Landing Page Copy"]
      },
      {
        id: "ai-content-opt",
        title: "AI Content Optimization",
        badge: "NEW",
        services: ["AI Content Humanization", "AI Plagiarism & Detection Bypass", "SEO Long-Form Clusters", "Fact Checking & Citation"]
      },
      {
        id: "editing-proofreading",
        title: "Editing & Translation",
        services: ["Proofreading & Editing", "Language Translation", "Localization", "AI Content Editing", "Beta Reading", "Subtitle Translation"]
      },
      {
        id: "career-academic",
        title: "Career & Academic",
        services: ["Resume Writing", "Cover Letters", "LinkedIn Profile Optimization", "Statement of Purpose", "Academic Editing"]
      }
    ]
  },
  {
    name: "Video & Animation",
    slug: "video-animation",
    desc: "Editing, VFX & Motion",
    icon: Clapperboard,
    popularServices: ["Video Editing", "Reels & Shorts", "2D Animation", "Motion Graphics"],
    groups: [
      {
        id: "video-editing",
        title: "Video Post-Production",
        services: ["Video Editing", "Color Grading", "Subtitles & Captions", "Intro & Outro Videos", "Visual Effects (VFX)", "YouTube Thumbnail Design", "Podcast Video Editing"]
      },
      {
        id: "ai-unreal-video",
        title: "AI & Unreal Engine Video",
        badge: "TRENDING",
        services: ["Unreal Engine 5 Cinematic", "AI Video Avatar Shorts", "VTuber Model Animation", "CapCut Reels Editing"]
      },
      {
        id: "animation",
        title: "Animation & Motion",
        services: ["2D Animation", "3D Animation", "Character Animation", "Whiteboard Animation", "Logo Animation", "Lottie Animations"]
      },
      {
        id: "social-marketing-videos",
        title: "Social & Commercial Videos",
        services: ["Shorts & Reels Editing", "UGC Video Ads", "Corporate Video Production", "App Previews", "E-Commerce Product Videos"]
      }
    ]
  },
  {
    name: "Business",
    slug: "business",
    desc: "Strategy & Operations",
    icon: Briefcase,
    popularServices: ["Virtual Assistant", "Business Plan", "Market Research", "Project Management"],
    groups: [
      {
        id: "operations",
        title: "Business Operations",
        services: ["Virtual Assistant", "Data Entry", "Project Management", "Supply Chain & Logistics", "CRM Setup"]
      },
      {
        id: "ecommerce-ops",
        title: "E-Commerce Operations",
        badge: "POPULAR",
        services: ["Amazon FBA & Store Management", "Notion Workspace Architecture", "HubSpot / Salesforce CRM Automation", "Cold Outreach Infrastructure"]
      },
      {
        id: "strategy-consulting",
        title: "Strategy & Pitching",
        services: ["Business Consulting", "Business Plans", "Pitch Decks", "Market Research", "Feasibility Studies", "Pitch Deck Financials", "Grant Writing & Applications"]
      },
      {
        id: "sales-customer",
        title: "Sales & Support",
        services: ["B2B Sales", "Lead Generation", "Customer Support", "Telemarketing", "Cold Emailing"]
      }
    ]
  },
  {
    name: "Finance & Accounting",
    slug: "finance",
    desc: "Bookkeeping & Tax",
    icon: Wallet,
    popularServices: ["Bookkeeping", "Financial Modeling", "Tax Preparation", "Excel Dashboards"],
    groups: [
      {
        id: "accounting",
        title: "Accounting & Tax",
        services: ["Bookkeeping", "Tax Preparation", "QuickBooks & Xero", "Payroll Management", "Financial Statements", "Xero & QuickBooks Cleanup"]
      },
      {
        id: "saas-crypto-finance",
        title: "SaaS & Crypto Finance",
        badge: "NEW",
        services: ["Crypto Tax & Web3 Accounting", "SaaS MRR Analytics & Metrics", "Audit Preparation & Compliance", "Cost & Inventory Accounting"]
      },
      {
        id: "financial-modeling",
        title: "Financial Planning & Analysis",
        services: ["Financial Modeling", "Valuation", "Budgeting & Forecasting", "Fundraising Deck Support", "Investor Metrics"]
      }
    ]
  },
  {
    name: "Data & Analytics",
    slug: "data-analytics",
    desc: "BI, Dashboards & SQL",
    icon: Database,
    popularServices: ["Power BI", "Python Data Science", "Excel / Sheets", "SQL Queries"],
    groups: [
      {
        id: "data-analysis",
        title: "Data Analytics & BI",
        services: ["Power BI & Tableau", "Business Intelligence", "Google Looker Studio", "Advanced Excel & Macros", "Data Cleaning", "GA4 Analytics & Tag Manager"]
      },
      {
        id: "big-data-eng",
        title: "Big Data & Engineering",
        badge: "HOT",
        services: ["Snowflake & BigQuery Setup", "Apache Spark Pipelines", "dbt Data Transformations", "Data Governance & Audits"]
      },
      {
        id: "data-science",
        title: "Data Science & Engineering",
        services: ["Machine Learning Models", "Python Data Analysis", "ETL Pipelines", "Databases & SQL", "Web Scraping", "Python Web Scraping & Selenium"]
      }
    ]
  },
  {
    name: "Music & Audio",
    slug: "music-audio",
    desc: "Voiceover & Production",
    icon: Music,
    popularServices: ["Voice Over", "Mixing & Mastering", "Podcast Editing", "Beat Making"],
    groups: [
      {
        id: "voice-over",
        title: "Voice Over & Narration",
        services: ["Voice Over (English)", "Commercial Voice Over", "Audiobook Narration", "Character Voices", "AI Voice Tuning", "Multilingual Voice Over"]
      },
      {
        id: "audio-post-sfx",
        title: "Audio Post & Sound FX",
        badge: "NEW",
        services: ["Podcast Audio Restoration", "Descript Voice Cleanup", "Game Sound Effects (SFX)", "Custom Beat & Instrumental Production"]
      },
      {
        id: "music-production",
        title: "Music Production & Editing",
        services: ["Mixing & Mastering", "Beat Production", "Songwriters & Composers", "Sound Design", "Podcast Production"]
      }
    ]
  },
  {
    name: "Consulting",
    slug: "consulting",
    desc: "Career & Tech Advisory",
    icon: Headphones,
    popularServices: ["Career Coaching", "IT Advisory", "Legal Advice", "Startup Mentor"],
    groups: [
      {
        id: "legal-advisory",
        title: "Legal & Compliance Advisory",
        badge: "HIGH DEMAND",
        services: ["Contract Drafting & Review", "IP & Trademark Registration", "NDAs & Terms of Service", "Privacy & GDPR Compliance"]
      },
      {
        id: "hr-advisory",
        title: "HR & Talent Advisory",
        services: ["Recruitment & Sourcing", "Employee Handbooks & Policies", "HR Onboarding Guides"]
      },
      {
        id: "advisory-groups",
        title: "Advisory & Strategy",
        services: ["Startup Mentorship", "Career Coaching", "IT Architecture Strategy", "Legal Compliance Consulting", "HR & Talent Advisory", "Startup Mentor Office Hours", "Product Management Coaching"]
      }
    ]
  },
  {
    name: "Architecture & 3D",
    slug: "architecture-3d",
    desc: "Interior, CAD & Render",
    icon: Building2,
    popularServices: ["AutoCAD", "3D Rendering", "Interior Design", "Landscape"],
    groups: [
      {
        id: "building-engineering",
        title: "Building Engineering & Blueprints",
        badge: "NEW",
        services: ["Structural Engineering", "MEP Drawings (Mechanical, Electrical, Plumbing)", "HVAC System Design", "Permit Drawings"]
      },
      {
        id: "outdoor-arch",
        title: "Outdoor & Landscape Architecture",
        services: ["Garden & Landscape Design", "Patio & Pool Architecture", "Revit BIM Models"]
      },
      {
        id: "arch-groups",
        title: "Architecture & Renderings",
        services: ["3D Architectural Rendering", "Interior Design", "AutoCAD Drawings", "Landscape Design", "Building Blueprints", "SketchUp 3D Floorplans", "Photorealistic Renderings"]
      }
    ]
  }
];

export const GLOBAL_POPULAR_SERVICES = [
  { name: "Logo Design", slug: "graphics-design" },
  { name: "Website Design", slug: "graphics-design" },
  { name: "Web Development", slug: "programming-tech" },
  { name: "UX Design", slug: "graphics-design" },
  { name: "AI Apps", slug: "ai-services" },
  { name: "Video Editing", slug: "video-animation" },
  { name: "SEO Optimization", slug: "digital-marketing" }
];
