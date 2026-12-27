import type { Company, Minutes, PhaseSlot, RubricItem } from "./types";

// ---------- slot builders ----------

const intro = (minutes: number, focus = "Greet the candidate and ask them to briefly introduce themselves and their background."): PhaseSlot => ({
  kind: "intro",
  minutes,
  title: "Introduction",
  focus,
  questions: 1,
  questionType: "behavioral",
});

const wrapup = (minutes: number): PhaseSlot => ({
  kind: "wrapup",
  minutes,
  title: "Wrap-up",
  focus: "Invite the candidate's questions about the role or team, answer briefly and generically, then close warmly.",
  questions: 0,
  questionType: "behavioral",
});

/** Competency-based behavioral round: one story per competency, picked from the rubric by the planner. */
function behavioral(minutes: Minutes, opts: { focus: string }): PhaseSlot[] {
  const core = (m: number): PhaseSlot => ({ kind: "core", minutes: m, focus: opts.focus, questions: 1, questionType: "behavioral" });
  if (minutes === 15) return [intro(2), core(10), wrapup(3)];
  if (minutes === 30) return [intro(3), core(11), core(11), wrapup(5)];
  return [intro(5), core(15), core(15), core(15), wrapup(10)];
}

/** Spoken technical discussion: a resume project deep dive plus a problem-solving discussion. */
function technical(minutes: Minutes, opts: { problemFocus: string; projectFocus?: string }): PhaseSlot[] {
  const project: PhaseSlot = {
    kind: "core",
    minutes: 0,
    title: "Project deep dive",
    focus:
      opts.projectFocus ??
      "Pick the most technical project on the resume. Ask how it works, the candidate's own contribution, key design decisions and trade-offs, and what they would change.",
    questions: 1,
    questionType: "technical",
    rubricId: "technical-depth",
  };
  const problem: PhaseSlot = {
    kind: "core",
    minutes: 0,
    title: "Problem solving",
    focus: opts.problemFocus,
    questions: 1,
    questionType: "technical",
    rubricId: "problem-solving",
  };
  if (minutes === 15) return [intro(2), { ...project, minutes: 6 }, { ...problem, minutes: 5 }, wrapup(2)];
  if (minutes === 30) return [intro(3), { ...project, minutes: 12 }, { ...problem, minutes: 10 }, wrapup(5)];
  return [intro(5), { ...project, minutes: 20 }, { ...problem, minutes: 15, questions: 1 }, { ...problem, minutes: 10, title: "Problem solving, part 2" }, wrapup(10)];
}

const TECH_RUBRIC: RubricItem[] = [
  { id: "technical-depth", label: "Technical depth", description: "Understands how their work and the underlying technology actually work, beyond buzzwords." },
  { id: "problem-solving", label: "Problem solving", description: "Breaks a problem down, considers approaches, reasons about complexity and edge cases." },
  { id: "trade-offs", label: "Trade-offs", description: "Explains why one option over another, with costs and limits." },
  { id: "communication", label: "Communication", description: "Thinks out loud clearly and checks understanding." },
];

const FRESHER_TECH_PROBLEM =
  "Ask about computer science fundamentals suited to a fresher: object-oriented programming, a programming language from the resume, DBMS and SQL basics, or a simple logic problem to reason through verbally.";

const DSA_PROBLEM =
  "Pose a data structures and algorithms problem appropriate to the role and level. The candidate cannot write code, so ask them to explain their approach verbally: clarify the problem, discuss a brute force, improve it, and state time and space complexity.";

// ---------- companies ----------

const AMAZON_LPS: RubricItem[] = [
  { id: "customer-obsession", label: "Customer Obsession", description: "Starts from the customer and works backwards; earns and keeps trust." },
  { id: "ownership", label: "Ownership", description: "Acts on behalf of the whole team and long term, beyond their own job." },
  { id: "invent-and-simplify", label: "Invent and Simplify", description: "Looks for new ideas and simpler ways of doing things." },
  { id: "are-right-a-lot", label: "Are Right, A Lot", description: "Shows good judgment and seeks out different views." },
  { id: "learn-and-be-curious", label: "Learn and Be Curious", description: "Keeps learning and explores new possibilities." },
  { id: "insist-on-highest-standards", label: "Insist on the Highest Standards", description: "Raises the bar and fixes problems so they stay fixed." },
  { id: "think-big", label: "Think Big", description: "Proposes a bold direction and inspires results." },
  { id: "bias-for-action", label: "Bias for Action", description: "Moves fast on reversible decisions; takes calculated risks." },
  { id: "frugality", label: "Frugality", description: "Does more with less; constraints drive resourcefulness." },
  { id: "earn-trust", label: "Earn Trust", description: "Listens, speaks candidly, owns mistakes." },
  { id: "dive-deep", label: "Dive Deep", description: "Stays close to details, audits data, digs into root causes." },
  { id: "have-backbone", label: "Have Backbone; Disagree and Commit", description: "Challenges decisions respectfully, then commits fully." },
  { id: "deliver-results", label: "Deliver Results", description: "Focuses on key inputs and delivers with quality and on time." },
];

