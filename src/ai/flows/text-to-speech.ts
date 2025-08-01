'use server';

/**
 * @fileOverview A text-to-speech generation AI agent.
 *
 * - textToSpeech - A function that handles the text-to-speech generation process.
 * - TextToSpeechInput - The input type for the textToSpeech function.
 * - TextToSpeechOutput - The return type for the textToSpeech function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import wav from 'wav';
import { googleAI } from '@genkit-ai/googleai';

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

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string | null> {
  return new Promise((resolve, reject) => {
    try {
      const writer = new wav.Writer({
        channels,
        sampleRate: rate,
        bitDepth: sampleWidth * 8,
      });

      let bufs: any[] = [];
      writer.on('error', (err) => {
        console.error("WAV writer error:", err);
        reject(err)
      });
      writer.on('data', function (d) {
        bufs.push(d);
      });
      writer.on('end', function () {
        resolve(Buffer.concat(bufs).toString('base64'));
      });

      writer.write(pcmData);
      writer.end();
    } catch(err) {
      console.error("Error creating WAV:", err);
      reject(err);
    }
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
      const { media } = await ai.generate({
        model: googleAI.model('gemini-2.5-flash-preview-tts'),
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Algenib' },
            },
            // Request RAW audio format for conversion.
            audioEncoding: 'RAW'
          },
        },
        prompt: query,
      });

      if (!media?.url) {
        console.error('No media returned from TTS flow for query:', query);
        return { media: undefined };
      }

      const audioBuffer = Buffer.from(
        media.url.substring(media.url.indexOf(',') + 1),
        'base64'
      );
      
      const wavData = await toWav(audioBuffer);

      if (!wavData) {
        console.error('Failed to convert PCM to WAV.');
        return { media: undefined };
      }

      return {
        media: 'data:audio/wav;base64,' + wavData,
      };
    } catch (err: any) {
        console.error(`[InterviewAce] Failed to generate text-to-speech audio. Quota may be exceeded. Error: ${err.message}`);
        return { media: undefined };
    }
  }
);
