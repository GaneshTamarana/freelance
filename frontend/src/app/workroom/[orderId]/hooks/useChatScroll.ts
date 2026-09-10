import { useRef, useEffect } from 'react';

export const useChatScroll = (deps: any[]) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [deps]);

    return scrollRef;
};
