'use client';

import React, { useState, useEffect } from 'react';

interface CountdownTimerProps {
  target: Date | string;
  prefix?: string;
  className?: string;
}

export default function CountdownTimer({ target, prefix = 'Expires in ', className = '' }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculateTimeLeft = () => {
      const diff = new Date(target).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft('Expired');
        return true; // Should clear interval
      }

      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      
      if (h > 0) {
        setTimeLeft(`${prefix}${h}h ${m}m`);
      } else {
        setTimeLeft(`${prefix}${m}m`);
      }
      return false;
    };

    calculateTimeLeft();
    const interval = setInterval(() => {
      if (calculateTimeLeft()) {
        clearInterval(interval);
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [target, prefix]);

  return <span className={className || "font-semibold text-[11px] normal-case"}>{timeLeft}</span>;
}
