import { config } from 'dotenv';
config();

import '@/ai/flows/generate-answer-feedback.ts';
import '@/ai/flows/generate-interview-questions.ts';
import '@/ai/flows/generate-overall-feedback.ts';
import '@/ai/flows/generate-reference-answer.ts';
