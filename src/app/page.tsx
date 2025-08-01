'use client';

import { useState } from 'react';
import { useToast } from "@/hooks/use-toast"
import { getInterviewQuestions, getAnswerFeedback, getFollowUpQuestion, getReferenceAnswer, getAudioForText } from '@/app/actions';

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
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [staminaMode, setStaminaMode] = useState(false);
  const [persona, setPersona] = useState('Standard');

  const { toast } = useToast();

  const handleStartInterview = async (role: string, industry: string, numberOfQuestions: number, staminaMode: boolean, persona: string, company?: string) => {
    setStep('loading');
    setRole(role);
    setIndustry(industry);
    setStaminaMode(staminaMode);
    setPersona(persona);
    try {
      const { questions } = await getInterviewQuestions(role, industry, numberOfQuestions, persona, company);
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
      const { feedback, score } = await getAnswerFeedback(currentSession.question, answer, role, industry, persona);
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
        const { referenceAnswer } = await getReferenceAnswer(currentSession.question, role, industry, persona);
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
    let sessionsWithFeedback = [...sessions];
    try {
      for (let i = 0; i < sessionsWithFeedback.length; i++) {
        const session = sessionsWithFeedback[i];
        if (session.answer && !session.feedback) {
          const { feedback, score } = await getAnswerFeedback(session.question, session.answer, role, industry, persona);
          sessionsWithFeedback[i] = { ...session, feedback, score };
        }
      }
      setSessions(sessionsWithFeedback);
    } catch (error) {
       console.error("Error generating feedback for all sessions", error);
       toast({
         variant: "destructive",
         title: "Error",
         description: "An error occurred while generating your feedback.",
       });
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
  
  const handleGetAudio = async (text: string) => {
    try {
      const { audio } = await getAudioForText(text, persona);
      const updatedSessions = [...sessions];
      updatedSessions[currentQuestionIndex] = { ...sessions[currentQuestionIndex], questionAudio: audio };
      setSessions(updatedSessions);
    } catch (error) {
      console.error("Failed to get audio:", error);
      toast({
          variant: "destructive",
          title: "Audio Error",
          description: "Could not generate audio for the question.",
      });
    }
  }

  const handleRestart = () => {
    setSessions([]);
    setRole('');
    setIndustry('');
    setCurrentQuestionIndex(0);
    setStaminaMode(false);
    setPersona('Standard');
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
            onGetAudio={handleGetAudio}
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