const MICROSOFT_VALUES: RubricItem[] = [
  { id: "growth-mindset", label: "Growth mindset", description: "Learns from failure, seeks feedback, keeps improving." },
  { id: "customer-focus", label: "Customer focus", description: "Understands user needs and builds for them." },
  { id: "collaboration", label: "Collaboration", description: "Works across teams, includes others, resolves conflict well." },
  { id: "adaptability", label: "Adaptability", description: "Handles ambiguity and change calmly." },
  { id: "drive-for-results", label: "Drive for results", description: "Takes initiative and gets things done." },
];

const FLIPKART_VALUES: RubricItem[] = [
  { id: "customer-first", label: "Customer first", description: "Puts the customer at the center of decisions." },
  { id: "bias-for-action", label: "Bias for action", description: "Acts quickly with ownership and urgency." },
  { id: "integrity", label: "Integrity", description: "Is honest and transparent, especially about mistakes." },
  { id: "audacity", label: "Audacity", description: "Takes on bold, ambitious problems." },
  { id: "inclusion", label: "Inclusion", description: "Values diverse views and works well with others." },
];

const FRESHER_HR: RubricItem[] = [
  { id: "self-awareness", label: "Self-awareness", description: "Knows their strengths and areas to improve, with examples." },
  { id: "motivation", label: "Motivation and fit", description: "Clear, genuine reasons for the role and company; realistic goals." },
  { id: "communication", label: "Communication", description: "Clear, confident, well-structured answers." },
  { id: "teamwork", label: "Teamwork", description: "Works well with others and handles conflict." },
  { id: "flexibility", label: "Flexibility", description: "Open to learning new technologies, relocation or shifts where relevant." },
];

const GENERAL_RUBRIC: RubricItem[] = [
  { id: "problem-solving", label: "Problem solving", description: "Breaks problems down and reasons clearly." },
  { id: "technical-depth", label: "Technical depth", description: "Understands their tools and projects in depth." },
  { id: "ownership", label: "Ownership", description: "Takes responsibility and drives work to completion." },
  { id: "collaboration", label: "Collaboration", description: "Works well with others and handles disagreement." },
  { id: "communication", label: "Communication", description: "Clear, concise, structured answers." },
];

