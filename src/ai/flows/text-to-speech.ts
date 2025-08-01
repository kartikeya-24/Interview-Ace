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
      if (!query || query.trim() === '') {
        console.warn('[TTS Flow] Received an empty query. Skipping generation.');
        return { media: undefined };
      }
      
      console.log(`[TTS Flow] Attempting to generate audio for: "${query.substring(0, 50)}..."`);

      const { media } = await ai.generate({
        model: googleAI.model('gemini-2.5-flash-preview-tts'),
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            audioEncoding: 'MP3'
          },
        },
        prompt: query,
      });

      if (!media?.url) {
        console.error('[TTS Flow] No media URL returned from TTS flow for query:', query.substring(0,50));
        return { media: undefined };
      }
      
      console.log('[TTS Flow] Successfully received media data URI.');
      return {
        media: media.url,
      };

    } catch (err: any) {
        console.error(`[TTS Flow] Failed to generate text-to-speech audio. Quota may be exceeded. Error: ${err.message}`);
        // Return undefined media on error so the frontend can handle it gracefully.
        return { media: undefined };
    }
  }
);
 