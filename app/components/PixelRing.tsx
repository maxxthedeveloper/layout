"use client";

import React from "react";

type PixelRingProps = {
  /** Final rendered size of the square SVG canvas in pixels */
  size?: number;
  /** Outer radius where the square centers will lie (in viewBox units) */
  radius?: number;
  /** Size of each square tile in pixels */
  tileSize?: number;
  /** Total number of tiles distributed around the circle */
  tiles?: number;
  /** Degrees to start the primary gap (missing arc) */
  gapStartDeg?: number;
  /** Degrees of arc to skip for the primary gap */
  gapSweepDeg?: number;
  /** Optional background fill for the svg canvas; omit for transparent */
  backgroundFill?: string | null;
};

/**
 * PixelRing draws a circular ring made of small, axis-aligned squares.
 * - Background is forced to white to match the requested design.
 * - Squares are filled black for maximum contrast.
 */
export default function PixelRing({
  size = 512,
  radius = 170,
  tileSize = 18,
  tiles = 36,
  gapStartDeg = 45,
  gapSweepDeg = 70,
  backgroundFill = null,
}: PixelRingProps) {
  const viewBoxSize = size; // Keep a 1:1 viewBox so pixel math is straightforward
  const center = viewBoxSize / 2;
  const round = (value: number, precision = 2) => {
    // Deterministic rounding to avoid SSR/CSR float drift during hydration
    const factor = Math.pow(10, precision);
    return Math.round(value * factor) / factor;
  };

  // Precompute tile positions along the circle and remove those inside the gap arc
  const rects = React.useMemo(() => {
    const rectsLocal: React.ReactElement[] = [];
    for (let i = 0; i < tiles; i += 1) {
      const angleDeg = (i * 360) / tiles; // even distribution
      const inGap = isAngleInSweep(angleDeg, gapStartDeg, gapSweepDeg);
      if (inGap) continue; // skip tiles in the gap to create the broken ring

      const angleRad = (angleDeg * Math.PI) / 180;
      const cx = center + radius * Math.cos(angleRad);
      const cy = center + radius * Math.sin(angleRad);
      // Round coordinates to avoid hydration mismatches from float precision
      const x = round(cx - tileSize / 2, 2);
      const y = round(cy - tileSize / 2, 2);

      rectsLocal.push(
        <rect
          key={i}
          x={x}
          y={y}
          width={tileSize}
          height={tileSize}
          fill="#000"
          // Slight rounding keeps crisp corners without aliasing artifacts
          rx={2}
          ry={2}
        />
      );
    }
    return rectsLocal;
  }, [tiles, center, radius, tileSize, gapStartDeg, gapSweepDeg]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      role="img"
      aria-label="Pixel ring"
      // Ensure transforms rotate around the center when animated externally
      // and use CSS transform-box so rotation uses the element's box.
      style={{ transformOrigin: "50% 50%", transformBox: "fill-box" } as React.CSSProperties}
    >
      {backgroundFill ? (
        <rect x={0} y={0} width="100%" height="100%" fill={backgroundFill} />
      ) : null}
      {rects}
    </svg>
  );
}

/** Returns true if angle lies within [start, start+sweep) modulo 360 */
function isAngleInSweep(angleDeg: number, startDeg: number, sweepDeg: number): boolean {
  const a = normalize(angleDeg);
  const s = normalize(startDeg);
  const e = normalize(startDeg + sweepDeg);
  if (sweepDeg <= 0) return false;
  // Handle wrap-around across 360
  return s <= e ? a >= s && a < e : a >= s || a < e;
}

function normalize(deg: number): number {
  return ((deg % 360) + 360) % 360;
}


