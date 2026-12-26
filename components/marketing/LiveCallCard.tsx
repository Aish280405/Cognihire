import { Mic } from "lucide-react";
import { Orb } from "@/components/brand/Orb";
import { Waveform } from "@/components/brand/Waveform";
import { StickyNote } from "@/components/brand/StickyNote";

/** Hero illustration: a live interview call with floating chips and a feedback note. */
export function LiveCallCard() {
  return (
    <div className="relative mx-auto w-full max-w-[440px]">
      <div className="relative overflow-hidden rounded-[34px] bg-gradient-to-b from-[#26243C] to-[#16152A] p-6 text-[#F3EEE6] shadow-soft">
        <div className="pointer-events-none absolute top-16 left-1/2 size-72 -translate-x-1/2 rounded-full bg-coral/25 blur-[70px]" />
        <div className="pointer-events-none absolute -right-10 -bottom-10 size-48 rounded-full bg-[#6FA8E8]/20 blur-[60px]" />

        <div className="relative flex items-center justify-between">
          <p className="flex items-center gap-2 text-[13px] font-semibold">
            <span className="size-2 rounded-full bg-coral" /> Live · Software Engineer
          </p>
          <span className="rounded-full bg-white/8 px-3 py-1 font-mono text-[12.5px] text-peach">04:12</span>
        </div>

        <div className="relative -my-6 flex justify-center">
          <Orb size={112} state="speaking" level={0.3} />
        </div>

        <div className="relative flex justify-center">
          <Waveform />
        </div>

        <div className="relative mt-5 rounded-[20px] bg-white/7 px-5 py-4">
          <p className="text-[11px] font-bold tracking-wider text-[#FF8A6B]">INTERVIEWER</p>
          <p className="mt-1 text-[15px]">So why Postgres over MongoDB here?</p>
        </div>

        <div className="relative mt-5 flex items-center justify-end gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-white/8 text-[10px] font-bold text-sky">CC</span>
          <span className="inline-flex size-11 items-center justify-center rounded-full bg-paper text-ink">
            <Mic className="size-5" />
          </span>
          <span className="rounded-full bg-[#4A2424] px-4 py-2 text-[13px] font-semibold text-[#FF8A6B]">End</span>
        </div>
      </div>

      {/* floating chips */}
      <div className="animate-float absolute -top-5 -right-2 flex items-center gap-2 rounded-full bg-card px-4 py-2.5 text-[12.5px] font-semibold shadow-lift sm:-right-8">
        <span className="size-2 rounded-full bg-coral" /> Asked a follow-up
      </div>
      <div
        className="animate-float absolute top-[52%] -right-3 hidden items-center gap-2 rounded-full bg-sky px-4 py-2.5 text-[12.5px] font-semibold text-sky-deep shadow-lift sm:flex sm:-right-10"
        style={{ animationDelay: "1.5s" }}
      >
        <span className="size-2 rounded-full bg-sky-deep" /> Listening…
      </div>

      <div className="absolute -bottom-24 -left-2 w-48 sm:-bottom-10 sm:-left-14 sm:w-52">
        <StickyNote label="ANSWER 2" tilt={-6}>
          <p className="font-display text-[30px] leading-none font-semibold text-ink">8/10</p>
          <p className="mt-2">Clear and specific. Add one number.</p>
        </StickyNote>
      </div>
    </div>
  );
}
