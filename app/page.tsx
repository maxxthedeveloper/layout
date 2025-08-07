"use client";

import { useState, useEffect } from 'react';
import WebGLTextGrid from "@/app/components/WebGLTextGrid";

// Responsive text overlay positioning that matches grid breakpoints
const getResponsiveTextStyles = (width: number) => {
  // Match the same breakpoints as WebGLTextGrid
  if (width < 768) {
    // Mobile
    const padding = Math.max(12, width * 0.02);
    const cellSize = Math.max(16, Math.min(20, width * 0.025));
    const gap = 1;
    const spacing = cellSize + gap;
    return {
      top: `${padding + spacing}px`,
      right: `${padding + spacing}px`,
      fontSize: `${Math.max(10, cellSize * 0.6)}px`,
      lineHeight: `${spacing}px`
    };
  } else if (width < 1024) {
    // Tablet
    const padding = Math.max(16, width * 0.025);
    const cellSize = Math.max(20, Math.min(28, width * 0.028));
    const gap = 2;
    const spacing = cellSize + gap;
    return {
      top: `${padding + spacing}px`,
      right: `${padding + spacing}px`,
      fontSize: `${Math.max(12, cellSize * 0.5)}px`,
      lineHeight: `${spacing}px`
    };
  } else if (width < 1440) {
    // Desktop
    const padding = Math.max(20, width * 0.02);
    const cellSize = Math.max(24, Math.min(32, width * 0.022));
    const gap = 2;
    const spacing = cellSize + gap;
    return {
      top: `${padding + spacing}px`,
      right: `${padding + spacing}px`,
      fontSize: `${Math.max(14, cellSize * 0.55)}px`,
      lineHeight: `${spacing}px`
    };
  } else {
    // Large desktop
    const padding = Math.max(24, width * 0.018);
    const cellSize = Math.max(28, Math.min(40, width * 0.025));
    const gap = 3;
    const spacing = cellSize + gap;
    return {
      top: `${padding + spacing}px`,
      right: `${padding + spacing}px`,
      fontSize: `${Math.max(16, cellSize * 0.5)}px`,
      lineHeight: `${spacing}px`
    };
  }
};

export default function Home() {
  // Responsive text styling state - use consistent default for SSR hydration
  const [textStyles, setTextStyles] = useState({ 
    top: '42px', 
    right: '42px', 
    fontSize: '14px', 
    lineHeight: '26px' 
  });
  
  // Handle window resize for responsive text positioning
  useEffect(() => {
    const handleResize = () => {
      setTextStyles(getResponsiveTextStyles(window.innerWidth));
    };
    
    // Set initial styles
    handleResize();
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  // Homepage: WebGL-accelerated pixel-art text grid that spells "layout inc"
  // Rendered with shaders for maximum performance
  return (
    <main className="min-h-screen h-screen bg-white text-black overflow-hidden relative">
      <WebGLTextGrid 
        cellSize={24} 
        gap={2} 
        padding={16} 
        text="layout inc" 
      />
      
      {/* Top right corner text overlay - responsive grid alignment */}
      <div 
        className="absolute z-10 text-right transition-all duration-300 ease-in-out"
        style={textStyles}
      >
        <div 
          className="font-mono text-black/80"
          style={{
            fontSize: 'inherit',
            lineHeight: 'inherit',
            marginBottom: '0px',
          }}
        >
          /maxxthedesigner
        </div>
        <div 
          className="font-mono text-black/80"
          style={{
            fontSize: 'inherit',
            lineHeight: 'inherit',
          }}
        >
          /didiercatz
        </div>
      </div>
    </main>
  );
}
