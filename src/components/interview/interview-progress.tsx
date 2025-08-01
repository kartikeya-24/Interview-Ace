'use client';

import { useState, useEffect, useRef } from 'react';
import type { InterviewSession } from './types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2, Sparkles, MessageSquareQuote, Mic, MicOff, AlertCircle, CornerDownLeft, PlayCircle, PauseCircle } from 'lucide-react';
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
  
  const [questionAudio, setQuestionAudio] = useState<{ url: string | null; isPlaying: boolean; isFetching: boolean }>({ url: null, isPlaying: false, isFetching: true });
  const [feedbackAudio, setFeedbackAudio] = useState<{ url: string | null; isPlaying: boolean; isFetching: boolean }>({ url: null, isPlaying: false, isFetching: false });
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const questionAudioRef = useRef<HTMLAudioElement>(null);
  const feedbackAudioRef = useRef<HTMLAudioElement>(null);

  const progressValue = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  // Effect for fetching question audio
  useEffect(() => {
    // Reset answer field for new questions
    setAnswer('');
    if (session.question) {
      setQuestionAudio({ url: null, isPlaying: false, isFetching: true });
      getTextToSpeech(session.question)
        .then(response => {
          setQuestionAudio(prev => ({ ...prev, url: response.media || null, isFetching: false }));
        })
        .catch(err => {
          console.error("Failed to fetch question audio", err);
          setQuestionAudio(prev => ({ ...prev, isFetching: false }));
        });
    }
    // Reset feedback audio for the new question
    setFeedbackAudio({ url: null, isPlaying: false, isFetching: false });
  }, [session.question]);
  
  // Effect for fetching feedback audio
  useEffect(() => {
    if (session.feedback && !isSubmitting) {
        setFeedbackAudio({ url: null, isPlaying: false, isFetching: true });
        getTextToSpeech(session.feedback)
            .then(response => {
               setFeedbackAudio(prev => ({...prev, url: response.media || null, isFetching: false}));
            })
            .catch(err => {
                console.error("Failed to fetch feedback audio", err);
                setFeedbackAudio(prev => ({...prev, isFetching: false}));
            });
    }
  }, [session.feedback, isSubmitting]);

  // Effect for setting up speech recognition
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
          if (isRecording) { // Check our state, not the recognition's state
            setIsRecording(false);
          }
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
  
  const handleToggleAudio = (type: 'question' | 'feedback') => {
    const audioRef = type === 'question' ? questionAudioRef.current : feedbackAudioRef.current;
    const audioState = type === 'question' ? questionAudio : feedbackAudio;
    
    if (!audioRef) return;

    if (audioState.isPlaying) {
      audioRef.pause();
    } else {
      audioRef.play().catch(e => console.error(`Error playing ${type} audio:`, e));
    }
  };
  
  const handleAudioReady = (type: 'question' | 'feedback') => {
    const audioRef = type === 'question' ? questionAudioRef.current : feedbackAudioRef.current;
    if (audioRef) {
      audioRef.play().catch(e => {
        // This catch block is important for handling browser autoplay policies gracefully.
        console.warn(`Autoplay for ${type} was prevented by the browser.`);
      });
    }
  };
  
  const isInputDisabled = !!session.feedback || isSubmitting;

  return (
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex justify-between items-center mb-2">
            <p className="text-sm font-medium text-primary">
                Question {currentQuestionIndex + 1} of {totalQuestions} {session.isFollowUp && '(Follow-up)'}
            </p>
             {questionAudio.url && !questionAudio.isFetching && (
                <Button variant="ghost" size="icon" onClick={() => handleToggleAudio('question')} aria-label="Play question audio">
                    {questionAudio.isPlaying ? <PauseCircle className="h-5 w-5" /> : <PlayCircle className="h-5 w-5" />}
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
                {questionAudio.isFetching ? <Skeleton className="h-8 w-3/4" /> : session.question}
            </span>
          </CardTitle>
          {questionAudio.url && (
            <audio 
              ref={questionAudioRef} 
              src={questionAudio.url}
              onCanPlayThrough={() => handleAudioReady('question')}
              onPlay={() => setQuestionAudio(prev => ({ ...prev, isPlaying: true }))}
              onPause={() => setQuestionAudio(prev => ({ ...prev, isPlaying: false }))}
              onEnded={() => setQuestionAudio(prev => ({ ...prev, isPlaying: false }))}
              hidden
            />
          )}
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
              {feedbackAudio.url && !feedbackAudio.isFetching && (
                <Button variant="ghost" size="icon" onClick={() => handleToggleAudio('feedback')} aria-label="Play feedback audio">
                    {feedbackAudio.isPlaying ? <PauseCircle className="h-5 w-5" /> : <PlayCircle className="h-5 w-5" />}
                </Button>
              )}
            </CardTitle>
             {feedbackAudio.url && (
                <audio 
                  ref={feedbackAudioRef} 
                  src={feedbackAudio.url}
                  onCanPlayThrough={() => handleAudioReady('feedback')}
                  onPlay={() => setFeedbackAudio(prev => ({ ...prev, isPlaying: true }))}
                  onPause={() => setFeedbackAudio(prev => ({ ...prev, isPlaying: false }))}
                  onEnded={() => setFeedbackAudio(prev => ({ ...prev, isPlaying: false }))}
                  hidden
                />
             )}
          </CardHeader>
          <CardContent className="min-h-[100px]">
            {isSubmitting || feedbackAudio.isFetching ? (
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
