import { PrismaClient, QType } from "@prisma/client";

const prisma = new PrismaClient();

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260704);

const QUESTIONS: {
  type: QType;
  text: string;
  options?: string[];
  correctIndex?: number;
  marks?: number;
}[] = [
  { type: "MCQ", text: "Which data structure works on FIFO (First In, First Out)?", options: ["Stack", "Queue", "Tree", "Graph"], correctIndex: 1, marks: 1 },
  { type: "MCQ", text: "What does SQL stand for?", options: ["Structured Query Language", "Simple Question Language", "Sequential Query Logic", "Standard Quality Language"], correctIndex: 0, marks: 1 },
  { type: "MCQ", text: "A train travels 240 km in 3 hours. What is its average speed?", options: ["60 km/h", "70 km/h", "80 km/h", "90 km/h"], correctIndex: 2, marks: 2 },
  { type: "MCQ", text: "Complete the series: 2, 6, 12, 20, 30, __", options: ["40", "42", "44", "36"], correctIndex: 1, marks: 2 },
  { type: "MCQ", text: "Which HTTP status code means 'Not Found'?", options: ["200", "301", "404", "500"], correctIndex: 2, marks: 1 },
  { type: "TEXT", text: "Introduce yourself in 3–4 sentences, as you would in an interview." },
  { type: "TEXT", text: "Describe one project you have worked on and the biggest challenge you solved in it." },
  { type: "LIKERT", text: "I feel confident attempting aptitude questions under time pressure." },
];

const TEXT_INTROS = [
  "I am a final-year Computer Science student passionate about backend development. I have built two full-stack projects and interned at a local startup. I enjoy solving problems in a structured way and I am looking for a software engineering role.",
  "Hello, I am from the Electronics department with a strong interest in embedded systems. I led our senior design project on IoT-based energy monitoring. I am a quick learner and enjoy working in teams.",
  "I am a Mechanical engineering student who discovered a love for data analytics. I have completed certifications in Python and SQL, and analysed production data during my internship.",
  "I am an Information Science student focused on cloud technologies. I maintain a small home lab and have deployed several projects on AWS free tier. I want to grow as a DevOps engineer.",
];

const TEXT_PROJECTS = [
  "I built a placement management portal for our department. The biggest challenge was implementing secure role-based access; I solved it using JWT sessions and middleware checks.",
  "Our team built a line-following robot for a national competition. Tuning the PID controller was the hardest part — we solved it through systematic trial runs and logging.",
  "I created a sales dashboard for a local retailer. Cleaning inconsistent Excel data was the main challenge, which I automated with pandas scripts.",
  "I developed a chat application with WebSocket support. Handling reconnection and message ordering reliably took the most effort; I added sequence numbers and an offline queue.",
];

async function main() {
  // Anchor on the seeded demo batch
  const batch = await prisma.batch.findFirst({
    where: { name: "2026 Placement Batch" },
    include: { students: { orderBy: { fullName: "asc" } } },
  });
  if (!batch) throw new Error("Run `npx prisma db seed` first — demo batch not found.");

  // Test + questions (idempotent by title)
  let test = await prisma.test.findFirst({ where: { title: "Aptitude Screening — Demo" } });
  if (!test) {
    test = await prisma.test.create({
      data: {
        title: "Aptitude Screening — Demo",
        description: "Mixed round: quantitative & CS fundamentals (MCQ), written self-introduction, and a confidence self-rating.",
        durationMin: 20,
      },
    });
  }

  let questions = await prisma.testQuestion.findMany({ where: { testId: test.id }, orderBy: { order: "asc" } });
  if (questions.length === 0) {
    for (let i = 0; i < QUESTIONS.length; i++) {
      const q = QUESTIONS[i];
      await prisma.testQuestion.create({
        data: {
          testId: test.id,
          order: i + 1,
          type: q.type,
          text: q.text,
          options: q.options,
          correctIndex: q.correctIndex ?? null,
          marks: q.marks ?? 0,
        },
      });
    }
    questions = await prisma.testQuestion.findMany({ where: { testId: test.id }, orderBy: { order: "asc" } });
    console.log(`Created test "${test.title}" with ${questions.length} questions.`);
  }

  const invite = await prisma.invite.upsert({
    where: { token: "demo-aptitude" },
    update: { testId: test.id, batchId: batch.id },
    create: {
      token: "demo-aptitude",
      label: "Aptitude screening — demo link",
      batchId: batch.id,
      testId: test.id,
    },
  });

  // Attempts for 10 students; one auto-submitted example
  const existing = await prisma.testAttempt.count({ where: { testId: test.id } });
  if (existing > 0) {
    console.log(`Test already has ${existing} attempts — skipping.`);
    return;
  }

  const takers = batch.students.slice(0, 10);
  for (let i = 0; i < takers.length; i++) {
    const student = takers[i];
    const ability = 0.3 + rand() * 0.65; // chance of answering each MCQ correctly
    const autoSubmitted = i === 7; // one flagged example

    const answers: Record<string, number | string> = {};
    let earned = 0;
    let possible = 0;

    for (const q of questions) {
      if (q.type === "MCQ") {
        const optCount = (q.options as string[]).length;
        const correct = rand() < ability;
        const wrongPick = (q.correctIndex! + 1 + Math.floor(rand() * (optCount - 1))) % optCount;
        const pick = correct ? q.correctIndex! : wrongPick;
        if (autoSubmitted && q.order > 5) continue; // unanswered tail on auto-submit
        answers[q.id] = pick;
        if (q.correctIndex !== null) {
          possible += q.marks;
          if (pick === q.correctIndex) earned += q.marks;
        }
      } else if (q.type === "TEXT") {
        if (autoSubmitted) continue;
        answers[q.id] = q.order === 6
          ? TEXT_INTROS[i % TEXT_INTROS.length]
          : TEXT_PROJECTS[i % TEXT_PROJECTS.length];
      } else {
        if (autoSubmitted) continue;
        answers[q.id] = 2 + Math.floor(rand() * 4); // 2..5
      }
    }
    // possible must cover ALL scored MCQs, answered or not
    possible = questions
      .filter((q) => q.type === "MCQ" && q.correctIndex !== null)
      .reduce((s, q) => s + q.marks, 0);

    const submittedAt = new Date(Date.now() - Math.floor(rand() * 5) * 86400000 - Math.floor(rand() * 8) * 3600000);
    const durationSec = autoSubmitted ? 320 : 600 + Math.floor(rand() * 500);

    await prisma.testAttempt.create({
      data: {
        testId: test.id,
        studentId: student.id,
        inviteId: invite.id,
        consentAt: new Date(submittedAt.getTime() - (durationSec + 240) * 1000),
        startedAt: new Date(submittedAt.getTime() - durationSec * 1000),
        submittedAt,
        durationSec,
        fullscreenExits: autoSubmitted ? 1 : rand() > 0.8 ? 1 : 0,
        tabSwitches: autoSubmitted ? 1 : 0,
        autoSubmitted,
        answers,
        earned,
        possible,
        percent: possible > 0 ? Math.round((earned / possible) * 1000) / 10 : null,
      },
    });
  }

  console.log(`Created ${takers.length} attempts for "${test.title}".`);
  console.log("Student link: /t/demo-aptitude");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
