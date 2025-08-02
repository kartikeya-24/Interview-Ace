
'use client';

import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Lightbulb, Loader2, BrainCircuit, UserCheck, UserX, User, Briefcase, DraftingCompass } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '../ui/textarea';

const formSchema = z.object({
  interviewType: z.enum(['general', 'project']).default('general'),
  role: z.string().max(50),
  industry: z.string().max(50),
  projectDescription: z.string().min(20, { message: "Please provide a more detailed project description."}).max(1000),
  numberOfQuestions: z.string(),
  company: z.string().optional(),
  staminaMode: z.boolean().default(false),
  persona: z.string().default('Standard'),
}).superRefine((data, ctx) => {
    if (data.interviewType === 'general') {
        if (data.role.length < 2) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['role'],
                message: 'Role must be at least 2 characters.',
            });
        }
        if (data.industry.length < 2) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['industry'],
                message: 'Industry must be at least 2 characters.',
            });
        }
    }
    if (data.interviewType === 'project' && data.projectDescription.length < 20) {
         ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['projectDescription'],
            message: 'Project description must be at least 20 characters.',
        });
    }
});

type InterviewSetupProps = {
  onSubmit: (values: z.infer<typeof formSchema>) => Promise<void>;
};

export function InterviewSetup({ onSubmit }: InterviewSetupProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      interviewType: 'general',
      role: '',
      industry: '',
      projectDescription: '',
      numberOfQuestions: '5',
      company: '',
      staminaMode: false,
      persona: 'Standard',
    },
  });

  const interviewType = useWatch({
    control: form.control,
    name: 'interviewType'
  });


  const handleFormSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    await onSubmit(values);
  };

  return (
    <Card className="w-full max-w-lg shadow-2xl">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Setup Your Mock Interview</CardTitle>
        <CardDescription>Tell us about the interview you want to practice for.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="interviewType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Interview Type</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                    >
                      <FormLabel
                        htmlFor="type-general"
                        className="font-normal flex flex-col items-center justify-center gap-2 rounded-lg border-2 p-4 cursor-pointer hover:border-primary [&:has(:checked)]:border-primary h-full"
                      >
                        <FormControl>
                            <RadioGroupItem value="general" id="type-general" className="sr-only" />
                        </FormControl>
                        <Briefcase className="h-6 w-6"/>
                        General Interview
                      </FormLabel>
                      <FormLabel
                        htmlFor="type-project"
                        className="font-normal flex flex-col items-center justify-center gap-2 rounded-lg border-2 p-4 cursor-pointer hover:border-primary [&:has(:checked)]:border-primary h-full"
                      >
                        <FormControl>
                            <RadioGroupItem value="project" id="type-project" className="sr-only" />
                        </FormControl>
                        <DraftingCompass className="h-6 w-6"/>
                        Project Deep Dive
                      </FormLabel>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {interviewType === 'general' ? (
                <>
                    <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Your Desired Role</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g., Software Engineer, Product Manager" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="industry"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Industry</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g., Tech, Finance, Healthcare" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="company"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Company (Optional)</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g., Google, Microsoft" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </>
            ) : (
                <FormField
                    control={form.control}
                    name="projectDescription"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Project Description</FormLabel>
                        <FormControl>
                           <Textarea 
                             placeholder="Describe a project from your resume. Include the goal, your role, the technologies used, and the outcome."
                             rows={6}
                             {...field}
                            />
                        </FormControl>
                         <FormDescription>
                            The AI will generate questions based on this description.
                         </FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            )}
             <FormField
              control={form.control}
              name="numberOfQuestions"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Interview Length</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-8"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="3" />
                        </FormControl>
                        <FormLabel className="font-normal">
                          Short (3 Questions)
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="5" />
                        </FormControl>
                        <FormLabel className="font-normal">
                          Medium (5 Questions)
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="10" />
                        </FormControl>
                        <FormLabel className="font-normal">
                          Long (10 Questions)
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="persona"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Interviewer Persona</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 sm:grid-cols-3 gap-4"
                    >
                      <FormLabel
                        htmlFor="persona-standard"
                        className="font-normal flex flex-col items-center justify-center gap-2 rounded-lg border-2 p-4 cursor-pointer hover:border-primary [&:has(:checked)]:border-primary h-full"
                      >
                        <FormControl>
                            <RadioGroupItem value="Standard" id="persona-standard" className="sr-only" />
                        </FormControl>
                        <User className="h-6 w-6"/>
                        Standard
                      </FormLabel>
                      <FormLabel
                        htmlFor="persona-friendly"
                        className="font-normal flex flex-col items-center justify-center gap-2 rounded-lg border-2 p-4 cursor-pointer hover:border-primary [&:has(:checked)]:border-primary h-full"
                      >
                        <FormControl>
                            <RadioGroupItem value="Friendly" id="persona-friendly" className="sr-only" />
                        </FormControl>
                        <UserCheck className="h-6 w-6 text-green-500"/>
                        Friendly
                      </FormLabel>
                      <FormLabel
                        htmlFor="persona-strict"
                        className="font-normal flex flex-col items-center justify-center gap-2 rounded-lg border-2 p-4 cursor-pointer hover:border-primary [&:has(:checked)]:border-primary h-full"
                      >
                        <FormControl>
                            <RadioGroupItem value="Strict & Technical" id="persona-strict" className="sr-only" />
                        </FormControl>
                        <UserX className="h-6 w-6 text-red-500"/>
                        Strict & Technical
                      </FormLabel>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="staminaMode"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                        <FormLabel className="text-base flex items-center gap-2">
                           <BrainCircuit className="h-5 w-5 text-primary" />
                           Stamina Mode
                        </FormLabel>
                        <FormDescription>
                         Answer questions back-to-back. Get all feedback at the end.
                        </FormDescription>
                    </div>
                    <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                    </FormControl>
                </FormItem>
              )}
            />
            <div className="flex flex-col items-center gap-4 pt-4">
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Questions...
                  </>
                ) : (
                  'Start Interview'
                )}
              </Button>
              <div className="flex items-center text-sm text-muted-foreground">
                <Lightbulb className="mr-2 h-4 w-4 text-yellow-400" />
                <span>Tip: Be specific for the best questions!</span>
              </div>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
