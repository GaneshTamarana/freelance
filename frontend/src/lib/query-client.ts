import { QueryClient } from "@tanstack/react-query";

function makeQueryClient() {
    return new QueryClient({
        defaultOptions: {
            queries: {
                // 30 seconds default stale time — short enough that mutations +
                // invalidateQueries reliably trigger a re-fetch on next mount
                staleTime: 30 * 1000,
                // 15 minutes cache time (gcTime in v5)
                gcTime: 15 * 60 * 1000,
                refetchOnWindowFocus: false,
                refetchOnMount: true,
                retry: 1,
            },
        },
    });
}

let browserQueryClient: QueryClient | undefined = undefined;

export function getQueryClient() {
    if (typeof window === "undefined") {
        // Server: always make a new query client
        return makeQueryClient();
    } else {
        // Browser: make a new query client if we don't already have one
        // This is very important, so we don't re-make a new client if React
        // suspends during the initial render. This may not be needed if we
        // have a suspense boundary BELOW the creation of the query client
        if (!browserQueryClient) browserQueryClient = makeQueryClient();
        return browserQueryClient;
    }
}
