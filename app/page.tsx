import WebGLTextGrid from "@/app/components/WebGLTextGrid";

export default function Home() {
  // Homepage: WebGL-accelerated pixel-art text grid that spells "layout inc"
  // Rendered with shaders for maximum performance
  return (
    <main className="min-h-screen bg-white text-black overflow-hidden">
      <WebGLTextGrid 
        cellSize={24} 
        gap={2} 
        padding={16} 
        text="layout inc" 
      />
    </main>
  );
}
