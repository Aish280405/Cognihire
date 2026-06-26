import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(request: NextRequest) {
    const { questions, answers, jobTitle } = await request.json();

    if (!questions || !answers) {
        return NextResponse.json({ error: "Missing data" }, { status: 400 });
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const qaList = questions.map((q: any, i: number) => {
            const answer = answers.find((a: any) => a.questionIndex === i);
            return `Q${i + 1} (${q.type}, ${q.difficulty}): ${q.question}\nAnswer: ${answer?.answer || "No answer provided"}`;
        }).join("\n\n");

        const prompt = `You are an expert interviewer evaluating a candidate's responses.
${jobTitle ? `The role is: ${jobTitle}` : ""}

Here are the questions and the candidate's answers:

${qaList}

For each answer, provide:
1. A rating from 1-10 (10 being perfect)
2. Brief constructive feedback (2-3 sentences max)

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
