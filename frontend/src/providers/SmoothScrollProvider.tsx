"use client";

import { ReactLenis } from "lenis/react";

export default function SmoothScrollProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <ReactLenis
            root
            options={{
                lerp: 0.08,
                duration: 1.1,
                smoothWheel: true,
                wheelMultiplier: 0.9,
                touchMultiplier: 1.8,
                infinite: false,
                syncTouch: false,
                prevent: (node) => node.closest('[data-lenis-prevent]') !== null,
            }}
        >
            {children}
        </ReactLenis>
    );
}
