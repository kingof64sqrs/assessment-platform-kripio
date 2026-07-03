export type QuestionDomain = "COMMUNICATION" | "ANXIETY" | "THOUGHT" | "INTERVIEW";

export interface QuestionDef {
  id: number;
  text: string;
  domain: QuestionDomain;
  reversed: boolean;
}

export const LIKERT_OPTIONS = [
  { value: 1, label: "Strongly Disagree" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Neutral" },
  { value: 4, label: "Agree" },
  { value: 5, label: "Strongly Agree" },
];

export const DOMAIN_META: Record<
  QuestionDomain,
  { label: string; short: string; color: string; description: string }
> = {
  COMMUNICATION: {
    label: "Communication Confidence",
    short: "Communication",
    color: "#1D6A6A",
    description:
      "Ability to express ideas clearly and confidently in professional settings.",
  },
  ANXIETY: {
    label: "Anxiety Control",
    short: "Anxiety",
    color: "#8A4FA3",
    description:
      "Ability to stay composed and manage nervousness under evaluative pressure.",
  },
  THOUGHT: {
    label: "Thought Organization",
    short: "Thought",
    color: "#B0722A",
    description:
      "Ability to structure answers logically and stay on point when responding.",
  },
  INTERVIEW: {
    label: "Interview Readiness",
    short: "Interview",
    color: "#31567F",
    description:
      "Familiarity and preparedness with formal placement interview processes.",
  },
};

// Q9–Q16, Q21, Q22 are reverse-scored (6 − raw).
export const QUESTIONS: QuestionDef[] = [
  // Communication Confidence — Q1–Q8
  { id: 1, text: "I can express my ideas clearly when speaking to others.", domain: "COMMUNICATION", reversed: false },
  { id: 2, text: "I feel confident introducing myself to new people in professional settings.", domain: "COMMUNICATION", reversed: false },
  { id: 3, text: "I can speak in front of a group without excessive hesitation.", domain: "COMMUNICATION", reversed: false },
  { id: 4, text: "I am comfortable initiating conversations during group discussions.", domain: "COMMUNICATION", reversed: false },
  { id: 5, text: "I can explain my academic projects clearly to someone unfamiliar with them.", domain: "COMMUNICATION", reversed: false },
  { id: 6, text: "I maintain comfortable eye contact while speaking with others.", domain: "COMMUNICATION", reversed: false },
  { id: 7, text: "I can communicate effectively in English during formal interactions.", domain: "COMMUNICATION", reversed: false },
  { id: 8, text: "I feel confident asking questions when I do not understand something.", domain: "COMMUNICATION", reversed: false },
  // Anxiety Control — Q9–Q16 (all reverse-scored)
  { id: 9, text: "My heart races uncontrollably before interviews or presentations.", domain: "ANXIETY", reversed: true },
  { id: 10, text: "My mind goes blank when I am asked a question suddenly.", domain: "ANXIETY", reversed: true },
  { id: 11, text: "I avoid speaking opportunities because of nervousness.", domain: "ANXIETY", reversed: true },
  { id: 12, text: "I worry excessively about being judged when I speak.", domain: "ANXIETY", reversed: true },
  { id: 13, text: "My voice shakes when I speak in front of others.", domain: "ANXIETY", reversed: true },
  { id: 14, text: "I lose sleep worrying about upcoming interviews or assessments.", domain: "ANXIETY", reversed: true },
  { id: 15, text: "Nervousness makes me forget things I have prepared.", domain: "ANXIETY", reversed: true },
  { id: 16, text: "I experience physical symptoms (sweating, trembling) during formal interactions.", domain: "ANXIETY", reversed: true },
  // Thought Organization — Q17–Q24 (Q21, Q22 reverse-scored)
  { id: 17, text: "I organize my thoughts before answering a question.", domain: "THOUGHT", reversed: false },
  { id: 18, text: "I can structure my answers with a clear beginning, middle and end.", domain: "THOUGHT", reversed: false },
  { id: 19, text: "I can summarize complex topics into a few key points.", domain: "THOUGHT", reversed: false },
  { id: 20, text: "I use relevant examples effectively to support my answers.", domain: "THOUGHT", reversed: false },
  { id: 21, text: "My answers often wander off-topic before reaching the point.", domain: "THOUGHT", reversed: true },
  { id: 22, text: "I struggle to decide what to include when answering open-ended questions.", domain: "THOUGHT", reversed: true },
  { id: 23, text: "I can think on my feet when asked unexpected questions.", domain: "THOUGHT", reversed: false },
  { id: 24, text: "I present my ideas in a logical sequence.", domain: "THOUGHT", reversed: false },
  // Interview Readiness — Q25–Q30
  { id: 25, text: "I can confidently answer the question “Tell me about yourself.”", domain: "INTERVIEW", reversed: false },
  { id: 26, text: "I know how to research a company before an interview.", domain: "INTERVIEW", reversed: false },
  { id: 27, text: "I can describe my strengths and weaknesses with concrete examples.", domain: "INTERVIEW", reversed: false },
  { id: 28, text: "I am familiar with common HR and behavioural interview questions.", domain: "INTERVIEW", reversed: false },
  { id: 29, text: "I know how to present my resume and projects effectively.", domain: "INTERVIEW", reversed: false },
  { id: 30, text: "I feel prepared to handle a formal placement interview process.", domain: "INTERVIEW", reversed: false },
];
