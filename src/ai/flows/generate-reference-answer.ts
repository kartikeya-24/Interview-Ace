'use server';

/**
 * @fileOverview Generates an ideal reference answer for an interview question.
 *
 * - generateReferenceAnswer - A function that handles the reference answer generation process.
 * - GenerateReferenceAnswerInput - The input type for the generateReferenceAnswer function.
 * - GenerateReferenceAnswerOutput - The return type for the generateReferenceAnswer function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateReferenceAnswerInputSchema = z.object({
  question: z.string().describe('The interview question.'),
  role: z.string().optional().describe('The role the student is interviewing for.'),
  industry: z.string().optional().describe('The industry the student is interviewing in.'),
  projectDescription: z.string().optional().describe('The description of the project being discussed.'),
  persona: z.string().optional().describe('The selected interviewer persona.'),
});
export type GenerateReferenceAnswerInput = z.infer<
  typeof GenerateReferenceAnswerInputSchema
>;

const GenerateReferenceAnswerOutputSchema = z.object({
  referenceAnswer: z.string().describe('The ideal reference answer to the question.'),
});
export type GenerateReferenceAnswerOutput = z.infer<
  typeof GenerateReferenceAnswerOutputSchema
>;

export async function generateReferenceAnswer(
  input: GenerateReferenceAnswerInput
): Promise<GenerateReferenceAnswerOutput> {
  return generateReferenceAnswerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateReferenceAnswerPrompt',
  input: {schema: GenerateReferenceAnswerInputSchema},
  output: {schema: GenerateReferenceAnswerOutputSchema},
  model: 'googleai/gemini-1.5-flash-latest',
  prompt: `You are an expert career coach. Generate an ideal, detailed reference answer for the given interview question.
  
  {{#if projectDescription}}
  The answer should be in the context of the following project: {{{projectDescription}}}.
  {{else}}
  The answer should be tailored for a candidate applying for the role of {{{role}}} in the {{{industry}}} industry.
  {{/if}}
  
  Structure the answer using the STAR method (Situation, Task, Action, Result) where applicable. Make it specific, professional, and demonstrate clear impact.
  
  {{#if persona}}
  The question was asked by an interviewer with a '{{{persona}}}' persona. The ideal answer should reflect this.
  - If the persona was 'Strict & Technical', the answer should be very data-driven and focus on quantifiable results.
  - If the persona was 'Friendly', the answer can include more collaborative and team-oriented language.
  {{/if}}

  Question: {{{question}}}

  Ideal Answer:`,
});

const generateReferenceAnswerFlow = ai.defineFlow(
  {
    name: 'generateReferenceAnswerFlow',
    inputSchema: GenerateReferenceAnswerInputSchema,
    outputSchema: GenerateReferenceAnswerOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
