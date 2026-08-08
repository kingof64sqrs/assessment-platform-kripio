/**
 * Karpagam College of Engineering — assessment battery from assessments.docx
 *
 * Creates the college (departments + 2026 batch), six instruments as custom
 * tests with per-option scale scoring, reverse-scored items, section scores
 * and score-band interpretations, plus one shareable link per test.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const AGREE4 = ["Strongly agree", "Agree", "Disagree", "Strongly disagree"];
const TRUE4 = ["Not at all true", "Hardly true", "Moderately true", "Exactly true"];
const LIKEME5 = ["Not like me at all", "Not much like me", "Somewhat like me", "Mostly like me", "Very much like me"];
const AGREE5 = ["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"];
const TRUE5 = ["Never true", "Rarely true", "Sometimes true", "Often true", "Always true"];

const POS4 = [4, 3, 2, 1]; // positive item on the 4-pt agree scale
const NEG4 = [1, 2, 3, 4]; // reverse-scored item on the 4-pt agree scale

interface Item {
  text: string;
  options: string[];
  scores: number[];
  section?: string;
}

interface TestDef {
  token: string;
  title: string;
  description: string;
  durationMin: number;
  bands: { min?: number; max?: number; label: string; text: string; section?: string }[];
  items: Item[];
}

const TESTS: TestDef[] = [
  /* ---------------- 1. Rosenberg Self-Esteem Scale ---------------- */
  {
    token: "kce-selfesteem",
    title: "Rosenberg Self-Esteem Scale (RSES)",
    description:
      "A snapshot of how confident you currently feel about yourself — your strengths, comfort with challenges and how confidently you present yourself in placement situations. 10 statements, no right or wrong answers.",
    durationMin: 10,
    bands: [
      {
        min: 31, max: 40, label: "High Self-Esteem",
        text: "You are confident, believe in your abilities, and approach tasks with a positive mindset.\nIn placements: you speak clearly in interviews, take initiative in GDs, handle feedback professionally and show resilience during rejections.\nDevelopment focus: maintain confidence without becoming over-casual, take on leadership roles, mentor peers.\nStrategies: mentor juniors, lead group activities, practise advanced interview questions, balance humility with clarity.",
      },
      {
        min: 21, max: 30, label: "Moderate Self-Esteem",
        text: "You are generally confident but may doubt yourself in unfamiliar or high-pressure situations.\nIn placements: you perform well with preparation, sometimes hesitate in GDs or interviews, and improve quickly with practice.\nDevelopment focus: more mock-interview exposure, structured feedback, strengths identification, speaking practice in small groups.\nStrategies: take on moderate challenges (mini-presentations, mock GDs), track progress weekly, volunteer for small leadership tasks.",
      },
      {
        min: 10, max: 20, label: "Low Self-Esteem",
        text: "You may underestimate yourself, compare yourself with others, or feel unsure about your abilities.\nIn placements: hesitation to speak in GDs, difficulty presenting achievements, nervousness in interviews.\nDevelopment focus: build small wins (micro-goals), practise self-introduction and achievement statements, supportive peer practice groups.\nStrategies: practise your self-introduction until it feels natural, list 3 strengths and 3 achievements, start with low-pressure speaking tasks, celebrate small wins weekly.",
      },
    ],
    items: [
      { text: "On the whole, I am satisfied with myself.", options: AGREE4, scores: POS4 },
      { text: "At times I think I am no good at all.", options: AGREE4, scores: NEG4 },
      { text: "I feel that I have a number of good qualities.", options: AGREE4, scores: POS4 },
      { text: "I am able to do things as well as most other people.", options: AGREE4, scores: POS4 },
      { text: "I feel I do not have much to be proud of.", options: AGREE4, scores: NEG4 },
      { text: "I certainly feel useless at times.", options: AGREE4, scores: NEG4 },
      { text: "I feel that I'm a person of worth.", options: AGREE4, scores: POS4 },
      { text: "I wish I could have more respect for myself.", options: AGREE4, scores: NEG4 },
      { text: "All in all, I am inclined to think that I am a failure.", options: AGREE4, scores: NEG4 },
      { text: "I take a positive attitude toward myself.", options: AGREE4, scores: POS4 },
    ],
  },

  /* ---------------- 2. General Self-Efficacy Scale ---------------- */
  {
    token: "kce-selfefficacy",
    title: "General Self-Efficacy Scale (GSE)",
    description:
      "Measures how capable you feel in handling challenges, solving problems and achieving goals — how confident you feel about taking action and handling placement-related tasks. 10 statements.",
    durationMin: 10,
    bands: [
      {
        min: 31, max: 40, label: "High Self-Efficacy",
        text: "You believe you can handle challenges, learn new skills, and solve problems effectively.\nIn placements: you stay calm during interviews, handle unexpected questions confidently, take initiative in GDs and adapt quickly to new tasks.\nDevelopment focus: take leadership roles, try stretch tasks (mock case studies, presentations), mentor peers.",
      },
      {
        min: 21, max: 30, label: "Moderate Self-Efficacy",
        text: "You trust your abilities in many situations but may hesitate when things get unpredictable or high-pressure.\nIn placements: you perform well with preparation, may pause on unfamiliar questions, and improve quickly with practice.\nDevelopment focus: practise mock interviews with unexpected questions, break big goals into smaller steps, build confidence through repeated exposure.",
      },
      {
        min: 10, max: 20, label: "Low Self-Efficacy",
        text: "You may doubt your ability to handle challenges or feel unsure about solving problems independently.\nIn placements: you may freeze during tough questions, avoid GD participation, or underestimate your abilities.\nDevelopment focus: start with small achievable tasks, practise problem-solving exercises, use peer support groups, celebrate weekly progress.",
      },
    ],
    items: [
      "I can always manage to solve difficult problems if I try hard enough.",
      "If someone opposes me, I can find the means and ways to get what I want.",
      "It is easy for me to stick to my aims and accomplish my goals.",
      "I am confident that I could deal efficiently with unexpected events.",
      "Thanks to my resourcefulness, I know how to handle unforeseen situations.",
      "I can solve most problems if I invest the necessary effort.",
      "I can remain calm when facing difficulties because I can rely on my coping abilities.",
      "When I am confronted with a problem, I can usually find several solutions.",
      "If I am in trouble, I can usually think of a solution.",
      "I can handle whatever comes my way.",
    ].map((text) => ({ text, options: TRUE4, scores: [1, 2, 3, 4] })),
  },

  /* ---------------- 3. Grit Scale ---------------- */
  {
    token: "kce-grit",
    title: "Grit Scale",
    description:
      "Measures consistency of interest (how steadily you stay interested in long-term goals) and perseverance of effort (how much effort you keep putting in despite challenges). 8 statements about your work style and follow-through.",
    durationMin: 8,
    bands: [
      {
        min: 32, max: 40, label: "High Grit (avg 4.0 – 5.0)",
        text: "You stay committed to your goals, work steadily, and don't give up easily.\nIn placements: you prepare consistently, handle rejection and keep trying, complete tasks even when they get tough, and stand out in long placement seasons.\nDevelopment focus: take on leadership tasks, mentor peers, work on advanced projects requiring long-term effort.",
      },
      {
        min: 24, max: 31, label: "Moderate Grit (avg 3.0 – 3.9)",
        text: "You work hard but may lose interest or momentum when things get repetitive or difficult.\nIn placements: you prepare well but may slow down midway, need reminders or structure, and perform well with accountability.\nDevelopment focus: break big goals into weekly tasks, use checklists and progress trackers, join peer accountability groups.",
      },
      {
        min: 8, max: 23, label: "Low Grit (avg 1.0 – 2.9)",
        text: "You may start tasks enthusiastically but struggle to stay consistent or complete them.\nIn placements: you may lose momentum while preparing, switch goals frequently, or feel overwhelmed during placement season.\nDevelopment focus: start with small easy-to-finish tasks, build a habit of completing what you start, use structured routines, celebrate weekly progress.",
      },
    ],
    items: [
      { text: "I finish whatever I begin.", options: LIKEME5, scores: [1, 2, 3, 4, 5] },
      { text: "I am a hard worker.", options: LIKEME5, scores: [1, 2, 3, 4, 5] },
      { text: "I have difficulty maintaining my focus on projects that take more than a few months to complete.", options: LIKEME5, scores: [5, 4, 3, 2, 1] },
      { text: "I am diligent.", options: LIKEME5, scores: [1, 2, 3, 4, 5] },
      { text: "I often set a goal but later choose to pursue a different one.", options: LIKEME5, scores: [5, 4, 3, 2, 1] },
      { text: "I have overcome setbacks to conquer an important challenge.", options: LIKEME5, scores: [1, 2, 3, 4, 5] },
      { text: "New ideas and projects sometimes distract me from previous ones.", options: LIKEME5, scores: [5, 4, 3, 2, 1] },
      { text: "I am a person who keeps going even when things are tough.", options: LIKEME5, scores: [1, 2, 3, 4, 5] },
    ],
  },

  /* ---------------- 4. PRPSA ---------------- */
  {
    token: "kce-prpsa",
    title: "Public Speaking Anxiety (PRPSA)",
    description:
      "Measures how comfortable or anxious you feel when speaking in front of others — before speaking, how your body reacts, and how confident you feel while presenting. Highly relevant for GDs, interviews, presentations and client-facing roles. Higher scores mean more speaking anxiety.",
    durationMin: 20,
    bands: [
      {
        min: 34, max: 84, label: "Low Speaking Anxiety",
        text: "You feel comfortable speaking in front of others and can express your ideas clearly.\nPlacement impact: confident in GDs, comfortable in interviews, well suited to client-facing roles.\nDevelopment focus: work on structure and clarity; practise advanced speaking tasks, storytelling and leadership roles in group tasks.",
      },
      {
        min: 85, max: 119, label: "Moderate Speaking Anxiety",
        text: "You can speak well but may feel nervous in unfamiliar or high-pressure situations.\nPlacement impact: good performance with preparation, may hesitate in spontaneous speaking, needs warm-up before GDs.\nDevelopment focus: practise 1-minute impromptu speaking, record short videos to build comfort, use breathing routines, build confidence through repetition.",
      },
      {
        min: 120, max: 170, label: "High Speaking Anxiety",
        text: "You may feel very nervous before or during speaking tasks, even when you know the content well.\nPlacement impact: difficulty expressing ideas in GDs, voice may shake in interviews, tendency to avoid speaking opportunities.\nDevelopment focus: start with speaking to 1–2 people, practise reading aloud 2 minutes daily, use breathing and grounding techniques, gradually increase audience size, practise predictable questions first.",
      },
    ],
    items: [
      "While preparing for giving a speech, I feel tense and nervous.",
      "I feel tense when I see the words “speech” and “public speaking” on a course outline.",
      "My thoughts become confused and jumbled when I am giving a speech.",
      "I get anxious when I think about a speech coming up.",
      "I have trouble sleeping the night before a speech.",
      "I worry about not being able to speak clearly.",
      "I feel anxious while waiting to give my speech.",
      "I feel nervous when the teacher announces the date of a speech.",
      "I perspire just before starting a speech.",
      "My heart beats very fast just before I start a speech.",
      "I feel anxious while giving a speech.",
      "Certain parts of my body feel very tense and rigid while giving a speech.",
      "Realizing that only a little time remains to give a speech makes me very tense.",
      "I feel anxious when the teacher announces a speech assignment.",
      "I feel nervous when I look at the audience while giving a speech.",
      "I get nervous when the teacher announces the date of a speech.",
      "I feel nervous when speaking without preparation.",
      "I feel nervous when speaking in front of a group.",
      "I feel anxious when I think about giving a speech.",
      "I feel nervous when I speak without notes.",
      "I feel nervous when I speak in front of a camera.",
      "I feel anxious when I think about the reaction of the audience.",
      "I feel nervous when I speak in front of strangers.",
      "I feel anxious when I think about forgetting what I want to say.",
      "I feel nervous when I think about being evaluated.",
      "I feel anxious when I think about being judged.",
      "I feel nervous when I think about making mistakes.",
      "I feel anxious when I think about being asked questions.",
      "I feel nervous when I think about being compared with others.",
      "I feel anxious when I think about being the center of attention.",
      "I feel nervous when I think about being recorded.",
      "I feel anxious when I think about being watched.",
      "I feel nervous when I think about being criticized.",
      "I feel anxious when I think about being embarrassed.",
    ].map((text) => ({ text, options: AGREE5, scores: [1, 2, 3, 4, 5] })),
  },

  /* ---------------- 5. Communication Style Inventory ---------------- */
  {
    token: "kce-csi",
    title: "Communication Style Inventory (CSI)",
    description:
      "Identifies how you naturally communicate in GDs, interviews, team projects and workplace interactions across four styles: Assertive, Passive, Aggressive and Passive-Aggressive. Your highest-scoring style is your dominant style.",
    durationMin: 15,
    bands: [
      {
        section: "Assertive", label: "Assertive — Clear & Respectful Communicator",
        text: "You express your thoughts confidently while respecting others.\nPlacement strengths: strong in GDs, good team leader, handles conflict maturely, excellent for client-facing roles (HR, training, client relations, leadership).\nDevelopment focus: structure your points; avoid sounding too direct under pressure; use empathy statements.",
      },
      {
        section: "Passive", label: "Passive — Quiet & Hesitant Communicator",
        text: "You avoid conflict and hesitate to express your ideas.\nPlacement impact: may struggle in GDs, may not highlight strengths in interviews; a good listener with low visibility. Best-fit roles: research, analysis, backend roles, documentation.\nDevelopment focus: practise short speaking turns and 1-minute speaking, prepare 2–3 points before GDs, use “I think…” statements.",
      },
      {
        section: "Aggressive", label: "Aggressive — Dominating Communicator",
        text: "You express ideas strongly but may overpower others.\nPlacement impact: strong presence in GDs but risk of appearing dominating; good for leadership if controlled. Best-fit roles: sales, negotiation, operations (with training).\nDevelopment focus: practise active listening, slow down your pace, ask others for their views, use a calmer tone.",
      },
      {
        section: "Passive-Aggressive", label: "Passive-Aggressive — Indirect Communicator",
        text: "You avoid direct expression but show frustration indirectly.\nPlacement impact: communication can be confusing, teamwork may suffer. Best-fit roles: creative roles and independent tasks (with communication coaching).\nDevelopment focus: practise direct statements, share concerns early, use the “I feel… because…” format.",
      },
    ],
    items: [
      // Assertive
      ...["I express my ideas clearly without hesitation.",
        "I can disagree respectfully without feeling uncomfortable.",
        "I speak up even when others dominate the discussion.",
        "I communicate my needs without hurting others.",
        "I maintain eye contact while speaking.",
        "I can say “no” politely when needed.",
      ].map((text) => ({ text, options: TRUE5, scores: [1, 2, 3, 4, 5], section: "Assertive" })),
      // Passive
      ...["I avoid expressing my opinion even when I have something to say.",
        "I stay silent to avoid conflict.",
        "I let others make decisions for me.",
        "I hesitate to ask questions even when I am confused.",
        "I feel nervous speaking in groups.",
        "I agree with others even when I don’t actually agree.",
      ].map((text) => ({ text, options: TRUE5, scores: [1, 2, 3, 4, 5], section: "Passive" })),
      // Aggressive
      ...["I interrupt others to make my point.",
        "I raise my voice when I feel strongly about something.",
        "I dominate conversations.",
        "I criticise others openly without thinking about their feelings.",
        "I push my ideas even when others disagree.",
        "I get impatient when people don’t understand quickly.",
      ].map((text) => ({ text, options: TRUE5, scores: [1, 2, 3, 4, 5], section: "Aggressive" })),
      // Passive-Aggressive
      ...["I avoid direct confrontation but express frustration indirectly.",
        "I agree on the outside but feel irritated inside.",
        "I use sarcasm when I’m upset.",
        "I delay tasks when I’m unhappy with someone.",
        "I avoid saying what I really feel.",
        "I show disagreement through tone or behaviour instead of words.",
      ].map((text) => ({ text, options: TRUE5, scores: [1, 2, 3, 4, 5], section: "Passive-Aggressive" })),
    ],
  },

  /* ---------------- 6. Time Management Questionnaire ---------------- */
  {
    token: "kce-tmq",
    title: "Time Management Questionnaire (TMQ)",
    description:
      "Measures how effectively you plan, prioritise and complete tasks across four areas: Planning, Prioritisation, Time Use and Deadline Behaviour. These skills directly affect GD preparation, interview readiness and workplace reliability.",
    durationMin: 15,
    bands: [
      {
        min: 75, max: 100, label: "High Time Management",
        text: "You plan well, prioritise correctly, and complete tasks on time.\nPlacement impact: strong in project work, reliable in internships, good for deadline-driven and leadership roles.",
      },
      {
        min: 50, max: 74, label: "Moderate Time Management",
        text: "You manage time well but may struggle during busy periods.\nPlacement impact: good performance with structure, needs help during peak workload, improves quickly with simple tools.\nTips: daily to-do lists, the Eisenhower Matrix for priorities, Pomodoro 25-minute focus blocks, start tasks 48 hours early.",
      },
      {
        min: 20, max: 49, label: "Low Time Management",
        text: "You may struggle with planning, prioritising and meeting deadlines.\nPlacement impact: last-minute preparation, missed opportunities, stress during interviews.\nTips: plan the next day before sleeping, break tasks into smaller steps, do important tasks first, keep your phone away while working, set mini-deadlines and reward early finishes.",
      },
    ],
    items: [
      ...["I plan my day before I start working.",
        "I break big tasks into smaller steps.",
        "I set clear goals for what I want to finish.",
        "I prepare materials in advance.",
        "I review my progress at the end of the day.",
      ].map((text) => ({ text, options: TRUE5, scores: [1, 2, 3, 4, 5], section: "Planning" })),
      ...["I complete important tasks before easy ones.",
        "I know which tasks need immediate attention.",
        "I avoid spending time on low-value activities.",
        "I can decide quickly what to do first.",
        "I focus on tasks that help me reach my goals.",
      ].map((text) => ({ text, options: TRUE5, scores: [1, 2, 3, 4, 5], section: "Prioritisation" })),
      ...["I avoid distractions while working.",
        "I use my free time productively.",
        "I finish tasks within the time I set.",
        "I stay focused without taking long breaks.",
        "I use tools (calendar, reminders, lists) to manage time.",
      ].map((text) => ({ text, options: TRUE5, scores: [1, 2, 3, 4, 5], section: "Time Use" })),
      ...["I start tasks well before the deadline.",
        "I rarely rush at the last minute.",
        "I complete tasks on or before the deadline.",
        "I stay calm when deadlines are close.",
        "I avoid procrastinating important tasks.",
      ].map((text) => ({ text, options: TRUE5, scores: [1, 2, 3, 4, 5], section: "Deadline Behaviour" })),
    ],
  },

  /* ---------------- 7. Work Readiness Scale ---------------- */
  {
    token: "kce-wrs",
    title: "Work Readiness Scale (WRS)",
    description:
      "Measures how prepared you are for real workplace expectations across four dimensions: Work Competence, Work Ethic, Social Intelligence and Self-Management — one of the strongest predictors of placement success because it reflects actual employability behaviours.",
    durationMin: 12,
    bands: [
      {
        min: 60, max: 80, label: "High Work Readiness",
        text: "You are well-prepared for workplace expectations.\nPlacement impact: strong in internships, reliable in tasks, good team player, quick learner, professional behaviour.",
      },
      {
        min: 40, max: 59, label: "Moderate Work Readiness",
        text: "You have good potential but need structure and guidance.\nPlacement impact: performs well with supervision, needs practice in communication or time management, improves quickly with training.",
      },
      {
        min: 16, max: 39, label: "Low Work Readiness",
        text: "You may struggle with workplace expectations right now — this reflects current readiness, not potential, and improves quickly with practice.\nPlacement impact: difficulty meeting deadlines, low confidence in tasks, struggles in teamwork.\nFocus: domain practice and mini-projects, daily task lists and personal deadlines, active listening and group tasks, Pomodoro focus and planning tasks the night before.",
      },
    ],
    items: [
      ...["I can perform tasks required in my field of study.",
        "I can learn new job tasks quickly.",
        "I can apply my knowledge to real-world problems.",
        "I can work independently when required.",
      ].map((text) => ({ text, options: AGREE5, scores: [1, 2, 3, 4, 5], section: "Work Competence" })),
      ...["I complete tasks even when they are difficult.",
        "I take responsibility for my actions.",
        "I stay committed until a task is finished.",
        "I maintain high standards in my work.",
      ].map((text) => ({ text, options: AGREE5, scores: [1, 2, 3, 4, 5], section: "Work Ethic" })),
      ...["I work well with people from different backgrounds.",
        "I communicate clearly with others.",
        "I can resolve conflicts calmly.",
        "I contribute positively to group tasks.",
      ].map((text) => ({ text, options: AGREE5, scores: [1, 2, 3, 4, 5], section: "Social Intelligence" })),
      ...["I manage my time effectively.",
        "I stay calm under pressure.",
        "I adapt quickly to new situations.",
        "I stay focused even when tasks are challenging.",
      ].map((text) => ({ text, options: AGREE5, scores: [1, 2, 3, 4, 5], section: "Self-Management" })),
    ],
  },
];

