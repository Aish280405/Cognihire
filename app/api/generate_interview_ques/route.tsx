import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_JOB_TITLE_CHARS = 200;
const MAX_JOB_DESCRIPTION_CHARS = 10_000;

export async function POST(request: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
        return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
    }
    const file = formData.get("file");
    const jobTitle = (formData.get("jobTitle") as string | null)?.slice(0, MAX_JOB_TITLE_CHARS) ?? null;
    const jobDescription = (formData.get("jobDescription") as string | null)?.slice(0, MAX_JOB_DESCRIPTION_CHARS) ?? null;

    if (!(file instanceof File)) {
        return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json({ error: "Resume must be 5 MB or smaller" }, { status: 413 });
    }
    if (file.type !== "application/pdf") {
        return NextResponse.json({ error: "Resume must be a PDF" }, { status: 400 });
    }

    try {
        // Convert PDF to base64 for Gemini
        const bytes = await file.arrayBuffer();
        const base64 = Buffer.from(bytes).toString("base64");

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        let prompt = `You are an expert technical interviewer. Analyze the following resume (PDF) and generate 10 interview questions tailored to the candidate's experience and skills.`;

        if (jobTitle) {
            prompt += `\n\nThe candidate is applying for the role: ${jobTitle}.`;
        }
        if (jobDescription) {
            prompt += `\n\nJob Description:\n${jobDescription}`;
        }

        prompt += `\n\nGenerate questions that:
- Test both technical knowledge and problem-solving ability
- Are relevant to their experience level
- Include a mix of behavioral and technical questions
- Progress from moderate to challenging

Return ONLY a valid JSON array of objects with this exact format (no markdown, no code fences):
[
  {
    "question": "the interview question",
    "type": "technical" | "behavioral" | "situational",
    "difficulty": "easy" | "medium" | "hard"
  }
]`;

        const result = await model.generateContent([
            {
                inlineData: {
                    mimeType: "application/pdf",
                    data: base64,
                },
            },
            { text: prompt },
        ]);

        const responseText = result.response.text();

        // Parse the JSON response (handle potential markdown code fences)
        let questions;
        try {
            const cleaned = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
            questions = JSON.parse(cleaned);
        } catch {
            return NextResponse.json(
                { error: "Failed to parse AI response", raw: responseText },
                { status: 500 }
            );
        }

        return NextResponse.json({ questions }, { status: 200 });
    } catch (e: any) {
        console.error("Error generating questions:", e);
        return NextResponse.json(
            { error: e.message || "Failed to generate questions" },
            { status: 500 }
        );
    }
}
