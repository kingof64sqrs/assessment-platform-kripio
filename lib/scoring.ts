import { QUESTIONS, QuestionDomain } from "./questions";

/**
 * Scoring engine — pure formula logic.
 *
 * 1. Reverse-scoring: Q9–Q16, Q21, Q22 → adjusted = 6 − raw.
 * 2. Domain score (0–100): ((mean of adjusted items − 1) / 4) × 100.
 * 3. Overall Placement Readiness Score: weighted composite of the four
 *    domain scores. This is the final score.
 */

export const DOMAIN_WEIGHTS: Record<QuestionDomain, number> = {
  COMMUNICATION: 0.3,
  ANXIETY: 0.25,
  THOUGHT: 0.2,
  INTERVIEW: 0.25,
};

export interface CategoryBand {
  min: number;
  name: string;
  tone: "ready" | "almost" | "developing" | "support";
  summary: string;
}

// Questionnaire category bands drive category assignment.
export const CATEGORY_BANDS: CategoryBand[] = [
  {
    min: 85,
    name: "Placement Ready",
    tone: "ready",
    summary:
      "Demonstrates strong communication confidence, composure and interview preparedness. Ready to face placement interviews with minimal additional support.",
  },
  {
    min: 70,
    name: "Almost Ready",
    tone: "almost",
    summary:
      "A solid foundation is in place. Focused practice in one or two areas will bring performance to a placement-ready standard.",
  },
  {
    min: 50,
    name: "Developing",
    tone: "developing",
    summary:
      "Core skills are emerging but not yet consistent. Structured training and regular mock-interview practice are recommended before placement season.",
  },
  {
    min: 0,
    name: "Needs Intensive Support",
    tone: "support",
    summary:
      "Significant gaps in readiness were identified. A guided, intensive support programme with close trainer involvement is strongly recommended.",
  },
];

export const RISK_THRESHOLD = 50;

export type AnswerMap = Record<string, number>; // question id -> raw 1..5

export interface ScoreResult {
  adjusted: Record<number, number>;
  domainScores: Record<QuestionDomain, number>;
  finalScore: number;
  category: CategoryBand;
  flags: {
    anxietySupport: boolean;
    communicationSupport: boolean;
    interviewBasics: boolean;
    highPriority: boolean;
  };
}

export function adjustScore(questionId: number, raw: number): number {
  const q = QUESTIONS.find((q) => q.id === questionId);
  if (!q) throw new Error(`Unknown question ${questionId}`);
  return q.reversed ? 6 - raw : raw;
}

export function categoryFor(score: number): CategoryBand {
  return CATEGORY_BANDS.find((b) => score >= b.min) ?? CATEGORY_BANDS[CATEGORY_BANDS.length - 1];
}

