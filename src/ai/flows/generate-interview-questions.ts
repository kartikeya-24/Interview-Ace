'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating interview questions based on a specified role and industry.
 *
 * The flow takes role and industry as input and returns a list of interview questions.
 * @param {GenerateInterviewQuestionsInput} input - The input for generating interview questions.
 * @returns {Promise<GenerateInterviewQuestionsOutput>} A promise that resolves to the generated interview questions.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateInterviewQuestionsInputSchema = z.object({
  role: z.string().describe('The role for which interview questions should be generated.'),
  industry: z.string().describe('The industry for which interview questions should be generated.'),
  numberOfQuestions: z.number().describe('The number of interview questions to generate.'),
  company: z.string().optional().describe('The company the candidate is applying to.'),
  persona: z.string().optional().describe('The selected interviewer persona.'),
});

export type GenerateInterviewQuestionsInput = z.infer<typeof GenerateInterviewQuestionsInputSchema>;

const GenerateInterviewQuestionsOutputSchema = z.object({
  questions: z.array(z.string()).describe('An array of generated interview questions.'),
});

export type GenerateInterviewQuestionsOutput = z.infer<typeof GenerateInterviewQuestionsOutputSchema>;

export async function generateInterviewQuestions(input: GenerateInterviewQuestionsInput): Promise<GenerateInterviewQuestionsOutput> {
  return generateInterviewQuestionsFlow(input);
}

const generateInterviewQuestionsPrompt = ai.definePrompt({
  name: 'generateInterviewQuestionsPrompt',
  input: {schema: GenerateInterviewQuestionsInputSchema},
  output: {schema: GenerateInterviewQuestionsOutputSchema},
  model: 'googleai/gemini-1.5-flash-latest',
  prompt: `You are an expert career coach specializing in interview preparation.
  
  {{#if persona}}
  You are adopting the following persona for this interview: {{{persona}}}.
  - If the persona is 'Friendly', generate questions that are more open-ended and behavioral.
  - If the persona is 'Strict & Technical', generate more challenging, multi-part technical or situational questions.
  {{else}}
  You are adopting a standard, balanced persona.
  {{/if}}

  Generate a list of {{numberOfQuestions}} interview questions for a candidate applying for the role of {{role}} in the {{industry}} industry.
  
  Incorporate common behavioral questions, technical questions (if applicable to the role), and questions designed to assess the candidate's understanding of the industry.
  
  {{#if company}}
  The candidate is applying to {{company}}. Tailor some questions to be specific to that company's known interview style, culture, and products.
  {{/if}}

  Format the output as a JSON object with a "questions" field containing an array of strings, where each string is an interview question.`,
});

const generateInterviewQuestionsFlow = ai.defineFlow(
  {
    name: 'generateInterviewQuestionsFlow',
    inputSchema: GenerateInterviewQuestionsInputSchema,
    outputSchema: GenerateInterviewQuestionsOutputSchema,
  },
  async input => {
    const {output} = await generateInterviewQuestionsPrompt(input);
    return output!;
  }
);
