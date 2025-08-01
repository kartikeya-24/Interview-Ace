'use server';

/**
 * @fileOverview A text-to-speech generation AI agent.
 *
 * - textToSpeech - A function that handles the text-to-speech generation process.
 * - TextToSpeechInput - The input type for the textToSpeech function.
 * - TextToSpeechOutput - The return type for the textToSpeech function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

const TextToSpeechInputSchema = z.string();
export type TextToSpeechInput = z.infer<typeof TextToSpeechInputSchema>;

const TextToSpeechOutputSchema = z.object({
  media: z.string().describe('Base64 encoded MP3 audio data URI.').optional(),
});
export type TextToSpeechOutput = z.infer<typeof TextToSpeechOutputSchema>;

export async function textToSpeech(
  input: TextToSpeechInput
): Promise<TextToSpeechOutput> {
  return textToSpeechFlow(input);
}

const textToSpeechFlow = ai.defineFlow(
  {
    name: 'textToSpeechFlow',
    inputSchema: TextToSpeechInputSchema,
    outputSchema: TextToSpeechOutputSchema,
  },
  async (query) => {
    try {
      if (!query) {
        console.warn('Text-to-speech flow received an empty query.');
        return { media: undefined };
      }
      
      const { media } = await ai.generate({
        model: googleAI.model('gemini-2.5-flash-preview-tts'),
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            // Request MP3 audio format for direct playback in browsers.
            audioEncoding: 'MP3'
          },
        },
        prompt: query,
      });

      if (!media?.url) {
        console.error('No media URL returned from TTS flow for query:', query);
        return { media: undefined };
      }
      
      // The media.url from the AI is already a data URI with the correct format (e.g., 'data:audio/mpeg;base64,...').
      return {
        media: media.url,
      };

    } catch (err: any) {
        console.error(`[InterviewAce] Failed to generate text-to-speech audio. Quota may be exceeded. Error: ${err.message}`);
        // Return undefined media on error so the frontend can handle it gracefully.
        return { media: undefined };
    }
  }
);
