'use client';

import { useState } from 'react';
import { useToast } from "@/hooks/use-toast"
import { getInterviewQuestions, getAnswerFeedback } from '@/app/actions';

import type { InterviewSession } from '@/components/interview/types';
import { InterviewHeader } from '@/components/interview/interview-header';
import { InterviewSetup } from '@/components/interview/interview-setup';
import { InterviewProgress } from '@/components/interview/interview-progress';
import { InterviewReview } from '@/components/interview/interview-review';
import { Skeleton } from '@/components/ui/skeleton';

type InterviewStep = 'setup' | 'interview' | 'review' | 'loading';

export default function Home() {
  const [step, setStep] = useState<InterviewStep>('setup');
  const [role, setRole] = useState('');
  const [industry, setIndustry] = useState('');
  const [resume, setResume] = useState<string | undefined>('');
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  const { toast } = useToast();

  const handleStartInterview = async (role: string, industry: string, numberOfQuestions: number, resume?: string) => {
    setStep('loading');
    setRole(role);
    setIndustry(industry);
    setResume(resume);
    try {
      const { questions } = await getInterviewQuestions(role, industry, numberOfQuestions, resume);
      if (questions && questions.length > 0) {
        setSessions(questions.map(q => ({ question: q, answer: '', feedback: '' })));
        setCurrentQuestionIndex(0);
        setStep('interview');
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Could not generate questions. Please try different inputs.",
        });
        setStep('setup');
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to generate interview questions. Please try again later.",
      });
      setStep('setup');
    }
  };

  const handleAnswerSubmit = async (answer: string) => {
    const currentSession = sessions[currentQuestionIndex];
    if (!currentSession) return;

    const newSessions = [...sessions];
    newSessions[currentQuestionIndex] = { ...currentSession, answer };
    setSessions(newSessions);

    try {
      const { feedback } = await getAnswerFeedback(currentSession.question, answer, role, industry);
      const updatedSessions = [...newSessions];
      updatedSessions[currentQuestionIndex] = { ...newSessions[currentQuestionIndex], feedback };
      setSessions(updatedSessions);
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to generate feedback. Please try again.",
      });
       const updatedSessions = [...newSessions];
       updatedSessions[currentQuestionIndex] = { ...newSessions[currentQuestionIndex], feedback: "Sorry, I couldn't generate feedback for this answer." };
       setSessions(updatedSessions);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < sessions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      setStep('review');
    }
  };

  const handleRestart = () => {
    setSessions([]);
    setRole('');
    setIndustry('');
    setResume(undefined);
    setCurrentQuestionIndex(0);
    setStep('setup');
  };

  const renderContent = () => {
    switch (step) {
      case 'setup':
        return <InterviewSetup onSubmit={handleStartInterview} />;
      case 'loading':
        return (
          <div className="w-full max-w-2xl mx-auto space-y-8 animate-pulse">
            <Skeleton className="h-10 w-3/4 mx-auto" />
            <Skeleton className="h-6 w-1/2 mx-auto" />
            <div className="space-y-4 pt-6">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-1/4 mx-auto" />
            </div>
          </div>
        )
      case 'interview':
        return (
          <InterviewProgress
            key={currentQuestionIndex}
            session={sessions[currentQuestionIndex]}
            currentQuestionIndex={currentQuestionIndex}
            totalQuestions={sessions.length}
            onSubmitAnswer={handleAnswerSubmit}
            onNextQuestion={handleNextQuestion}
          />
        );
      case 'review':
        return (
          <InterviewReview
            sessions={sessions}
            role={role}
            industry={industry}
            onRestart={handleRestart}
          />
        );
      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-start bg-background p-4">
      <InterviewHeader />
      <div className="w-full flex-grow flex items-start justify-center pt-8">
        {renderContent()}
      </div>
    </main>
  );
}
