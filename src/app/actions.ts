'use server';

import { generateInterviewQuestions } from '@/ai/flows/generate-interview-questions';
import { generateAnswerFeedback } from '@/ai/flows/generate-answer-feedback';
import { generateOverallFeedback } from '@/ai/flows/generate-overall-feedback';
import { generateFollowUpQuestion } from '@/ai/flows/generate-follow-up-question';
import { generateReferenceAnswer } from '@/ai/flows/generate-reference-answer';
import { textToSpeech } from '@/ai/flows/text-to-speech';
import type { GenerateInterviewQuestionsOutput } from '@/ai/flows/generate-interview-questions';
import type { GenerateAnswerFeedbackOutput } from '@/ai/flows/generate-answer-feedback';
import type { GenerateOverallFeedbackOutput, InterviewSession } from '@/ai/flows/generate-overall-feedback';
import type { GenerateFollowUpQuestionOutput } from '@/ai/flows/generate-follow-up-question';
import type { GenerateReferenceAnswerOutput } from '@/ai/flows/generate-reference-answer';
import type { TextToSpeechOutput } from '@/ai/flows/text-to-speech';


export async function getInterviewQuestions(
  role: string,
  industry: string,
  numberOfQuestions: number,
  persona: string,
  company?: string,
): Promise<GenerateInterviewQuestionsOutput> {
  if (!role || !industry) {
    throw new Error('Role and industry are required.');
  }
  return await generateInterviewQuestions({ role, industry, numberOfQuestions, company, persona });
}

export async function getAnswerFeedback(
  question: string,
  answer: string,
  role: string,
  industry: string,
  persona: string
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
    persona,
  });
}

export async function getOverallFeedback(
  sessions: InterviewSession[],
  role: string,
  industry: string
): Promise<GenerateOverallFeedbackOutput> {
  if (!sessions || sessions.length === 0 || !role || !industry) {
    throw new Error('Sessions, role, and industry are required.');
  }

  return await generateOverallFeedback({
    sessions,
    role,
    industry,
  });
}

export async function getFollowUpQuestion(
    question: string,
    answer: string,
    persona: string,
): Promise<GenerateFollowUpQuestionOutput> {
    if(!question || !answer) {
        throw new Error('Question and answer are required.');
    }

    return await generateFollowUpQuestion({question, answer, persona});
}

export async function getReferenceAnswer(
  question: string,
  role: string,
  industry: string,
  persona: string
): Promise<GenerateReferenceAnswerOutput> {
  if (!question || !role || !industry) {
    throw new Error('Question, role, and industry are required.');
  }

  return await generateReferenceAnswer({
    question,
    role,
    industry,
    persona
  });
}

export async function getAudioForText(
    text: string,
    persona: string,
): Promise<TextToSpeechOutput> {
    if (!text) {
        throw new Error('Text is required to generate audio.');
    }
    return await textToSpeech({ text, persona });
}
