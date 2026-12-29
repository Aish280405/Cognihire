"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useConvexAuth, useQuery } from "convex/react";
import { Clock, Flame, Mic, Plus, Star } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/brand/ScoreRing";
import { Glow } from "@/components/brand/Glow";
import CreateDialog from "../_components/CreateDialog";
import Empty from "./Empty";
import PrepTips from "./PrepTips";
import { dashboardStats, formatDate, formatDuration, interviewScore, type Interview } from "@/lib/interview-stats";
import { canRejoin, roundLabel } from "@/lib/round";
import { cn } from "@/lib/utils";

function greeting(h: number) {
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length === 0) {
    return <p className="text-[13px] text-sky-ink/70">Finish an interview to start your trend line.</p>;
  }
  const w = 300;
  const h = 64;
  const pad = 6;
  const min = Math.min(...values, 4);
  const max = Math.max(...values, 9);
  const pts = values.map((v, i) => {
    const x = values.length === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (values.length - 1);
    const y = h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0]} ${h} L${pts[0][0]} ${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-full" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--sky-deep)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--sky-deep)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {pts.length > 1 && <path d={area} fill="url(#spark)" />}
      {pts.length > 1 && (
        <path d={line} fill="none" stroke="var(--sky-deep)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      )}
      {pts.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i === pts.length - 1 ? 5 : 3.5}
          fill={i === pts.length - 1 ? "var(--coral)" : "var(--card)"}
          stroke={i === pts.length - 1 ? "var(--card)" : "var(--sky-deep)"}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

function StatCard({ icon: Icon, tint, label, value, suffix }: { icon: typeof Mic; tint: string; label: string; value: string; suffix?: string }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl border border-line bg-card p-5">
      <span className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-full", tint)}>
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-[13px] text-muted-foreground">{label}</p>
        <p className="font-display text-[28px] leading-tight">
          {value}
          {suffix && <span className="ml-1 text-base text-subtle">{suffix}</span>}
        </p>
      </div>
    </div>
  );
}

function InterviewCard({ interview }: { interview: Interview }) {
  const score = interviewScore(interview);
  const done = interview.status === "completed";
  const inProgress = interview.status === "in-progress";
  const meta = done
    ? [formatDate(interview.completedAt ?? interview.createdAt), formatDuration(interview.durationSec)].filter(Boolean).join(" · ")
    : formatDate(interview.createdAt);

  const chip = done
    ? interview.mode === "voice"
      ? { label: "Voice", cls: "bg-coral-soft text-coral-ink", dot: true }
      : { label: "Text", cls: "bg-sky-soft text-sky-ink", dot: false }
    : inProgress
      ? { label: "In progress", cls: "bg-sky-soft text-sky-ink", dot: true }
      : { label: "Not started", cls: "bg-butter text-[#8A6D1F]", dot: false };

  return (
    <Link
      href={`/interview/${interview._id}`}
      className="group flex flex-col rounded-[28px] border border-line bg-card p-6 shadow-lift transition hover:-translate-y-1"
    >
      <div className="flex items-center justify-between">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold", chip.cls)}>
          {chip.dot && <span className="size-1.5 rounded-full bg-current" />}
          {chip.label}
        </span>
        <span className="text-[12px] text-subtle">{meta}</span>
      </div>
      <h3 className="font-display mt-6 truncate text-[23px]">{interview.jobTitle || "Mock interview"}</h3>
      <p className="mt-1 truncate text-[13px] text-muted-foreground">
        {roundLabel(interview.round) ?? `${interview.questions.length} questions`} ·{" "}
        {done ? "completed" : inProgress ? (canRejoin(interview) ? "rejoin available" : "session in progress") : "ready to start"}
      </p>
      <div className="mt-6 flex items-center justify-between">
        {done ? (
          <div className="flex items-center gap-3">
            <ScoreRing
              score={score}
              size={40}
              stroke={5}
              color={interview.mode === "voice" ? "var(--coral)" : "var(--sky-deep)"}
              valueClassName="hidden"
            />
            <p className="font-display text-xl font-semibold">
              {score?.toFixed(1) ?? "–"}
              <span className="ml-1 text-[12px] font-normal text-subtle">/10</span>
            </p>
          </div>
        ) : (
          <span className="rounded-full bg-primary px-4 py-2 text-[13px] font-semibold text-primary-foreground">
            {inProgress ? (canRejoin(interview) ? "Rejoin →" : "Continue →") : "Start →"}
          </span>
        )}
        {done && <span className="text-[13px] font-semibold text-coral group-hover:underline">View report →</span>}
        {!done && <span className="text-[12.5px] text-subtle">Voice or text</span>}
      </div>
    </Link>
  );
}

const FILTERS = ["All", "Voice", "Text"] as const;

export default function Dashboard() {
  const { user } = useUser();
  const { isAuthenticated } = useConvexAuth();
  const interviews = useQuery(api.interviews.getUserInterviews, isAuthenticated ? {} : "skip");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  // Local date/time only after mount, so server and client render the same HTML.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  const stats = useMemo(() => (interviews ? dashboardStats(interviews) : null), [interviews]);
  const shown = useMemo(
    () =>
      (interviews ?? []).filter((i) =>
        filter === "All" ? true : filter === "Voice" ? i.mode === "voice" : i.mode === "text"
      ),
    [interviews, filter]
  );

  return (
    <div className="relative">
      <Glow color="sky" className="-top-20 right-0 size-80" />
      <Glow color="butter" className="-top-10 right-64 size-56" />

      {/* GREETING */}
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="h-4 font-mono text-[11px] tracking-[0.18em] text-subtle uppercase">
            {now &&
              `${now.toLocaleDateString(undefined, { weekday: "long" })} · ${now.toLocaleDateString(undefined, { day: "numeric", month: "long" })}`}
          </p>
          <h1 className="font-display mt-2 text-[40px] leading-tight sm:text-[46px]">
            {now ? greeting(now.getHours()) : "Welcome back"}
            {user?.firstName && (
              <>
                , <em className="text-coral">{user.firstName}.</em>
              </>
            )}
          </h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            {stats && stats.thisWeek > 0
              ? `You’ve practiced ${stats.thisWeek} ${stats.thisWeek === 1 ? "time" : "times"} this week. Nice momentum.`
              : "Ready for a practice round? Pick 15, 30 or 60 minutes."}
          </p>
        </div>
        <CreateDialog
          trigger={
            <Button size="lg" className="self-start sm:self-auto">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-coral text-white">
                <Plus className="size-4" />
              </span>
              New interview
            </Button>
          }
        />
      </div>

      {/* HERO CARDS */}
      <div className="relative mt-10 grid gap-5 lg:grid-cols-[1.75fr_1fr]">
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-coral to-[#FF946F] p-7 text-white shadow-soft sm:p-9">
          <div className="pointer-events-none absolute -top-10 right-10 size-64 rounded-full bg-butter/50 blur-[60px]" />
          <div className="pointer-events-none absolute top-1/2 right-8 hidden -translate-y-1/2 sm:block">
            <div className="flex size-56 items-center justify-center rounded-full bg-white/10">
              <div className="flex size-40 items-center justify-center rounded-full bg-white/15">
                <div className="animate-breathe size-28 rounded-full bg-[radial-gradient(circle_at_36%_30%,#FFFFFF,#FFE0D4_55%,#FFB59E)] shadow-[0_20px_50px_-10px_rgba(120,20,0,0.35)]" />
              </div>
            </div>
          </div>
          <div className="relative max-w-sm">
            <p className="font-mono text-[11px] tracking-[0.18em] text-white/80">READY WHEN YOU ARE</p>
            <h2 className="font-display mt-3 text-[32px] leading-tight">Try a voice interview</h2>
            <p className="mt-2 text-[15px] text-white/90">A 15, 30 or 60-minute round, with questions built from your resume.</p>
            <CreateDialog
              preferredMode="voice"
              trigger={<Button size="lg" className="mt-6 bg-paper text-ink hover:bg-paper/90">Start voice interview →</Button>}
            />
          </div>
        </div>

        <div className="rounded-[32px] border border-sky bg-sky-soft p-7 dark:border-line">
          <div className="flex items-center justify-between">
            <p className="text-[14px] text-sky-ink/80">Your average score</p>
            <p className="font-mono text-[10px] tracking-[0.15em] text-sky-ink/60">LAST 6</p>
          </div>
          <div className="mt-3 flex items-end gap-3">
            <p className="font-display text-[54px] leading-none">
              {stats?.average?.toFixed(1) ?? "–"}
              <span className="ml-1 text-lg text-sky-ink/60">/10</span>
            </p>
            {stats?.trend != null && stats.trend !== 0 && (
              <span className="mb-2 rounded-full bg-card px-3 py-1 text-[12px] font-semibold text-sky-ink">
                {stats.trend > 0 ? "↑" : "↓"} {Math.abs(stats.trend).toFixed(1)} recently
              </span>
            )}
          </div>
          <div className="mt-5">
            <Sparkline values={stats?.sparkline ?? []} />
          </div>
        </div>
      </div>

      {/* STATS */}
      <div className="relative mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Mic} tint="bg-coral-soft text-coral" label="Interviews" value={String(stats?.completedCount ?? 0)} />
        <StatCard icon={Clock} tint="bg-sky-soft text-sky-ink" label="Minutes practiced" value={String(stats?.minutes ?? 0)} />
        <StatCard icon={Star} tint="bg-butter text-[#B8860B]" label="Best score" value={stats?.best?.toFixed(1) ?? "–"} />
        <StatCard
          icon={Flame}
          tint="bg-coral-soft text-coral"
          label="Day streak"
          value={String(stats?.streak ?? 0)}
          suffix={stats?.streak === 1 ? "day" : "days"}
        />
      </div>

      {/* PREP PLAN */}
      {interviews && <PrepTips interviews={interviews} />}

      {/* RECENT */}
      <div className="relative mt-12 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-[28px]">Recent interviews</h2>
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-4 py-1.5 text-[13px] transition",
                filter === f ? "bg-primary font-semibold text-primary-foreground" : "border border-border bg-card hover:bg-accent"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-6">
        {interviews === undefined ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-52 animate-pulse rounded-[28px] bg-card" />
            ))}
          </div>
        ) : interviews.length === 0 ? (
          <Empty />
        ) : shown.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No {filter.toLowerCase()} interviews yet.
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((i) => (
              <InterviewCard key={i._id} interview={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
