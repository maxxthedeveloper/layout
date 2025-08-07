"use client";

import React from "react";
import { gsap } from "gsap";

/**
 * Custom hook for GSAP animations with cleanup
 * Provides a clean API for creating and managing GSAP animations in React
 */
export const useGSAP = () => {
  const animationsRef = React.useRef<gsap.core.Timeline[]>([]);

  const createTimeline = React.useCallback((config?: gsap.TimelineVars) => {
    const timeline = gsap.timeline(config);
    animationsRef.current.push(timeline);
    return timeline;
  }, []);

  const animateTo = React.useCallback((target: gsap.TweenTarget, vars: gsap.TweenVars) => {
    return gsap.to(target, vars);
  }, []);

  const animateFrom = React.useCallback((target: gsap.TweenTarget, vars: gsap.TweenVars) => {
    return gsap.from(target, vars);
  }, []);

  const animateFromTo = React.useCallback((
    target: gsap.TweenTarget, 
    fromVars: gsap.TweenVars, 
    toVars: gsap.TweenVars
  ) => {
    return gsap.fromTo(target, fromVars, toVars);
  }, []);

  const set = React.useCallback((target: gsap.TweenTarget, vars: gsap.TweenVars) => {
    return gsap.set(target, vars);
  }, []);

  // Cleanup function
  React.useEffect(() => {
    return () => {
      animationsRef.current.forEach(timeline => timeline.kill());
      animationsRef.current = [];
    };
  }, []);

  return {
    createTimeline,
    animateTo,
    animateFrom,
    animateFromTo,
    set,
  };
};

/**
 * GSAP Animation Presets
 * Common animation patterns that can be reused
 */
export const GSAPPresets = {
  // Entrance animations
  fadeInUp: (target: gsap.TweenTarget, delay = 0) => {
    return gsap.fromTo(target, 
      { opacity: 0, y: 50 },
      { opacity: 1, y: 0, duration: 0.8, ease: "power2.out", delay }
    );
  },

  fadeInScale: (target: gsap.TweenTarget, delay = 0) => {
    return gsap.fromTo(target,
      { opacity: 0, scale: 0.8 },
      { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.7)", delay }
    );
  },

  slideInLeft: (target: gsap.TweenTarget, delay = 0) => {
    return gsap.fromTo(target,
      { x: -100, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.8, ease: "power3.out", delay }
    );
  },

  // Hover effects
  scaleOnHover: (target: gsap.TweenTarget, scale = 1.1) => {
    return gsap.to(target, {
      scale,
      duration: 0.3,
      ease: "power2.out"
    });
  },

  resetScale: (target: gsap.TweenTarget) => {
    return gsap.to(target, {
      scale: 1,
      duration: 0.3,
      ease: "power2.out"
    });
  },

  // Loading animations
  pulse: (target: gsap.TweenTarget) => {
    return gsap.to(target, {
      scale: 1.1,
      duration: 1,
      ease: "power2.inOut",
      yoyo: true,
      repeat: -1
    });
  },

  rotate: (target: gsap.TweenTarget, duration = 2) => {
    return gsap.to(target, {
      rotation: 360,
      duration,
      ease: "none",
      repeat: -1
    });
  },

  // Text animations
  typewriter: (target: gsap.TweenTarget, text: string) => {
    const tl = gsap.timeline();
    
    // Split text into characters
    const chars = text.split('');
    let currentText = '';
    
    chars.forEach((char, index) => {
      tl.call(() => {
        currentText += char;
        if (typeof target === 'string') {
          const element = document.querySelector(target) as HTMLElement;
          if (element) element.textContent = currentText;
        } else if (target instanceof HTMLElement) {
          target.textContent = currentText;
        }
      }, [], index * 0.05);
    });
    
    return tl;
  },

  // Complex sequences
  morphingButton: (target: gsap.TweenTarget) => {
    return gsap.timeline()
      .to(target, { scale: 0.95, duration: 0.1 })
      .to(target, { scale: 1.05, duration: 0.2, ease: "back.out(2)" })
      .to(target, { scale: 1, duration: 0.1 });
  },

  // Stagger utilities
  staggerIn: (targets: gsap.TweenTarget, staggerAmount = 0.1) => {
    return gsap.fromTo(targets,
      { opacity: 0, y: 30 },
      { 
        opacity: 1, 
        y: 0, 
        duration: 0.8, 
        ease: "power2.out",
        stagger: staggerAmount
      }
    );
  },
};

