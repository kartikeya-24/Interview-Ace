'use server';

import { generateInterviewQuestions } from '@/ai/flows/generate-interview-questions';
import { generateProjectQuestions } from '@/ai/flows/generate-project-questions';
import { generateAnswerFeedback } from '@/ai/flows/generate-answer-feedback';
import { generateOverallFeedback } from '@/ai/flows/generate-overall-feedback';
import { generateFollowUpQuestion } from '@/ai/flows/generate-follow-up-question';
import { generateReferenceAnswer } from '@/ai/flows/generate-reference-answer';
import type { GenerateInterviewQuestionsOutput } from '@/ai/flows/generate-interview-questions';
import type { GenerateProjectQuestionsOutput } from '@/ai/flows/generate-project-questions';
import type { GenerateAnswerFeedbackOutput } from '@/ai/flows/generate-answer-feedback';
import type { GenerateOverallFeedbackOutput, InterviewSession } from '@/ai/flows/generate-overall-feedback';
import type { GenerateFollowUpQuestionOutput } from '@/ai/flows/generate-follow-up-question';
import type { GenerateReferenceAnswerOutput } from '@/ai/flows/generate-reference-answer';

type InterviewQuestionRequest = {
  interviewType: 'general';
  role: string;
  industry: string;
  company?: string;
} | {
  interviewType: 'project';
  projectDescription: string;
}

type CommonQuestionParams = {
    numberOfQuestions: number;
    persona: string;
}

export async function getInterviewQuestions(
  params: InterviewQuestionRequest & CommonQuestionParams
): Promise<GenerateInterviewQuestionsOutput | GenerateProjectQuestionsOutput> {
  const { numberOfQuestions, persona } = params;

  if (params.interviewType === 'project') {
    if (!params.projectDescription) {
        throw new Error('Project description is required for a project deep dive.');
    }
    return await generateProjectQuestions({
        projectDescription: params.projectDescription,
        numberOfQuestions,
        persona
    });
  }

  if (!params.role || !params.industry) {
    throw new Error('Role and industry are required for a general interview.');
  }
  return await generateInterviewQuestions({ 
    role: params.role,
    industry: params.industry,
    numberOfQuestions, 
    company: params.company, 
    persona 
  });
}

type AnswerFeedbackRequest = {
    question: string;
    answer: string;
    persona: string;
} & ({
  interviewType: 'general';
  role: string;
  industry: string;
} | {
  interviewType: 'project';
  projectDescription: string;
})

export async function getAnswerFeedback(
  params: AnswerFeedbackRequest
): Promise<GenerateAnswerFeedbackOutput> {
  const { question, answer, persona } = params;
  
  const referenceAnswerResult = await generateReferenceAnswer({
    question,
    role: params.interviewType === 'general' ? params.role : undefined,
    industry: params.interviewType === 'general' ? params.industry : undefined,
    projectDescription: params.interviewType === 'project' ? params.projectDescription : undefined,
    persona,
  });

  return await generateAnswerFeedback({
    question,
    answer,
    role: params.interviewType === 'general' ? params.role : undefined,
    industry: params.interviewType === 'general' ? params.industry : undefined,
    projectDescription: params.interviewType === 'project' ? params.projectDescription : undefined,
    referenceAnswer: referenceAnswerResult.referenceAnswer,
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

type ReferenceAnswerRequest = {
    question: string;
    persona: string;
} & ({
  interviewType: 'general';
  role: string;
  industry: string;
} | {
  interviewType: 'project';
  projectDescription: string;
})

export async function getReferenceAnswer(
  params: ReferenceAnswerRequest
): Promise<GenerateReferenceAnswerOutput> {
  const { question, persona } = params;

  return await generateReferenceAnswer({
    question,
    role: params.interviewType === 'general' ? params.role : undefined,
    industry: params.interviewType === 'general' ? params.industry : undefined,
    projectDescription: params.interviewType === 'project' ? params.projectDescription : undefined,
    persona
  });
}
