'use client';

import { useState, useEffect, useRef } from 'react';
import type { InterviewSession } from './types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2, Sparkles, MessageSquareQuote, Mic, MicOff, AlertCircle, CornerDownLeft, Volume2 } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { getTextToSpeech } from '@/app/actions';

type InterviewProgressProps = {
  session: InterviewSession;
  currentQuestionIndex: number;
  totalQuestions: number;
  onSubmitAnswer: (answer: string) => Promise<void>;
  onNextQuestion: () => void;
  onFollowUp: () => Promise<void>;
};

export function InterviewProgress({
  session,
  currentQuestionIndex,
  totalQuestions,
  onSubmitAnswer,
  onNextQuestion,
  onFollowUp,
}: InterviewProgressProps) {
  const [answer, setAnswer] = useState(session.answer || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGettingFollowUp, setIsGettingFollowUp] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeechRecognitionSupported, setIsSpeechRecognitionSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [questionAudioUrl, setQuestionAudioUrl] = useState<string | null>(null);
  const [isFetchingQuestionAudio, setIsFetchingQuestionAudio] = useState(true);
  const [feedbackAudioUrl, setFeedbackAudioUrl] = useState<string | null>(null);
  const [isFetchingFeedbackAudio, setIsFetchingFeedbackAudio] = useState(false);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const questionAudioRef = useRef<HTMLAudioElement | null>(null);
  const feedbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const progressValue = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  useEffect(() => {
    if (session.question) {
      setIsFetchingQuestionAudio(true);
      setQuestionAudioUrl(null);
      getTextToSpeech(session.question)
        .then(response => {
          if (response.media) {
            setQuestionAudioUrl(response.media);
          } else {
            console.warn("No audio media returned for the question.");
          }
        })
        .catch(err => {
          console.error("Failed to fetch question audio", err);
        })
        .finally(() => {
          setIsFetchingQuestionAudio(false);
        });
    }
  }, [session.question]);
  
  useEffect(() => {
      if (session.feedback && !isSubmitting) {
          setIsFetchingFeedbackAudio(true);
          setFeedbackAudioUrl(null);
          getTextToSpeech(session.feedback)
              .then(response => {
                  if(response.media) {
                      setFeedbackAudioUrl(response.media);
                  } else {
                      console.warn("No audio media returned for the feedback.");
                  }
              })
              .catch(err => {
                  console.error("Failed to fetch feedback audio", err);
              })
              .finally(() => {
                  setIsFetchingFeedbackAudio(false);
              })
      }
  }, [session.feedback, isSubmitting]);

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

        recognitionRef.current = recognition;

        return () => {
          recognition.stop();
        };
    }
  }, []);

  const toggleRecording = () => {
    if (!recognitionRef.current) return;

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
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
      setIsRecording(false);
    }
    await onSubmitAnswer(answer);
    setIsSubmitting(false);
  };
  
  const handleFollowUp = async () => {
    setIsGettingFollowUp(true);
    await onFollowUp();
    setIsGettingFollowUp(false);
  }
  
  const playQuestionAudio = () => {
    if (questionAudioRef.current) {
        questionAudioRef.current.play().catch(e => console.error("Error playing question audio:", e));
    }
  }
  
  const playFeedbackAudio = () => {
    if (feedbackAudioRef.current) {
        feedbackAudioRef.current.play().catch(e => console.error("Error playing feedback audio:", e));
    }
  }
  
  const handleQuestionAudioCanPlay = () => {
    if (questionAudioRef.current) {
      questionAudioRef.current.play().catch(e => {
        console.error("Autoplay was prevented by the browser for question audio.", e);
      });
    }
  };

  const handleFeedbackAudioCanPlay = () => {
    if (feedbackAudioRef.current) {
        feedbackAudioRef.current.play().catch(e => {
            console.error("Autoplay was prevented by the browser for feedback audio.", e);
        })
    }
  }

  const isInputDisabled = !!session.feedback || isSubmitting;

  return (
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex justify-between items-center mb-2">
            <p className="text-sm font-medium text-primary">
                Question {currentQuestionIndex + 1} of {totalQuestions} {session.isFollowUp && '(Follow-up)'}
            </p>
             {questionAudioUrl && !isFetchingQuestionAudio && (
                <Button variant="ghost" size="icon" onClick={playQuestionAudio} aria-label="Play question audio">
                    <Volume2 className="h-5 w-5" />
                </Button>
            )}
        </div>
        <Progress value={progressValue} className="w-full" />
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline text-2xl flex items-start gap-3">
            <MessageSquareQuote className="h-8 w-8 text-primary mt-1 flex-shrink-0" />
            <span>
                {isFetchingQuestionAudio ? <Skeleton className="h-8 w-3/4" /> : session.question}
            </span>
          </CardTitle>
          {questionAudioUrl && <audio ref={questionAudioRef} src={questionAudioUrl} onCanPlayThrough={handleQuestionAudioCanPlay} />}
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
            <Button onClick={handleSubmit} disabled={!answer.trim() || isSubmitting || !!session.feedback} className="w-full sm:w-auto">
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
            <CardTitle className="font-headline text-xl flex items-center justify-between gap-2 text-accent-foreground">
              <div className="flex items-center gap-2">
                 <Sparkles className="h-6 w-6 text-yellow-400" />
                 AI Feedback
              </div>
              {feedbackAudioUrl && !isFetchingFeedbackAudio && (
                <Button variant="ghost" size="icon" onClick={playFeedbackAudio} aria-label="Play feedback audio">
                    <Volume2 className="h-5 w-5" />
                </Button>
              )}
            </CardTitle>
             {feedbackAudioUrl && <audio ref={feedbackAudioRef} src={feedbackAudioUrl} onCanPlayThrough={handleFeedbackAudioCanPlay} />}
          </CardHeader>
          <CardContent className="min-h-[100px]">
            {isSubmitting || isFetchingFeedbackAudio ? (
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
            <CardFooter className="flex flex-col sm:flex-row justify-end gap-2">
                <Button onClick={handleFollowUp} variant="outline" disabled={isGettingFollowUp}>
                  {isGettingFollowUp ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <CornerDownLeft className="mr-2"/>
                      Ask Follow-up
                    </>
                  )}
                </Button>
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
