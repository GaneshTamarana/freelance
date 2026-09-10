'use client';

import { useEffect } from 'react';

export const useSecurityHeader = () => {
    useEffect(() => {
        // Disable right click (basic measure)
        const handleContextMenu = (e: MouseEvent) => {
            e.preventDefault();
        };

        // Disable F12 and common devtools shortcuts
        const handleKeyDown = (e: KeyboardEvent) => {
            if (
                e.key === 'F12' ||
                (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
                (e.ctrlKey && e.key === 'U')
            ) {
                e.preventDefault();
            }
        };

        // Console warning
        const warningStyle = [
            'color: red',
            'font-size: 20px',
            'font-weight: bold',
            'text-shadow: 1px 1px 2px black',
        ].join(';');

        console.log('%cSTOP!', warningStyle);
        console.log('%cThis is a browser feature intended for developers. If someone told you to copy-paste something here, it is a scam.', 'font-size: 14px;');

        document.addEventListener('contextmenu', handleContextMenu);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('contextmenu', handleContextMenu);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);
};

export const detectDevTools = (callback: () => void) => {
    let devtools: { open: boolean; orientation: 'vertical' | 'horizontal' | undefined } = { open: false, orientation: undefined };
    const threshold = 160;

    const emitEvent = (isOpen: boolean) => {
        if (isOpen) {
            callback();
        }
    };

    const main = () => {
        const widthThreshold = window.outerWidth - window.innerWidth > threshold;
        const heightThreshold = window.outerHeight - window.innerHeight > threshold;
        const orientation: 'vertical' | 'horizontal' = widthThreshold ? 'vertical' : 'horizontal';

        if (
            !(heightThreshold && widthThreshold) &&
            (widthThreshold || heightThreshold)
        ) {
            if (!devtools.open || devtools.orientation !== orientation) {
                emitEvent(true);
            }
            devtools.open = true;
            devtools.orientation = orientation;
        } else {
            if (devtools.open) {
                emitEvent(false);
            }
            devtools.open = false;
            devtools.orientation = undefined;
        }
    };

    setInterval(main, 500);
};