async function main() {
  // College + departments + batch
  const college = await prisma.college.upsert({
    where: { code: "KCE" },
    update: {},
    create: { name: "Karpagam College of Engineering", code: "KCE", city: "Coimbatore" },
  });

  const deptNames = [
    "Computer Science & Engineering",
    "Information Technology",
    "Electronics & Communication",
    "Electrical & Electronics",
    "Mechanical",
    "Civil",
    "AI & Data Science",
  ];
  for (const name of deptNames) {
    await prisma.department.upsert({
      where: { collegeId_name: { collegeId: college.id, name } },
      update: {},
      create: { name, collegeId: college.id },
    });
  }

  // Batch 1–10: students pick theirs on the profile step while attending a test.
  let batch = await prisma.batch.upsert({
    where: { collegeId_name: { collegeId: college.id, name: "Batch 1" } },
    update: {},
    create: { name: "Batch 1", year: 2026, collegeId: college.id },
  });
  for (let i = 2; i <= 10; i++) {
    await prisma.batch.upsert({
      where: { collegeId_name: { collegeId: college.id, name: `Batch ${i}` } },
      update: {},
      create: { name: `Batch ${i}`, year: 2026, collegeId: college.id },
    });
  }

  // Retire the older single-batch name if it exists and is empty
  const legacy = await prisma.batch.findUnique({
    where: { collegeId_name: { collegeId: college.id, name: "2026 Placement Batch" } },
    include: { _count: { select: { students: true } } },
  });
  if (legacy && legacy._count.students === 0) {
    // Re-point any existing invites to Batch 1 before deleting
    await prisma.invite.updateMany({ where: { batchId: legacy.id }, data: { batchId: batch.id } });
    await prisma.batch.delete({ where: { id: legacy.id } });
    console.log("Replaced legacy '2026 Placement Batch' with Batch 1–10");
  } else if (legacy) {
    batch = legacy; // keep pointing invites at it if it already has students
  }

  // Tests + questions + invite links
  for (const def of TESTS) {
    let test = await prisma.test.findFirst({ where: { title: def.title } });
    if (!test) {
      test = await prisma.test.create({
        data: {
          title: def.title,
          description: def.description,
          durationMin: def.durationMin,
          bands: def.bands,
        },
      });
      await prisma.testQuestion.createMany({
        data: def.items.map((item, i) => ({
          testId: test!.id,
          order: i + 1,
          type: "MCQ" as const,
          text: item.text,
          options: item.options,
          correctIndex: null,
          optionScores: item.scores,
          section: item.section ?? null,
          marks: 0,
        })),
      });
      console.log(`Created "${def.title}" — ${def.items.length} items`);
    } else {
      await prisma.test.update({
        where: { id: test.id },
        data: { bands: def.bands, description: def.description },
      });
      console.log(`"${def.title}" already exists — bands refreshed`);
    }

    await prisma.invite.upsert({
      where: { token: def.token },
      update: { testId: test.id, batchId: batch.id, active: true },
      create: {
        token: def.token,
        label: `KCE — ${def.title}`,
        batchId: batch.id,
        testId: test.id,
      },
    });
  }

  console.log("\nKarpagam College of Engineering is ready. Test links:");
  for (const def of TESTS) console.log(`  /t/${def.token}  →  ${def.title}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
