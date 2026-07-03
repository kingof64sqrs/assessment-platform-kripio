import { NextResponse } from "next/server";
import * as XLSX from "xlsx";

export const dynamic = "force-dynamic";

/** Downloadable Excel template for bulk question upload. */
export async function GET() {
  const wb = XLSX.utils.book_new();

  const questions = [
    {
      "No": 1,
      "Type": "MCQ",
      "Question": "Which data structure works on FIFO (First In, First Out)?",
      "OptionA": "Stack",
      "OptionB": "Queue",
      "OptionC": "Tree",
      "OptionD": "Graph",
      "OptionE": "",
      "CorrectOption": "B",
      "Marks": 1,
    },
    {
      "No": 2,
      "Type": "MCQ",
      "Question": "What does SQL stand for?",
      "OptionA": "Structured Query Language",
      "OptionB": "Simple Question Language",
      "OptionC": "Sequential Query Logic",
      "OptionD": "Standard Quality Language",
      "OptionE": "",
      "CorrectOption": "A",
      "Marks": 2,
    },
    {
      "No": 3,
      "Type": "TEXT",
      "Question": "Describe a project you built and the biggest challenge you solved in it.",
      "OptionA": "",
      "OptionB": "",
      "OptionC": "",
      "OptionD": "",
      "OptionE": "",
      "CorrectOption": "",
      "Marks": "",
    },
    {
      "No": 4,
      "Type": "LIKERT",
      "Question": "I feel confident explaining my final-year project to an interviewer.",
      "OptionA": "",
      "OptionB": "",
      "OptionC": "",
      "OptionD": "",
      "OptionE": "",
      "CorrectOption": "",
      "Marks": "",
    },
  ];

  const ws = XLSX.utils.json_to_sheet(questions);
  ws["!cols"] = [
    { wch: 5 }, { wch: 8 }, { wch: 70 },
    { wch: 28 }, { wch: 28 }, { wch: 28 }, { wch: 28 }, { wch: 28 },
    { wch: 14 }, { wch: 7 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Questions");

  const instructions = [
    ["How to use this template"],
    [""],
    ["1. Fill one question per row in the 'Questions' sheet. Keep the header row unchanged."],
    ["2. Type must be one of: MCQ, TEXT, LIKERT."],
    ["   • MCQ    — multiple choice. Fill OptionA–OptionE (min 2 options), set CorrectOption (A–E) and Marks."],
    ["   • TEXT   — free text-box answer, reviewed manually by the trainer (not auto-scored)."],
    ["   • LIKERT — 5-point agreement scale (Strongly Disagree → Strongly Agree), used for self-assessment items."],
    ["3. CorrectOption may be left blank for an un-scored MCQ (e.g. opinion polls)."],
    ["4. Marks defaults to 1 when blank on scored MCQs."],
    ["5. Rows are imported in the order of the 'No' column."],
    ["6. Save as .xlsx and upload via Admin → Tests → your test → 'Import from Excel'."],
    ["7. Re-uploading ADDS questions to the test — delete existing ones first if you want to replace."],
  ];
  const wsInfo = XLSX.utils.aoa_to_sheet(instructions);
  wsInfo["!cols"] = [{ wch: 110 }];
  XLSX.utils.book_append_sheet(wb, wsInfo, "Instructions");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="question-upload-template.xlsx"',
    },
  });
}
