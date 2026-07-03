import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/db";
import { QType } from "@prisma/client";

interface Row {
  No?: number | string;
  Type?: string;
  Question?: string;
  OptionA?: string;
  OptionB?: string;
  OptionC?: string;
  OptionD?: string;
  OptionE?: string;
  CorrectOption?: string;
  Marks?: number | string;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const test = await prisma.test.findUnique({ where: { id } });
  if (!test) return NextResponse.json({ error: "Test not found." }, { status: 404 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Upload an .xlsx file in the 'file' field." }, { status: 400 });
  }

  let rows: Row[];
  try {
    const wb = XLSX.read(await file.arrayBuffer());
    const sheetName = wb.SheetNames.includes("Questions") ? "Questions" : wb.SheetNames[0];
    rows = XLSX.utils.sheet_to_json<Row>(wb.Sheets[sheetName], { defval: "" });
  } catch {
    return NextResponse.json({ error: "Could not read the file — is it a valid .xlsx?" }, { status: 400 });
  }

  if (!rows.length) return NextResponse.json({ error: "The sheet has no data rows." }, { status: 400 });

  const errors: string[] = [];
  const parsed: {
    type: QType;
    text: string;
    options?: string[];
    correctIndex: number | null;
    marks: number;
  }[] = [];

  rows.forEach((row, i) => {
    const line = i + 2; // 1-based + header row
    const type = String(row.Type ?? "").trim().toUpperCase();
    const text = String(row.Question ?? "").trim();
    if (!type && !text) return; // skip empty rows
    if (!["MCQ", "TEXT", "LIKERT"].includes(type)) {
      errors.push(`Row ${line}: Type must be MCQ, TEXT or LIKERT (got "${row.Type}").`);
      return;
    }
    if (text.length < 3) {
      errors.push(`Row ${line}: Question text is missing.`);
      return;
    }

    if (type === "MCQ") {
      const options = [row.OptionA, row.OptionB, row.OptionC, row.OptionD, row.OptionE]
        .map((o) => String(o ?? "").trim())
        .filter(Boolean);
      if (options.length < 2) {
        errors.push(`Row ${line}: MCQ needs at least OptionA and OptionB.`);
        return;
      }
      const correctRaw = String(row.CorrectOption ?? "").trim().toUpperCase();
      let correctIndex: number | null = null;
      if (correctRaw) {
        correctIndex = correctRaw.charCodeAt(0) - 65; // A→0
        if (correctIndex < 0 || correctIndex >= options.length) {
          errors.push(`Row ${line}: CorrectOption "${correctRaw}" does not match a filled option.`);
          return;
        }
      }
      const marks = Number(row.Marks) || 1;
      parsed.push({ type: "MCQ", text, options, correctIndex, marks });
    } else {
      parsed.push({ type: type as QType, text, correctIndex: null, marks: 0 });
    }
  });

  if (errors.length) {
    return NextResponse.json({ error: errors.slice(0, 8).join(" ") }, { status: 400 });
  }
  if (!parsed.length) {
    return NextResponse.json({ error: "No valid question rows found." }, { status: 400 });
  }

  const last = await prisma.testQuestion.findFirst({
    where: { testId: id },
    orderBy: { order: "desc" },
  });
  let order = last?.order ?? 0;

  await prisma.testQuestion.createMany({
    data: parsed.map((q) => ({
      testId: id,
      order: ++order,
      type: q.type,
      text: q.text,
      options: q.options,
      correctIndex: q.correctIndex,
      marks: q.marks,
    })),
  });

  return NextResponse.json({ imported: parsed.length });
}
