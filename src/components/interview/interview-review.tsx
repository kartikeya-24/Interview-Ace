'use client';

import { useEffect, useState, useMemo } from 'react';
import type { InterviewSession } from './types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { RefreshCw, FileText, MessageSquare, Sparkles, Trophy, Download, Loader2, BarChart2, CheckCircle2, AlertTriangle, Lightbulb } from 'lucide-react';
import { getOverallFeedback } from '@/app/actions';
import type { GenerateOverallFeedbackOutput } from '@/ai/flows/generate-overall-feedback';
import { Skeleton } from '../ui/skeleton';
import jsPDF from 'jspdf';
import { PerformanceChart, ChartData } from './performance-chart';

type InterviewReviewProps = {
  sessions: InterviewSession[];
  role: string;
  industry: string;
  onRestart: () => void;
  interviewType: 'general' | 'project';
  projectDescription?: string;
};

export function InterviewReview({ sessions, role, industry, onRestart, interviewType, projectDescription }: InterviewReviewProps) {
  const [overallFeedback, setOverallFeedback] = useState<GenerateOverallFeedbackOutput | null>(null);
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if(interviewType === 'project') {
        setIsLoadingFeedback(false);
        // We don't have enough context for overall feedback in project mode yet.
        return;
    }
    const fetchOverallFeedback = async () => {
      setIsLoadingFeedback(true);
      try {
        const result = await getOverallFeedback(sessions, role, industry);
        setOverallFeedback(result);
      } catch (error) {
        console.error("Failed to get overall feedback", error);
        setOverallFeedback({
            summary: "Could not generate overall feedback for this session.",
            strengths: [],
            areasForImprovement: [],
            actionableTips: []
        });
      } finally {
        setIsLoadingFeedback(false);
      }
    };

    fetchOverallFeedback();
  }, [sessions, role, industry, interviewType]);
  
  const chartData = useMemo<ChartData>(() => {
    const scoredSessions = sessions.filter(s => s.score);
    if (scoredSessions.length === 0) return [];
    
    const totals = scoredSessions.reduce((acc, session) => {
        acc.clarity += session.score!.clarity;
        acc.relevance += session.score!.relevance;
        acc.impact += session.score!.impact;
        return acc;
    }, { clarity: 0, relevance: 0, impact: 0 });

    return [
        { name: 'Clarity', value: totals.clarity / scoredSessions.length, fill: 'hsl(var(--chart-1))' },
        { name: 'Relevance', value: totals.relevance / scoredSessions.length, fill: 'hsl(var(--chart-2))' },
        { name: 'Impact', value: totals.impact / scoredSessions.length, fill: 'hsl(var(--chart-3))' },
    ];
  }, [sessions]);

  const handleDownload = () => {
    setIsDownloading(true);
    
    const doc = new jsPDF();
    const pageHeight = doc.internal.pageSize.height;
    const pageWidth = doc.internal.pageSize.width;
    const margin = 15;
    let y = margin;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('Interview Performance Report', pageWidth / 2, y, { align: 'center' });
    y += 10;

    doc.setFontSize(14);
    if(interviewType === 'general'){
        doc.text(`Role: ${role}`, pageWidth / 2, y, { align: 'center' });
        y += 7;
        doc.text(`Industry: ${industry}`, pageWidth / 2, y, { align: 'center' });
    } else {
        doc.text('Project Deep Dive', pageWidth/2, y, {align: 'center'});
    }
    y += 15;

    if(overallFeedback) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.text('Overall Summary', margin, y);
        y += 8;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        const splitFeedback = doc.splitTextToSize(overallFeedback.summary, pageWidth - margin * 2);
        doc.text(splitFeedback, margin, y);
        y += splitFeedback.length * 5 + 10;
    }
    
    sessions.forEach((session, index) => {
        if (y > pageHeight - margin * 2) {
            doc.addPage();
            y = margin;
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        const splitQuestion = doc.splitTextToSize(`Question ${index + 1}: ${session.question}`, pageWidth - margin * 2)
        doc.text(splitQuestion, margin, y);
        y += splitQuestion.length * 6 + 5;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text('Your Answer:', margin, y);
        y += 6;
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        const splitAnswer = doc.splitTextToSize(session.answer || 'No answer provided.', pageWidth - margin * 2);
        doc.text(splitAnswer, margin, y);
        y += splitAnswer.length * 5 + 8;
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text('AI Feedback:', margin, y);
        y += 6;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        const splitSessionFeedback = doc.splitTextToSize(session.feedback || 'No feedback available.', pageWidth - margin * 2);
        doc.text(splitSessionFeedback, margin, y);
        y += splitSessionFeedback.length * 5 + 15;
    });

    doc.save('Interview_Report.pdf');
    setIsDownloading(false);
  }
  
  const reviewTitle = interviewType === 'general' 
    ? <>Here's a review of your session for the <span className="font-semibold text-primary">{role}</span> role in <span className="font-semibold text-primary">{industry}</span>.</>
    : "Here's a review of your Project Deep Dive session.";

  return (
    <div className="w-full max-w-4xl space-y-8 animate-in fade-in duration-500">
      <Card className="text-center shadow-lg">
        <CardHeader>
          <div className="mx-auto bg-primary rounded-full h-16 w-16 flex items-center justify-center">
            <Trophy className="h-10 w-10 text-primary-foreground" />
          </div>
          <CardTitle className="font-headline text-3xl mt-4">Interview Complete!</CardTitle>
          <CardDescription className="text-lg">
            Great work! {reviewTitle}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-2 items-center justify-center">
            <Button onClick={onRestart}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Start New Interview
            </Button>
            <Button onClick={handleDownload} variant="outline" disabled={isDownloading}>
                {isDownloading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <Download className="mr-2 h-4 w-4" />
                )}
                Download Report
            </Button>
        </CardContent>
      </Card>

      {interviewType === 'general' && (
        <>
            {isLoadingFeedback ? (
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-1/2"/>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardHeader>
                    <CardTitle className="flex items-center gap-2 font-headline text-2xl">
                        <Sparkles className="h-7 w-7 text-yellow-500" />
                        Overall Summary
                    </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="whitespace-pre-wrap">{overallFeedback?.summary}</p>
                    </CardContent>
                </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {isLoadingFeedback ? (
                    <>
                        <Skeleton className="h-64 w-full"/>
                        <Skeleton className="h-64 w-full"/>
                        <Skeleton className="h-64 w-full lg:col-span-2"/>
                    </>
                ) : (
                <>
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline text-xl text-green-500">
                                <CheckCircle2/>
                                Key Strengths
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-3 list-disc pl-5">
                                {overallFeedback?.strengths.map((item, index) => <li key={index}>{item}</li>)}
                            </ul>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline text-xl text-amber-500">
                                <AlertTriangle/>
                                Areas for Improvement
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-3 list-disc pl-5">
                                {overallFeedback?.areasForImprovement.map((item, index) => <li key={index}>{item}</li>)}
                            </ul>
                        </CardContent>
                    </Card>
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline text-xl text-primary">
                                <Lightbulb/>
                                Actionable Tips
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-3 list-disc pl-5">
                                {overallFeedback?.actionableTips.map((item, index) => <li key={index}>{item}</li>)}
                            </ul>
                        </CardContent>
                    </Card>
                </>
                )}
            </div>
        </>
      )}

       <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 font-headline text-2xl">
                    <BarChart2 className="h-7 w-7 text-primary"/>
                    Performance Metrics
                </CardTitle>
            </CardHeader>
            <CardContent>
               {chartData.length === 0 ? (
                 <div className="text-center text-muted-foreground py-8">
                    <p>Performance metrics are not available for Stamina Mode or Project Deep Dives yet.</p>
                 </div>
               ) : (
                 <PerformanceChart data={chartData}/>
               )}
            </CardContent>
        </Card>

      <Accordion type="single" collapsible className="w-full space-y-4">
        {sessions.map((session, index) => (
          <AccordionItem value={`item-${index}`} key={index} className="border-b-0">
             <Card className="overflow-hidden">
                <AccordionTrigger className="text-left p-6 hover:no-underline">
                  <div className="flex items-center gap-4 w-full">
                    <FileText className="h-5 w-5 text-primary flex-shrink-0" />
                    <span className="font-semibold flex-1 text-left">Question {index + 1}: {session.question}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="p-6 pt-0">
                    <div className="space-y-6">
                        <div>
                            <h4 className="font-semibold text-lg mb-2 flex items-center gap-2"><MessageSquare className="h-5 w-5 text-muted-foreground"/>Your Answer</h4>
                            <p className="p-4 bg-muted/50 rounded-md whitespace-pre-wrap">{session.answer || 'No answer provided.'}</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-lg mb-2 flex items-center gap-2 text-accent-foreground"><Sparkles className="h-5 w-5 text-yellow-400"/>AI Feedback</h4>
                            <p className="p-4 bg-accent/20 rounded-md whitespace-pre-wrap text-accent-foreground/90">{session.feedback || 'No feedback available.'}</p>
                        </div>
                    </div>
                </AccordionContent>
            </Card>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
