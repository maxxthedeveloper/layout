"use client";

import React from "react";
import * as THREE from "three";

type WebGLTextGridProps = {
  cellSize?: number;
  gap?: number;
  padding?: number;
  text?: string;
};

/**
 * WebGL-powered TextGrid using Three.js and custom shaders
 * Renders thousands of circles with GPU acceleration for 60fps performance
 */
export default function WebGLTextGrid({
  cellSize = 40,
  gap = 4,
  padding = 24,
  text = "layout inc",
}: WebGLTextGridProps) {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const frameRef = React.useRef<number>(0);
  const mousePositionRef = React.useRef({ x: 0, y: 0 });
  const smoothMouseRef = React.useRef({ x: 0, y: 0 });
  const textOffsetRef = React.useRef({ y: 0 }); // Vertical offset for text position

  React.useEffect(() => {
    if (!mountRef.current) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    // Camera setup
    const camera = new THREE.OrthographicCamera(
      width / -2, width / 2,
      height / 2, height / -2,
      1, 1000
    );
    camera.position.z = 100;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);

    // Calculate grid dimensions
    const cols = Math.floor((width - padding * 2 + gap) / (cellSize + gap));
    const rows = Math.floor((height - padding * 2 + gap) / (cellSize + gap));

    // Create letter patterns
    const patterns: { [key: string]: number[][] } = {
      'l': [[1,0,0,0],[1,0,0,0],[1,0,0,0],[1,0,0,0],[1,0,0,0],[1,0,0,0],[1,1,1,1]],
      'a': [[0,1,1,0],[1,0,0,1],[1,0,0,1],[1,1,1,1],[1,0,0,1],[1,0,0,1],[1,0,0,1]],
      'y': [[1,0,0,1],[1,0,0,1],[1,0,0,1],[0,1,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],
      'o': [[0,1,1,0],[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,0,0,1],[0,1,1,0]],
      'u': [[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,0,0,1],[0,1,1,0]],
      't': [[1,1,1,1],[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]],
      'i': [[1,1,1],[0,1,0],[0,1,0],[0,1,0],[0,1,0],[0,1,0],[1,1,1]],
      'n': [[1,0,0,1],[1,1,0,1],[1,0,1,1],[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,0,0,1]],
      'c': [[0,1,1,1],[1,0,0,0],[1,0,0,0],[1,0,0,0],[1,0,0,0],[1,0,0,0],[0,1,1,1]],
      ' ': [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],
    };

    // Generate text pattern
    const letters = text.split('');
    const letterPatterns = letters.map(letter => patterns[letter.toLowerCase()] || patterns[' ']);
    
    const textPattern: boolean[][] = [];
    for (let row = 0; row < 7; row++) {
      textPattern[row] = [];
      let colOffset = 0;
      
      letterPatterns.forEach((letterPattern) => {
        letterPattern[row]?.forEach((pixel, colIndex) => {
          textPattern[row][colOffset + colIndex] = pixel === 1;
        });
        colOffset += letterPattern[0]?.length + 1;
      });
    }

    // Calculate text positions for scrolling effect
    const textWidth = textPattern[0]?.length || 0;
    const perfectCenterRow = (rows - textPattern.length) / 2;
    const startRow = Math.floor(perfectCenterRow);
    
    // Initialize text to start at the bottom of the canvas
    const bottomOffset = Math.floor(rows / 2) - textPattern.length;
    textOffsetRef.current.y = bottomOffset;
    
    // Function to get text positions at any horizontal and vertical offset
    const getTextPositions = (scrollOffset: number, verticalOffset: number = 0) => {
      const positions = new Set<string>();
      const baseStartCol = Math.floor(scrollOffset);
      
      for (let row = 0; row < textPattern.length; row++) {
        for (let col = 0; col < textPattern[row].length; col++) {
          if (textPattern[row][col]) {
            const gridRow = startRow + row + verticalOffset;
            const gridCol = baseStartCol + col;
            if (gridRow >= 0 && gridRow < rows && gridCol >= -textWidth && gridCol < cols + textWidth) {
              positions.add(`${gridRow}-${gridCol}`);
            }
          }
        }
      }
      return positions;
    };

    // Create circles with reduced segments for better performance
    const geometry = new THREE.CircleGeometry(cellSize / 2, 16);
    const gridWidth = cols * (cellSize + gap) - gap;
    const gridHeight = rows * (cellSize + gap) - gap;
    const startX = -gridWidth / 2;
    const startY = gridHeight / 2;

    // Create all circles
    const circles: THREE.Mesh[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = startX + col * (cellSize + gap) + cellSize / 2;
        const y = startY - row * (cellSize + gap) - cellSize / 2;

        const material = new THREE.MeshBasicMaterial({
          color: 0xf0f0f0,
          transparent: true,
          opacity: 0.2,
        });

        const circle = new THREE.Mesh(geometry, material);
        circle.position.set(x, y, 0);
        circle.scale.set(0.3, 0.3, 1);
        
        // Store animation data for scrolling effect and stars
        circle.userData = {
          isTextPixel: false,
          baseOpacity: 0.2,
          row,
          col,
          // Star data
          isStar: false,
          starStartTime: 0,
          starDuration: 0,
          nextStarTime: Math.random() * 20 + 5, // Random time between 5-25 seconds for first star
        };
        
        circles.push(circle);
        scene.add(circle);
      }
    }

    // Pre-calculate constants for performance
    const waveRadius = 12; // Maximum wave effect radius in grid cells (increased)
    const waveWidth = 4; // Width of the wave effect in grid cells (tighter for more precision)
    const baseScale = 0.3;
    const waveAmplitude = 0.6; // Increased amplitude for more visible effect
    const mouseSmoothing = 0.4; // How quickly the smooth mouse position follows the actual mouse (more responsive)
    const centerX = cols / 2;
    const centerY = rows / 2;
    
    // Cache materials for faster access
    const materials = circles.map(circle => circle.material as THREE.MeshBasicMaterial);
    
    // Animation loop with scrolling text
    let time = 0;
    let frameCount = 0;
    const scrollSpeed = 1.0; // Pixels per second scrolling speed (1 pixel per second)
    
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      
      time += 0.016;
      frameCount++;
      
      // Calculate horizontal scroll offset that loops continuously
      // scrollSpeed is pixels per second, so multiply by time to get total pixels moved
      const scrollOffset = (time * scrollSpeed) % (cols + textWidth + 10);
      const currentTextPositions = getTextPositions(cols + 10 - scrollOffset, textOffsetRef.current.y);
      
      // Smooth mouse position interpolation for wave effects
      smoothMouseRef.current.x += (mousePositionRef.current.x - smoothMouseRef.current.x) * mouseSmoothing;
      smoothMouseRef.current.y += (mousePositionRef.current.y - smoothMouseRef.current.y) * mouseSmoothing;
      
      // Convert screen mouse position to grid coordinates with better accuracy
      const mouseGridX = (smoothMouseRef.current.x + gridWidth/2) / (cellSize + gap);
      const mouseGridY = (height/2 - smoothMouseRef.current.y + gridHeight/2) / (cellSize + gap);
      
      // Update all circles
      for (let i = 0; i < circles.length; i++) {
        const circle = circles[i];
        const material = materials[i];
        const userData = circle.userData;
        const { row, col } = userData;
        
        const isTextPixel = currentTextPositions.has(`${row}-${col}`);
        
        // Calculate distance from mouse for wave effects
        const distanceFromMouse = Math.sqrt(
          Math.pow(col - mouseGridX, 2) + Math.pow(row - mouseGridY, 2)
        );
        
        // Mouse wave effect
        let waveIntensity = 0;
        if (distanceFromMouse < waveRadius) {
          const normalizedDistance = distanceFromMouse / waveWidth;
          waveIntensity = Math.max(0, Math.cos(normalizedDistance * Math.PI) * 0.5 + 0.5);
        }
        
        // Star logic - only for non-text pixels
        let isStarActive = false;
        if (!isTextPixel) {
          // Check if it's time to start a new star
          if (!userData.isStar && time >= userData.nextStarTime) {
            userData.isStar = true;
            userData.starStartTime = time;
            userData.starDuration = Math.random() * 2 + 0.5; // 0.5-2.5 seconds duration
          }
          
          // Check if star is currently active
          if (userData.isStar) {
            const starElapsed = time - userData.starStartTime;
            if (starElapsed <= userData.starDuration) {
              isStarActive = true;
            } else {
              // Star finished, schedule next one
              userData.isStar = false;
              userData.nextStarTime = time + Math.random() * 30 + 10; // Next star in 10-40 seconds
            }
          }
        }
        
        if (isTextPixel) {
          // Text pixels: bright and prominent with enhanced wave effect
          circle.scale.set(0.8 + waveIntensity * 0.4, 0.8 + waveIntensity * 0.4, 1);
          
          // Enhanced color effect for text pixels under mouse
          if (waveIntensity > 0.3) {
            const brightness = Math.floor(waveIntensity * 80);
            material.color.setHex(brightness << 16 | brightness << 8 | brightness);
          } else {
            material.color.setHex(0x000000);
          }
          material.opacity = 1.0;
          
          // More visible rotation for text pixels
          circle.rotation.z = Math.sin(time + distanceFromMouse * 0.1) * waveIntensity * 0.08;
        } else if (isStarActive) {
          // Star pixels: small twinkling effect
          const starElapsed = time - userData.starStartTime;
          const starProgress = starElapsed / userData.starDuration;
          
          // Fade in and out with a gentle curve
          let starIntensity = Math.sin(starProgress * Math.PI);
          starIntensity = Math.pow(starIntensity, 0.7); // Soften the curve
          
          const starScale = 0.1 + starIntensity * 0.15 + waveIntensity * 0.1; // Stars also respond to mouse
          circle.scale.set(starScale, starScale, 1);
          material.color.setHex(0xffffff); // White stars
          material.opacity = starIntensity * 0.6 + waveIntensity * 0.3; // Enhanced mouse interaction
          
          // Gentle sparkle rotation
          circle.rotation.z = Math.sin(time * 3 + i * 0.1) * starIntensity * 0.1;
        } else {
          // Background pixels: more visible wave effect
          const backgroundScale = 0.25 + waveIntensity * 0.5; // Increased scale change
          circle.scale.set(backgroundScale, backgroundScale, 1);
          
          // Enhanced color effect for background pixels
          if (waveIntensity > 0.2) {
            const intensity = Math.floor(waveIntensity * 40);
            material.color.setHex(0xf0f0f0 + (intensity << 16) + (intensity << 8) + intensity);
          } else {
            material.color.setHex(0xf0f0f0);
          }
          material.opacity = 0.15 + waveIntensity * 0.6; // More visible opacity change
          
          // Enhanced background rotation
          if (waveIntensity > 0.2) {
            circle.rotation.z = Math.sin(time + distanceFromMouse * 0.2) * waveIntensity * 0.15;
          }
        }
      }
      
      renderer.render(scene, camera);
    };

    animate();

    // Mouse tracking for wave animation with better coordinate mapping
    const handleMouseMove = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      // Map mouse position relative to the center of the screen
      mousePositionRef.current = {
        x: event.clientX - rect.left - width/2,
        y: event.clientY - rect.top - height/2
      };
    };

    // Keyboard controls for moving text up/down
    const handleKeyDown = (event: KeyboardEvent) => {
      const maxOffset = Math.floor(rows / 2) - 4; // Prevent text from going off-screen
      
      switch (event.key) {
        case 'ArrowUp':
          event.preventDefault();
          textOffsetRef.current.y = Math.max(-maxOffset, textOffsetRef.current.y - 1);
          break;
        case 'ArrowDown':
          event.preventDefault();
          textOffsetRef.current.y = Math.min(maxOffset, textOffsetRef.current.y + 1);
          break;
      }
    };

    // Handle resize
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      renderer.setSize(width, height);
      
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
      
      circles.forEach(circle => {
        circle.geometry.dispose();
        (circle.material as THREE.Material).dispose();
      });
      
      geometry.dispose();
      renderer.dispose();
      
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
    };
  }, [cellSize, gap, padding, text]);

  return (
    <div 
      ref={mountRef}
      className="fixed inset-0"
      style={{ 
        width: '100vw', 
        height: '100vh',
        overflow: 'hidden'
      }}
    />
  );
}