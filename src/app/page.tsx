
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { InterviewHeader } from '@/components/interview/interview-header';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, DraftingCompass, MessageSquareQuote } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-start bg-background p-4">
      <InterviewHeader />
      <div className="w-full flex-grow flex flex-col items-center justify-center text-center px-4 -mt-16">
        <h2 className="text-4xl md:text-5xl font-bold font-headline max-w-3xl">
          The Smartest Way to Prepare for Your Next Interview
        </h2>
        <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl">
          Go beyond memorizing answers. InterviewAce uses AI to simulate realistic interview scenarios, provide instant, detailed feedback, and help you craft compelling career stories.
        </p>
        <Link href="/interview" className="mt-10">
          <Button size="lg" className="text-lg font-semibold">
            Start Your Practice Interview
            <ArrowRight className="ml-2" />
          </Button>
        </Link>
        <div className="mt-20 w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <BrainCircuit className="h-8 w-8 text-primary" />
                <span className="font-headline text-xl">Realistic AI Interviews</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Choose an interview style, including deep dives on your specific projects, and face questions from different AI personas.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <MessageSquareQuote className="h-8 w-8 text-primary" />
                <span className="font-headline text-xl">Instant, Actionable Feedback</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Get scored on clarity, relevance, and impact. Our AI provides feedback to help you refine your answers immediately.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <DraftingCompass className="h-8 w-8 text-primary" />
                <span className="font-headline text-xl">Project Deep Dives</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Prepare for technical rounds by having the AI generate in-depth questions based on your own project descriptions.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
