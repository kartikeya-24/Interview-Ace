'use server';

/**
 * @fileOverview A feedback generation AI agent for interview answers.
 *
 * - generateAnswerFeedback - A function that handles the answer feedback generation process.
 * - GenerateAnswerFeedbackInput - The input type for the generateAnswerFeedback function.
 * - GenerateAnswerFeedbackOutput - The return type for the generateAnswerFeedback function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateAnswerFeedbackInputSchema = z.object({
  question: z.string().describe('The interview question asked.'),
  answer: z.string().describe('The student\'s answer to the question.'),
  role: z.string().describe('The role the student is interviewing for.'),
  industry: z.string().describe('The industry the student is interviewing in.'),
  referenceAnswer: z
    .string()
    .describe('An expert reference answer to the question.'),
});
export type GenerateAnswerFeedbackInput = z.infer<
  typeof GenerateAnswerFeedbackInputSchema
>;

const GenerateAnswerFeedbackOutputSchema = z.object({
  feedback: z.string().describe('Feedback on the student\'s answer.'),
  score: z.enum(["Needs Improvement", "Good", "Excellent"]).describe('A score for the answer based on the feedback.')
});
export type GenerateAnswerFeedbackOutput = z.infer<
  typeof GenerateAnswerFeedbackOutputSchema
>;

export async function generateAnswerFeedback(
  input: GenerateAnswerFeedbackInput
): Promise<GenerateAnswerFeedbackOutput> {
  return generateAnswerFeedbackFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateAnswerFeedbackPrompt',
  input: {schema: GenerateAnswerFeedbackInputSchema},
  output: {schema: GenerateAnswerFeedbackOutputSchema},
  prompt: `You are an expert interview coach providing feedback to students.

  You will provide feedback on the student's answer, highlighting areas for improvement based on the reference answer and the job they are applying for. Be specific and actionable.
  
  After providing feedback, assign a score: "Excellent" for a perfect or near-perfect answer, "Good" for a solid answer that could be improved, or "Needs Improvement" for an answer that has significant flaws.

  Question: {{{question}}}
  Student's Answer: {{{answer}}}
  Role: {{{role}}}
  Industry: {{{industry}}}
  Reference Answer: {{{referenceAnswer}}}

  Feedback:`,
});

const generateAnswerFeedbackFlow = ai.defineFlow(
  {
    name: 'generateAnswerFeedbackFlow',
    inputSchema: GenerateAnswerFeedbackInputSchema,
    outputSchema: GenerateAnswerFeedbackOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
