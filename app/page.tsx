import PixelRing from "@/app/components/PixelRing";
import Rotating from "@/app/components/Rotating";
import BackgroundGrid from "@/app/components/BackgroundGrid";

export default function Home() {
  // Homepage: centered H1 with a rotating pixel ring around it
  return (
    <main className="relative min-h-screen grid place-items-center bg-white text-black p-6 overflow-hidden">
      {/* Kinetic pixel background grid */}
      <BackgroundGrid cellSize={56} gap={12} squareSize={8} baseDuration={16} />
      <div className="relative flex items-center justify-center" style={{ width: 560, height: 560 }}>
        {/* Rotating ring positioned behind the text */}
        <div className="absolute inset-0 -z-10 grid place-items-center">
          <Rotating duration={28}>
            <PixelRing
              size={512}
              radius={180}
              tileSize={22}
              tiles={36}
              gapStartDeg={55}
              gapSweepDeg={90}
              backgroundFill={null}
            />
          </Rotating>
        </div>
        {/* Brand heading */}
        <h1 className="text-6xl sm:text-8xl font-bold tracking-tight">layout inc</h1>
      </div>
    </main>
  );
}
