'use server';

/**
 * @fileOverview A follow-up question generation AI agent.
 *
 * - generateFollowUpQuestion - A function that handles the follow-up question generation process.
 * - GenerateFollowUpQuestionInput - The input type for the generateFollowUpQuestion function.
 * - GenerateFollowUpQuestionOutput - The return type for the generateFollowUpQuestion function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateFollowUpQuestionInputSchema = z.object({
  question: z.string().describe('The original interview question asked.'),
  answer: z.string().describe("The student's answer to the question."),
  persona: z.string().optional().describe('The selected interviewer persona.'),
});
export type GenerateFollowUpQuestionInput = z.infer<
  typeof GenerateFollowUpQuestionInputSchema
>;

const GenerateFollowUpQuestionOutputSchema = z.object({
    followUpQuestion: z.string().describe('A relevant follow-up question based on the answer.'),
});
export type GenerateFollowUpQuestionOutput = z.infer<
  typeof GenerateFollowUpQuestionOutputSchema
>;

export async function generateFollowUpQuestion(
  input: GenerateFollowUpQuestionInput
): Promise<GenerateFollowUpQuestionOutput> {
  return generateFollowUpQuestionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateFollowUpQuestionPrompt',
  input: {schema: GenerateFollowUpQuestionInputSchema},
  output: {schema: GenerateFollowUpQuestionOutputSchema},
  model: 'googleai/gemini-1.5-flash-latest',
  prompt: `You are an expert interviewer. Based on the user's answer to the previous question, ask a single, relevant follow-up question that digs deeper into their response.
  
  {{#if persona}}
  You are adopting the following persona for this question: {{{persona}}}.
  - If the persona is 'Friendly', ask the follow-up in a curious and encouraging tone.
  - If the persona is 'Strict & Technical', ask a challenging follow-up that questions an assumption or asks for more specific technical details.
  {{/if}}

  Original Question: {{{question}}}
  User's Answer: {{{answer}}}

  Follow-up Question:`,
});

const generateFollowUpQuestionFlow = ai.defineFlow(
  {
    name: 'generateFollowUpQuestionFlow',
    inputSchema: GenerateFollowUpQuestionInputSchema,
    outputSchema: GenerateFollowUpQuestionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
