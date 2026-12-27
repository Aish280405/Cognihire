import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI, SchemaType, type ObjectSchema } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// Generous caps for a 20-minute interview; they stop oversized requests from running up Gemini costs.
const MAX_QUESTIONS = 30;
const MAX_TRANSCRIPT_ENTRIES = 600;
const MAX_BODY_CHARS = 200_000;

const score = { type: SchemaType.NUMBER, description: "Score from 1 to 10, one decimal allowed" } as const;

const responseSchema: ObjectSchema = {
    type: SchemaType.OBJECT,
    properties: {
        overall: { ...score, description: "Overall interview score from 1 to 10, one decimal" },
        skills: {
            type: SchemaType.OBJECT,
            properties: {
                clarity: { ...score, description: "How clear and easy to follow the answers were" },
                depth: { ...score, description: "Technical or substantive depth and specificity" },
                structure: { ...score, description: "Logical structure, e.g. STAR for behavioral answers" },
                communication: { ...score, description: "Confidence, conciseness and tone" },
            },
            required: ["clarity", "depth", "structure", "communication"],
        },
        strengths: {
            type: SchemaType.ARRAY,
            description: "Exactly 3 short strengths, each under 8 words, e.g. 'Specific examples from your projects'",
            items: { type: SchemaType.STRING },
        },
        improvements: {
            type: SchemaType.ARRAY,
            description: "Exactly 3 short, actionable things to work on next, each under 8 words, e.g. 'Put numbers on your results'",
            items: { type: SchemaType.STRING },
        },
        questions: {
            type: SchemaType.ARRAY,
            items: {
                type: SchemaType.OBJECT,
                properties: {
                    questionIndex: { type: SchemaType.INTEGER },
                    rating: { type: SchemaType.INTEGER, description: "Rating from 1 to 10" },
                    feedback: {
                        type: SchemaType.STRING,
                        description: "2 sentences: what worked, then the one most useful fix. Address the candidate as 'you'.",
                    },
                    answerSummary: {
                        type: SchemaType.STRING,
                        description: "One or two sentence summary of what the candidate actually said, in their voice",
                    },
                },
                required: ["questionIndex", "rating", "feedback", "answerSummary"],
            },
        },
    },
    required: ["overall", "skills", "strengths", "improvements", "questions"],
};

const VERDICTS = ["strong_hire", "hire", "lean_no", "no_hire"] as const;

// Extra fields for phased rounds: a score per competency tested, plus a practice verdict.
const roundSchema: ObjectSchema = {
    ...responseSchema,
    properties: {
        ...responseSchema.properties,
        rubric: {
            type: SchemaType.ARRAY,
            description: "One entry per competency that was actually discussed",
            items: {
                type: SchemaType.OBJECT,
                properties: {
                    id: { type: SchemaType.STRING, description: "Competency id from the list" },
                    score: { ...score, description: "1 to 10" },
                    evidence: { type: SchemaType.STRING, description: "One sentence quoting or paraphrasing what the candidate said that justifies the score" },
                },
                required: ["id", "score", "evidence"],
            },
        },
        verdict: {
            type: SchemaType.STRING,
            format: "enum",
            enum: [...VERDICTS],
            description: "Practice hiring recommendation for this round",
        },
    },
    required: [...(responseSchema.required ?? []), "rubric", "verdict"],
};

type RoundInput = {
    companyId: string;
    companyName: string;
    roundName: string;
    style: string;
    phases: { title: string; rubricId?: string }[];
    rubric: { id: string; label: string; description: string }[];
};

function parseRound(r: any): RoundInput | null {
    if (!r || typeof r !== "object" || !Array.isArray(r.rubric) || !Array.isArray(r.phases)) return null;
    const rubric = r.rubric
        .filter((x: any) => typeof x?.id === "string" && typeof x?.label === "string")
        .slice(0, 20)
        .map((x: any) => ({ id: x.id, label: String(x.label).slice(0, 80), description: String(x.description ?? "").slice(0, 200) }));
    if (!rubric.length) return null;
    return {
        companyId: String(r.companyId ?? "general"),
        companyName: String(r.companyName ?? "").slice(0, 60),
        roundName: String(r.roundName ?? "").slice(0, 80),
        style: String(r.style ?? "").slice(0, 600),
        phases: r.phases.slice(0, 12).map((p: any) => ({ title: String(p?.title ?? "").slice(0, 80), rubricId: typeof p?.rubricId === "string" ? p.rubricId : undefined })),
        rubric,
    };
}

const clampScore = (n: unknown, min = 1) => {
    const x = Number(n);
    if (!Number.isFinite(x)) return min;
    return Math.round(Math.min(10, Math.max(min, x)) * 10) / 10;
};
const cleanText = (s: unknown, max: number) => String(s ?? "").trim().slice(0, max);
const cleanList = (a: unknown) =>
    (Array.isArray(a) ? a : []).map((s) => cleanText(s, 120)).filter(Boolean).slice(0, 3);

