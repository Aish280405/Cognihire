"use client";

import { COMPANIES, NOT_AFFILIATED, getCompany, minutesToCredits, type Minutes } from "@/lib/companies";
import { cn } from "@/lib/utils";

export type InterviewChoice = { companyId: string; roundTypeId: string; minutes: Minutes };

export function InterviewTypePicker({ value, onChange }: { value: InterviewChoice; onChange: (v: InterviewChoice) => void }) {
  const company = getCompany(value.companyId) ?? COMPANIES[0];
  const round = company.rounds.find((r) => r.id === value.roundTypeId) ?? company.rounds[0];

  const pickCompany = (id: string) => {
    const c = getCompany(id)!;
    const r = c.rounds[0];
    onChange({ companyId: c.id, roundTypeId: r.id, minutes: r.lengths[0] });
  };
  const pickRound = (id: string) => {
    const r = company.rounds.find((x) => x.id === id)!;
    onChange({ ...value, roundTypeId: r.id, minutes: r.lengths.includes(value.minutes) ? value.minutes : r.lengths[0] });
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[13.5px] font-semibold">Company style</p>
        <div className="flex flex-wrap gap-2">
          {COMPANIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => pickCompany(c.id)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13.5px] transition",
                c.id === company.id ? "border-ink bg-primary text-primary-foreground dark:border-paper" : "border-border bg-card hover:bg-accent"
              )}
            >
              <span className={cn("inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold", c.chip)}>
                {c.name[0]}
              </span>
              {c.name}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12.5px] text-muted-foreground">{company.about}</p>
      </div>

      <div>
        <p className="mb-2 text-[13.5px] font-semibold">Round</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {company.rounds.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => pickRound(r.id)}
              className={cn(
                "rounded-2xl border p-3.5 text-left transition",
                r.id === round.id ? "border-sky-deep bg-sky-soft ring-2 ring-sky dark:ring-sky-deep/40" : "border-border bg-card hover:bg-accent"
              )}
            >
              <p className="text-[14px] font-semibold">{r.name}</p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{r.description}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-[13.5px] font-semibold">Length</p>
        <div className="flex flex-wrap gap-2">
          {round.lengths.map((m) => {
            const credits = minutesToCredits(m);
            return (
              <button
                key={m}
                type="button"
                onClick={() => onChange({ ...value, minutes: m })}
                className={cn(
                  "rounded-full border px-4 py-2 text-[13.5px] transition",
                  m === value.minutes ? "border-coral bg-coral-soft font-semibold text-coral-ink" : "border-border bg-card hover:bg-accent"
                )}
              >
                {m} min · {credits} {credits === 1 ? "credit" : "credits"}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12.5px] text-sky-ink">Free during early access.</p>
      </div>

      {company.id !== "general" && <p className="text-[12px] text-subtle">{NOT_AFFILIATED(company.name)}</p>}
    </div>
  );
}
