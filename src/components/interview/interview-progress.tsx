'use client';

import { useState, useEffect, useRef } from 'react';
import type { InterviewSession } from './types';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast"
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2, Sparkles, MessageSquareQuote, Mic, MicOff, AlertCircle, CornerDownLeft, Lightbulb } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

type InterviewProgressProps = {
  session: InterviewSession;
  currentQuestionIndex: number;
  totalQuestions: number;
  onSubmitAnswer: (answer: string) => void;
  onShowIdealAnswer: () => Promise<void>;
};

export function InterviewProgress({
  session,
  currentQuestionIndex,
  totalQuestions,
  onSubmitAnswer,
  onShowIdealAnswer,
}: InterviewProgressProps) {
  const [answer, setAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGettingIdealAnswer, setIsGettingIdealAnswer] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeechRecognitionSupported, setIsSpeechRecognitionSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const { toast } = useToast();

  const progressValue = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  useEffect(() => {
    setAnswer('');
    setIsSubmitting(false);
  }, [session.question]);
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
          setIsSpeechRecognitionSupported(false);
          return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
          let interimTranscript = '';
          let finalTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }
          setAnswer(prev => (prev + finalTranscript + interimTranscript).trimStart());
        };

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setError("Microphone access was denied. Please enable it in your browser settings to use the recording feature.");
          } else {
            setError(`Speech recognition error: ${event.error}`);
          }
          setIsRecording(false);
        };
        
        recognition.onend = () => {
            setIsRecording(false);
        }

        recognitionRef.current = recognition;

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.stop();
            }
        };
    }
  }, []);
  
  const toggleRecording = () => {
    if (!recognitionRef.current) return;

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
        navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
            setError(null);
            recognitionRef.current?.start();
            setIsRecording(true);
        })
        .catch(() => {
            setError("Microphone access was denied. Please enable it in your browser settings to use the recording feature.");
        });
    }
  };

  const handleSubmit = async () => {
    if (!answer.trim()) return;
    setIsSubmitting(true);
    if(isRecording) {
      recognitionRef.current?.stop();
    }
    onSubmitAnswer(answer);
  };
  
  const handleShowIdealAnswer = async () => {
    setIsGettingIdealAnswer(true);
    await onShowIdealAnswer();
    setIsGettingIdealAnswer(false);
  }

  const isInputDisabled = isSubmitting;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
        <div>
            <div className="flex justify-between items-center mb-2">
                <p className="text-sm font-medium text-primary">
                    Question {currentQuestionIndex + 1} of {totalQuestions} {session.isFollowUp && '(Follow-up)'}
                </p>
            </div>
            <Progress value={progressValue} className="w-full" />
        </div>

        <Card className="shadow-lg">
            <CardHeader>
            <CardTitle className="font-headline text-2xl flex items-start gap-3">
                <MessageSquareQuote className="h-8 w-8 text-primary mt-1 flex-shrink-0" />
                <span>
                    {session.question}
                </span>
            </CardTitle>
            </CardHeader>
            <CardContent>
            {error && (
                <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}
            <Textarea
                placeholder={isRecording ? "Listening..." : "Type or record your answer here..."}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={6}
                className="text-base"
                disabled={isInputDisabled}
            />
            </CardContent>
            <CardFooter className="flex flex-col sm:flex-row justify-end gap-2">
                {isSpeechRecognitionSupported && (
                    <Button onClick={toggleRecording} variant="outline" disabled={isInputDisabled} className="w-full sm:w-auto">
                        {isRecording ? <MicOff className="mr-2"/> : <Mic className="mr-2"/>}
                        {isRecording ? 'Stop Recording' : 'Record Answer'}
                    </Button>
                )}
                <Button onClick={handleSubmit} disabled={!answer.trim() || isSubmitting} className="w-full sm:w-auto">
                    {isSubmitting ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting...
                    </>
                    ) : (
                    currentQuestionIndex < totalQuestions - 1 ? 'Next Question' : 'Finish & Review'
                    )}
                </Button>
            </CardFooter>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-xl flex items-center gap-2 text-primary">
                    <Lightbulb className="h-6 w-6 text-amber-400" />
                    Ideal Answer
                </CardTitle>
            </CardHeader>
            <CardContent>
            {session.referenceAnswer ? (
                <p className="whitespace-pre-wrap text-card-foreground/90">{session.referenceAnswer}</p>
            ) : (
                isGettingIdealAnswer ? (
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                    </div>
                ) : (
                    <div className="flex flex-col items-center text-center gap-4">
                        <p className="text-muted-foreground">Want to see how an expert would answer this question?</p>
                        <Button onClick={handleShowIdealAnswer} variant="secondary">
                            <Sparkles className="mr-2 h-4 w-4" />
                            Show Ideal Answer
                        </Button>
                    </div>
                )
            )}
            </CardContent>
        </Card>
    </div>
  );
}
