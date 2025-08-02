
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
import { Lightbulb, Loader2, BrainCircuit, UserCheck, UserX, User, Briefcase, DraftingCompass, ArrowLeft } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '../ui/textarea';
import { Progress } from '../ui/progress';
import { cn } from '@/lib/utils';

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

const STEPS = {
  TYPE: 1,
  DETAILS: 2,
  CUSTOMIZE: 3,
};
const TOTAL_STEPS = 3;


export function InterviewSetup({ onSubmit }: InterviewSetupProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(STEPS.TYPE);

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

  const handleNextStep = async () => {
    let fieldsToValidate: (keyof z.infer<typeof formSchema>)[] = [];
    if (currentStep === STEPS.DETAILS) {
        fieldsToValidate = interviewType === 'general' ? ['role', 'industry'] : ['projectDescription'];
    }
    
    const isValid = await form.trigger(fieldsToValidate);
    if(isValid) {
        setCurrentStep(prev => prev + 1);
    }
  }

  const handleFormSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    await onSubmit(values);
  };
  
  const progressValue = (currentStep / TOTAL_STEPS) * 100;

  return (
    <Card className="w-full max-w-lg shadow-2xl animate-in fade-in duration-500">
      <CardHeader>
        <div className="flex justify-between items-center">
            <CardTitle className="font-headline text-2xl">Setup Your Interview</CardTitle>
            <span className="text-sm text-muted-foreground">{`Step ${currentStep} of ${TOTAL_STEPS}`}</span>
        </div>
        <Progress value={progressValue} className="w-full" />
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
            <div className={cn("space-y-6", currentStep !== STEPS.TYPE && 'hidden')}>
                <FormField
                control={form.control}
                name="interviewType"
                render={({ field }) => (
                    <FormItem className="space-y-3">
                    <FormLabel>First, choose your interview type.</FormLabel>
                    <FormControl>
                        <RadioGroup
                        onValueChange={(value) => {
                            field.onChange(value)
                            handleNextStep()
                        }}
                        defaultValue={field.value}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                        >
                        <FormLabel
                            htmlFor="type-general"
                            className="font-normal flex flex-col items-center justify-center gap-3 rounded-lg border-2 p-6 cursor-pointer hover:border-primary [&:has(:checked)]:border-primary transition-all"
                        >
                            <FormControl>
                                <RadioGroupItem value="general" id="type-general" className="sr-only" />
                            </FormControl>
                            <Briefcase className="h-8 w-8 text-primary"/>
                            <span className="font-semibold text-lg">General Interview</span>
                        </FormLabel>
                        <FormLabel
                            htmlFor="type-project"
                            className="font-normal flex flex-col items-center justify-center gap-3 rounded-lg border-2 p-6 cursor-pointer hover:border-primary [&:has(:checked)]:border-primary transition-all"
                        >
                            <FormControl>
                                <RadioGroupItem value="project" id="type-project" className="sr-only" />
                            </FormControl>
                             <DraftingCompass className="h-8 w-8 text-primary"/>
                             <span className="font-semibold text-lg">Project Deep Dive</span>
                        </FormLabel>
                        </RadioGroup>
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>

            <div className={cn("space-y-6", currentStep !== STEPS.DETAILS && 'hidden')}>
                {interviewType === 'general' ? (
                    <>
                        <p className="text-sm text-muted-foreground">Tell us about the role you're targeting.</p>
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
                            <FormDescription>Providing a company helps us tailor questions.</FormDescription>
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
                                rows={8}
                                {...field}
                                />
                            </FormControl>
                            <FormDescription>
                                The AI will generate in-depth questions based on this description.
                            </FormDescription>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
            </div>
            
            <div className={cn("space-y-6", currentStep !== STEPS.CUSTOMIZE && 'hidden')}>
                <p className="text-sm text-muted-foreground">Finally, customize your practice session.</p>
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
                            Short (3 Qs)
                            </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                            <RadioGroupItem value="5" />
                            </FormControl>
                            <FormLabel className="font-normal">
                            Medium (5 Qs)
                            </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                            <RadioGroupItem value="10" />
                            </FormControl>
                            <FormLabel className="font-normal">
                            Long (10 Qs)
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
                            Strict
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
            </div>
            
            <div className="flex items-center gap-4 pt-4">
                {currentStep > STEPS.TYPE && (
                    <Button type="button" variant="outline" onClick={() => setCurrentStep(prev => prev - 1)}>
                        <ArrowLeft className="mr-2" />
                        Back
                    </Button>
                )}
                {currentStep < STEPS.CUSTOMIZE ? (
                    <Button type="button" className="w-full" onClick={handleNextStep}>Next</Button>
                ) : (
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
                )}
            </div>
            
            {currentStep === STEPS.CUSTOMIZE && (
                 <div className="flex items-center text-sm text-muted-foreground justify-center">
                    <Lightbulb className="mr-2 h-4 w-4 text-yellow-400" />
                    <span>Tip: Be specific for the best questions!</span>
                 </div>
            )}
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
