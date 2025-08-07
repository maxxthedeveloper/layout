"use client";

import React from "react";
import { motion } from "framer-motion";

type GridShapeProps = {
  /** Shape type to render */
  shape?: "circle" | "square" | "triangle" | "diamond";
  /** Shape color */
  color?: string;
  /** Size as percentage of container */
  size?: number;
  /** Whether shape should pulse */
  animate?: boolean;
};

/**
 * GridShape - Simple geometric shapes for grid cells
 * Each shape fills its container proportionally and can be animated
 */
export default function GridShape({
  shape = "circle",
  color = "#000",
  size = 60,
  animate = false,
}: GridShapeProps) {
  const baseStyle = {
    width: `${size}%`,
    height: `${size}%`,
    backgroundColor: color,
  };

  const getShapeStyle = () => {
    switch (shape) {
      case "circle":
        return { ...baseStyle, borderRadius: "50%" };
      case "square":
        return { ...baseStyle, borderRadius: "8px" };
      case "triangle":
        return {
          width: 0,
          height: 0,
          backgroundColor: "transparent",
          borderLeft: `${size / 2}% solid transparent`,
          borderRight: `${size / 2}% solid transparent`,
          borderBottom: `${size}% solid ${color}`,
        };
      case "diamond":
        return { 
          ...baseStyle, 
          borderRadius: "0",
          transform: "rotate(45deg)" 
        };
      default:
        return baseStyle;
    }
  };

  const Component = animate ? motion.div : "div";
  const animationProps = animate
    ? {
        animate: { scale: [1, 1.1, 1] },
        transition: { 
          repeat: Infinity, 
          duration: 2, 
          ease: "easeInOut" as const
        },
      }
    : {};

  return (
    <div className="w-full h-full flex items-center justify-center">
      <Component
        style={getShapeStyle()}
        {...animationProps}
      />
    </div>
  );
}
