export type Score = {
    clarity: number;
    relevance: number;
    impact: number;
};

export type InterviewSession = {
  question: string;
  answer: string;
  feedback: string;
  isFollowUp?: boolean;
  score?: Score;
  referenceAnswer?: string;
  questionAudio?: string;
};
