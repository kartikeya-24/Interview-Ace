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
import wav from 'wav';

const TextToSpeechInputSchema = z.string();
export type TextToSpeechInput = z.infer<typeof TextToSpeechInputSchema>;

const TextToSpeechOutputSchema = z.object({
  media: z.string().describe('Base64 encoded WAV audio data URI.').optional(),
});
export type TextToSpeechOutput = z.infer<typeof TextToSpeechOutputSchema>;

export async function textToSpeech(
  input: TextToSpeechInput
): Promise<TextToSpeechOutput> {
  return textToSpeechFlow(input);
}

// Helper function to convert raw PCM audio data to WAV format.
async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000, // The TTS model returns audio at a 24000 sample rate.
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    const bufs: Buffer[] = [];
    writer.on('error', reject);
    writer.on('data', (chunk) => {
      bufs.push(chunk);
    });
    writer.on('end', () => {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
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
        },
        prompt: query,
      });

      if (!media?.url) {
        console.error('[TTS Flow] No media URL returned from TTS flow for query:', query.substring(0,50));
        return { media: undefined };
      }
      
      console.log('[TTS Flow] Successfully received raw media data. Converting to WAV...');
      
      // The media.url is a data URI with raw PCM data. We need to extract it.
      const audioBuffer = Buffer.from(
        media.url.substring(media.url.indexOf(',') + 1),
        'base64'
      );
      
      // Convert the raw PCM audio to a WAV file encoded in Base64.
      const wavBase64 = await toWav(audioBuffer);
      
      const wavDataUri = `data:audio/wav;base64,${wavBase64}`;
      
      console.log(`[TTS Flow] Successfully converted to WAV. Returning data URI.`);
      
      return {
        media: wavDataUri,
      };

    } catch (err: any) {
        console.error(`[TTS Flow] Failed to generate text-to-speech audio. Quota may be exceeded. Error: ${err.message}`);
        // Return undefined media on error so the frontend can handle it gracefully.
        return { media: undefined };
    }
  }
);
