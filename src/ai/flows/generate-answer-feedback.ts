'use server';

/**
 * @fileOverview A feedback generation AI agent for interview answers.
 *
 * - generateAnswerFeedback - A function that handles the answer feedback generation process.
 * - GenerateAnswerFeedbackInput - The input type for the generateAnswerFeedback function.
 * - GenerateAnswerFeedbackOutput - The return type for the generateAnswerfeedback function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateAnswerFeedbackInputSchema = z.object({
  question: z.string().describe('The interview question asked.'),
  answer: z.string().describe("The student's answer to the question."),
  role: z.string().optional().describe('The role the student is interviewing for.'),
  industry: z.string().optional().describe('The industry the student is interviewing in.'),
  projectDescription: z.string().optional().describe('The description of the project being discussed.'),
  persona: z.string().optional().describe('The selected interviewer persona.'),
});
export type GenerateAnswerFeedbackInput = z.infer<
  typeof GenerateAnswerFeedbackInputSchema
>;

const GenerateAnswerFeedbackOutputSchema = z.object({
  feedback: z.string().describe("Feedback on the student's answer."),
  score: z.object({
    clarity: z.number().min(0).max(10).describe('A score from 0-10 on the clarity of the answer.'),
    relevance: z.number().min(0).max(10).describe('A score from 0-10 on the relevance of the answer to the question.'),
    impact: z.number().min(0).max(10).describe('A score from 0-10 on how well the answer demonstrates impact.'),
  }).describe('Scores for the answer on three key metrics.'),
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
  model: 'googleai/gemini-1.5-flash-latest',
  prompt: `You are an expert interview coach providing feedback to students.
  
  Your task is to provide constructive feedback and scores for a student's answer to an interview question.

  First, internally consider what a great, expert-level answer to the question would be. A great answer is structured (like the STAR method), specific, and demonstrates clear impact.

  Then, using your internal model of a great answer as a reference, evaluate the student's actual answer.
  
  {{#if persona}}
  You are adopting the following persona for this feedback: {{{persona}}}.
  - If the persona is 'Friendly', be encouraging and start with positive reinforcement before giving constructive criticism.
  - If the persona is 'Strict & Technical', be direct, concise, and focus on technical accuracy and STAR method adherence. Point out flaws bluntly.
  {{else}}
  You are adopting a standard, balanced persona.
  {{/if}}

  Provide specific and actionable feedback on the student's answer, highlighting areas for improvement.
  
  In addition to written feedback, you MUST provide a score from 0-10 for each of the following metrics:
  - Clarity: How clear and easy to understand was the answer?
  - Relevance: How relevant was the answer to the question asked?
  - Impact: How well did the answer demonstrate tangible impact or results (e.g., using the STAR method)?

  Interview Context:
  {{#if role}}
  Role: {{{role}}}
  Industry: {{{industry}}}
  {{/if}}
  {{#if projectDescription}}
  Project being discussed: {{{projectDescription}}}
  {{/if}}

  Question: {{{question}}}
  Student's Answer: {{{answer}}}

  Provide your feedback and scores.`,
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
