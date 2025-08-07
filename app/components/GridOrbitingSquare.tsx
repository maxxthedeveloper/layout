"use client";

import React from "react";
import { motion } from "framer-motion";

type GridOrbitingSquareProps = {
  /** Duration in seconds for a full orbit */
  duration?: number;
  /** Size of the orbiting square in pixels */
  squareSize?: number;
  /** Orbit radius in pixels */
  orbitRadius?: number;
};

/**
 * GridOrbitingSquare - A single square that orbits around the center of its container
 * Designed to fit nicely within a grid cell
 */
export default function GridOrbitingSquare({
  duration = 8,
  squareSize = 8,
  orbitRadius = 25,
}: GridOrbitingSquareProps) {
  // Generate a random phase offset for variety across multiple instances
  const phase = React.useMemo(() => Math.random() * 360, []);
  
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <motion.div
        style={{ 
          width: "100%", 
          height: "100%", 
          transformOrigin: "50% 50%" 
        }}
        initial={{ rotate: phase }}
        animate={{ rotate: 360 + phase }}
        transition={{ repeat: Infinity, ease: "linear", duration }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: squareSize,
            height: squareSize,
            background: "#000",
            borderRadius: 2,
            transform: `translate(-50%, calc(-50% - ${orbitRadius}px))`,
          }}
        />
      </motion.div>
    </div>
  );
}

