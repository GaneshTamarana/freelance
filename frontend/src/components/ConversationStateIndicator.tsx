import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type ConversationState = 'initializing' | 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

interface ConversationStateIndicatorProps {
    state: ConversationState;
    volume?: number;
    interimTranscript?: string;
}

export function ConversationStateIndicator({
    state,
    volume = 0,
    interimTranscript = ''
}: ConversationStateIndicatorProps) {

    const getStateConfig = () => {
        switch (state) {
            case 'initializing':
                return {
                    icon: '⚙️',
                    label: 'Initializing...',
                    color: 'text-gray-500',
                    bgColor: 'bg-gray-100',
                    showWave: false
                };
            case 'speaking':
                return {
                    icon: '🤖',
                    label: 'AI is speaking',
                    color: 'text-blue-600',
                    bgColor: 'bg-blue-50',
                    showWave: true
                };
            case 'listening':
                return {
                    icon: '🎤',
                    label: interimTranscript || 'Listening...',
                    color: 'text-green-600',
                    bgColor: 'bg-green-50',
                    showWave: true
                };
            case 'processing':
                return {
                    icon: '💭',
                    label: 'Thinking...',
                    color: 'text-purple-600',
                    bgColor: 'bg-purple-50',
                    showWave: false
                };
            case 'idle':
                return {
                    icon: '✨',
                    label: 'Your turn',
                    color: 'text-gray-600',
                    bgColor: 'bg-gray-50',
                    showWave: false
                };
            case 'error':
                return {
                    icon: '❌',
                    label: 'Error occurred',
                    color: 'text-red-600',
                    bgColor: 'bg-red-50',
                    showWave: false
                };
            default:
                return {
                    icon: '⏸️',
                    label: 'Ready',
                    color: 'text-gray-500',
                    bgColor: 'bg-gray-100',
                    showWave: false
                };
        }
    };

    const config = getStateConfig();

    return (
        <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg ${config.bgColor} border border-gray-200`}
        >
            <motion.div
                animate={config.showWave ? { scale: [1, 1.2, 1] } : {}}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="text-2xl"
            >
                {config.icon}
            </motion.div>

            <div className="flex-1">
                <div className={`font-medium ${config.color}`}>
                    {config.label}
                </div>

                {state === 'listening' && interimTranscript && (
                    <div className="text-sm text-gray-600 mt-1 italic">
                        "{interimTranscript}"
                    </div>
                )}
            </div>

            {/* Volume indicator for listening state */}
            {state === 'listening' && (
                <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                        <motion.div
                            key={i}
                            className={`w-1 rounded-full ${volume * 100 > i * 20 ? 'bg-green-500' : 'bg-gray-300'
                                }`}
                            animate={{
                                height: volume * 100 > i * 20 ? [12, 20, 12] : 12
                            }}
                            transition={{
                                repeat: Infinity,
                                duration: 0.5,
                                delay: i * 0.1
                            }}
                        />
                    ))}
                </div>
            )}

            {/* Animated dots for processing */}
            {state === 'processing' && (
                <div className="flex gap-1">
                    {[...Array(3)].map((_, i) => (
                        <motion.div
                            key={i}
                            className="w-2 h-2 rounded-full bg-purple-500"
                            animate={{
                                scale: [1, 1.5, 1],
                                opacity: [0.5, 1, 0.5]
                            }}
                            transition={{
                                repeat: Infinity,
                                duration: 1,
                                delay: i * 0.2
                            }}
                        />
                    ))}
                </div>
            )}

            {/* Waveform for AI speaking */}
            {state === 'speaking' && (
                <div className="flex items-center gap-0.5">
                    {[...Array(8)].map((_, i) => (
                        <motion.div
                            key={i}
                            className="w-1 rounded-full bg-blue-500"
                            animate={{
                                height: [8, 16, 8]
                            }}
                            transition={{
                                repeat: Infinity,
                                duration: 0.8,
                                delay: i * 0.1
                            }}
                        />
                    ))}
                </div>
            )}
        </motion.div>
    );
}
