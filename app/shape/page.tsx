import PixelRing from "@/app/components/PixelRing";

export default function ShapePage() {
  // Preview page for the requested black-on-white pixel ring SVG
  return (
    <main className="min-h-screen grid place-items-center bg-white text-black p-6">
      <div className="flex flex-col items-center gap-6">
        <PixelRing size={512} radius={180} tileSize={22} tiles={36} gapStartDeg={55} gapSweepDeg={90} />
        <p className="text-sm text-black/70">/shape — black SVG on white background</p>
      </div>
    </main>
  );
}


