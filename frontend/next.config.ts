import type { NextConfig } from "next";
import path from "path";
import createNextIntlPlugin from "next-intl/plugin";
import withBundleAnalyzer from "@next/bundle-analyzer";

const nextConfig: NextConfig & { allowedDevOrigins?: string[] } = {
  allowedDevOrigins: [
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    "http://192.168.1.104:3001",
    "192.168.1.104:3001",
    "192.168.1.*",
    "*.local"
  ],
  turbopack: {
    resolveAlias: {
      "next-intl/config": "./src/i18n/request.ts"
    }
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  reactCompiler: false,
  transpilePackages: [
    'pdfjs-dist',
    'react-pdf'
  ],
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };
    }

    config.module.rules.push({
      test: /\.mjs$/,
      include: /node_modules/,
      type: 'javascript/auto',
    });

    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "www.bigfootdigital.co.uk",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
      },
      {
        protocol: "https",
        hostname: "img.youtube.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
    ],
  },
  async rewrites() {
    const backendUrl = (process.env.BACKEND_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');
    const hasApiSuffix = /\/api\/?$/.test(backendUrl);

    const backendAuth = (path: string) =>
      hasApiSuffix
        ? `${backendUrl}/auth/${path}`
        : `${backendUrl}/api/auth/${path}`;

    return {
      beforeFiles: [
        { source: '/api/auth/validate-invite', destination: backendAuth('validate-invite') },
        { source: '/api/auth/accept-invite', destination: backendAuth('accept-invite') },
        { source: '/api/auth/username-check', destination: backendAuth('username-check') },
        { source: '/api/auth/check-email', destination: backendAuth('check-email') },
        { source: '/api/auth/register', destination: backendAuth('register') },
        { source: '/api/auth/login', destination: backendAuth('login') },
        { source: '/api/auth/social-login', destination: backendAuth('social-login') },
        { source: '/api/auth/complete-profile', destination: backendAuth('complete-profile') },
        { source: '/api/auth/verify-pre-login', destination: backendAuth('verify-pre-login') },
        { source: '/api/auth/payment-redirect-token', destination: backendAuth('payment-redirect-token') },
        { source: '/api/auth/payment-redirect-exchange', destination: backendAuth('payment-redirect-exchange') },
        { source: '/api/auth/forgot-password', destination: backendAuth('forgot-password') },
        { source: '/api/auth/reset-password', destination: backendAuth('reset-password') },
        {
          source: '/socket.io/:path*',
          destination: `${backendUrl.replace(/\/api\/?$/, '')}/socket.io/:path*`,
        },
      ],
      afterFiles: [],
      fallback: [
        {
          source: '/api/:path*',
          destination: hasApiSuffix
            ? `${backendUrl}/:path*`
            : `${backendUrl}/api/:path*`,
        },
        { source: '/uploads/:path*', destination: `${backendUrl}/uploads/:path*` },
        { source: '/s/:code', destination: `${backendUrl}/s/:code` },
      ],
    };
  },

  async redirects() {
    return [
      // Legacy /dashboard/home → root
      { source: '/dashboard/home', destination: '/', permanent: false },

      // Legacy /dashboard root → /dashboard/freelance (for completeness)
      { source: '/dashboard', destination: '/', permanent: false },

      // Legacy /dashboard/freelance root → marketplace home
      { source: '/dashboard/freelance', destination: '/', permanent: false },

      // Legacy profile paths
      { source: '/dashboard/profile', destination: '/profile', permanent: false },
      { source: '/dashboard/profile/:path*', destination: '/profile/:path*', permanent: false },

      // Legacy freelancer paths redirected to unified profile
      { source: '/freelancer/:id/portfolio/:projectId', destination: '/profile/:id/portfolio/:projectId?via=legacy', permanent: false },
      { source: '/freelancer/:id/portfolio', destination: '/profile/:id?tab=portfolio&via=legacy', permanent: false },
      { source: '/freelancer/:id', destination: '/profile/:id?via=legacy', permanent: false },

      // Client-facing routes
      { source: '/dashboard/freelance/category/:path*', destination: '/category/:path*', permanent: false },
      { source: '/dashboard/freelance/service/:path*', destination: '/service/:path*', permanent: false },
      { source: '/dashboard/freelance/freelancer/:path*', destination: '/profile/:path*?via=legacy', permanent: false },
      { source: '/dashboard/freelance/clientdashboard', destination: '/client/projects', permanent: false },
      { source: '/client/dashboard', destination: '/client/projects', permanent: false },
      { source: '/dashboard/freelance/saved', destination: '/client/saved', permanent: false },
      { source: '/dashboard/freelance/checkout/pending', destination: '/client/payments/pending', permanent: false },
      { source: '/dashboard/freelance/checkout', destination: '/client/payments', permanent: false },
      { source: '/dashboard/freelance/profile', destination: '/client/profile', permanent: false },

      // Shared routes
      { source: '/dashboard/freelance/project/:path*', destination: '/project/:path*', permanent: false },
      { source: '/dashboard/freelance/workroom/:path*', destination: '/workroom/:path*', permanent: false },
      { source: '/dashboard/freelance/support', destination: '/support', permanent: false },
      { source: '/dashboard/freelance/notifications', destination: '/notifications', permanent: false },

      // /hire → redirect shim page which reads ?freelancerId= and pushes to /profile/:id
      { source: '/dashboard/freelance/hire', destination: '/hire', permanent: false },

      // Seller onboarding
      { source: '/dashboard/freelance/seller-onboard', destination: '/seller/onboarding', permanent: false },
      { source: '/dashboard/freelance/seller-onboard/:path*', destination: '/seller/onboarding/:path*', permanent: false },

      // Seller routes
      { source: '/dashboard/freelance/seller/create-gig', destination: '/seller/create-gig', permanent: false },
      { source: '/dashboard/freelance/seller/edit-gig/:path*', destination: '/seller/edit-gig/:path*', permanent: false },
      { source: '/dashboard/freelance/seller/gigs', destination: '/seller/gigs', permanent: false },
      { source: '/dashboard/freelance/seller/gigs/:path*', destination: '/seller/gigs/:path*', permanent: false },
      { source: '/dashboard/freelance/seller/earnings', destination: '/seller/earnings', permanent: false },
      { source: '/dashboard/freelance/seller/profile', destination: '/seller/profile', permanent: false },
      { source: '/dashboard/freelance/seller/edit-profile', destination: '/seller/profile', permanent: false },
      { source: '/dashboard/freelance/seller/portfolio', destination: '/seller/settings/portfolio', permanent: false },
      { source: '/dashboard/freelance/seller/portfolio/:path*', destination: '/seller/settings/portfolio/:path*', permanent: false },
      { source: '/dashboard/freelance/seller/add-project', destination: '/seller/settings/portfolio/add', permanent: false },
      { source: '/dashboard/freelance/seller/client/:path*', destination: '/seller/client/:path*', permanent: false },
      { source: '/dashboard/freelance/seller/saved-projects', destination: '/seller/saved-projects', permanent: false },
      // Seller root (must come AFTER all specific seller/* routes)
      { source: '/dashboard/freelance/seller', destination: '/seller/dashboard', permanent: false },

      // Offers
      { source: '/dashboard/offers/:offerId', destination: '/offers/:offerId', permanent: false },
    ];
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      {
        source: "/dashboard/ai/interview/session/:path*",
        headers: [
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
      {
        source: "/vad/(.*)",
        headers: [
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
      {
        source: "/vad/:path*.mjs",
        headers: [
          { key: "Content-Type", value: "application/javascript" },
        ],
      },
      {
        source: "/vad/:path*.wasm",
        headers: [
          { key: "Content-Type", value: "application/wasm" },
        ],
      },
      {
        source: "/pdf.worker.min.mjs",
        headers: [
          { key: "Content-Type", value: "application/javascript" },
          { key: "Cross-Origin-Resource-Policy", value: "same-site" },
        ],
      },
    ];
  },

  experimental: {
    serverActions: {
      bodySizeLimit: '50mb',
    },
    optimizePackageImports: [
      "lucide-react",
      "@phosphor-icons/react",
      "react-icons",
      "recharts",
      "framer-motion",
      "date-fns",
      "@tiptap/react",
      "@radix-ui/react-avatar",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-popover",
      "@radix-ui/react-tooltip",
    ],
  },
  devIndicators: false,
  output: "standalone",
  // MIGRATION NOTE: The /dashboard/freelance/:path* nesting has been removed.
  // All old URLs are covered by redirects() above. New routes live at root level.
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfigWithBundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})(nextConfig as any);

const finalizedConfig = withNextIntl(nextConfigWithBundleAnalyzer);
if (finalizedConfig.experimental && 'turbo' in finalizedConfig.experimental) {
  delete (finalizedConfig.experimental as any).turbo;
}

export default finalizedConfig;
