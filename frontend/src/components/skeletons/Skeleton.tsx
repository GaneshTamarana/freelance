"use client";

import React from "react";

interface SkeletonProps {
  className?: string;
  width?: string;
  height?: string;
  rounded?: string;
  circle?: boolean;
}

/**
 * Base Skeleton primitive — uses the existing animate-shimmer class from globals.css.
 * All skeleton variants in this system build on top of this primitive.
 */
export function Skeleton({
  className = "",
  width,
  height,
  rounded,
  circle = false,
}: SkeletonProps) {
  const circleClass = circle ? "rounded-full" : rounded ?? "rounded-lg";
  const style: React.CSSProperties = {};
  if (width) style.width = width;
  if (height) style.height = height;

  return (
    <div
      className={`animate-shimmer dark:animate-shimmer-dark ${circleClass} ${className}`}
      style={style}
    />
  );
}
