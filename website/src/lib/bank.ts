// Problem bank: scored self-check questions feeding the mastery tracker,
// with JSON + CSV export (also consumed by verify.mjs as a build artifact audit).
export type BankQuestion = {
  id: string;
  module: string;
  kind: 'mc' | 'short';
  question: string;
  options?: string[];
  answer: string;
  explanation: string;
  pitfall?: string;
};

export type ProblemBank = {
  kind: 'dfx-problem-bank';
  version: 1;
  questions: BankQuestion[];
};

export function isAnswerCorrect(q: BankQuestion, response: string): boolean {
  return response.trim().toLowerCase() === q.answer.trim().toLowerCase();
}

export function bankToCsv(bank: ProblemBank): string {
  const rows = [['id', 'module', 'kind', 'question', 'answer', 'explanation']];
  for (const q of bank.questions) {
    rows.push([q.id, q.module, q.kind, q.question, q.answer, q.explanation]);
  }
  return rows.map((r) => r.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
}

export function bankToStudySheet(bank: ProblemBank, limit: number): BankQuestion[] {
  return bank.questions.slice(0, limit);
}
