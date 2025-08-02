'use server';
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

if (!process.env.GEMINI_API_KEY) {
  throw new Error(
    'GEMINI_API_KEY is not defined. Please set it in your .env file.'
  );
}

export const ai = genkit({
  plugins: [
    googleAI({
      geminiApiKey: process.env.GEMINI_API_KEY,
    }),
  ],
  // Removing the global model default to prevent conflicts with specialized flows like TTS.
});
