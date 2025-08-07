"use client";

import React from "react";
import { gsap } from "gsap";

type TextGridProps = {
  /** Size of each grid cell in pixels */
  cellSize?: number;
  /** Gap between grid cells in pixels */
  gap?: number;
  /** Padding around the entire grid */
  padding?: number;
  /** Text to display in the grid */
  text?: string;
};

/**
 * TextGrid creates a pixel-art style text display using a grid of squares.
 * Each square is identical and can be either "on" (black) or "off" (light gray).
 * The grid spells out the provided text using a pixel font pattern.
 * Optimized for performance with GSAP animations.
 */
export default function TextGrid({
  cellSize = 40,
  gap = 4,
  padding = 24,
  text = "layout inc",
}: TextGridProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = React.useState(false);
  const [dimensions, setDimensions] = React.useState({ cols: 20, rows: 10 });
  const [textOffset, setTextOffset] = React.useState(0);
  const [verticalOffset, setVerticalOffset] = React.useState(0);

  // All hooks must be called before any early returns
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
      
      setDimensions({ cols: Math.max(1, cols), rows: Math.max(1, rows) });
    };

    calculateGrid();
    window.addEventListener('resize', calculateGrid);
    return () => window.removeEventListener('resize', calculateGrid);
  }, [mounted, cellSize, gap, padding]);

  // Animate text scrolling to the left
  React.useEffect(() => {
    if (!mounted) return;
    
    const interval = setInterval(() => {
      setTextOffset(prev => prev + 1);
    }, 800); // Move left every 800ms
    
    return () => clearInterval(interval);
  }, [mounted]);

  // Handle arrow key controls for vertical movement
  React.useEffect(() => {
    if (!mounted) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setVerticalOffset(prev => prev - 1);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setVerticalOffset(prev => prev + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mounted]);

  // Create a simple pixel font pattern for letters - must be before early return
  const getLetterPattern = React.useCallback((letter: string): number[][] => {
    const patterns: { [key: string]: number[][] } = {
      'l': [
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 1, 1, 1],
      ],
      'a': [
        [0, 1, 1, 0],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 1, 1, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
      ],
      'y': [
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [0, 1, 1, 0],
        [0, 0, 1, 0],
        [0, 0, 1, 0],
        [0, 0, 1, 0],
      ],
      'o': [
        [0, 1, 1, 0],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [0, 1, 1, 0],
      ],
      'u': [
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [0, 1, 1, 0],
      ],
      't': [
        [1, 1, 1, 1],
        [0, 1, 0, 0],
        [0, 1, 0, 0],
        [0, 1, 0, 0],
        [0, 1, 0, 0],
        [0, 1, 0, 0],
        [0, 1, 0, 0],
      ],
      'i': [
        [1, 1, 1],
        [0, 1, 0],
        [0, 1, 0],
        [0, 1, 0],
        [0, 1, 0],
        [0, 1, 0],
        [1, 1, 1],
      ],
      'n': [
        [1, 0, 0, 1],
        [1, 1, 0, 1],
        [1, 0, 1, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 0, 1],
      ],
      'c': [
        [0, 1, 1, 1],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [0, 1, 1, 1],
      ],
      ' ': [
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
      ],
    };
    return patterns[letter.toLowerCase()] || patterns[' '];
  }, []);

  // Generate the text pattern - memoized for performance
  const textPattern = React.useMemo(() => {
    const letters = text.split('');
    const letterPatterns = letters.map(letter => getLetterPattern(letter));
    
    // Create the full text pattern
    const pattern: boolean[][] = [];
    for (let row = 0; row < 7; row++) {
      pattern[row] = [];
      let colOffset = 0;
      
      letterPatterns.forEach((letterPattern) => {
        letterPattern[row]?.forEach((pixel, colIndex) => {
          pattern[row][colOffset + colIndex] = pixel === 1;
        });
        colOffset += letterPattern[0]?.length + 1; // Add spacing between letters
      });
    }
    
    return pattern;
  }, [text, getLetterPattern]);

  // Pre-calculate text positions for efficient distance lookup
  const textPositions = React.useMemo(() => {
    if (!textPattern.length) return [];
    
    const positions: Array<{row: number, col: number}> = [];
    const perfectCenterRow = (dimensions.rows - textPattern.length) / 2;
    const startRow = Math.floor(perfectCenterRow) + verticalOffset;
    const baseStartCol = Math.floor((dimensions.cols - (textPattern[0]?.length || 0)) / 2);
    const textWidth = textPattern[0]?.length || 0;
    
    for (let row = 0; row < dimensions.rows; row++) {
      for (let col = 0; col < dimensions.cols; col++) {
        // Check multiple vertical positions to handle wrapping
        for (let wrapOffset = -2; wrapOffset <= 2; wrapOffset++) {
          const checkRow = row - startRow + (wrapOffset * dimensions.rows);
          
          if (checkRow >= 0 && checkRow < textPattern.length) {
            const scrolledCol = (col - baseStartCol + textOffset) % (textWidth + 5);
            
            if (scrolledCol >= 0 && scrolledCol < textWidth) {
              if (textPattern[checkRow][scrolledCol]) {
                positions.push({row, col});
                break;
              }
            }
            
            const wrappedCol = scrolledCol - (textWidth + 5);
            if (wrappedCol >= 0 && wrappedCol < textWidth) {
              if (textPattern[checkRow][wrappedCol]) {
                positions.push({row, col});
                break;
              }
            }
          }
        }
      }
    }
    
    return positions;
  }, [dimensions.rows, dimensions.cols, textPattern, textOffset, verticalOffset]);

  // Generate optimized grid data
  const gridData = React.useMemo(() => {
    const cells = [];
    
    for (let row = 0; row < dimensions.rows; row++) {
      for (let col = 0; col < dimensions.cols; col++) {
        // Check if this position is a text pixel
        const isTextPixel = textPositions.some(pos => pos.row === row && pos.col === col);
        
        // Calculate distance to nearest text pixel (only for non-text pixels)
        let distanceFromText = 0;
        if (!isTextPixel && textPositions.length > 0) {
          distanceFromText = Math.min(
            ...textPositions.map(pos => 
              Math.sqrt(Math.pow(col - pos.col, 2) + Math.pow(row - pos.row, 2))
            )
          );
        }
        
        cells.push({
          row,
          col,
          isActive: isTextPixel,
          distanceFromText,
          key: `${row}-${col}`,
        });
      }
    }
    
    return cells;
  }, [dimensions.rows, dimensions.cols, textPositions]);

  // Early return if not mounted to prevent hooks order violations
  if (!mounted) return null;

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
        {gridData.map((cell) => (
          <GridCell 
            key={cell.key} 
            cellSize={cellSize} 
            isActive={cell.isActive}
            distanceFromText={cell.distanceFromText}
          />
        ))}
      </div>
    </div>
  );
}