export async function POST(request: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) {
        return NextResponse.json({ error: "Request too large" }, { status: 413 });
    }
    let parsed: any;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    const { questions, answers, transcript, jobTitle } = parsed ?? {};
    const round = parseRound(parsed?.round);

    const isVoice = Array.isArray(transcript);
    if (!Array.isArray(questions) || (!Array.isArray(answers) && !isVoice)) {
        return NextResponse.json({ error: "Missing data" }, { status: 400 });
    }
    if (questions.length > MAX_QUESTIONS || (isVoice && transcript.length > MAX_TRANSCRIPT_ENTRIES)) {
        return NextResponse.json({ error: "Request too large" }, { status: 413 });
    }

    try {
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: round ? roundSchema : responseSchema,
                temperature: 0.4,
            },
        });

        let body: string;
        if (isVoice) {
            const plan = questions.map((q: any, i: number) =>
                `Q${i + 1} (index ${i}, ${q.type}, ${q.difficulty}): ${q.question}`
            ).join("\n");
            const conversation = transcript.map((t: any) =>
                `${t.role === "candidate" ? "Candidate" : "Interviewer"}: ${t.text}`
            ).join("\n");
            body = `This was a live voice interview. The interviewer worked from this question plan, rephrasing questions and asking follow-ups:

${plan}

Here is the transcript (speech-to-text, so ignore minor transcription errors):

${conversation}

In "questions", include only the planned questions that were actually discussed, counting the candidate's answers to follow-ups on them. Skip questions that were never asked. Use the index shown for each question as questionIndex. Judge communication too: clarity, conciseness and filler words.`;
        } else {
            const qaList = questions.map((q: any, i: number) => {
                const answer = answers.find((a: any) => a.questionIndex === i);
                return `Q${i + 1} (index ${i}, ${q.type}, ${q.difficulty}): ${q.question}\nAnswer: ${answer?.answer || "No answer provided"}`;
            }).join("\n\n");
            body = `This was a written interview. Here are the questions and the candidate's answers:\n\n${qaList}\n\nIn "questions", include every question, using the index shown as questionIndex. Unanswered questions get a rating of 1.`;
        }

        let roundContext = "";
        if (round) {
            const tested = new Set(round.phases.map((p) => p.rubricId).filter(Boolean));
            const items = round.rubric.filter((r) => tested.has(r.id));
            roundContext = `
This was a "${round.roundName}" round${round.companyId === "general" ? "" : ` in the style of ${round.companyName} interviews`}. ${round.style}
Competencies this round tested (score only those that were actually discussed, using these ids):
${(items.length ? items : round.rubric).map((r) => `- ${r.id}: ${r.label}. ${r.description}`).join("\n")}
Give a practice verdict for this round: strong_hire, hire, lean_no or no_hire, judged the way ${round.companyId === "general" ? "a typical interviewer" : `a ${round.companyName}-style interviewer`} would for this role and level.`;
        }

        const prompt = `You are an experienced, encouraging interviewer giving a candidate honest, specific feedback on a mock interview.
${jobTitle ? `The role is: ${jobTitle}` : ""}
${roundContext}

${body}

Score fairly: 5 is an average answer, 8 is strong, 10 is exceptional. Keep feedback specific to what the candidate said, never generic.`;

        const result = await model.generateContent(prompt);
        const data = JSON.parse(result.response.text());

        const total = questions.length;
        const seen = new Set<number>();
        const feedback = (Array.isArray(data.questions) ? data.questions : [])
            .map((f: any) => ({
                questionIndex: Number(f.questionIndex),
                rating: Math.round(clampScore(f.rating)),
                feedback: cleanText(f.feedback, 800),
                answerSummary: cleanText(f.answerSummary, 600) || undefined,
            }))
            .filter((f: any) => {
                const ok = Number.isInteger(f.questionIndex) && f.questionIndex >= 0 && f.questionIndex < total
                    && !seen.has(f.questionIndex) && f.feedback;
                if (ok) seen.add(f.questionIndex);
                return ok;
            })
            .sort((a: any, b: any) => a.questionIndex - b.questionIndex);

        const report = {
            overall: clampScore(data.overall),
            skills: {
                clarity: clampScore(data.skills?.clarity),
                depth: clampScore(data.skills?.depth),
                structure: clampScore(data.skills?.structure),
                communication: clampScore(data.skills?.communication),
            },
            strengths: cleanList(data.strengths),
            improvements: cleanList(data.improvements),
            ...(round
                ? {
                      rubric: (() => {
                          const labels = new Map(round.rubric.map((r) => [r.id, r.label]));
                          const seenIds = new Set<string>();
                          return (Array.isArray(data.rubric) ? data.rubric : [])
                              .filter((r: any) => labels.has(r?.id) && !seenIds.has(r.id) && seenIds.add(r.id))
                              .map((r: any) => ({
                                  id: r.id as string,
                                  label: labels.get(r.id)!,
                                  score: clampScore(r.score),
                                  evidence: cleanText(r.evidence, 240),
                              }));
                      })(),
                      verdict: (VERDICTS as readonly string[]).includes(data.verdict) ? data.verdict : undefined,
                  }
                : {}),
        };

        if (feedback.length === 0) {
            return NextResponse.json({ error: "No answers to evaluate" }, { status: 422 });
        }
        return NextResponse.json({ feedback, report }, { status: 200 });
    } catch (e: any) {
        console.error("Error generating feedback:", e);
        return NextResponse.json({ error: "Failed to generate feedback" }, { status: 500 });
    }
}
