"use client";

import React from "react";
import WebGLTextGrid from "./WebGLTextGrid";
import TextGrid from "./TextGrid";

type WebGLFallbackProps = {
  cellSize?: number;
  gap?: number;
  padding?: number;
  text?: string;
};

/**
 * WebGL fallback component that detects WebGL support
 * Falls back to DOM-based TextGrid if WebGL is not available
 */
export default function WebGLFallback(props: WebGLFallbackProps) {
  const [webglSupported, setWebglSupported] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    // Check for WebGL support
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    setWebglSupported(!!gl);
    
    // Clean up
    canvas.remove();
  }, []);

  // Show loading state while checking WebGL support
  if (webglSupported === null) {
    return (
      <div className="fixed inset-0 bg-white flex items-center justify-center">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  // Use WebGL version if supported, otherwise fallback to DOM version
  return webglSupported ? (
    <WebGLTextGrid {...props} />
  ) : (
    <TextGrid {...props} />
  );
}

