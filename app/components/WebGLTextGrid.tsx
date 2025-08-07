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
  
  // Responsive breakpoints and grid parameters
  const getResponsiveParams = (width: number, height: number) => {
    // Mobile breakpoint (< 768px)
    if (width < 768) {
      return {
        cellSize: Math.max(16, Math.min(20, width * 0.025)), // 16-20px based on screen width
        gap: 1,
        padding: Math.max(12, width * 0.02), // Dynamic padding
        minCells: 12 // Minimum visible cells
      };
    }
    // Tablet breakpoint (768px - 1024px)
    else if (width < 1024) {
      return {
        cellSize: Math.max(20, Math.min(28, width * 0.028)),
        gap: 2,
        padding: Math.max(16, width * 0.025),
        minCells: 16
      };
    }
    // Desktop breakpoint (1024px - 1440px)
    else if (width < 1440) {
      return {
        cellSize: Math.max(24, Math.min(32, width * 0.022)),
        gap: 2,
        padding: Math.max(20, width * 0.02),
        minCells: 20
      };
    }
    // Large desktop (>= 1440px)
    else {
      return {
        cellSize: Math.max(28, Math.min(40, width * 0.025)),
        gap: 3,
        padding: Math.max(24, width * 0.018),
        minCells: 24
      };
    }
  };
  const mountRef = React.useRef<HTMLDivElement>(null);
  const frameRef = React.useRef<number>(0);
  const mousePositionRef = React.useRef({ x: 0, y: 0 });
  const smoothMouseRef = React.useRef({ x: 0, y: 0 });
  const textOffsetRef = React.useRef({ y: 0 }); // Vertical offset for text position
  const currentParamsRef = React.useRef<any>(null); // Store current responsive params
  
  // Store active click pulses
  const clickPulsesRef = React.useRef<Array<{
    x: number, // grid coordinates
    y: number,
    startTime: number
  }>>([]);

  React.useEffect(() => {
    if (!mountRef.current) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    
    // Get responsive parameters based on screen size
    const responsiveParams = getResponsiveParams(width, height);
    const { cellSize: responsiveCellSize, gap: responsiveGap, padding: responsivePadding } = responsiveParams;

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

    // Calculate grid dimensions using responsive parameters
    // Force odd counts so there is an exact visual center for perfect centering
    const rawCols = Math.floor((width - responsivePadding * 2 + responsiveGap) / (responsiveCellSize + responsiveGap));
    const rawRows = Math.floor((height - responsivePadding * 2 + responsiveGap) / (responsiveCellSize + responsiveGap));
    const cols = rawCols % 2 === 0 ? rawCols - 1 : rawCols;
    const rows = rawRows % 2 === 0 ? rawRows - 1 : rawRows;

    // Create smaller, more compact letter patterns (5 rows instead of 7)
    const patterns: { [key: string]: number[][] } = {
      'l': [[1,0],[1,0],[1,0],[1,0],[1,1]],
      'a': [[0,1,0],[1,0,1],[1,1,1],[1,0,1],[1,0,1]],
      'y': [[1,0,1],[1,0,1],[0,1,0],[0,1,0],[0,1,0]],
      'o': [[1,1,1],[1,0,1],[1,0,1],[1,0,1],[1,1,1]],
      'u': [[1,0,1],[1,0,1],[1,0,1],[1,0,1],[1,1,1]],
      't': [[1,1,1],[0,1,0],[0,1,0],[0,1,0],[0,1,0]],
      'i': [[1],[1],[1],[1],[1]],
      'n': [[1,1,0],[1,0,1],[1,0,1],[1,0,1],[1,0,1]],
      'c': [[1,1,1],[1,0,0],[1,0,0],[1,0,0],[1,1,1]],
      ' ': [[0],[0],[0],[0],[0]],
    };

    // Generate text pattern
    const letters = text.split('');
    const letterPatterns = letters.map(letter => patterns[letter.toLowerCase()] || patterns[' ']);
    
    const textPattern: boolean[][] = [];
    for (let row = 0; row < 5; row++) {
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
    
    // Set base row to center the text vertically when no offset is applied
    const perfectCenterRow = (rows - textPattern.length) / 2;
    const startRow = Math.floor(perfectCenterRow);
    
    // Initialize text position so it is perfectly centered horizontally and placed near the bottom
    // Adjust bottom margin relative to the small 5-row font so it never spawns off-canvas
    const bottomMargin = Math.max(2, Math.floor(rows * 0.06));
    const targetBottomRow = Math.max(0, rows - textPattern.length - bottomMargin);
    const centerBottomOffset = targetBottomRow - startRow;
    textOffsetRef.current.y = centerBottomOffset;
    
    // Function to get text positions with wrapping support
    const getTextPositions = (scrollOffset: number, verticalOffset: number = 0) => {
      const positions = new Set<string>();
      const baseStartCol = Math.floor(scrollOffset);
      
      // Calculate wrapped text positions - draw multiple copies to handle wrapping
      for (let wrapX = -1; wrapX <= 1; wrapX++) {
        for (let wrapY = -1; wrapY <= 1; wrapY++) {
          const colOffset = wrapX * cols;
          const rowOffset = wrapY * rows;
          
          for (let row = 0; row < textPattern.length; row++) {
            for (let col = 0; col < textPattern[row].length; col++) {
              if (textPattern[row][col]) {
                const gridRow = startRow + row + verticalOffset + rowOffset;
                const gridCol = baseStartCol + col + colOffset;
                
                // Map to visible grid using modulo wrapping
                const wrappedRow = ((gridRow % rows) + rows) % rows;
                const wrappedCol = ((gridCol % cols) + cols) % cols;
                
                positions.add(`${wrappedRow}-${wrappedCol}`);
              }
            }
          }
        }
      }
      return positions;
    };

    // Function to get a filled center diamond using more cells
    const getCenterDiamondPositions = () => {
      const positions = new Set<string>();
      const centerRow = Math.floor(rows / 2);
      const centerCol = Math.floor(cols / 2);
      
      // Diamond radius controls size (in grid cells). Keep odd-friendly.
      const radius = Math.max(2, Math.floor(Math.min(rows, cols) * 0.06));
      for (let dy = -radius; dy <= radius; dy++) {
        const span = radius - Math.abs(dy);
        for (let dx = -span; dx <= span; dx++) {
          const r = centerRow + dy;
          const c = centerCol + dx;
          if (r >= 0 && r < rows && c >= 0 && c < cols) {
            positions.add(`${r}-${c}`);
          }
        }
      }
      return positions;
    };

    // Create squares (using PlaneGeometry for better performance)
    const geometry = new THREE.PlaneGeometry(responsiveCellSize * 0.8, responsiveCellSize * 0.8);
    const gridWidth = cols * (responsiveCellSize + responsiveGap) - responsiveGap;
    const gridHeight = rows * (responsiveCellSize + responsiveGap) - responsiveGap;
    const startX = -gridWidth / 2;
    const startY = gridHeight / 2;

    // Custom shader material for rounded squares
    const vertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
    
    const fragmentShader = `
      uniform vec3 color;
      uniform float opacity;
      uniform float roundness;
      uniform vec2 mousePos;
      uniform float hoverIntensity;
      varying vec2 vUv;
      
      void main() {
        vec2 uv = vUv - 0.5;
        
        // Interpolate between square and circle based on roundness
        float squareDist = max(abs(uv.x), abs(uv.y));
        float circleDist = length(uv);
        float dist = mix(squareDist, circleDist, roundness);
        
        // Calculate connection effect based on hover intensity
        float connectionStrength = hoverIntensity * 0.8;
        float connectionDist = length(uv - mousePos);
        float connectionAlpha = smoothstep(0.8, 0.2, connectionDist) * connectionStrength;
        
        // Blend base shape with connection effect
        float baseAlpha = 1.0 - smoothstep(0.48, 0.5, dist);
        float finalAlpha = max(baseAlpha, connectionAlpha);
        
        gl_FragColor = vec4(color, finalAlpha * opacity);
      }
    `;

    // Create all squares
    const squares: THREE.Mesh[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = startX + col * (responsiveCellSize + responsiveGap) + responsiveCellSize / 2;
        const y = startY - row * (responsiveCellSize + responsiveGap) - responsiveCellSize / 2;

        const material = new THREE.ShaderMaterial({
          uniforms: {
            color: { value: new THREE.Color(0xf0f0f0) },
            opacity: { value: 0.2 },
            roundness: { value: 0.0 }, // 0 = square, higher values = more rounded
            mousePos: { value: new THREE.Vector2(0, 0) },
            hoverIntensity: { value: 0.0 }
          },
          vertexShader,
          fragmentShader,
          transparent: true,
        });

        const square = new THREE.Mesh(geometry, material);
        square.position.set(x, y, 0);
        square.scale.set(0.3, 0.3, 1);
        
        // Store animation data for scrolling effect and stars
        square.userData = {
          isTextPixel: false,
          baseOpacity: 0.2,
          row,
          col,

          // Hover data
          hoverIntensity: 0,
          targetHover: 0,
          baseScale: 0.3, // Store the base scale for this square
        };
        
        squares.push(square);
        scene.add(square);
      }
    }

    // Pre-calculate constants for performance
    const waveRadius = 8; // Maximum wave effect radius in grid cells
    const waveWidth = 6; // Width of the wave effect in grid cells
    const baseScale = 0.3;
    const waveAmplitude = 0.5; // Slightly more visible effect
    const mouseSmoothing = 1.0; // Direct cursor following (no smoothing for precise tracking)
    const centerX = cols / 2;
    const centerY = rows / 2;
    
    // Cache materials for faster access
    const materials = squares.map(square => square.material as THREE.ShaderMaterial);
    
    // Animation loop with scrolling text
    let time = 0;
    let frameCount = 0;
    const scrollSpeed = 1.0; // Pixels per second scrolling speed (1 pixel per second)
    
    // Pulse wave system - emanates from center diamond, slow and more visible
    const pulseInterval = 8.0; // seconds between pulses (much slower)
    const pulseSpeed = 1.0; // grid cells per second wave propagation (matches text scroll pace)
    const pulseMaxRadius = 15; // maximum wave radius in grid cells
    const pulseAmplitude = 0.45; // intensity of the pulse effect (more visible)
    
    // Click pulse system - emanates from mouse click positions
    const clickPulseSpeed = 8.0; // faster propagation for click pulses
    const clickPulseMaxRadius = 12; // maximum radius for click pulses
    const clickPulseAmplitude = 0.35; // slightly stronger than center pulse
    const clickPulseDuration = 2.0; // how long each click pulse lasts

    
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      
      time += 0.016;
      frameCount++;
      
      // Keep text centered horizontally on load (no initial off-screen spawn)
      // Start the scroll from the center of the grid
      const centerStartCol = Math.floor((cols - textWidth) / 2);
      const scrollOffset = (time * scrollSpeed);
      const currentTextPositions = getTextPositions(centerStartCol - scrollOffset, textOffsetRef.current.y);
      const centerDiamondPositions = getCenterDiamondPositions();
      
      // Calculate pulse wave state - emanates from center diamond periodically
      const pulsePhase = (time % pulseInterval) / pulseInterval; // 0 to 1 over interval
      const isPulsing = pulsePhase < 0.8; // Pulse for 80% of interval, rest for 20%
      const pulseTime = isPulsing ? pulsePhase / 0.8 : 0; // Normalized pulse time (0-1)
      const currentPulseRadius = pulseTime * pulseMaxRadius * pulseSpeed;
      
      // Update and clean up click pulses
      const currentClickPulses = clickPulsesRef.current.filter(pulse => {
        const pulseAge = time - pulse.startTime;
        return pulseAge < clickPulseDuration; // Remove expired pulses
      });
      clickPulsesRef.current = currentClickPulses;
      
      // Smooth mouse position interpolation for wave effects
      smoothMouseRef.current.x += (mousePositionRef.current.x - smoothMouseRef.current.x) * mouseSmoothing;
      smoothMouseRef.current.y += (mousePositionRef.current.y - smoothMouseRef.current.y) * mouseSmoothing;
      
      // Convert screen mouse position to grid coordinates
      const mouseGridX = (smoothMouseRef.current.x - width/2 + gridWidth/2) / (responsiveCellSize + responsiveGap);
      const mouseGridY = (smoothMouseRef.current.y - height/2 + gridHeight/2) / (responsiveCellSize + responsiveGap);
      
      // Update all squares
      for (let i = 0; i < squares.length; i++) {
        const square = squares[i];
        const material = materials[i];
        const userData = square.userData;
        const { row, col } = userData;
        
        const isTextPixel = currentTextPositions.has(`${row}-${col}`);
        const isDiamondPixel = centerDiamondPositions.has(`${row}-${col}`);
        
        // Calculate distance from mouse for wave effects
        const distanceFromMouse = Math.sqrt(
          Math.pow(col - mouseGridX, 2) + Math.pow(row - mouseGridY, 2)
        );
        
        // Calculate distance from center for pulse wave effect
        const distanceFromCenter = Math.sqrt(
          Math.pow(col - centerX, 2) + Math.pow(row - centerY, 2)
        );
        
        // Calculate pulse wave intensity
        let pulseIntensity = 0;
        if (isPulsing && currentPulseRadius > 0) {
          const waveFront = currentPulseRadius;
          const waveWidth = 2.5; // Width of the wave front in grid cells
          const distanceFromWave = Math.abs(distanceFromCenter - waveFront);
          
          if (distanceFromWave < waveWidth) {
            // Smooth wave intensity using cosine for organic feel
            const normalizedDistance = distanceFromWave / waveWidth;
            pulseIntensity = (Math.cos(normalizedDistance * Math.PI) + 1) * 0.5 * pulseAmplitude;
            
            // Fade out intensity as wave progresses for subtlety
            const progressFade = Math.max(0, 1 - pulseTime * 0.7);
            pulseIntensity *= progressFade;
          }
        }
        
        // Calculate click pulse wave intensity
        let clickPulseIntensity = 0;
        for (const clickPulse of currentClickPulses) {
          const pulseAge = time - clickPulse.startTime;
          const clickPulseProgress = pulseAge / clickPulseDuration;
          const clickWaveRadius = pulseAge * clickPulseSpeed;
          
          if (clickWaveRadius > 0 && clickWaveRadius < clickPulseMaxRadius) {
            const distanceFromClick = Math.sqrt(
              Math.pow(col - clickPulse.x, 2) + Math.pow(row - clickPulse.y, 2)
            );
            
            const clickWaveWidth = 2.0; // Width of click wave front
            const distanceFromClickWave = Math.abs(distanceFromClick - clickWaveRadius);
            
            if (distanceFromClickWave < clickWaveWidth) {
              const normalizedDistance = distanceFromClickWave / clickWaveWidth;
              const intensity = (Math.cos(normalizedDistance * Math.PI) + 1) * 0.5 * clickPulseAmplitude;
              
              // Fade out over time for natural decay
              const timeFade = Math.max(0, 1 - clickPulseProgress * 0.8);
              clickPulseIntensity += intensity * timeFade;
            }
          }
        }
        
        // Mouse wave effect and hover detection
        let waveIntensity = 0;
        let isHovering = false;
        if (distanceFromMouse < waveRadius) {
          const normalizedDistance = distanceFromMouse / waveWidth;
          waveIntensity = Math.max(0, Math.cos(normalizedDistance * Math.PI) * 0.5 + 0.5);
          
          // Consider hovering if very close to mouse
          if (distanceFromMouse < 1.5) {
            isHovering = true;
          }
        }
        
        // Update hover target and smooth interpolation
        userData.targetHover = isHovering ? 1.0 : 0.0;
        userData.hoverIntensity += (userData.targetHover - userData.hoverIntensity) * 0.15;
        
        // Update shader uniforms for connection effect
        const relativeMouseX = (mouseGridX - col) / waveRadius;
        const relativeMouseY = (mouseGridY - row) / waveRadius;
        material.uniforms.mousePos.value.set(relativeMouseX, relativeMouseY);
        material.uniforms.hoverIntensity.value = waveIntensity;

        
        // Calculate roundness and scale based on hover intensity
        const roundness = userData.hoverIntensity; // 0 = square, 1 = full circle
        const hoverScale = 1.0 + userData.hoverIntensity * 0.5; // Grow by 50% on hover
        
        if (isTextPixel) {
          // Text pixels: bright and prominent with more visible wave effect and click pulses
          const textScale = (0.8 + waveIntensity * 0.25 + pulseIntensity * 0.3 + clickPulseIntensity * 0.2) * hoverScale;
          square.scale.set(textScale, textScale, 1);
          
          // Color shift during pulse - slightly lighter black to show the wave
          const pulseColorIntensity = pulseIntensity + clickPulseIntensity;
          const grayLevel = Math.floor(pulseColorIntensity * 80); // 0 to 80 gray level
          const colorHex = (grayLevel << 16) | (grayLevel << 8) | grayLevel; // RGB gray
          material.uniforms.color.value.setHex(pulseColorIntensity > 0 ? colorHex : 0x000000);
          
          material.uniforms.opacity.value = Math.min(1.0, 1.0 + pulseIntensity * 0.18 + clickPulseIntensity * 0.12);
          material.uniforms.roundness.value = roundness;
          
          // No rotation on hover - only apply rotation when not hovering
          if (userData.hoverIntensity < 0.1) {
            square.rotation.z = Math.sin(time + distanceFromMouse * 0.1) * waveIntensity * 0.03;
          } else {
            square.rotation.z = 0; // Reset rotation when hovering
          }
        } else if (isDiamondPixel) {
          // Center diamond pixels: black squares that stay put with more visible pulse emanation and click effects
          const diamondScale = (0.8 + waveIntensity * 0.15 + pulseIntensity * 0.35 + clickPulseIntensity * 0.25) * hoverScale;
          square.scale.set(diamondScale, diamondScale, 1);
          
          // Color shift during pulse - slightly lighter black to show the wave
          const pulseColorIntensity = pulseIntensity + clickPulseIntensity;
          const grayLevel = Math.floor(pulseColorIntensity * 100); // 0 to 100 gray level for diamond
          const colorHex = (grayLevel << 16) | (grayLevel << 8) | grayLevel; // RGB gray
          material.uniforms.color.value.setHex(pulseColorIntensity > 0 ? colorHex : 0x000000);
          
          material.uniforms.opacity.value = Math.min(1.0, 1.0 + pulseIntensity * 0.25 + clickPulseIntensity * 0.15);
          material.uniforms.roundness.value = roundness;
          
          // No rotation on hover - only apply rotation when not hovering
          if (userData.hoverIntensity < 0.1) {
            square.rotation.z = Math.sin(time + distanceFromMouse * 0.1) * waveIntensity * 0.02;
          } else {
            square.rotation.z = 0; // Reset rotation when hovering
          }
        } else {
          // Background pixels: dim and small with more visible wave effect, pulse, and click effects
          const backgroundScale = (0.25 + waveIntensity * 0.35 + pulseIntensity * 0.22 + clickPulseIntensity * 0.18) * hoverScale;
          square.scale.set(backgroundScale, backgroundScale, 1);
          
          // Color shift during pulse - darker gray to show the wave more prominently
          const pulseColorIntensity = pulseIntensity + clickPulseIntensity;
          if (pulseColorIntensity > 0) {
            // Make background squares darker during pulse for better contrast
            const darkerLevel = Math.max(0x80, 0xf0 - Math.floor(pulseColorIntensity * 120)); // Darken by up to 120
            const colorHex = (darkerLevel << 16) | (darkerLevel << 8) | darkerLevel;
            material.uniforms.color.value.setHex(colorHex);
          } else {
            material.uniforms.color.value.setHex(0xf0f0f0);
          }
          
          material.uniforms.opacity.value = Math.min(0.8, 0.15 + waveIntensity * 0.45 + pulseIntensity * 0.35 + clickPulseIntensity * 0.25);
          material.uniforms.roundness.value = roundness;
          
          // No rotation on hover - only apply background rotation when not hovering
          if (userData.hoverIntensity < 0.1 && waveIntensity > 0.3) {
            square.rotation.z = Math.sin(time + distanceFromMouse * 0.2) * waveIntensity * 0.1;
          } else {
            square.rotation.z = 0; // Reset rotation when hovering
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

    // Mouse click handler for click pulse waves
    const handleMouseClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const clickX = event.clientX - rect.left;
      const clickY = event.clientY - rect.top;
      
      // Convert screen coordinates to grid coordinates
      const clickGridX = (clickX - width/2 + gridWidth/2) / (responsiveCellSize + responsiveGap);
      const clickGridY = (clickY - height/2 + gridHeight/2) / (responsiveCellSize + responsiveGap);
      
      // Add new click pulse
      clickPulsesRef.current.push({
        x: clickGridX,
        y: clickGridY,
        startTime: time
      });
    };

    // Keyboard controls for moving text up/down with wrapping
    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case 'ArrowUp':
          event.preventDefault();
          // Move up by 1 row with wrapping
          textOffsetRef.current.y = (textOffsetRef.current.y - 1 + rows) % rows;
          break;
        case 'ArrowDown':
          event.preventDefault();
          // Move down by 1 row with wrapping
          textOffsetRef.current.y = (textOffsetRef.current.y + 1) % rows;
          break;
      }
    };

    // Store current responsive params to detect changes
    currentParamsRef.current = responsiveParams;
    
    // Handle resize with grid recalculation if responsive params change
    const handleResize = () => {
      const newWidth = window.innerWidth;
      const newHeight = window.innerHeight;
      const newParams = getResponsiveParams(newWidth, newHeight);
      
      // Update renderer and camera
      renderer.setSize(newWidth, newHeight);
      camera.left = -newWidth / 2;
      camera.right = newWidth / 2;
      camera.top = newHeight / 2;
      camera.bottom = -newHeight / 2;
      camera.updateProjectionMatrix();
      
      // If responsive parameters changed significantly, trigger a reload
      // This ensures proper grid recalculation for optimal responsiveness
      const paramChanged = currentParamsRef.current && (
        Math.abs(newParams.cellSize - currentParamsRef.current.cellSize) > 2 ||
        newParams.gap !== currentParamsRef.current.gap ||
        Math.abs(newParams.padding - currentParamsRef.current.padding) > 4
      );
      
      if (paramChanged) {
        // Debounce the reload to avoid excessive recalculation
        setTimeout(() => {
          window.location.reload();
        }, 150);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('click', handleMouseClick);
    window.addEventListener('keydown', handleKeyDown);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('click', handleMouseClick);
      window.removeEventListener('keydown', handleKeyDown);
      
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
      
      squares.forEach(square => {
        square.geometry.dispose();
        (square.material as THREE.Material).dispose();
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