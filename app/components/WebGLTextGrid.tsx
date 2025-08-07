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
    const starGeometry = new THREE.CircleGeometry(3, 6); // Small stars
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
        
        // Store animation data for scrolling effect
        circle.userData = {
          isTextPixel: false,
          baseOpacity: 0.2,
          row,
          col,
        };
        
        circles.push(circle);
        scene.add(circle);
      }
    }

    // Create star system for cursor effects
    const stars: THREE.Mesh[] = [];
    const maxStars = 20;
    
    for (let i = 0; i < maxStars; i++) {
      const starMaterial = new THREE.MeshBasicMaterial({
        color: 0xffff00, // Yellow for better visibility
        transparent: true,
        opacity: 0,
      });

      const star = new THREE.Mesh(starGeometry, starMaterial);
      star.position.set(0, 0, 5); // Much further in front of grid
      star.scale.set(0, 0, 1);
      
      // Store star animation data
      star.userData = {
        isActive: false,
        life: 0,
        maxLife: 0,
        initialScale: 0,
        targetScale: 0,
        offsetX: 0,
        offsetY: 0,
      };
      
      stars.push(star);
      scene.add(star);
      console.log(`Created star ${i} with material:`, starMaterial);
    }

    // Pre-calculate constants for performance
    const waveRadius = 8; // Maximum wave effect radius in grid cells
    const waveWidth = 6; // Width of the wave effect in grid cells
    const baseScale = 0.3;
    const waveAmplitude = 0.4;
    const mouseSmoothing = 0.15; // How quickly the smooth mouse position follows the actual mouse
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
      
      // Convert screen mouse position to grid coordinates
      const mouseGridX = (smoothMouseRef.current.x - width/2 + gridWidth/2) / (cellSize + gap);
      const mouseGridY = (height/2 - smoothMouseRef.current.y + gridHeight/2) / (cellSize + gap);
      
      // Update all circles
      for (let i = 0; i < circles.length; i++) {
        const circle = circles[i];
        const material = materials[i];
        const { row, col } = circle.userData;
        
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
        
        if (isTextPixel) {
          // Text pixels: bright and prominent
          circle.scale.set(0.8 + waveIntensity * 0.2, 0.8 + waveIntensity * 0.2, 1);
          material.color.setHex(0x000000);
          material.opacity = 1.0;
          
          // Subtle rotation for text pixels
          circle.rotation.z = Math.sin(time + distanceFromMouse * 0.1) * waveIntensity * 0.03;
        } else {
          // Background pixels: dim and small
          const backgroundScale = 0.25 + waveIntensity * 0.3;
          circle.scale.set(backgroundScale, backgroundScale, 1);
          material.color.setHex(0xf0f0f0);
          material.opacity = 0.15 + waveIntensity * 0.4;
          
          // Background rotation
          if (waveIntensity > 0.3) {
            circle.rotation.z = Math.sin(time + distanceFromMouse * 0.2) * waveIntensity * 0.1;
          }
        }
      }

      // Update stars around cursor
      const mouseX = smoothMouseRef.current.x - width / 2;
      const mouseY = height / 2 - smoothMouseRef.current.y;
      
      // Randomly spawn new stars around cursor (more frequently for testing)
      if (Math.random() < 0.8 && frameCount % 4 === 0) {
        const inactiveStar = stars.find(star => !star.userData.isActive);
        if (inactiveStar) {
          // Random position around cursor
          const angle = Math.random() * Math.PI * 2;
          const distance = 30 + Math.random() * 80;
          const offsetX = Math.cos(angle) * distance;
          const offsetY = Math.sin(angle) * distance;
          
          inactiveStar.position.set(mouseX + offsetX, mouseY + offsetY, 1);
          inactiveStar.userData = {
            isActive: true,
            life: 0,
            maxLife: 1.5 + Math.random() * 1.5, // 1.5 to 3 seconds (longer)
            initialScale: 0.3 + Math.random() * 0.4,
            targetScale: 0.8 + Math.random() * 0.7,
            offsetX,
            offsetY,
          };
          
          console.log('Star spawned at:', mouseX + offsetX, mouseY + offsetY);
        }
      }
      
      // Update existing stars
      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        const starMaterial = star.material as THREE.MeshBasicMaterial;
        
        if (star.userData.isActive) {
          star.userData.life += 0.016;
          const lifeProgress = star.userData.life / star.userData.maxLife;
          
          if (lifeProgress >= 1) {
            // Star dies
            star.userData.isActive = false;
            star.scale.set(0, 0, 1);
            starMaterial.opacity = 0;
          } else {
            // Animate star lifecycle
            let scale, opacity;
            
            if (lifeProgress < 0.2) {
              // Fade in
              const fadeProgress = lifeProgress / 0.2;
              scale = star.userData.initialScale * fadeProgress;
              opacity = fadeProgress * 0.9;
            } else if (lifeProgress < 0.8) {
              // Stay visible
              scale = star.userData.initialScale + 
                     (star.userData.targetScale - star.userData.initialScale) * 
                     ((lifeProgress - 0.2) / 0.6);
              opacity = 0.9 + Math.sin(time * 4) * 0.1; // Twinkle effect
            } else {
              // Fade out
              const fadeProgress = (lifeProgress - 0.8) / 0.2;
              scale = star.userData.targetScale * (1 - fadeProgress);
              opacity = (1 - fadeProgress) * 0.9;
            }
            
            star.scale.set(scale, scale, 1);
            starMaterial.opacity = Math.max(0, opacity);
            
            console.log(`Star ${i}: life=${lifeProgress.toFixed(2)}, scale=${scale.toFixed(2)}, opacity=${opacity.toFixed(2)}`);
            
            // Update position to follow cursor with slight lag
            const targetX = mouseX + star.userData.offsetX;
            const targetY = mouseY + star.userData.offsetY;
            star.position.x += (targetX - star.position.x) * 0.1;
            star.position.y += (targetY - star.position.y) * 0.1;
            
            // Add subtle rotation
            star.rotation.z = time * 0.5 + i * 0.3;
          }
        }
      }
      
      renderer.render(scene, camera);
    };

    animate();

    // Mouse tracking for wave animation
    const handleMouseMove = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mousePositionRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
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
      
      stars.forEach(star => {
        star.geometry.dispose();
        (star.material as THREE.Material).dispose();
      });
      
      geometry.dispose();
      starGeometry.dispose();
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