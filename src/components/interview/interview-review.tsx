'use client';

import { useEffect, useState, useMemo } from 'react';
import type { InterviewSession } from './types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Download, RefreshCw, FileText, CheckCircle, MessageSquare, Sparkles, Trophy, BarChart2 } from 'lucide-react';
import { getOverallFeedback } from '@/app/actions';
import { Skeleton } from '../ui/skeleton';
import { PerformanceChart, type ChartData } from './performance-chart';
import jsPDF from 'jspdf';

type InterviewReviewProps = {
  sessions: InterviewSession[];
  role: string;
  industry: string;
  onRestart: () => void;
};

export function InterviewReview({ sessions, role, industry, onRestart }: InterviewReviewProps) {
  const [overallFeedback, setOverallFeedback] = useState('');
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(true);

  useEffect(() => {
    const fetchOverallFeedback = async () => {
      setIsLoadingFeedback(true);
      try {
        const result = await getOverallFeedback(sessions, role, industry);
        setOverallFeedback(result.feedback);
      } catch (error) {
        console.error("Failed to get overall feedback", error);
        setOverallFeedback("Could not generate overall feedback for this session.");
      } finally {
        setIsLoadingFeedback(false);
      }
    };

    fetchOverallFeedback();
  }, [sessions, role, industry]);

  const chartData = useMemo(() => {
    const scores = sessions.reduce((acc, session) => {
        if (session.score) {
            acc[session.score] = (acc[session.score] || 0) + 1;
        }
        return acc;
    }, {} as Record<string, number>);

    return [
        { name: 'Needs Improvement', value: scores['Needs Improvement'] || 0, fill: 'hsl(var(--destructive))' },
        { name: 'Good', value: scores['Good'] || 0, fill: 'hsl(var(--accent))' },
        { name: 'Excellent', value: scores['Excellent'] || 0, fill: 'hsl(var(--primary))' },
    ].filter(d => d.value > 0);
  }, [sessions]);
  
  const handleExport = () => {
    const doc = new jsPDF();
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text("InterviewAce Session Review", 105, 20, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Role: ${role}`, 20, 40);
    doc.text(`Industry: ${industry}`, 20, 48);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 56);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text("Overall Performance Summary", 20, 70);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    const splitFeedback = doc.splitTextToSize(overallFeedback, 170);
    doc.text(splitFeedback, 20, 78);

    let yPosition = 78 + (splitFeedback.length * 5) + 10;

    sessions.forEach((session, index) => {
      if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
      }
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      const questionText = `Question ${index + 1}: ${session.question}`;
      const splitQuestion = doc.splitTextToSize(questionText, 170);
      doc.text(splitQuestion, 20, yPosition);
      yPosition += (splitQuestion.length * 7) + 5;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text("Your Answer:", 20, yPosition);
      yPosition += 8;
      doc.setFont('helvetica', 'normal');
      const splitAnswer = doc.splitTextToSize(session.answer, 170);
      doc.text(splitAnswer, 20, yPosition);
      yPosition += (splitAnswer.length * 5) + 8;
      
      doc.setFont('helvetica', 'bold');
      doc.text("AI Feedback:", 20, yPosition);
      yPosition += 8;
      doc.setFont('helvetica', 'normal');
      const splitSessionFeedback = doc.splitTextToSize(session.feedback, 170);
      doc.text(splitSessionFeedback, 20, yPosition);
      yPosition += (splitSessionFeedback.length * 5) + 8;

      if(session.score) {
          doc.setFont('helvetica', 'bold');
          doc.text("Score:", 20, yPosition);
          doc.setFont('helvetica', 'normal');
          doc.text(session.score, 35, yPosition);
          yPosition += 15;
      }
    });

    doc.save(`interview-ace-session-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="w-full max-w-4xl space-y-8 animate-in fade-in duration-500">
      <Card className="text-center shadow-lg">
        <CardHeader>
          <div className="mx-auto bg-primary rounded-full h-16 w-16 flex items-center justify-center">
            <Trophy className="h-10 w-10 text-primary-foreground" />
          </div>
          <CardTitle className="font-headline text-3xl mt-4">Interview Complete!</CardTitle>
          <CardDescription className="text-lg">
            Great work! Here's a review of your session for the <span className="font-semibold text-primary">{role}</span> role in <span className="font-semibold text-primary">{industry}</span>.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex justify-center gap-4">
                <Button onClick={onRestart}>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Start New Interview
                </Button>
                <Button variant="outline" onClick={handleExport}>
                    <Download className="mr-2 h-4 w-4" />
                    Export Session
                </Button>
            </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-headline text-2xl">
              <Sparkles className="h-7 w-7 text-yellow-500" />
              Overall Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingFeedback ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            ) : (
              <p className="whitespace-pre-wrap">{overallFeedback}</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-headline text-2xl">
              <BarChart2 className="h-7 w-7 text-primary" />
              Answer Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
             {chartData.length > 0 ? (
                <PerformanceChart data={chartData} />
             ) : (
                <div className="flex items-center justify-center h-48 text-muted-foreground">
                    No scores available to display.
                </div>
             )}
          </CardContent>
        </Card>
      </div>

      <Accordion type="single" collapsible className="w-full space-y-4">
        {sessions.map((session, index) => (
          <AccordionItem value={`item-${index}`} key={index} className="border-b-0">
             <Card className="overflow-hidden">
                <AccordionTrigger className="text-left p-6 hover:no-underline">
                  <div className="flex items-center gap-4 w-full">
                    <FileText className="h-5 w-5 text-primary flex-shrink-0" />
                    <div className="flex-1 text-left">
                        <span className="font-semibold">Question {index + 1}: {session.question}</span>
                         {session.score && (
                            <div className="text-sm mt-1">
                                <span className={`font-semibold px-2 py-1 rounded-full text-xs ${session.score === 'Excellent' ? 'bg-primary/20 text-primary' : session.score === 'Good' ? 'bg-accent/20 text-accent-foreground' : 'bg-destructive/20 text-destructive'}`}>
                                    {session.score}
                                </span>
                            </div>
                        )}
                    </div>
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
