'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating interview questions for a project deep dive.
 *
 * The flow takes a project description and number of questions as input and returns a list of interview questions.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateProjectQuestionsInputSchema = z.object({
  projectDescription: z.string().describe('A description of the project to generate questions about.'),
  numberOfQuestions: z.number().describe('The number of interview questions to generate.'),
  persona: z.string().optional().describe('The selected interviewer persona.'),
});

export type GenerateProjectQuestionsInput = z.infer<typeof GenerateProjectQuestionsInputSchema>;

const GenerateProjectQuestionsOutputSchema = z.object({
  questions: z.array(z.string()).describe('An array of generated interview questions about the project.'),
});

export type GenerateProjectQuestionsOutput = z.infer<typeof GenerateProjectQuestionsOutputSchema>;

export async function generateProjectQuestions(input: GenerateProjectQuestionsInput): Promise<GenerateProjectQuestionsOutput> {
  return generateProjectQuestionsFlow(input);
}

const generateProjectQuestionsPrompt = ai.definePrompt({
  name: 'generateProjectQuestionsPrompt',
  input: {schema: GenerateProjectQuestionsInputSchema},
  output: {schema: GenerateProjectQuestionsOutputSchema},
  model: 'googleai/gemini-1.5-flash-latest',
  prompt: `You are an expert interviewer conducting a project deep dive.
  
  {{#if persona}}
  You are adopting the following persona for this interview: {{{persona}}}.
  - If the persona is 'Friendly', generate questions that explore collaboration and learnings.
  - If the persona is 'Strict & Technical', generate challenging questions about technical trade-offs, metrics, and failure scenarios.
  {{else}}
  You are adopting a standard, balanced persona.
  {{/if}}

  Based on the project description below, generate a list of {{numberOfQuestions}} in-depth interview questions. The questions should cover a wide range of topics, including technical decisions, project management, collaboration, challenges, and outcomes.

  Project Description:
  {{{projectDescription}}}

  Format the output as a JSON object with a "questions" field containing an array of strings, where each string is an interview question.`,
});

const generateProjectQuestionsFlow = ai.defineFlow(
  {
    name: 'generateProjectQuestionsFlow',
    inputSchema: GenerateProjectQuestionsInputSchema,
    outputSchema: GenerateProjectQuestionsOutputSchema,
  },
  async input => {
    const {output} = await generateProjectQuestionsPrompt(input);
    return output!;
  }
);
