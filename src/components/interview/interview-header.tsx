import { Sparkles } from 'lucide-react';

export function InterviewHeader() {
  return (
    <header className="py-8 px-4 sm:px-6 lg:px-8 w-full max-w-4xl mx-auto text-center">
      <div className="flex items-center justify-center gap-3">
        <div className="bg-primary p-2 rounded-lg shadow-md">
          <Sparkles className="h-8 w-8 text-primary-foreground" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-headline font-bold text-foreground tracking-tight">
          InterviewAce
        </h1>
      </div>
      <p className="mt-4 text-center text-lg text-muted-foreground max-w-2xl mx-auto">
        Your personal AI-powered interview coach. Practice, get feedback, and land your dream job.
      </p>
    </header>
  );
}