/**
 * Performance optimized GSAP component wrapper
 * Automatically applies performance best practices
 */
type GSAPElementProps = {
  children: React.ReactNode;
  className?: string;
  animation?: keyof typeof GSAPPresets;
  animationDelay?: number;
  enableHover?: boolean;
  onClick?: () => void;
};

export const GSAPElement: React.FC<GSAPElementProps> = ({
  children,
  className = "",
  animation,
  animationDelay = 0,
  enableHover = false,
  onClick,
}) => {
  const elementRef = React.useRef<HTMLDivElement>(null);
  const { animateTo } = useGSAP();

  // Apply entrance animation
  React.useEffect(() => {
    if (!elementRef.current || !animation) return;
    
    const preset = GSAPPresets[animation];
    if (preset) {
      preset(elementRef.current, animationDelay);
    }
  }, [animation, animationDelay]);

  // Hover handlers
  const handleMouseEnter = React.useCallback(() => {
    if (!enableHover || !elementRef.current) return;
    GSAPPresets.scaleOnHover(elementRef.current);
  }, [enableHover]);

  const handleMouseLeave = React.useCallback(() => {
    if (!enableHover || !elementRef.current) return;
    GSAPPresets.resetScale(elementRef.current);
  }, [enableHover]);

  const handleClick = React.useCallback(() => {
    if (!elementRef.current) return;
    GSAPPresets.morphingButton(elementRef.current);
    onClick?.();
  }, [onClick]);

  return (
    <div
      ref={elementRef}
      className={className}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      style={{ willChange: "transform" }} // GPU acceleration hint
    >
      {children}
    </div>
  );
};

/**
 * Example usage component
 */
export const GSAPUtilsExample: React.FC = () => {
  const { createTimeline, animateTo } = useGSAP();
  const boxRef = React.useRef<HTMLDivElement>(null);

  const runComplexAnimation = () => {
    if (!boxRef.current) return;

    const tl = createTimeline();
    
    tl.to(boxRef.current, { x: 200, duration: 1, ease: "power2.out" })
      .to(boxRef.current, { rotation: 360, duration: 1 }, "-=0.5")
      .to(boxRef.current, { scale: 1.5, duration: 0.5 })
      .to(boxRef.current, { scale: 1, x: 0, rotation: 0, duration: 1, ease: "bounce.out" });
  };

  return (
    <div className="p-8 bg-gray-100 min-h-screen">
      <h2 className="text-3xl font-bold mb-8">GSAP Utils Examples</h2>
      
      {/* Preset animations */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <GSAPElement 
          animation="fadeInUp" 
          enableHover 
          className="p-4 bg-blue-500 text-white rounded-lg cursor-pointer text-center"
        >
          Fade In Up
        </GSAPElement>
        
        <GSAPElement 
          animation="fadeInScale" 
          animationDelay={0.2}
          enableHover 
          className="p-4 bg-green-500 text-white rounded-lg cursor-pointer text-center"
        >
          Fade In Scale
        </GSAPElement>
        
        <GSAPElement 
          animation="slideInLeft" 
          animationDelay={0.4}
          enableHover 
          className="p-4 bg-purple-500 text-white rounded-lg cursor-pointer text-center"
        >
          Slide In Left
        </GSAPElement>
      </div>

      {/* Custom animation */}
      <div className="mb-8">
        <button
          onClick={runComplexAnimation}
          className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors mb-4"
        >
          Run Complex Animation
        </button>
        <div 
          ref={boxRef}
          className="w-20 h-20 bg-yellow-500 rounded-lg"
          style={{ willChange: "transform" }}
        />
      </div>

      {/* Performance tips */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-xl font-bold mb-4">GSAP Performance Best Practices:</h3>
        <ul className="list-disc list-inside space-y-2">
          <li>Use transform properties (x, y, scale, rotation) instead of changing layout properties</li>
          <li>Add willChange: "transform" to animated elements</li>
          <li>Use gsap.set() for initial states instead of CSS</li>
          <li>Batch DOM reads and writes</li>
          <li>Kill timelines on component unmount</li>
          <li>Use stagger for animating multiple elements efficiently</li>
          <li>Prefer timeline() over multiple to() calls for complex sequences</li>
        </ul>
      </div>
    </div>
  );
};

