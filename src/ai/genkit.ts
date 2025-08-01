import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

export const ai = genkit({
  plugins: [
    googleAI({
      geminiApiKey: process.env.GEMINI_API_KEY,
      supportedModels: ['gemini-2.0-flash', 'gemini-2.5-flash-preview-tts'],
    }),
  ],
  // Removing the global model default to prevent conflicts with specialized flows like TTS.
});