export function computeScores(answers: AnswerMap): ScoreResult {
  const adjusted: Record<number, number> = {};
  const byDomain: Record<QuestionDomain, number[]> = {
    COMMUNICATION: [],
    ANXIETY: [],
    THOUGHT: [],
    INTERVIEW: [],
  };

  for (const q of QUESTIONS) {
    const raw = answers[String(q.id)] ?? answers[q.id as unknown as string];
    if (typeof raw !== "number" || raw < 1 || raw > 5 || !Number.isInteger(raw)) {
      throw new Error(`Invalid or missing answer for question ${q.id}`);
    }
    const adj = q.reversed ? 6 - raw : raw;
    adjusted[q.id] = adj;
    byDomain[q.domain].push(adj);
  }

  const domainScores = Object.fromEntries(
    (Object.keys(byDomain) as QuestionDomain[]).map((d) => {
      const items = byDomain[d];
      const mean = items.reduce((a, b) => a + b, 0) / items.length;
      return [d, round1(((mean - 1) / 4) * 100)];
    })
  ) as Record<QuestionDomain, number>;

  const finalScore = round1(
    (Object.keys(domainScores) as QuestionDomain[]).reduce(
      (sum, d) => sum + domainScores[d] * DOMAIN_WEIGHTS[d],
      0
    )
  );

  return {
    adjusted,
    domainScores,
    finalScore,
    category: categoryFor(finalScore),
    flags: {
      anxietySupport: domainScores.ANXIETY < RISK_THRESHOLD,
      communicationSupport: domainScores.COMMUNICATION < RISK_THRESHOLD,
      interviewBasics: domainScores.INTERVIEW < RISK_THRESHOLD,
      highPriority: finalScore < RISK_THRESHOLD,
    },
  };
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

/* ---------- Report text blocks (templated, score-threshold driven) ---------- */

interface TextBlock {
  min: number;
  text: string;
}

const DOMAIN_BLOCKS: Record<QuestionDomain, TextBlock[]> = {
  COMMUNICATION: [
    { min: 85, text: "Communicates with clarity and presence. Encourage leadership roles in group discussions and peer mentoring to keep this strength sharp." },
    { min: 70, text: "Communicates well in most settings with occasional hesitation. Regular participation in group discussions and short extempore rounds will build consistency." },
    { min: 50, text: "Communication is functional but confidence dips in formal or high-stakes settings. Structured speaking practice — presentations, self-introductions, JAM sessions — is recommended weekly." },
    { min: 0, text: "Speaking confidence is a significant barrier right now. Begin with low-pressure practice (pair conversations, recorded self-introductions) and progress gradually to group settings with trainer feedback." },
  ],
  ANXIETY: [
    { min: 85, text: "Stays notably calm under evaluative pressure. This composure is a genuine asset in interviews and assessments." },
    { min: 70, text: "Generally composed, with manageable nervousness before high-stakes moments. Simple pre-interview routines (breathing, rehearsal) will smooth the remaining edge." },
    { min: 50, text: "Nervousness noticeably affects performance in formal situations. Practise systematic desensitisation: frequent low-stakes mock interviews plus relaxation techniques before speaking tasks." },
    { min: 0, text: "Anxiety is significantly interfering with performance and may mask real ability. Prioritise guided anxiety-management support — counsellor-led sessions, graded exposure to interview settings, and stress-reduction training." },
  ],
  THOUGHT: [
    { min: 85, text: "Organizes ideas exceptionally well — answers are structured, sequenced and on point. Maintain with case-style and analytical practice." },
    { min: 70, text: "Thinks in an organized way with occasional drift on open-ended questions. Practising the STAR and PREP answer frameworks will tighten responses." },
    { min: 50, text: "Ideas are present but structure is inconsistent — answers can wander or stall. Daily practice converting topics into 3-point structured answers is recommended." },
    { min: 0, text: "Struggles to structure responses under pressure, which weakens otherwise valid content. Begin with written answer-framing exercises, then move to timed verbal delivery using fixed templates." },
  ],
  INTERVIEW: [
    { min: 85, text: "Well prepared for the formal interview process — self-presentation, company research and common questions are all in hand." },
    { min: 70, text: "Broadly interview-ready. Polish through 2–3 full-length mock interviews with detailed feedback before placement season." },
    { min: 50, text: "Knows the basics but preparation has gaps — resume walkthroughs, HR questions or company research need work. A structured interview-preparation module is recommended." },
    { min: 0, text: "Not yet familiar with core interview expectations. Start with interview-basics training: crafting a self-introduction, understanding common HR questions, and resume presentation fundamentals." },
  ],
};

export function domainNarrative(domain: QuestionDomain, score: number): string {
  const blocks = DOMAIN_BLOCKS[domain];
  return (blocks.find((b) => score >= b.min) ?? blocks[blocks.length - 1]).text;
}

export const FLAG_META = {
  anxietySupport: {
    label: "Anxiety Support",
    rule: "Anxiety Control < 50",
    action: "Refer to anxiety-management / counselling support track.",
  },
  communicationSupport: {
    label: "Communication Support",
    rule: "Communication Confidence < 50",
    action: "Enrol in structured communication-skills training.",
  },
  interviewBasics: {
    label: "Interview Basics",
    rule: "Interview Readiness < 50",
    action: "Assign interview-fundamentals preparation module.",
  },
  highPriority: {
    label: "High Priority",
    rule: "Final Score < 50",
    action: "Include in the intensive support cohort with close trainer follow-up.",
  },
} as const;
