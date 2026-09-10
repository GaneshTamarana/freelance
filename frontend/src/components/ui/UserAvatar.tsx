'use client';

/**
 * UserAvatar — a shared component that renders a consistent avatar for any user.
 *
 * - If `src` is provided and loads successfully, it shows the photo.
 * - Otherwise it renders a deterministic pastel gradient with the user's initials.
 *   The colour and initials are derived from `name`, so the same user always gets
 *   the same avatar everywhere in the app.
 *
 * Usage:
 *   <UserAvatar src={user.avatar} name={user.name} size="md" shape="rounded" />
 */

import React, { useState } from 'react';
import { getAvatarGradientClass, getInitials } from '@/lib/avatar-utils';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarShape = 'circle' | 'rounded' | 'squircle';

interface UserAvatarProps {
    /** The photo URL — can be undefined / null / empty string */
    src?: string | null;
    /** Full display name — used for initials and colour derivation */
    name?: string | null;
    size?: AvatarSize;
    shape?: AvatarShape;
    className?: string;
    /** Extra inline styles on the outer wrapper */
    style?: React.CSSProperties;
    onClick?: (e: React.MouseEvent) => void;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
    xs: 'w-6 h-6 text-[9px]',
    sm: 'w-8 h-8 text-[11px]',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
};

const SHAPE_CLASSES: Record<AvatarShape, string> = {
    circle:   'rounded-full',
    rounded:  'rounded-xl',
    squircle: 'rounded-[20px]',
};

export default function UserAvatar({
    src,
    name,
    size = 'md',
    shape = 'circle',
    className = '',
    style,
    onClick,
}: UserAvatarProps) {
    const [broken, setBroken] = useState(false);

    const displayName = name || 'User';
    const initials    = getInitials(displayName);
    const gradient    = getAvatarGradientClass(displayName);
    const sizeClass   = SIZE_CLASSES[size];
    const shapeClass  = SHAPE_CLASSES[shape];

    const showImage = src && !broken;

    return (
        <div
            className={`${sizeClass} ${shapeClass} overflow-hidden flex items-center justify-center shrink-0 ${className}`}
            style={style}
            onClick={onClick}
        >
            {showImage ? (
                <img
                    src={src}
                    alt={displayName}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setBroken(true)}
                />
            ) : (
                <div
                    className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${gradient}`}
                >
                    <span className="font-bold text-slate-600 select-none leading-none">
                        {initials}
                    </span>
                </div>
            )}
        </div>
    );
}
