"use client";

import React from "react";
import { gsap } from "gsap";

type GSAPDemoProps = {
  /** Whether to auto-play the demo animation */
  autoPlay?: boolean;
};

/**
 * GSAPDemo - Showcases advanced GSAP features including:
 * - Timeline animations
 * - Morphing effects
 * - Stagger animations
 * - Physics-based bounces
 * - Complex easing functions
 */
export default function GSAPDemo({ autoPlay = true }: GSAPDemoProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const circlesRef = React.useRef<HTMLDivElement[]>([]);
  const morphBoxRef = React.useRef<HTMLDivElement>(null);
  const timelineRef = React.useRef<gsap.core.Timeline>();

  // Initialize circles ref array
  const addToCirclesRef = (el: HTMLDivElement | null) => {
    if (el && !circlesRef.current.includes(el)) {
      circlesRef.current.push(el);
    }
  };

  // Create master timeline animation
  React.useEffect(() => {
    if (!containerRef.current) return;

    const tl = gsap.timeline({ paused: !autoPlay, repeat: -1, repeatDelay: 2 });
    timelineRef.current = tl;

    // Scene 1: Title animation with split text effect
    if (titleRef.current) {
      const chars = titleRef.current.textContent?.split('') || [];
      titleRef.current.innerHTML = chars.map(char => 
        char === ' ' ? ' ' : `<span class="inline-block">${char}</span>`
      ).join('');
      
      const charElements = titleRef.current.querySelectorAll('span');
      
      tl.fromTo(charElements, 
        { y: 100, opacity: 0, rotation: 180 },
        { 
          y: 0, 
          opacity: 1, 
          rotation: 0,
          duration: 0.8,
          ease: "back.out(1.7)",
          stagger: 0.05
        }
      );
    }

    // Scene 2: Circles with physics-based animation
    if (circlesRef.current.length > 0) {
      tl.fromTo(circlesRef.current,
        { scale: 0, rotation: 0 },
        {
          scale: 1,
          rotation: 360,
          duration: 1.2,
          ease: "elastic.out(1, 0.3)",
          stagger: {
            each: 0.1,
            from: "center"
          }
        },
        "-=0.5"
      );

      // Add floating animation
      tl.to(circlesRef.current, {
        y: "random(-20, 20)",
        x: "random(-20, 20)",
        duration: 2,
        ease: "sine.inOut",
        stagger: 0.1,
      });
    }

    // Scene 3: Morphing box animation
    if (morphBoxRef.current) {
      tl.to(morphBoxRef.current, {
        morphSVG: "circle", // This would need the MorphSVG plugin
        duration: 1,
        ease: "power2.inOut"
      }, "-=1")
      .to(morphBoxRef.current, {
        scale: 1.5,
        backgroundColor: "#ff6b6b",
        borderRadius: "50%",
        duration: 0.8,
        ease: "bounce.out"
      })
      .to(morphBoxRef.current, {
        scale: 1,
        backgroundColor: "#4ecdc4",
        borderRadius: "0%",
        duration: 0.8,
        ease: "power2.inOut"
      });
    }

    // Scene 4: Complex path animation
    tl.to(circlesRef.current, {
      motionPath: {
        path: "M0,0 Q150,100 300,0 T600,0", // Bezier curve path
        autoRotate: true,
      },
      duration: 3,
      ease: "none",
      stagger: 0.2
    });

    return () => {
      tl.kill();
    };
  }, [autoPlay]);

  // Control functions
  const playAnimation = () => {
    timelineRef.current?.play();
  };

  const pauseAnimation = () => {
    timelineRef.current?.pause();
  };

  const restartAnimation = () => {
    timelineRef.current?.restart();
  };

  // Advanced hover effects
  const handleCircleHover = (index: number) => {
    const circle = circlesRef.current[index];
    if (!circle) return;

    gsap.to(circle, {
      scale: 1.3,
      backgroundColor: "#ff9f43",
      duration: 0.3,
      ease: "power2.out"
    });
  };

  const handleCircleLeave = (index: number) => {
    const circle = circlesRef.current[index];
    if (!circle) return;

    gsap.to(circle, {
      scale: 1,
      backgroundColor: "#3742fa",
      duration: 0.3,
      ease: "power2.out"
    });
  };

  return (
    <div 
      ref={containerRef}
      className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8 overflow-hidden"
    >
      {/* Title with split text animation */}
      <h1 
        ref={titleRef}
        className="text-6xl font-bold text-white text-center mb-16"
      >
        GSAP DEMO
      </h1>

      {/* Control buttons */}
      <div className="flex justify-center gap-4 mb-16">
        <button
          onClick={playAnimation}
          className="px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
        >
          Play
        </button>
        <button
          onClick={pauseAnimation}
          className="px-6 py-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors"
        >
          Pause
        </button>
        <button
          onClick={restartAnimation}
          className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          Restart
        </button>
      </div>

      {/* Animated circles grid */}
      <div className="grid grid-cols-8 gap-4 max-w-4xl mx-auto mb-16">
        {Array.from({ length: 32 }, (_, i) => (
          <div
            key={i}
            ref={addToCirclesRef}
            className="w-12 h-12 bg-blue-500 rounded-full cursor-pointer"
            onMouseEnter={() => handleCircleHover(i)}
            onMouseLeave={() => handleCircleLeave(i)}
            style={{ willChange: "transform" }}
          />
        ))}
      </div>

      {/* Morphing box */}
      <div className="flex justify-center">
        <div
          ref={morphBoxRef}
          className="w-24 h-24 bg-purple-500"
          style={{ willChange: "transform" }}
        />
      </div>

      {/* Performance tips */}
      <div className="mt-16 max-w-4xl mx-auto text-white">
        <h2 className="text-2xl font-bold mb-4">GSAP Performance Features Used:</h2>
        <ul className="list-disc list-inside space-y-2 text-lg">
          <li><strong>GPU Acceleration:</strong> Using transform properties and willChange CSS hints</li>
          <li><strong>Timeline Management:</strong> Efficient sequencing with master timeline</li>
          <li><strong>Stagger Animations:</strong> Optimized batch animations with stagger</li>
          <li><strong>Physics-Based Easing:</strong> Elastic, bounce, and back easing functions</li>
          <li><strong>Memory Management:</strong> Proper cleanup with timeline.kill()</li>
          <li><strong>Conditional Rendering:</strong> Hooks-compliant animations</li>
        </ul>
      </div>
    </div>
  );
}

