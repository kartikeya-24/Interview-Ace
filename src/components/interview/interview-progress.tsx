'use client';

import { useState, useEffect, useRef } from 'react';
import type { InterviewSession } from './types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2, Sparkles, MessageSquareQuote, Mic, MicOff, AlertCircle, CornerDownLeft, Play, Pause } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { getTextToSpeech } from '@/app/actions';

type AudioState = {
  url: string | null;
  isPlaying: boolean;
  isFetching: boolean;
  type: 'question' | 'feedback' | 'none';
};

const AudioPlayer = ({ audioState, onTogglePlay }: { audioState: AudioState; onTogglePlay: () => void; }) => {
  if (audioState.isFetching) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-2 rounded-lg">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Generating Audio...</span>
      </div>
    );
  }

  if (!audioState.url) {
    return null;
  }

  return (
    <Button onClick={onTogglePlay} variant="outline" size="sm">
      {audioState.isPlaying ? <Pause className="mr-2" /> : <Play className="mr-2" />}
      <span>{audioState.isPlaying ? 'Pause' : 'Play'} {audioState.type === 'question' ? 'Question' : 'Feedback'}</span>
    </Button>
  );
};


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

  const [audioState, setAudioState] = useState<AudioState>({ url: null, isPlaying: false, isFetching: false, type: 'none' });

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const progressValue = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  // Effect for fetching question audio
  useEffect(() => {
    setAnswer('');
    setAudioState({ url: null, isPlaying: false, isFetching: true, type: 'question' });
    getTextToSpeech(session.question)
      .then(response => {
        setAudioState(prev => ({ ...prev, url: response.media || null, isFetching: false }));
        if (audioRef.current && response.media) {
            audioRef.current.src = response.media;
            audioRef.current.load();
        }
      })
      .catch(err => {
        console.error("Failed to fetch question audio", err);
        setAudioState(prev => ({ ...prev, isFetching: false }));
      });
  }, [session.question]);

  // Effect for fetching feedback audio
  useEffect(() => {
    if (session.feedback && !isSubmitting) {
        setAudioState({ url: null, isPlaying: false, isFetching: true, type: 'feedback' });
        getTextToSpeech(session.feedback)
            .then(response => {
               setAudioState(prev => ({...prev, url: response.media || null, isFetching: false}));
               if (audioRef.current && response.media) {
                   audioRef.current.src = response.media;
                   audioRef.current.load();
               }
            })
            .catch(err => {
                console.error("Failed to fetch feedback audio", err);
                setAudioState(prev => ({...prev, isFetching: false}));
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
  
  const handleTogglePlay = () => {
      if (!audioRef.current) return;
      
      if (audioState.isPlaying) {
          audioRef.current.pause();
      } else {
          audioRef.current.play().catch(e => console.error("Error playing audio:", e));
      }
  };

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
    await onSubmitAnswer(answer);
    setIsSubmitting(false);
  };
  
  const handleFollowUp = async () => {
    setIsGettingFollowUp(true);
    await onFollowUp();
    setIsGettingFollowUp(false);
  }
  
  const isInputDisabled = !!session.feedback || isSubmitting;

  return (
    <div className="w-full max-w-3xl space-y-6">
      <audio
          ref={audioRef}
          onPlay={() => setAudioState(prev => ({ ...prev, isPlaying: true }))}
          onPause={() => setAudioState(prev => ({ ...prev, isPlaying: false }))}
          onEnded={() => setAudioState(prev => ({ ...prev, isPlaying: false }))}
          hidden
      />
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
          <div className="pt-2">
            <AudioPlayer audioState={{...audioState, type: 'question'}} onTogglePlay={handleTogglePlay} />
          </div>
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
            </CardTitle>
             <div className="pt-2">
                <AudioPlayer audioState={{...audioState, type: 'feedback'}} onTogglePlay={handleTogglePlay} />
            </div>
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
