
'use client';

import { useState } from 'react';
import { useToast } from "@/hooks/use-toast"
import { getInterviewQuestions, getAnswerFeedback, getFollowUpQuestion, getReferenceAnswer, getAllFeedback } from '@/app/actions';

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
  const [staminaMode, setStaminaMode] = useState(false);
  const [persona, setPersona] = useState('Standard');

  const { toast } = useToast();

  const handleStartInterview = async (values: {
    interviewType: InterviewType,
    role: string,
    industry: string,
    company?: string,
    projectDescription: string,
    numberOfQuestions: string,
    staminaMode: boolean,
    persona: string
  }) => {
    setStep('loading');
    setInterviewType(values.interviewType);
    setRole(values.role);
    setIndustry(values.industry);
    setProjectDescription(values.projectDescription);
    setStaminaMode(values.staminaMode);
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
      console.error(error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to generate interview questions. Please try again later.",
      });
      setStep('setup');
    }
  };

  const handleStaminaModeSubmit = (answer: string) => {
    const currentSession = sessions[currentQuestionIndex];
    if (!currentSession) return;

    let newSessions = [...sessions];
    newSessions[currentQuestionIndex] = { ...currentSession, answer };
    setSessions(newSessions);
    handleNextQuestion();
  }

  const handleAnswerSubmit = async (answer: string) => {
    if (staminaMode) {
      handleStaminaModeSubmit(answer);
      return;
    }

    const currentSession = sessions[currentQuestionIndex];
    if (!currentSession) return;

    let newSessions = [...sessions];
    newSessions[currentQuestionIndex] = { ...currentSession, answer };
    setSessions(newSessions);

    try {
      const params = interviewType === 'general' ? {
        interviewType: 'general' as const,
        question: currentSession.question,
        answer,
        role,
        industry,
        persona,
      } : {
        interviewType: 'project' as const,
        question: currentSession.question,
        answer,
        projectDescription,
        persona,
      };

      const { feedback, score } = await getAnswerFeedback(params);
      const updatedSessions = [...newSessions];
      updatedSessions[currentQuestionIndex] = { ...newSessions[currentQuestionIndex], feedback, score };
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
         console.error(error);
         toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to generate the ideal answer. Please try again.",
         });
    }
  };
  
  const generateAllFeedback = async () => {
    setStep('loading');
    
    try {
      const params = {
        sessions: sessions.map(({ question, answer }) => ({ question, answer })),
        persona,
        role: interviewType === 'general' ? role : undefined,
        industry: interviewType === 'general' ? industry : undefined,
        projectDescription: interviewType === 'project' ? projectDescription : undefined,
      };

      const { allFeedback } = await getAllFeedback(params);

      const sessionsWithFeedback = sessions.map((session, index) => {
        const feedbackData = allFeedback[index];
        return {
          ...session,
          feedback: feedbackData?.feedback || "Sorry, I couldn't generate feedback for this answer.",
          score: feedbackData?.score
        };
      });
      
      setSessions(sessionsWithFeedback);

    } catch (error) {
       console.error("Error generating feedback for all sessions", error);
       toast({
         variant: "destructive",
         title: "Error",
         description: "An error occurred while generating your feedback.",
       });
       const sessionsWithErrorMessage = sessions.map(s => ({...s, feedback: "Sorry, I couldn't generate feedback for this answer."}));
       setSessions(sessionsWithErrorMessage);
    } finally {
        setStep('review');
    }
  }

  const handleNextQuestion = () => {
    if (currentQuestionIndex < sessions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
       if (staminaMode) {
        generateAllFeedback();
       } else {
        setStep('review');
       }
    }
  };

  const handleFollowUpQuestion = async () => {
    const currentSession = sessions[currentQuestionIndex];
    if (!currentSession || !currentSession.answer) return;

    try {
      const { followUpQuestion } = await getFollowUpQuestion(currentSession.question, currentSession.answer, persona);
      const followUpSession: InterviewSession = {
        question: followUpQuestion,
        answer: '',
        feedback: '',
        isFollowUp: true,
      };

      const newSessions = [...sessions];
      newSessions.splice(currentQuestionIndex + 1, 0, followUpSession);
      setSessions(newSessions);
      handleNextQuestion();
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to generate a follow-up question.",
      });
    }
  };
  
  const handleRestart = () => {
    setSessions([]);
    setRole('');
    setIndustry('');
    setProjectDescription('');
    setCurrentQuestionIndex(0);
    setStaminaMode(false);
    setPersona('Standard');
    setInterviewType('general');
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
            onFollowUp={handleFollowUpQuestion}
            onShowIdealAnswer={handleShowIdealAnswer}
            staminaMode={staminaMode}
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
      <div className="w-full flex-grow flex items-start justify-center pt-8">
        {renderContent()}
      </div>
    </main>
  );
}
