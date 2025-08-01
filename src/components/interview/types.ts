export type InterviewSessionScore = "Needs Improvement" | "Good" | "Excellent";

export type InterviewSession = {
  question: string;
  answer: string;
  feedback: string;
  isFollowUp?: boolean;
  score?: InterviewSessionScore;
};
