import React, { useEffect, useRef } from 'react'
import EmojiPicker, { EmojiClickData, Theme, Categories } from 'emoji-picker-react'
import { createPortal } from 'react-dom'

interface EmojiSelectorProps {
    onEmojiClick: (emojiData: EmojiClickData) => void
    onClose: () => void
    isOpen: boolean
    triggerRef: React.RefObject<HTMLButtonElement | null>
}

const EmojiSelector = ({ onEmojiClick, onClose, isOpen, triggerRef }: EmojiSelectorProps) => {
    const pickerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                pickerRef.current &&
                !pickerRef.current.contains(event.target as Node) &&
                triggerRef.current &&
                !triggerRef.current.contains(event.target as Node)
            ) {
                onClose()
            }
        }

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside, true)
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside, true)
        }
    }, [isOpen, onClose, triggerRef])

    if (!isOpen || typeof document === 'undefined') return null

    // Calculate position based on the trigger button
    const triggerRect = triggerRef.current?.getBoundingClientRect()
    const pickerWidth = 320;
    const pickerHeight = 380;
    const position = triggerRect ? (() => {
        const spaceBelow = window.innerHeight - triggerRect.bottom;
        const spaceAbove = triggerRect.top;
        if (spaceBelow >= pickerHeight + 12) {
            // Show below
            return {
                top: triggerRect.bottom + 8,
                bottom: 'auto',
                left: Math.min(triggerRect.left, window.innerWidth - pickerWidth - 10),
            };
        } else if (spaceAbove >= pickerHeight + 12) {
            // Show above
            return {
                top: 'auto',
                bottom: window.innerHeight - triggerRect.top + 8,
                left: Math.min(triggerRect.left, window.innerWidth - pickerWidth - 10),
            };
        } else {
            // Default - center ish
            return {
                top: Math.max(8, triggerRect.bottom - pickerHeight),
                bottom: 'auto',
                left: Math.min(triggerRect.left, window.innerWidth - pickerWidth - 10),
            };
        }
    })() : { top: 80, bottom: 'auto', left: 20 }

    return createPortal(
        <div
            ref={pickerRef}
            className="fixed z-[10002] animate-in fade-in zoom-in-95 duration-200"
            style={{
                top: position.top,
                bottom: position.bottom,
                left: position.left,
                overscrollBehavior: 'contain',
                touchAction: 'auto',
                pointerEvents: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
        >
            <div className="relative shadow-2xl rounded-2xl border border-slate-200/80 dark:border-slate-700/50 bg-white dark:bg-slate-900 overflow-hidden">
                <EmojiPicker
                    onEmojiClick={onEmojiClick}
                    width={320}
                    height={380}
                    previewConfig={{ showPreview: false }}
                    skinTonesDisabled
                    lazyLoadEmojis={true}
                    theme={Theme.AUTO}
                    searchDisabled={false}
                    categories={[
                        { category: Categories.SUGGESTED, name: 'Recently Used' },
                        { category: Categories.SMILEYS_PEOPLE, name: 'Smileys & People' },
                        { category: Categories.ANIMALS_NATURE, name: 'Animals & Nature' },
                        { category: Categories.FOOD_DRINK, name: 'Food & Drink' },
                        { category: Categories.TRAVEL_PLACES, name: 'Travel & Places' },
                        { category: Categories.ACTIVITIES, name: 'Activities' },
                        { category: Categories.OBJECTS, name: 'Objects' },
                        { category: Categories.SYMBOLS, name: 'Symbols' },
                        { category: Categories.FLAGS, name: 'Flags' },
                    ]}
                />
            </div>
        </div>,
        document.body
    )
}

export default EmojiSelector
