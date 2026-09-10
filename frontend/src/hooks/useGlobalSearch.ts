import { useState, useCallback } from 'react';
import apiClient from '@/lib/api-client';

export interface SearchResults {
    users: any[];
    jobs: any[];
    projects: any[];
    classes: any[];
    groups: any[];
    posts: any[];
    gigs: any[];
}

export const useGlobalSearch = () => {
    const [results, setResults] = useState<SearchResults>({
        users: [],
        jobs: [],
        projects: [],
        classes: [],
        groups: [],
        posts: [],
        gigs: [],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const [recentSearches, setRecentSearches] = useState<string[]>([]);

    const fetchRecentSearches = useCallback(async () => {
        try {
            const { data } = await apiClient.get<string[]>('/search-global/recent');
            setRecentSearches(data);
        } catch (err) {
            console.error('Failed to fetch recent global searches:', err);
        }
    }, []);

    const performSearch = useCallback(async (query: string, filter?: string, nextPage: number = 1) => {
        if (!query.trim()) {
            setResults({ users: [], jobs: [], projects: [], classes: [], groups: [], posts: [], gigs: [] });
            setHasMore(true);
            setPage(1);
            // Refresh recent searches when query is cleared
            fetchRecentSearches();
            return;
        }

        if (nextPage === 1) {
            setIsLoading(true);
            setPage(1);
            setHasMore(true);
        } else {
            setIsFetchingNextPage(true);
        }
        
        setError(null);

        try {
            const { data } = await apiClient.get<SearchResults>('/search-global/global', {
                params: { q: query, filter, page: nextPage }
            });
            
            setResults(prev => {
                if (nextPage === 1) return data;
                  
                const deduplicate = (existing: any[], newItems: any[]) => {
                    const existingIds = new Set(existing.map(item => item._id));
                    return [...existing, ...newItems.filter(item => !existingIds.has(item._id))];
                }; 
  
                return {
                    users: deduplicate(prev.users, data.users || []),
                    jobs: deduplicate(prev.jobs, data.jobs || []),
                    projects: deduplicate(prev.projects, data.projects || []),
                    classes: deduplicate(prev.classes, data.classes || []),
                    groups: deduplicate(prev.groups, data.groups || []),
                    posts: deduplicate(prev.posts, data.posts || []),
                    gigs: [...prev.gigs, ...(data.gigs || [])],
                };
            });

            if (filter) {
                const fetchedCount = (data as any)[filter === 'people' ? 'users' : filter]?.length || 0;
                if (fetchedCount < 10) setHasMore(false);
                else setHasMore(true);
            } else {
                const totalFetched = Object.values(data).reduce((acc: number, arr: any) => acc + (arr?.length || 0), 0);
                if (totalFetched === 0) setHasMore(false);
            }
            
            if (nextPage > 1) setPage(nextPage);

        } catch (err: any) {
            console.error('Global search error:', err);
            setError(err.message || 'Failed to perform search');
        } finally {
            setIsLoading(false);
            setIsFetchingNextPage(false);
        }
    }, [fetchRecentSearches]);

    const fetchNextPage = useCallback(async (query: string, filter?: string) => {
        if (!hasMore || isLoading || isFetchingNextPage) return;
        await performSearch(query, filter, page + 1);
    }, [hasMore, isLoading, isFetchingNextPage, performSearch, page]);

    return {
        results,
        recentSearches,
        isLoading,
        isFetchingNextPage,
        hasMore,
        error,
        performSearch,
        fetchNextPage,
        fetchRecentSearches,
    };
};
