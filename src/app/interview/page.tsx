
'use client';

import { useState, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast"
import { getInterviewQuestions, getReferenceAnswer, getAllFeedback } from '@/app/actions';

import type { InterviewSession } from '@/components/interview/types';
import { InterviewHeader } from '@/components/interview/interview-header';
import { InterviewSetup } from '@/components/interview/interview-setup';
import { InterviewProgress } from '@/components/interview/interview-progress';
import { InterviewReview } from '@/components/interview/interview-review';
import { Skeleton } from '@/components/ui/skeleton';

type InterviewStep = 'setup' | 'interview' | 'review' | 'loading';
type InterviewType = 'general' | 'project';

export default function InterviewPage() {
  const [step, setStep] = useState<InterviewStep>('setup');
  const [interviewType, setInterviewType] = useState<InterviewType>('general');
  const [role, setRole] = useState('');
  const [industry, setIndustry] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [persona, setPersona] = useState('Standard');
  const [pageKey, setPageKey] = useState<number | null>(null);


  useEffect(() => {
    // This ensures this code runs only on the client, avoiding hydration mismatches.
    setPageKey(Math.random());
  }, []);

  const { toast } = useToast();

  const handleApiError = (error: any, defaultMessage: string) => {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (errorMessage.includes('429') || /quota/i.test(errorMessage)) {
      toast({
        variant: "destructive",
        title: "API Quota Exceeded",
        description: "Your Google AI API key has reached its free tier limit. Please generate a new key in a new project from the Google AI Studio and update your .env file.",
        duration: 10000,
      });
    } else if (errorMessage.includes('GEMINI_API_KEY is not defined')) {
       toast({
        variant: "destructive",
        title: "API Key Missing",
        description: "Your GEMINI_API_KEY is missing. Please add it to your .env file.",
        duration: 10000,
      });
    } else {
       toast({
        variant: "destructive",
        title: "Error",
        description: defaultMessage,
      });
    }
  }

  const handleStartInterview = async (values: {
    interviewType: InterviewType,
    role: string,
    industry: string,
    company?: string,
    projectDescription: string,
    numberOfQuestions: string,
    persona: string
  }) => {
    setStep('loading');
    setInterviewType(values.interviewType);
    setRole(values.role);
    setIndustry(values.industry);
    setProjectDescription(values.projectDescription);
    setPersona(values.persona);

    try {
      const numberOfQuestions = parseInt(values.numberOfQuestions, 10);
      const params = values.interviewType === 'general' ? {
        interviewType: 'general' as const,
        role: values.role,
        industry: values.industry,
        company: values.company,
        numberOfQuestions: numberOfQuestions,
        persona: values.persona
      } : {
        interviewType: 'project' as const,
        projectDescription: values.projectDescription,
        numberOfQuestions: numberOfQuestions,
        persona: values.persona
      }

      const { questions } = await getInterviewQuestions(params);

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
      handleApiError(error, "Failed to generate interview questions. Please try again later.");
      setStep('setup');
    }
  };

  const handleAnswerSubmit = (answer: string) => {
    const currentSession = sessions[currentQuestionIndex];
    if (!currentSession) return;

    let newSessions = [...sessions];
    newSessions[currentQuestionIndex] = { ...currentSession, answer };
    setSessions(newSessions);

    if (currentQuestionIndex < sessions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      generateAllFeedback(newSessions);
    }
  }
  
  const handleShowIdealAnswer = async () => {
    const currentSession = sessions[currentQuestionIndex];
    if (!currentSession) return;
    
    try {
        const params = interviewType === 'general' ? {
          interviewType: 'general' as const,
          question: currentSession.question,
          role,
          industry,
          persona,
        } : {
          interviewType: 'project' as const,
          question: currentSession.question,
          projectDescription,
          persona,
        };

        const { referenceAnswer } = await getReferenceAnswer(params);
        const updatedSessions = [...sessions];
        updatedSessions[currentQuestionIndex] = { ...currentSession, referenceAnswer };
        setSessions(updatedSessions);
    } catch (error) {
         handleApiError(error, "Failed to generate the ideal answer. Please try again.");
    }
  };
  
  const generateAllFeedback = async (finalSessions: InterviewSession[]) => {
    setStep('loading');
    
    try {
      const params = {
        sessions: finalSessions.map(({ question, answer }) => ({ question, answer })),
        persona,
        role: interviewType === 'general' ? role : undefined,
        industry: interviewType === 'general' ? industry : undefined,
        projectDescription: interviewType === 'project' ? projectDescription : undefined,
      };

      const { allFeedback } = await getAllFeedback(params);

      const sessionsWithFeedback = finalSessions.map((session, index) => {
        const feedbackData = allFeedback[index];
        return {
          ...session,
          feedback: feedbackData?.feedback || "Sorry, I couldn't generate feedback for this answer.",
          score: feedbackData?.score
        };
      });
      
      setSessions(sessionsWithFeedback);

    } catch (error) {
       handleApiError(error, "An error occurred while generating your feedback.");
       const sessionsWithErrorMessage = finalSessions.map(s => ({...s, feedback: "Sorry, I couldn't generate feedback for this answer."}));
       setSessions(sessionsWithErrorMessage);
    } finally {
        setStep('review');
    }
  }

  const handleRestart = () => {
    setSessions([]);
    setRole('');
    setIndustry('');
    setProjectDescription('');
    setCurrentQuestionIndex(0);
    setPersona('Standard');
    setInterviewType('general');
    setStep('setup');
    setPageKey(Math.random());
  };

  const renderContent = () => {
    if (pageKey === null) {
        return null; // Don't render until the client-side key is generated
    }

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
            onShowIdealAnswer={handleShowIdealAnswer}
          />
        );
      case 'review':
        return (
          <InterviewReview
            sessions={sessions}
            role={role}
            industry={industry}
            onRestart={handleRestart}
            interviewType={interviewType}
            projectDescription={projectDescription}
          />
        );
      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-start bg-background p-4">
      <InterviewHeader />
      <div key={pageKey} className="w-full flex-grow flex items-start justify-center pt-8">
        {renderContent()}
      </div>
    </main>
  );
}
