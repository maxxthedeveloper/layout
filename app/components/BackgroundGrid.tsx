"use client";

import React from "react";
import { motion } from "framer-motion";

type BackgroundGridProps = {
  /** Size of each grid cell in pixels */
  cellSize?: number;
  /** Gap between cells in pixels */
  gap?: number;
  /** Size of the small orbiting square (pixels) */
  squareSize?: number;
  /** Seconds per full rotation baseline */
  baseDuration?: number;
};

/**
 * Renders a full-viewport CSS grid. Each cell contains a tiny square that
 * orbits around the cell center (staying within the bounds), creating a
 * pixelated kinetic background.
 */
export default function BackgroundGrid({
  cellSize = 56,
  gap = 10,
  squareSize = 8,
  baseDuration = 14,
}: BackgroundGridProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = React.useState(false);
  const [dimensions, setDimensions] = React.useState({ width: 0, height: 0 });

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!mounted) return;
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      const box = entry.contentRect;
      setDimensions({ width: Math.floor(box.width), height: Math.floor(box.height) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [mounted]);

  if (!mounted) return null;

  const cols = Math.max(1, Math.floor((dimensions.width + gap) / (cellSize + gap)));
  const rows = Math.max(1, Math.floor((dimensions.height + gap) / (cellSize + gap)));
  const total = cols * rows;

  return (
    <div
      ref={containerRef}
      className="absolute inset-0"
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
        gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
        gap: `${gap}px`,
        justifyContent: "center",
        alignContent: "center",
        pointerEvents: "none",
      }}
      aria-hidden
    >
      {Array.from({ length: total }, (_, index) => {
        // Make rotation speed and phase vary slightly but deterministically per cell
        const random = seeded(index) * 2 - 1; // [-1, 1]
        const duration = baseDuration * (1 + random * 0.35);
        const phase = seeded(index + 17) * 360; // degrees offset
        const radius = Math.max(4, (cellSize - squareSize) / 2 - 6);

        return (
          <div key={index} className="relative" style={{ width: cellSize, height: cellSize }}>
            <motion.div
              style={{ width: "100%", height: "100%", transformOrigin: "50% 50%" }}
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
                  transform: `translate(-50%, calc(-50% - ${radius}px))`,
                }}
              />
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

function seeded(n: number): number {
  // Simple deterministic pseudo-random in [0,1)
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}


