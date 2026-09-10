/**
 * avatar-utils.ts
 *
 * Shared utilities for generating consistent, deterministic default avatars
 * for users who have no profile picture. Uses a hash of the display name
 * to always produce the same colour and initials for the same user.
 */

/** Soft pastel gradient pairs */
export const AVATAR_GRADIENTS = [
    { from: '#E0E7FF', to: '#C7D2FE' }, // Soft Indigo
    { from: '#E0F2FE', to: '#BAE6FD' }, // Soft Sky
    { from: '#FCE7F3', to: '#FBCFE8' }, // Soft Pink
    { from: '#F3E8FF', to: '#E9D5FF' }, // Soft Purple
    { from: '#DCFCE7', to: '#BBF7D0' }, // Soft Emerald
];

/** Tailwind class pairs that match the colours above (for className usage) */
export const AVATAR_GRADIENT_CLASSES = [
    'from-[#E0E7FF] to-[#C7D2FE]',
    'from-[#E0F2FE] to-[#BAE6FD]',
    'from-[#FCE7F3] to-[#FBCFE8]',
    'from-[#F3E8FF] to-[#E9D5FF]',
    'from-[#DCFCE7] to-[#BBF7D0]',
];

/** Text colour that pairs nicely with all the pastel backgrounds */
export const AVATAR_TEXT_COLOR = '#475569'; // slate-600

/**
 * Returns a stable 0-based colour index for a given name.
 * The same name always maps to the same index.
 */
export function getAvatarColorIndex(name: string): number {
    if (!name) return 0;
    return name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % AVATAR_GRADIENTS.length;
}

/**
 * Returns the Tailwind gradient class string for a given name.
 * Used when rendering a `<div>` with className.
 */
export function getAvatarGradientClass(name: string): string {
    return AVATAR_GRADIENT_CLASSES[getAvatarColorIndex(name)];
}

/**
 * Returns the raw from/to colours for a given name.
 * Used when rendering inline `style` objects.
 */
export function getAvatarGradientColors(name: string): { from: string; to: string } {
    return AVATAR_GRADIENTS[getAvatarColorIndex(name)];
}

/**
 * Returns the 1-2 letter initials for a display name.
 * e.g. "Current Boss" → "CB"
 */
export function getInitials(name: string): string {
    if (!name) return 'U';
    return name
        .split(' ')
        .map(n => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
}
