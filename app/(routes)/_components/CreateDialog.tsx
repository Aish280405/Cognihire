"use client";

import { useEffect, useState, type ReactNode } from "react";
import axios from "axios";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Orb } from "@/components/brand/Orb";
import { DEFAULT_SELECTION, getCompany } from "@/lib/companies";
import { ResumeDrop } from "./ResumeDrop";
import { InterviewTypePicker, type InterviewChoice } from "./InterviewTypePicker";
import { cn } from "@/lib/utils";

const LOADING_LINES = ["Reading your resume…", "Picking out your strongest projects…", "Planning your round…", "Almost ready…"];

const STEPS = {
  1: { title: "Upload your resume", body: "We’ll use it to plan questions that fit your experience. The file itself isn’t stored." },
  2: { title: "Pick your interview", body: "Practice a general interview, or a round in the style of a specific company." },
  3: { title: "What role is this for?", body: "Optional, but the questions get much sharper with a job title and description." },
} as const;

export default function CreateDialog({
  trigger,
  preferredMode,
}: {
  trigger: ReactNode;
  preferredMode?: "voice" | "text";
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [file, setFile] = useState<File | null>(null);
  const [choice, setChoice] = useState<InterviewChoice>(DEFAULT_SELECTION);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [line, setLine] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const createInterview = useMutation(api.interviews.createInterview);
  const router = useRouter();

  useEffect(() => {
    if (!loading) return;
    setLine(0);
    const id = setInterval(() => setLine((l) => Math.min(l + 1, LOADING_LINES.length - 1)), 3500);
    return () => clearInterval(id);
  }, [loading]);

  const reset = () => {
    setStep(1);
    setFile(null);
    setChoice(DEFAULT_SELECTION);
    setJobTitle("");
    setJobDescription("");
    setError(null);
  };

  const onSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    const data = new FormData();
    data.append("file", file);
    data.append("companyId", choice.companyId);
    data.append("roundTypeId", choice.roundTypeId);
    data.append("minutes", String(choice.minutes));
    if (jobTitle.trim()) data.append("jobTitle", jobTitle.trim());
    if (jobDescription.trim()) data.append("jobDescription", jobDescription.trim());
    try {
      const res = await axios.post("/api/generate_interview_ques", data);
      const interviewId = await createInterview({
        jobTitle: jobTitle.trim() || undefined,
        jobDescription: jobDescription.trim() || undefined,
        questions: res.data.questions,
        round: res.data.round,
      });
      setOpen(false);
      reset();
      router.push(`/interview/${interviewId}${preferredMode ? `?mode=${preferredMode}` : ""}`);
    } catch (e: any) {
      console.error(e);
      setError(e?.response?.data?.error || "Something went wrong while planning your questions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const company = getCompany(choice.companyId);
  const s = STEPS[step];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (loading) return;
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl" showCloseButton={!loading}>
        {loading ? (
          <div className="flex flex-col items-center py-6 text-center">
            <Orb size={70} state="thinking" />
            <DialogTitle className="mt-2">{LOADING_LINES[line]}</DialogTitle>
            <DialogDescription className="mt-2">This usually takes 10–20 seconds.</DialogDescription>
          </div>
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((n) => (
                  <span key={n} className={cn("h-1.5 w-10 rounded-full", n <= step ? "bg-coral" : "bg-border")} />
                ))}
                <span className="ml-2 font-mono text-[11px] tracking-[0.15em] text-subtle">STEP {step} OF 3</span>
              </div>
              <DialogTitle className="mt-3">{s.title}</DialogTitle>
              <DialogDescription>{s.body}</DialogDescription>
            </DialogHeader>

            {step === 1 && <ResumeDrop file={file} onFile={setFile} onError={setError} />}

            {step === 2 && <InterviewTypePicker value={choice} onChange={setChoice} />}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="jobTitle" className="mb-2 block text-[13.5px] font-semibold">
                    Job title
                  </label>
                  <Input
                    id="jobTitle"
                    placeholder={company && company.id !== "general" ? `e.g. SDE Intern at ${company.name}` : "e.g. Software Engineer Intern"}
                    value={jobTitle}
                    maxLength={200}
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="jobDescription" className="mb-2 block text-[13.5px] font-semibold">
                    Job description <span className="font-normal text-subtle">(optional)</span>
                  </label>
                  <Textarea
                    id="jobDescription"
                    placeholder="Paste the job description here"
                    className="h-40"
                    value={jobDescription}
                    maxLength={10000}
                    onChange={(e) => setJobDescription(e.target.value)}
                  />
                </div>
              </div>
            )}

            {error && <p className="rounded-2xl bg-coral-soft px-4 py-3 text-[13.5px] text-coral-ink">{error}</p>}

            <div className="flex items-center justify-between gap-3 pt-1">
              {step > 1 ? (
                <Button variant="ghost" onClick={() => setStep((st) => (st - 1) as 1 | 2)}>
                  <ArrowLeft /> Back
                </Button>
              ) : (
                <span />
              )}
              {step < 3 ? (
                <Button onClick={() => setStep((st) => (st + 1) as 2 | 3)} disabled={step === 1 && !file}>
                  Continue →
                </Button>
              ) : (
                <Button variant="coral" onClick={onSubmit}>
                  Plan my round →
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