type GridCellProps = {
  cellSize: number;
  isActive: boolean;
  distanceFromText: number;
};

/**
 * GridCell - A single cell in the text grid.
 * Optimized with GSAP for smooth performance.
 */
function GridCell({ cellSize, isActive, distanceFromText }: GridCellProps) {
  const circleRef = React.useRef<HTMLDivElement>(null);
  const hasAnimated = React.useRef(false);
  
  // Calculate opacity based on distance from text for smoother transitions
  const targetOpacity = React.useMemo(() => {
    const maxDistance = 8;
    const minOpacity = 0.15;
    const maxOpacity = 1.0;
    
    if (isActive) return maxOpacity;
    return Math.max(minOpacity, maxOpacity - (distanceFromText / maxDistance) * (maxOpacity - minOpacity));
  }, [isActive, distanceFromText]);

  // Initial animation on mount - only once
  React.useEffect(() => {
    if (!circleRef.current || hasAnimated.current) return;
    
    const circle = circleRef.current;
    const initialDelay = Math.random() * 0.2; // Reduced stagger for performance
    
    // Set initial state
    gsap.set(circle, { 
      scale: 0.5,
      opacity: 0,
      backgroundColor: isActive ? "#000" : "#f0f0f0"
    });
    
    // Simple entrance animation
    gsap.to(circle, {
      scale: 1,
      opacity: targetOpacity,
      duration: 0.6,
      ease: "power2.out",
      delay: initialDelay,
    });
    
    hasAnimated.current = true;
  }, []);
  
  // Update opacity and color when state changes
  React.useEffect(() => {
    if (!circleRef.current || !hasAnimated.current) return;
    
    gsap.to(circleRef.current, {
      opacity: targetOpacity,
      backgroundColor: isActive ? "#000" : "#f0f0f0",
      duration: 0.4,
      ease: "power2.inOut",
    });
  }, [targetOpacity, isActive]);
  
  return (
    <div
      className="relative flex items-center justify-center"
      style={{
        width: cellSize,
        height: cellSize,
      }}
    >
      <div
        ref={circleRef}
        style={{
          width: cellSize,
          height: cellSize,
          borderRadius: "50%",
          willChange: "transform, opacity", // Minimal GPU hints
        }}
      />
    </div>
  );
}