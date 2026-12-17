import axios from 'axios';
import { getSession } from 'next-auth/react';
import { triggerSessionExpiredModal } from "@/app/_shared/components/feedback/SessionExpiredModal";

export const getBaseUrl = () => {
    const envUrl = process.env.NEXT_PUBLIC_API_URL;

    if (typeof window !== 'undefined') {
        const isLocal = !envUrl || envUrl.includes('localhost') || envUrl.includes('127.0.0.1');
        const isProdDomain = !window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1');

        if (isProdDomain && isLocal) {
            console.warn('[FreelanceHub API] NEXT_PUBLIC_API_URL is missing or local. Routing via Frontend Proxy.');
            const pathPrefix = window.location.pathname.startsWith('/freelance') ? '/freelance' : '';
            return `${pathPrefix}/api`;
        }
    }

    if (!envUrl || envUrl.includes('localhost') || envUrl.includes('127.0.0.1')) {
        const localUrl = envUrl || (typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:4000` : 'http://localhost:4000');
        const cleanUrl = localUrl.replace(/\/api\/v1\/?$/, '').replace(/\/api\/?$/, '');
        return `${cleanUrl}/api`;
    }

    const cleanUrl = envUrl.replace(/\/api\/v1\/?$/, '').replace(/\/api\/?$/, '');
    return `${cleanUrl}/api`;
};

export const getSocketUrl = () => {
    const envUrl = process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_API_URL;

    const stripApiSuffix = (u: string) =>
        u.replace(/\/api\/v1\/?$/, '').replace(/\/api\/?$/, '');

    if (envUrl) {
        return stripApiSuffix(envUrl);
    }

    if (typeof window !== 'undefined') {
        const isLocalBrowser =
            window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1';

        if (!isLocalBrowser) {
            return window.location.origin;
        }
    }

    return '';
};

export const apiClient = axios.create({
    baseURL: getBaseUrl(),
    headers: {},
    timeout: 100000,
});

apiClient.interceptors.request.use((config) => {
    const method = config.method?.toLowerCase();
    if (['post', 'patch', 'put'].includes(method || '') && !config.data) {
        config.data = {};
    }

    if (method === 'get') {
        config.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
        config.headers['Pragma'] = 'no-cache';
        config.headers['Expires'] = '0';
    }

    return config;
});

let hasLoggedHealthCheck = false;

apiClient.interceptors.request.use(async (config) => {
    const envUrl = process.env.NEXT_PUBLIC_API_URL;
    const isLocalDev = !envUrl || envUrl.includes('localhost') || envUrl.includes('127.0.0.1');

    if (isLocalDev && typeof window !== 'undefined') {
        const url = config.url || '';
        const isLongRunningAI =
            url.includes('/upload/') ||
            (url.includes('/interview/feedback/') && config.method?.toLowerCase() === 'post');

        if (isLongRunningAI) {
            const localUrl = envUrl || '';
            const cleanUrl = localUrl.replace(/\/api\/v1\/?$/, '').replace(/\/api\/?$/, '');
            config.baseURL = `${cleanUrl}/api`;
        } else {
            config.baseURL = '/api';
        }
    } else {
        if (!config.baseURL) {
            config.baseURL = getBaseUrl();
        }
    }

    if (typeof window !== 'undefined' && !hasLoggedHealthCheck) {
        hasLoggedHealthCheck = true;
        console.log('🚀 [Freelance API] Client initialized | BaseURL:', config.baseURL);
    }

    const publicEndpoints = [
        '/otp/phone/send-otp',
        '/otp/email/send-otp',
        '/otp/email/verify-otp',
        '/users/me/send-email-otp',
        '/users/me/verify-email-otp',
        '/users/me/send-phone-otp',
        '/users/me/verify-phone-otp',
        '/auth/verify-pre-login',
        '/auth/register',
        '/auth/login',
        '/auth/social-login',
        '/banners',
        '/api/banners',
    ];

    const isPublicEndpoint = publicEndpoints.some(endpoint => {
        const url = config.url || '';
        return url === endpoint || url.startsWith(`${endpoint}?`) || url.startsWith(`${endpoint}/`);
    });

    if (typeof window !== 'undefined') {
        const globalRef = globalThis as any;
        if (!globalRef.__sessionCache) {
            globalRef.__sessionCache = {
                token: null,
                expiry: 0,
                promise: null,
            };
        }

        let accessToken = globalRef.__sessionCache.token;
        const now = Date.now();

        if (!accessToken && (!globalRef.__sessionCache.expiry || now > globalRef.__sessionCache.expiry)) {
            if (!globalRef.__sessionCache.promise) {
                globalRef.__sessionCache.promise = getSession().then((session) => {
                    const token = (session as any)?.accessToken || null;
                    globalRef.__sessionCache.token = token;
                    globalRef.__sessionCache.expiry = Date.now() + 10000;
                    globalRef.__sessionCache.promise = null;
                    return token;
                }).catch((err) => {
                    console.error("Session resolution in API Client failed:", err);
                    globalRef.__sessionCache.promise = null;
                    return null;
                });
            }
            accessToken = await globalRef.__sessionCache.promise;
        }

        if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
        } else if (!isPublicEndpoint) {
            // Protected endpoint without token
        }

        if (!['get', 'head', 'options'].includes(config.method?.toLowerCase() || '')) {
            const csrfToken = document.cookie
                .split('; ')
                .find(row => row.startsWith('csrfToken='))
                ?.split('=')[1];

            if (csrfToken) {
                config.headers['X-CSRF-Token'] = csrfToken;
            }
        }
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

apiClient.interceptors.response.use(
    (response) => {
        if (response.data && response.data.success === true && response.data.data !== undefined) {
            return {
                ...response,
                data: response.data.data
            };
        }
        return response;
    },
    async (error) => {
        const { config, response } = error;

        const isGetRequest = config?.method?.toLowerCase() === 'get';
        const isNetworkOr500Error = !response || response.status === 500;

        if (config && isGetRequest && isNetworkOr500Error) {
            config.__retryCount = config.__retryCount || 0;
            if (config.__retryCount < MAX_RETRIES) {
                config.__retryCount += 1;
                await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
                return apiClient(config);
            }
        }

        if (response?.status === 401) {
            const globalRef = globalThis as any;
            if (globalRef.__sessionCache) {
                globalRef.__sessionCache.token = null;
                globalRef.__sessionCache.expiry = 0;
            }

            // Session Expired Modal Trigger Check
            const authHeader =
                (typeof error.config?.headers?.get === "function"
                    ? error.config.headers.get("Authorization")
                    : error.config?.headers?.Authorization || error.config?.headers?.authorization) || "";

            const hasBearerToken =
                typeof authHeader === "string" &&
                authHeader.trim().startsWith("Bearer ") &&
                authHeader.trim().length > 10;

            const requestUrl = error.config?.url || "";
            const isAuthEndpoint =
                requestUrl.includes("/auth/login") ||
                requestUrl.includes("/auth/register") ||
                requestUrl.includes("/auth/refresh-session") ||
                requestUrl.includes("/auth/session") ||
                requestUrl.includes("/auth/send-otp") ||
                requestUrl.includes("/auth/verify-otp") ||
                requestUrl.includes("/auth/send-phone-otp") ||
                requestUrl.includes("/auth/verify-phone-otp") ||
                requestUrl.includes("/auth/google") ||
                requestUrl.includes("/auth/forgot-password") ||
                requestUrl.includes("/auth/reset-password");

            const publicPathPrefixes = [
                "/login",
                "/register",
                "/forgot-password",
                "/reset-password",
                "/setup-profile",
                "/onboarding",
                "/browse-projects",
                "/browse-freelancers",
                "/category",
                "/support",
                "/escrow-agreement",
                "/terms",
                "/privacy",
                "/cookies",
                "/freelance-landing",
                "/client/marketplace",
                "/seller/marketplace",
                "/service",
                "/services",
                "/gigs",
                "/projects",
            ];

            const pathname = typeof window !== "undefined" ? window.location.pathname || "" : "";
            const isPublicOrAuthPage =
                pathname === "/" ||
                publicPathPrefixes.some(
                    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
                );

            if (hasBearerToken && !isAuthEndpoint && !isPublicOrAuthPage) {
                triggerSessionExpiredModal();
            }

            const skipSignoutPaths = ['/conversations', '/messages', '/activity', '/communities', '/livekit', '/e2ee'];
            const shouldSkipSignout = skipSignoutPaths.some(p => error.config?.url?.includes(p));

            if (typeof window !== 'undefined' && !shouldSkipSignout && !isPublicOrAuthPage) {
                import('next-auth/react').then(({ signOut }) => {
                    setTimeout(() => {
                        signOut({ callbackUrl: '/login' });
                    }, 1000);
                });
            }
        }

        return Promise.reject(error);
    }
);

export default apiClient;
