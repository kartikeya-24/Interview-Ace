'use server';

import { generateInterviewQuestions } from '@/ai/flows/generate-interview-questions';
import { generateAnswerFeedback } from '@/ai/flows/generate-answer-feedback';
import type { GenerateInterviewQuestionsOutput } from '@/ai/flows/generate-interview-questions';
import type { GenerateAnswerFeedbackOutput } from '@/ai/flows/generate-answer-feedback';

export async function getInterviewQuestions(
  role: string,
  industry: string
): Promise<GenerateInterviewQuestionsOutput> {
  if (!role || !industry) {
    throw new Error('Role and industry are required.');
  }
  return await generateInterviewQuestions({ role, industry });
}

export async function getAnswerFeedback(
  question: string,
  answer: string,
  role: string,
  industry: string
): Promise<GenerateAnswerFeedbackOutput> {
  if (!question || !answer || !role || !industry) {
    throw new Error('Question, answer, role, and industry are required.');
  }
  
  const referenceAnswer = `A strong answer for the role of '${role}' in the '${industry}' industry should ideally use the STAR method (Situation, Task, Action, Result). It should be specific, providing concrete examples that demonstrate the required skills. The candidate should connect their experience directly to the job description, showing a clear understanding of the company's needs and the industry context. It's crucial to be concise, confident, and articulate.`;

  return await generateAnswerFeedback({
    question,
    answer,
    role,
    industry,
    referenceAnswer,
  });
}
