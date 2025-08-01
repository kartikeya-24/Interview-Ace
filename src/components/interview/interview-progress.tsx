
'use client';

import { useState, useEffect, useRef } from 'react';
import type { InterviewSession } from './types';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast"
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2, Sparkles, MessageSquareQuote, Mic, MicOff, AlertCircle, CornerDownLeft, Lightbulb, Video, Volume2, Play } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

type InterviewProgressProps = {
  session: InterviewSession;
  currentQuestionIndex: number;
  totalQuestions: number;
  staminaMode: boolean;
  onSubmitAnswer: (answer: string) => Promise<void>;
  onNextQuestion: () => void;
  onFollowUp: () => Promise<void>;
  onShowIdealAnswer: () => Promise<void>;
  onGetAudio: (text: string) => Promise<void>;
};

export function InterviewProgress({
  session,
  currentQuestionIndex,
  totalQuestions,
  staminaMode,
  onSubmitAnswer,
  onNextQuestion,
  onFollowUp,
  onShowIdealAnswer,
  onGetAudio,
}: InterviewProgressProps) {
  const [answer, setAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGettingFollowUp, setIsGettingFollowUp] = useState(false);
  const [isGettingIdealAnswer, setIsGettingIdealAnswer] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeechRecognitionSupported, setIsSpeechRecognitionSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const { toast } = useToast();

  const progressValue = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  useEffect(() => {
    setAnswer('');
    if (session.question && !session.questionAudio) {
      onGetAudio(session.question);
    }
  }, [session.question, session.questionAudio, onGetAudio]);

  useEffect(() => {
    if (session.questionAudio && audioRef.current) {
        audioRef.current.play().catch(e => console.error("Audio autoplay failed:", e));
    }
  }, [session.questionAudio]);
  
  useEffect(() => {
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({video: true});
        setHasCameraPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings to use this app.',
        });
      }
    };

    getCameraPermission();
    
    // Cleanup function to stop the stream
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    }
  }, [toast]);
  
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
    await onSubmitAnswer(answer);
    setIsSubmitting(false);
  };
  
  const handleFollowUp = async () => {
    setIsGettingFollowUp(true);
    await onFollowUp();
    setIsGettingFollowUp(false);
  }
  
  const handleShowIdealAnswer = async () => {
    setIsGettingIdealAnswer(true);
    await onShowIdealAnswer();
    setIsGettingIdealAnswer(false);
  }
  
  const playQuestionAudio = () => {
    if (audioRef.current) {
      audioRef.current.play();
    }
  }

  const isInputDisabled = !!session.feedback || isSubmitting;
  const showFeedback = !staminaMode && (isSubmitting || session.feedback);
  const showIdealAnswer = !staminaMode && session.feedback && !isSubmitting;

  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="w-full space-y-6">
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
                    {session.questionAudio ? (
                        <>
                           <audio ref={audioRef} src={session.questionAudio} />
                           <Button onClick={playQuestionAudio} variant="ghost" size="icon">
                             <Volume2/>
                           </Button>
                        </>
                    ) : (
                       <Loader2 className="h-6 w-6 animate-spin"/>
                    )}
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
                    <Button onClick={handleSubmit} disabled={!answer.trim() || isSubmitting || !!session.feedback} className="w-full sm:w-auto">
                        {isSubmitting ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {staminaMode ? 'Submitting...' : 'Getting Feedback...'}
                        </>
                        ) : staminaMode ? (
                        currentQuestionIndex < totalQuestions - 1 ? 'Next Question' : 'Finish & Review'
                        ) : (
                        'Get Feedback'
                        )}
                    </Button>
                </CardFooter>
            </Card>

            {showFeedback && (
                <Card className="bg-card">
                <CardHeader>
                    <CardTitle className="font-headline text-xl flex items-center justify-between gap-2 text-accent-foreground">
                    <div className="flex items-center gap-2">
                        <Sparkles className="h-6 w-6 text-yellow-400" />
                        AI Feedback
                    </div>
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
                    <CardFooter className="flex flex-col sm:flex-row justify-end gap-2">
                        <Button onClick={handleFollowUp} variant="outline" disabled={isGettingFollowUp || !!session.referenceAnswer}>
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

            {showIdealAnswer && (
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
            )}
        </div>
        <div className="w-full lg:sticky lg:top-8">
            <Card>
                <CardHeader>
                     <CardTitle className="flex items-center gap-2 font-headline text-2xl">
                        <Video className="h-7 w-7 text-primary"/>
                        Your Camera
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="aspect-video w-full bg-muted rounded-md overflow-hidden flex items-center justify-center">
                        {hasCameraPermission === null ? (
                            <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                <Loader2 className="h-8 w-8 animate-spin"/>
                                <p>Accessing camera...</p>
                            </div>
                        ) : (
                           <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                        )}
                    </div>
                     {hasCameraPermission === false && (
                        <Alert variant="destructive" className="mt-4">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Camera Access Denied</AlertTitle>
                            <AlertDescription>
                                Please enable camera permissions in your browser settings to use this feature. You may need to reload the page.
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
