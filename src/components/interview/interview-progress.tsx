'use client';

import { useState, useEffect } from 'react';
import type { InterviewSession } from './types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2, Sparkles, MessageSquareQuote } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';

type InterviewProgressProps = {
  session: InterviewSession;
  currentQuestionIndex: number;
  totalQuestions: number;
  onSubmitAnswer: (answer: string) => Promise<void>;
  onNextQuestion: () => void;
};

export function InterviewProgress({
  session,
  currentQuestionIndex,
  totalQuestions,
  onSubmitAnswer,
  onNextQuestion,
}: InterviewProgressProps) {
  const [answer, setAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const progressValue = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  useEffect(() => {
    setAnswer('');
  }, [currentQuestionIndex]);

  const handleSubmit = async () => {
    if (!answer.trim()) return;
    setIsSubmitting(true);
    await onSubmitAnswer(answer);
    setIsSubmitting(false);
  };

  return (
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex justify-between items-center mb-2">
            <p className="text-sm font-medium text-primary">
                Question {currentQuestionIndex + 1} of {totalQuestions}
            </p>
        </div>
        <Progress value={progressValue} className="w-full" />
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline text-2xl flex items-start gap-3">
            <MessageSquareQuote className="h-8 w-8 text-primary mt-1 flex-shrink-0" />
            <span>{session.question}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Type your answer here..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={6}
            className="text-base"
            disabled={!!session.feedback || isSubmitting}
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleSubmit} disabled={!answer.trim() || isSubmitting || !!session.feedback}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Getting Feedback...
              </>
            ) : (
              'Get Feedback'
            )}
          </Button>
        </CardFooter>
      </Card>

      {(isSubmitting || session.feedback) && (
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="font-headline text-xl flex items-center gap-2 text-accent-foreground">
              <Sparkles className="h-6 w-6 text-yellow-400" />
              AI Feedback
            </CardTitle>
          </CardHeader>
          <CardContent className="min-h-[100px]">
            {isSubmitting ? (
                <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                </div>
            ) : (
                <p className="whitespace-pre-wrap text-card-foreground/90">{session.feedback}</p>
            )}
          </CardContent>
          {session.feedback && !isSubmitting && (
            <CardFooter className="flex justify-end">
                <Button onClick={onNextQuestion}>
                {currentQuestionIndex < totalQuestions - 1 ? 'Next Question' : 'Finish Interview'}
                </Button>
            </CardFooter>
          )}
        </Card>
      )}
    </div>
  );
}
