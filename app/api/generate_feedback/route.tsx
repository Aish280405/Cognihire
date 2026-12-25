import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(request: NextRequest) {
    const { questions, answers, transcript, jobTitle } = await request.json();

    const isVoice = Array.isArray(transcript);
    if (!questions || (!answers && !isVoice)) {
        return NextResponse.json({ error: "Missing data" }, { status: 400 });
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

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

Evaluate only the planned questions that were actually discussed, including the candidate's answers to follow-ups on them. Skip questions that were never asked. Use the index shown for each question as questionIndex.`;
        } else {
            const qaList = questions.map((q: any, i: number) => {
                const answer = answers.find((a: any) => a.questionIndex === i);
                return `Q${i + 1} (${q.type}, ${q.difficulty}): ${q.question}\nAnswer: ${answer?.answer || "No answer provided"}`;
            }).join("\n\n");
            body = `Here are the questions and the candidate's answers:\n\n${qaList}`;
        }

        const prompt = `You are an expert interviewer evaluating a candidate's responses.
${jobTitle ? `The role is: ${jobTitle}` : ""}

${body}

For each answer, provide:
1. A rating from 1-10 (10 being perfect)
2. Brief constructive feedback (2-3 sentences max)${isVoice ? ", including how clearly and concisely they communicated" : ""}

Return ONLY a valid JSON array (no markdown, no code fences) with this format:
[
  {
    "questionIndex": 0,
    "rating": 7,
    "feedback": "Your feedback here"
  }
]`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();

        let feedback;
        try {
            const cleaned = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
            feedback = JSON.parse(cleaned);
        } catch {
            return NextResponse.json(
                { error: "Failed to parse AI feedback", raw: responseText },
                { status: 500 }
            );
        }

        return NextResponse.json({ feedback }, { status: 200 });
    } catch (e: any) {
        console.error("Error generating feedback:", e);
        return NextResponse.json(
            { error: e.message || "Failed to generate feedback" },
            { status: 500 }
        );
    }
}
