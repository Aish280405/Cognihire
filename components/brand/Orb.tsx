import { cn } from "@/lib/utils";

type OrbState = "idle" | "listening" | "thinking" | "speaking";

/**
 * The interviewer's "face": a glowing coral orb with a halo.
 * `level` (0-1) scales the orb with live audio volume while speaking.
 */
export function Orb({
  size = 160,
  state = "idle",
  level = 0,
  halo = "coral",
  className,
}: {
  size?: number;
  state?: OrbState;
  level?: number;
  halo?: "coral" | "sky";
  className?: string;
}) {
  const speakingScale = state === "speaking" ? 1 + Math.min(level, 1) * 0.12 : 1;
  const haloColor = halo === "sky" ? "rgba(140,190,240,0.55)" : "rgba(255,90,54,0.42)";

  return (
    <div
      className={cn("relative flex items-center justify-center", className)}
      style={{ width: size * 2, height: size * 2 }}
      aria-hidden="true"
    >
      {/* halo */}
      <div
        className="absolute inset-0 rounded-full"
        style={{ background: `radial-gradient(circle, ${haloColor} 0%, transparent 65%)` }}
      />
      {/* expanding rings while listening/speaking */}
      {(state === "listening" || state === "speaking") && (
        <>
          <div
            className="animate-ring absolute rounded-full border border-peach/50"
            style={{ width: size * 1.25, height: size * 1.25 }}
          />
          <div
            className="animate-ring absolute rounded-full border border-peach/40"
            style={{ width: size * 1.25, height: size * 1.25, animationDelay: "1.3s" }}
          />
        </>
      )}
      <div
        className="absolute rounded-full border border-dashed border-peach/40"
        style={{ width: size * 1.55, height: size * 1.55 }}
      />
      {/* orb */}
      <div
        className={cn("relative rounded-full", state !== "speaking" && "animate-breathe")}
        style={{
          width: size,
          height: size,
          transform: `scale(${speakingScale})`,
          transition: "transform 90ms linear",
          background: "radial-gradient(circle at 36% 30%, #FFD9C9 0%, #FF6A45 45%, #B3301A 100%)",
          boxShadow: "0 20px 60px -10px rgba(255,90,54,0.55), inset 0 -10px 30px rgba(120,20,0,0.25)",
          opacity: state === "thinking" ? 0.85 : 1,
        }}
      >
        <div
          className="absolute rounded-full bg-white/40 blur-[2px]"
          style={{ width: size * 0.34, height: size * 0.2, left: size * 0.2, top: size * 0.17 }}
        />
      </div>
    </div>
  );
}
