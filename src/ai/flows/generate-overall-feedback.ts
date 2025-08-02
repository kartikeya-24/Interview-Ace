'use server';

/**
 * @fileOverview A feedback generation AI agent for overall interview performance.
 *
 * - generateOverallFeedback - A function that handles the overall feedback generation process.
 * - GenerateOverallFeedbackInput - The input type for the generateOverallFeedback function.
 * - GenerateOverallFeedbackOutput - The return type for the generateOverallFeedback function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { Score } from '@/components/interview/types';

const InterviewSessionSchema = z.object({
    question: z.string().describe('The interview question asked.'),
    answer: z.string().describe("The student's answer to the question."),
    feedback: z.string().describe("AI feedback on the student's answer."),
    score: z.object({
      clarity: z.number(),
      relevance: z.number(),
      impact: z.number(),
    }).optional(),
});
export type InterviewSession = z.infer<typeof InterviewSessionSchema>;


const GenerateOverallFeedbackInputSchema = z.object({
  sessions: z.array(InterviewSessionSchema).describe('An array of interview session objects, each containing a question, answer, and feedback.'),
  role: z.string().describe('The role the student is interviewing for.'),
  industry: z.string().describe('The industry the student is interviewing in.'),
});
export type GenerateOverallFeedbackInput = z.infer<
  typeof GenerateOverallFeedbackInputSchema
>;

const GenerateOverallFeedbackOutputSchema = z.object({
  feedback: z.string().describe('A comprehensive summary of the interview performance, including strengths, areas for improvement, and an overall score or assessment.'),
});
export type GenerateOverallFeedbackOutput = z.infer<
  typeof GenerateOverallFeedbackOutputSchema
>;

export async function generateOverallFeedback(
  input: GenerateOverallFeedbackInput
): Promise<GenerateOverallFeedbackOutput> {
  return generateOverallFeedbackFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateOverallFeedbackPrompt',
  input: {schema: GenerateOverallFeedbackInputSchema},
  output: {schema: GenerateOverallFeedbackOutputSchema},
  model: 'googleai/gemini-1.5-flash-latest',
  prompt: `You are an expert interview coach providing a final summary to a student after a mock interview session.

  Based on the entire interview session provided, generate a comprehensive overview of the candidate's performance.

  Your summary should:
  1.  Start with an encouraging opening statement.
  2.  Identify 2-3 key strengths, referencing specific examples from their answers and their scores.
  3.  Identify 2-3 primary areas for improvement, again referencing specific examples and scores.
  4.  Provide actionable advice on how to address the areas for improvement.
  5.  Conclude with a positive and motivational closing statement.

  Role: {{{role}}}
  Industry: {{{industry}}}
  
  Interview Transcript and Feedback:
  {{#each sessions}}
  ---
  Question: {{{this.question}}}
  Answer: {{{this.answer}}}
  Feedback Given: {{{this.feedback}}}
  {{#if this.score}}
  Scores -> Clarity: {{this.score.clarity}}/10, Relevance: {{this.score.relevance}}/10, Impact: {{this.score.impact}}/10
  {{/if}}
  ---
  {{/each}}

  Overall Summary Feedback:`,
});

const generateOverallFeedbackFlow = ai.defineFlow(
  {
    name: 'generateOverallFeedbackFlow',
    inputSchema: GenerateOverallFeedbackInputSchema,
    outputSchema: GenerateOverallFeedbackOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
