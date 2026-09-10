"use client";

export const CATEGORIES = [
    "Graphics & Design",
    "Programming & Tech",
    "Digital Marketing",
    "Video & Animation",
    "Writing & Translation",
    "Music & Audio",
    "Business",
    "Finance",
    "AI Services",
    "Personal Growth",
    "Consulting",
    "Data",
    "Photography",
    "Lifestyle",
    "Education & Tutoring",
    "Architecture & 3D",
    "Data & Analytics",
    "Cybersecurity & IT",
    "Cloud & DevOps",
    "Mobile App Dev",
    "Web Development"
];

export const MEGA_MENUS = {
    "Graphics & Design": [
        [
            { title: "Logo & Brand Identity", items: ["Logo Design", "Brand Style Guides", "Business Cards & Stationery", "Fonts & Typography", "Art Direction|NEW", "Logo Maker Tool|TOOL"] },
            { title: "Art & Illustration", items: ["Illustration", "AI Artists", "AI Avatar Design|NEW", "Portraits & Caricatures", "Comic Illustration|NEW", "Cartoon Illustration", "Storyboards"] }
        ],
        [
            { title: "Web & App Design", items: ["Website Design", "App Design", "UX Design", "Landing Page Design", "Icon Design"] },
            { title: "Product & Gaming", items: ["Industrial & Product Design", "Character Modeling", "Game Art", "Graphics for Streamers"] },
            { title: "Print Design", items: ["Brochure Design", "Flyer Design", "Packaging & Label Design", "Poster Design", "Catalog Design", "Menu Design", "Invitation Design"] }
        ],
        [
            { title: "Books & eBooks", items: ["Book Design", "Book Covers", "Book Layout Design", "Children's Book Illustration", "Comic Book Illustration|NEW"] },
            { title: "Visual Design", items: ["Image Editing", "AI Image Editing|NEW", "Presentation Design", "Resume Design", "Infographic Design", "Vector Tracing"] },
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
            { title: "Software Development", items: ["Web Development", "Mobile App Development", "Desktop Applications", "Game Development", "AI Software Development|NEW", "APIs & Integrations"] },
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
        [{ title: "Voice Over", items: ["Voice Over", "AI Voice Over|NEW", "Dubbing/Voice Acting"] }],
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
    ],
    "Lifestyle": [
        [{ title: "Self Improvement", items: ["Life Coaching", "Success Coaching", "Relationship Coaching"] }],
        [{ title: "Health & Wellness", items: ["Fitness Training", "Nutrition Coaching", "Mental Health Coaching", "Mindfulness & Meditation"] }],
        [{ title: "Spirituality", items: ["Astrology & Psychics", "Spiritual Coaching", "Energy Healing"] }],
        [{ title: "Leisure & Hobbies", items: ["Gaming Coaching", "Travel Planning", "Online Music Lessons", "Cooking Lessons"] }]
    ],
    "Education & Tutoring": [
        [{ title: "Academic Support", items: ["Academic Writing", "Assignment Help", "Research Support", "Thesis & Dissertation Consulting"] }],
        [{ title: "Language Learning", items: ["English Lessons", "Spanish Lessons", "French Lessons", "German Lessons", "Japanese Lessons"] }],
        [{ title: "Tutoring & Coaching", items: ["Math Tutoring", "Science Tutoring", "Coding Lessons", "Music Lessons", "Test Prep (SAT/GRE/GMAT)", "Career Coaching"] }]
    ],
    "Architecture & 3D": [
        [{ title: "Architecture & Interior", items: ["Architecture & Interior Design", "Landscape Design", "Building Engineering", "Lighting Design"] }],
        [{ title: "3D Modeling & Rendering", items: ["3D Architecture", "3D Industrial Design", "3D Rendering", "Floorplans & 2D Drawings"] }],
        [{ title: "Specialized 3D", items: ["3D Fashion & Garment", "3D Printing Characters", "3D Landscape", "3D Game Assets", "3D Jewelry Design"] }]
    ],
    "Data & Analytics": [
        [{ title: "Data Visualization", items: ["Power BI Dashboards", "Tableau Dashboards", "Excel & Google Sheets Analytics", "Data Visualization"] }],
        [{ title: "Data Engineering & Processing", items: ["Data Engineering", "SQL & Database Querying", "Data Cleaning & Preparation", "ETL Pipelines"] }],
        [{ title: "Advanced Analytics", items: ["Data Science", "Machine Learning Models", "Statistical Analysis", "Predictive Modeling"] }]
    ],
    "Cybersecurity & IT": [
        [{ title: "Security Assessment", items: ["Penetration Testing", "Vulnerability Assessment", "Cybersecurity Audits", "Code Security Review"] }],
        [{ title: "Protection & IT Support", items: ["Network Security", "Cloud Security", "Malware Removal", "IT Infrastructure Support"] }]
    ],
    "Cloud & DevOps": [
        [{ title: "Cloud Infrastructure", items: ["AWS Cloud Architecture", "Google Cloud Platform", "Microsoft Azure Solutions", "Server Setup & Management"] }],
        [{ title: "DevOps & Automation", items: ["Docker & Kubernetes", "CI/CD Pipeline Setup", "Terraform & Infrastructure as Code", "Monitoring & Logging"] }]
    ],
    "Mobile App Dev": [
        [{ title: "Cross-Platform", items: ["React Native Apps", "Flutter Apps", "Mobile App UI/UX"] }],
        [{ title: "Native Mobile", items: ["iOS Native App Development (Swift)", "Android Native App Development (Kotlin)", "App Store Publishing & ASO"] }]
    ],
    "Web Development": [
        [{ title: "Full Stack & Frontend", items: ["Full Stack Web Apps", "React & Next.js Development", "Node.js & Express Backends", "Custom SaaS Platform"] }],
        [{ title: "CMS & E-Commerce", items: ["WordPress Website Development", "Shopify E-Commerce Stores", "Webflow Development", "Landing Page Development"] }]
    ]
};

export function nameToSlug(name: string): string {
    const map: Record<string, string> = {
        "Graphics & Design": "graphics-design",
        "Programming & Tech": "programming-tech",
        "Digital Marketing": "digital-marketing",
        "Video & Animation": "video-animation",
        "Writing & Translation": "writing-translation",
        "Music & Audio": "music-audio",
        "Business": "business",
        "Finance": "finance",
        "AI Services": "ai-services",
        "Personal Growth": "personal-growth",
        "Consulting": "consulting",
        "Data": "data",
        "Photography": "photography",
        "Lifestyle": "lifestyle",
        "Education & Tutoring": "education-tutoring",
        "Architecture & 3D": "architecture-3d",
        "Data & Analytics": "data-analytics",
        "Cybersecurity & IT": "cybersecurity-it",
        "Cloud & DevOps": "cloud-devops",
        "Mobile App Dev": "mobile-apps",
        "Web Development": "web-development"
    };
    return map[name] ?? name.toLowerCase().replace(/[&\s]+/g, '-').replace(/[^a-z0-9-]/g, '');
}
