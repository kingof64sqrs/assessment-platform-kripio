import { PrismaClient, Phase } from "@prisma/client";
import bcrypt from "bcryptjs";
import { QUESTIONS } from "../lib/questions";
import { computeScores, AnswerMap } from "../lib/scoring";

const prisma = new PrismaClient();

// Deterministic PRNG so seeding is reproducible.
function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260703);

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

/**
 * Generate answers for a student of a given ability profile (0..1 per domain).
 * Reversed items get low raw values for strong students (they disagree with
 * negative statements), so adjusted scores come out high.
 */
function genAnswers(profile: { COMMUNICATION: number; ANXIETY: number; THOUGHT: number; INTERVIEW: number }): AnswerMap {
  const answers: AnswerMap = {};
  for (const q of QUESTIONS) {
    const ability = profile[q.domain];
    const target = 1 + ability * 4; // desired adjusted score 1..5
    const noisy = clamp(Math.round(target + (rand() - 0.5) * 2), 1, 5);
    answers[String(q.id)] = q.reversed ? 6 - noisy : noisy;
  }
  return answers;
}

const FIRST = ["Aarav", "Diya", "Rohan", "Sneha", "Karthik", "Ananya", "Vikram", "Priya", "Aditya", "Meera", "Nikhil", "Ishita", "Rahul", "Kavya", "Arjun", "Pooja", "Siddharth", "Nandini", "Varun", "Shreya", "Manish", "Divya", "Tejas", "Ritika", "Harsha", "Lakshmi", "Abhishek", "Sanjana"];
const LAST = ["Sharma", "Reddy", "Iyer", "Patel", "Nair", "Gowda", "Kulkarni", "Rao", "Menon", "Shetty", "Hegde", "Joshi", "Verma", "Pillai"];
const GOALS = ["Software Development", "Data Analytics", "Core Engineering", "Product Management", "Cloud & DevOps", "Consulting", "Higher Studies"];

async function main() {
  console.log("Seeding…");

  // Admin
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD ?? "J2W@Admin2026", 10);
  const admin = await prisma.admin.upsert({
    where: { email: process.env.ADMIN_EMAIL ?? "krishna.paresh@joulestowatts.com" },
    update: { passwordHash },
    create: {
      email: process.env.ADMIN_EMAIL ?? "krishna.paresh@joulestowatts.com",
      name: "Krishna Paresh",
      passwordHash,
    },
  });

  // Questions
  for (const q of QUESTIONS) {
    await prisma.question.upsert({
      where: { id: q.id },
      update: { text: q.text, domain: q.domain, reversed: q.reversed },
      create: { id: q.id, text: q.text, domain: q.domain, reversed: q.reversed },
    });
  }

  // Demo college structure
  const college = await prisma.college.upsert({
    where: { code: "SIT-BLR" },
    update: {},
    create: { name: "Srinivas Institute of Technology", code: "SIT-BLR", city: "Bengaluru" },
  });

  const deptNames = ["Computer Science", "Electronics & Communication", "Mechanical", "Information Science"];
  const departments = [];
  for (const name of deptNames) {
    departments.push(
      await prisma.department.upsert({
        where: { collegeId_name: { collegeId: college.id, name } },
        update: {},
        create: { name, collegeId: college.id },
      })
    );
  }

  const batch = await prisma.batch.upsert({
    where: { collegeId_name: { collegeId: college.id, name: "2026 Placement Batch" } },
    update: {},
    create: { name: "2026 Placement Batch", year: 2026, collegeId: college.id },
  });

  const invite = await prisma.invite.upsert({
    where: { token: "demo-sit-2026" },
    update: {},
    create: {
      token: "demo-sit-2026",
      label: "SIT 2026 baseline assessment",
      phase: Phase.PRE,
      batchId: batch.id,
      createdById: admin.id,
    },
  });

  // Demo students + assessments
  const existing = await prisma.student.count({ where: { batchId: batch.id } });
  if (existing === 0) {
    for (let i = 0; i < 28; i++) {
      const fullName = `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`;
      const email = `${fullName.toLowerCase().replace(/\s+/g, ".")}${i}@student.sit.edu.in`;
      const dept = departments[i % departments.length];
      const base = rand();
      const profile = {
        COMMUNICATION: clamp(base + (rand() - 0.5) * 0.5, 0.05, 0.98),
        ANXIETY: clamp(base + (rand() - 0.5) * 0.6, 0.05, 0.98),
        THOUGHT: clamp(base + (rand() - 0.5) * 0.4, 0.05, 0.98),
        INTERVIEW: clamp(base + (rand() - 0.5) * 0.5, 0.05, 0.98),
      };

      const student = await prisma.student.create({
        data: {
          fullName,
          email,
          phone: `98${String(45000000 + Math.floor(rand() * 999999)).padStart(8, "0")}`,
          regNo: `1SI22${["CS", "EC", "ME", "IS"][i % 4]}${String(i + 1).padStart(3, "0")}`,
          gender: i % 3 === 0 ? "Female" : "Male",
          careerGoal: GOALS[Math.floor(rand() * GOALS.length)],
          targetRole: "Graduate Engineer Trainee",
          departmentId: dept.id,
          batchId: batch.id,
        },
      });

      const makeAssessment = async (phase: Phase, p: typeof profile, daysAgo: number) => {
        const answers = genAnswers(p);
        const r = computeScores(answers);
        const submittedAt = new Date(Date.now() - daysAgo * 86400000);
        await prisma.assessment.create({
          data: {
            studentId: student.id,
            inviteId: invite.id,
            phase,
            consentAt: new Date(submittedAt.getTime() - 20 * 60000),
            startedAt: new Date(submittedAt.getTime() - 15 * 60000),
            submittedAt,
            durationSec: 480 + Math.floor(rand() * 400),
            fullscreenExits: rand() > 0.85 ? 1 : 0,
            answers,
            commScore: r.domainScores.COMMUNICATION,
            anxietyScore: r.domainScores.ANXIETY,
            thoughtScore: r.domainScores.THOUGHT,
            interviewScore: r.domainScores.INTERVIEW,
            finalScore: r.finalScore,
            category: r.category.name,
            flagAnxiety: r.flags.anxietySupport,
            flagComm: r.flags.communicationSupport,
            flagInterview: r.flags.interviewBasics,
            flagHighPriority: r.flags.highPriority,
          },
        });
      };

      await makeAssessment(Phase.PRE, profile, 45 + Math.floor(rand() * 10));

      // ~40% have completed a post-training reassessment with improvement
      if (rand() < 0.4) {
        const improved = {
          COMMUNICATION: clamp(profile.COMMUNICATION + 0.1 + rand() * 0.2, 0.05, 0.98),
          ANXIETY: clamp(profile.ANXIETY + 0.1 + rand() * 0.25, 0.05, 0.98),
          THOUGHT: clamp(profile.THOUGHT + 0.05 + rand() * 0.2, 0.05, 0.98),
          INTERVIEW: clamp(profile.INTERVIEW + 0.1 + rand() * 0.25, 0.05, 0.98),
        };
        await makeAssessment(Phase.POST, improved, Math.floor(rand() * 6));
      }
    }
    console.log("Created 28 demo students with assessments.");
  }

  console.log("Seed complete.");
  console.log(`Admin login → ${admin.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
