"use client";

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const Agentation = dynamic(
  () => import('agentation').then((mod) => mod.Agentation),
  { ssr: false }
);

export default function AgentationWrapper() {
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    // Only enable if explicitly requested via environment variable
    setIsEnabled(process.env.NEXT_PUBLIC_ENABLE_AGENTATION === 'true');
  }, []);

  if (!isEnabled) return null;

  return (
    <Agentation
      endpoint="http://localhost:4747"
      onSessionCreated={(sessionId) => {
        console.log("Agentation session started:", sessionId);
      }}
    />
  );
}
