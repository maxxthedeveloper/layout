import PixelRing from "@/app/components/PixelRing";

export default function Home() {
  // Homepage shows the pixel ring SVG centered on a white background
  return (
    <main className="min-h-screen grid place-items-center bg-white text-black p-6">
      <PixelRing size={512} radius={180} tileSize={22} tiles={36} gapStartDeg={55} gapSweepDeg={90} />
    </main>
  );
}
