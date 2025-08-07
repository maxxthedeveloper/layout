"use client";

import React from "react";
import { motion } from "framer-motion";

type GridContainerProps = {
  children: React.ReactNode;
  /** Size of each grid cell in pixels */
  cellSize?: number;
  /** Gap between grid cells in pixels */
  gap?: number;
  /** Padding around the entire grid */
  padding?: number;
};

/**
 * GridContainer creates a responsive grid layout that fills the entire viewport.
 * Automatically calculates optimal columns and rows based on screen size.
 * Children are distributed across the grid and repeated to fill all cells.
 */
export default function GridContainer({
  children,
  cellSize = 120,
  gap = 16,
  padding = 24,
}: GridContainerProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = React.useState(false);
  const [dimensions, setDimensions] = React.useState({ cols: 8, rows: 6, totalCells: 48 });
  
  const childrenArray = React.Children.toArray(children);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!mounted) return;
    
    const calculateGrid = () => {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      // Calculate available space after padding
      const availableWidth = viewportWidth - (padding * 2);
      const availableHeight = viewportHeight - (padding * 2);
      
      // Calculate how many cells fit in each dimension
      const cols = Math.floor((availableWidth + gap) / (cellSize + gap));
      const rows = Math.floor((availableHeight + gap) / (cellSize + gap));
      const totalCells = cols * rows;
      
      setDimensions({ cols: Math.max(1, cols), rows: Math.max(1, rows), totalCells });
    };

    calculateGrid();
    window.addEventListener('resize', calculateGrid);
    return () => window.removeEventListener('resize', calculateGrid);
  }, [mounted, cellSize, gap, padding]);

  if (!mounted) return null;

  // Create an array of children that fills all grid cells
  // Repeat the children array as needed to fill the entire grid
  const gridItems = Array.from({ length: dimensions.totalCells }, (_, index) => {
    const childIndex = index % childrenArray.length;
    return childrenArray[childIndex];
  });
  
  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 bg-white overflow-hidden"
      style={{ padding: `${padding}px` }}
    >
      <div
        className="grid w-full h-full"
        style={{
          gridTemplateColumns: `repeat(${dimensions.cols}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${dimensions.rows}, ${cellSize}px)`,
          gap: `${gap}px`,
          justifyContent: "center",
          alignContent: "center",
        }}
      >
        {gridItems.map((child, index) => (
          <GridCell key={index} cellSize={cellSize}>
            {child}
          </GridCell>
        ))}
      </div>
    </div>
  );
}

type GridCellProps = {
  children: React.ReactNode;
  cellSize: number;
};

/**
 * GridCell wraps each child component and handles the hover expansion effect.
 * On hover, the cell expands and becomes round while maintaining its grid position.
 */
function GridCell({ children, cellSize }: GridCellProps) {
  return (
    <motion.div
      className="relative flex items-center justify-center bg-gray-100 overflow-visible cursor-pointer"
      style={{
        width: cellSize,
        height: cellSize,
      }}
      initial={{
        borderRadius: "8px",
        scale: 1,
        zIndex: 1,
      }}
      whileHover={{
        borderRadius: "50%",
        scale: 1.3,
        zIndex: 10,
        boxShadow: "0 20px 40px rgba(0, 0, 0, 0.15)",
      }}
      transition={{
        duration: 0.3,
        ease: "easeOut",
      }}
    >
      {/* Content wrapper to ensure child content stays centered */}
      <div className="flex items-center justify-center w-full h-full p-2">
        {children}
      </div>
    </motion.div>
  );
}
