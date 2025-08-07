"use client";

import React from "react";

type GridTextProps = {
  children: React.ReactNode;
  /** Font size in CSS units */
  fontSize?: string;
  /** Font weight */
  fontWeight?: string | number;
  /** Text color */
  color?: string;
  /** Whether text should be centered */
  center?: boolean;
};

/**
 * GridText - Text component optimized for grid cells
 * Automatically scales and centers text within the available space
 */
export default function GridText({
  children,
  fontSize = "1.2rem",
  fontWeight = "bold",
  color = "#000",
  center = true,
}: GridTextProps) {
  return (
    <div 
      className={`w-full h-full flex items-center ${center ? "justify-center text-center" : "justify-start"}`}
      style={{
        fontSize,
        fontWeight,
        color,
        lineHeight: 1.2,
        overflow: "hidden",
        wordBreak: "break-word",
      }}
    >
      {children}
    </div>
  );
}

