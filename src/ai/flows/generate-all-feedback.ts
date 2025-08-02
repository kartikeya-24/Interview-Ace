'use server';

/**
 * @fileOverview A feedback generation AI agent for an entire interview session.
 *
 * - generateAllFeedback - A function that handles feedback generation for multiple Q&A pairs.
 * - GenerateAllFeedbackInput - The input type for the generateAllFeedback function.
 * - GenerateAllFeedbackOutput - The return type for the generateAllFeedback function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const FeedbackSchema = z.object({
  feedback: z.string().describe("Feedback on the student's answer."),
  score: z.object({
    clarity: z.number().min(0).max(10).describe('A score from 0-10 on the clarity of the answer.'),
    relevance: z.number().min(0).max(10).describe('A score from 0-10 on the relevance of the answer to the question.'),
    impact: z.number().min(0).max(10).describe('A score from 0-10 on how well the answer demonstrates impact.'),
  }).describe('Scores for the answer on three key metrics.'),
});

const SessionSchema = z.object({
    question: z.string(),
    answer: z.string(),
});

export const GenerateAllFeedbackInputSchema = z.object({
  sessions: z.array(SessionSchema).describe("An array of question and answer pairs from the interview."),
  role: z.string().optional().describe('The role the student is interviewing for.'),
  industry: z.string().optional().describe('The industry the student is interviewing in.'),
  projectDescription: z.string().optional().describe('The description of the project being discussed.'),
  persona: z.string().optional().describe('The selected interviewer persona.'),
});
export type GenerateAllFeedbackInput = z.infer<
  typeof GenerateAllFeedbackInputSchema
>;

const GenerateAllFeedbackOutputSchema = z.object({
  allFeedback: z.array(FeedbackSchema).describe('An array of feedback objects, one for each session provided in the input.'),
});
export type GenerateAllFeedbackOutput = z.infer<
  typeof GenerateAllFeedbackOutputSchema
>;

export async function generateAllFeedback(
  input: GenerateAllFeedbackInput
): Promise<GenerateAllFeedbackOutput> {
  return generateAllFeedbackFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateAllFeedbackPrompt',
  input: {schema: GenerateAllFeedbackInputSchema},
  output: {schema: GenerateAllFeedbackOutputSchema},
  model: 'googleai/gemini-1.5-flash-latest',
  prompt: `You are an expert interview coach providing feedback to students.
  
  Your task is to provide constructive feedback and scores for a series of answers to interview questions. For each question and answer pair, you will provide detailed feedback and three scores.

  For each answer, first, internally consider what a great, expert-level answer to the question would be. A great answer is structured (like the STAR method), specific, and demonstrates clear impact.

  Then, using your internal model of a great answer as a reference, evaluate the student's actual answer.
  
  {{#if persona}}
  You are adopting the following persona for this feedback: {{{persona}}}.
  - If the persona is 'Friendly', be encouraging and start with positive reinforcement before giving constructive criticism.
  - If the persona is 'Strict & Technical', be direct, concise, and focus on technical accuracy and STAR method adherence. Point out flaws bluntly.
  {{else}}
  You are adopting a standard, balanced persona.
  {{/if}}

  For each session, provide specific and actionable feedback. In addition, you MUST provide a score from 0-10 for each of the following metrics:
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

  Here is the list of questions and answers:
  {{#each sessions}}
  ---
  Question: {{{this.question}}}
  Student's Answer: {{{this.answer}}}
  ---
  {{/each}}

  Provide your feedback and scores for each session in an array.`,
});

const generateAllFeedbackFlow = ai.defineFlow(
  {
    name: 'generateAllFeedbackFlow',
    inputSchema: GenerateAllFeedbackInputSchema,
    outputSchema: GenerateAllFeedbackOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