export const COMPANIES: Company[] = [
  {
    id: "general",
    name: "General",
    chip: "bg-card text-foreground",
    about: "A standard interview based on your resume and role.",
    interviewerStyle: "Professional, warm and encouraging.",
    rounds: [
      {
        id: "mixed",
        name: "Mixed",
        description: "Behavioral, technical and situational questions from your resume.",
        lengths: [15, 30],
        style: "A balanced first-round interview mixing behavioral, technical and situational questions.",
        slots: (m) =>
          m === 15
            ? [
                intro(2),
                { kind: "core", minutes: 5, title: "Your experience", focus: "A behavioral question about a real situation from the resume.", questions: 1, questionType: "behavioral", rubricId: "ownership" },
                { kind: "core", minutes: 5, title: "Technical", focus: "A technical question about a skill or project on the resume.", questions: 1, questionType: "technical", rubricId: "technical-depth" },
                wrapup(3),
              ]
            : [
                intro(3),
                { kind: "core", minutes: 8, title: "Your experience", focus: "Behavioral questions about real situations from the resume.", questions: 2, questionType: "behavioral", rubricId: "ownership" },
                { kind: "core", minutes: 9, title: "Technical", focus: "Technical questions about skills and projects on the resume.", questions: 2, questionType: "technical", rubricId: "technical-depth" },
                { kind: "core", minutes: 6, title: "Scenarios", focus: "A situational 'what would you do' question relevant to the role.", questions: 1, questionType: "situational", rubricId: "problem-solving" },
                wrapup(4),
              ],
        rubric: GENERAL_RUBRIC,
      },
      {
        id: "behavioral",
        name: "Behavioral",
        description: "Stories about teamwork, ownership and handling challenges.",
        lengths: [15, 30],
        style: "A behavioral interview. Ask for specific past situations and probe for the candidate's own actions and results (STAR).",
        slots: (m) => behavioral(m, { focus: "Ask for a specific past situation that shows this competency." }),
        rubric: GENERAL_RUBRIC,
      },
      {
        id: "technical",
        name: "Technical",
        description: "A spoken deep dive into your projects and problem solving.",
        lengths: [15, 30],
        style: "A spoken technical interview. No code is written; the candidate explains their thinking out loud.",
        slots: (m) => technical(m, { problemFocus: DSA_PROBLEM }),
        rubric: TECH_RUBRIC,
      },
    ],
  },
  {
    id: "amazon",
    name: "Amazon",
    chip: "bg-coral-soft text-coral-ink",
    about: "Leadership Principles stories with deep follow-ups.",
    interviewerStyle:
      "Calm, direct and detail-oriented. Pushes for specifics: 'What did YOU do?', 'What was the measurable result?', 'What would you do differently?'. Uses follow-ups heavily.",
    rounds: [
      {
        id: "leadership-principles",
        name: "Leadership Principles",
        description: "Behavioral stories mapped to Amazon-style Leadership Principles.",
        lengths: [30, 60],
        style:
          "A behavioral round in the style of Amazon. Each phase tests one Leadership Principle with one main question and several probing follow-ups. Expect STAR answers with data and the candidate's own actions.",
        slots: (m) => behavioral(m, { focus: "Ask for a specific past situation that demonstrates this Leadership Principle, then probe deeply." }),
        rubric: AMAZON_LPS,
      },
      {
        id: "technical",
        name: "Technical discussion",
        description: "Project deep dive and a problem you solve out loud.",
        lengths: [30, 60],
        style: "A technical round in the style of Amazon, spoken only. Probe the depth of the candidate's understanding and their reasoning about scale and edge cases.",
        slots: (m) => technical(m, { problemFocus: DSA_PROBLEM }),
        rubric: TECH_RUBRIC,
      },
      {
        id: "bar-raiser",
        name: "Bar raiser",
        description: "A tough, long round across several Leadership Principles.",
        lengths: [60],
        style:
          "A bar raiser round in the style of Amazon: the hardest behavioral round. Probe each story until the candidate's judgment, ownership and results are fully clear. Raise the difficulty of follow-ups.",
        slots: () => [
          intro(4),
          { kind: "core", minutes: 12, focus: "Ask for a high-stakes situation that demonstrates this Leadership Principle, then probe hard.", questions: 1, questionType: "behavioral" },
          { kind: "core", minutes: 12, focus: "Ask for a high-stakes situation that demonstrates this Leadership Principle, then probe hard.", questions: 1, questionType: "behavioral" },
          { kind: "core", minutes: 12, focus: "Ask for a high-stakes situation that demonstrates this Leadership Principle, then probe hard.", questions: 1, questionType: "behavioral" },
          { kind: "core", minutes: 12, focus: "Ask for a high-stakes situation that demonstrates this Leadership Principle, then probe hard.", questions: 1, questionType: "behavioral" },
          wrapup(8),
        ],
        rubric: AMAZON_LPS,
      },
    ],
  },
  {
    id: "microsoft",
    name: "Microsoft",
    chip: "bg-sky-soft text-sky-ink",
    about: "Growth mindset, collaboration and technical depth.",
    interviewerStyle: "Friendly and collaborative. Interested in how the candidate learns, works with others and handles ambiguity.",
    rounds: [
      {
        id: "behavioral",
        name: "Behavioral",
        description: "Growth mindset, collaboration and customer focus.",
        lengths: [30],
        style: "A behavioral round in the style of Microsoft, focused on growth mindset and collaboration.",
        slots: (m) => behavioral(m, { focus: "Ask for a specific past situation that shows this value, then probe what they learned." }),
        rubric: MICROSOFT_VALUES,
      },
      {
        id: "technical",
        name: "Technical discussion",
        description: "Project deep dive and a problem you solve out loud.",
        lengths: [30, 60],
        style: "A technical round in the style of Microsoft, spoken only. Collaborative: give small hints if the candidate is stuck and see how they use them.",
        slots: (m) => technical(m, { problemFocus: DSA_PROBLEM }),
        rubric: TECH_RUBRIC,
      },
      {
        id: "hiring-manager",
        name: "Hiring manager",
        description: "Motivation, fit and how you handle real situations.",
        lengths: [30],
        style: "A hiring manager round in the style of Microsoft's final conversation: motivation, judgment, collaboration and growth.",
        slots: (m) => behavioral(m, { focus: "Ask about motivation or a past situation that shows this value." }),
        rubric: MICROSOFT_VALUES,
      },
    ],
  },
  {
    id: "flipkart",
    name: "Flipkart",
    chip: "bg-butter-soft text-butter-ink",
    about: "Problem solving out loud, then a hiring manager round.",
    interviewerStyle: "Fast-paced and practical. Cares about clear reasoning, ownership and customer impact.",
    rounds: [
      {
        id: "problem-solving",
        name: "Problem-solving discussion",
        description: "Data structures and algorithms, explained out loud.",
        lengths: [30, 60],
        style: "A problem-solving round in the style of Flipkart, spoken only. Focus on approach, optimisation and complexity.",
        slots: (m) => technical(m, { problemFocus: DSA_PROBLEM }),
        rubric: TECH_RUBRIC,
      },
      {
        id: "hiring-manager",
        name: "Hiring manager",
        description: "Ownership, customer impact and past projects.",
        lengths: [30],
        style: "A hiring manager round in the style of Flipkart: ownership, customer-first thinking and how the candidate works.",
        slots: (m) => behavioral(m, { focus: "Ask for a specific past situation that shows this value." }),
        rubric: FLIPKART_VALUES,
      },
    ],
  },
  {
    id: "tcs",
    name: "TCS",
    chip: "bg-sage-soft text-sage-ink",
    about: "Fresher-friendly technical, managerial and HR rounds.",
    interviewerStyle: "Polite and structured. Expects clear basics and confident communication.",
    rounds: [
      {
        id: "technical",
        name: "Technical",
        description: "Fundamentals and your final-year or internship project.",
        lengths: [15, 30],
        style: "A technical interview in the style of TCS campus hiring: fundamentals and the candidate's project.",
        slots: (m) => technical(m, { problemFocus: FRESHER_TECH_PROBLEM, projectFocus: "Ask about the candidate's main academic or internship project: what it does, their role, the technologies used." }),
        rubric: TECH_RUBRIC,
      },
      {
        id: "managerial",
        name: "Managerial",
        description: "Situations, teamwork and flexibility.",
        lengths: [15],
        style: "A managerial round in the style of TCS: situational questions, teamwork and flexibility.",
        slots: () => [
          intro(2),
          { kind: "core", minutes: 5, title: "Teamwork", focus: "Ask about working in a team and handling a disagreement.", questions: 1, questionType: "behavioral", rubricId: "teamwork" },
          { kind: "core", minutes: 5, title: "Scenarios", focus: "Ask a situational question about pressure, deadlines or relocation and shifts.", questions: 1, questionType: "situational", rubricId: "flexibility" },
          wrapup(3),
        ],
        rubric: FRESHER_HR,
      },
      {
        id: "hr",
        name: "HR",
        description: "About you, strengths and why this company.",
        lengths: [15],
        style: "An HR round in the style of TCS campus hiring.",
        slots: () => [
          intro(2),
          { kind: "core", minutes: 5, title: "Strengths and goals", focus: "Ask about strengths, weaknesses and career goals.", questions: 1, questionType: "behavioral", rubricId: "self-awareness" },
          { kind: "core", minutes: 5, title: "Why this company", focus: "Ask why they want to join and how they handle learning new things.", questions: 1, questionType: "behavioral", rubricId: "motivation" },
          wrapup(3),
        ],
        rubric: FRESHER_HR,
      },
    ],
  },
  {
    id: "infosys",
    name: "Infosys",
    chip: "bg-sky-soft text-sky-ink",
    about: "Fresher-friendly technical and HR rounds.",
    interviewerStyle: "Friendly and structured. Checks fundamentals and communication.",
    rounds: [
      {
        id: "technical",
        name: "Technical",
        description: "Fundamentals and your project.",
        lengths: [15, 30],
        style: "A technical interview in the style of Infosys campus hiring: fundamentals and the candidate's project.",
        slots: (m) => technical(m, { problemFocus: FRESHER_TECH_PROBLEM, projectFocus: "Ask about the candidate's main academic or internship project: what it does, their role, the technologies used." }),
        rubric: TECH_RUBRIC,
      },
      {
        id: "hr",
        name: "HR",
        description: "About you, strengths and why this company.",
        lengths: [15],
        style: "An HR round in the style of Infosys campus hiring.",
        slots: () => [
          intro(2),
          { kind: "core", minutes: 5, title: "Strengths and goals", focus: "Ask about strengths, weaknesses and career goals.", questions: 1, questionType: "behavioral", rubricId: "self-awareness" },
          { kind: "core", minutes: 5, title: "Why this company", focus: "Ask why they want to join and about flexibility (relocation, learning new tech).", questions: 1, questionType: "behavioral", rubricId: "flexibility" },
          wrapup(3),
        ],
        rubric: FRESHER_HR,
      },
    ],
  },
];

export function minutesToCredits(minutes: Minutes | number) {
  return Math.max(1, Math.round(minutes / 15));
}
