'use server';

/**
 * @fileOverview A text-to-speech generation AI agent.
 *
 * - textToSpeech - A function that handles converting text to speech.
 * - TextToSpeechInput - The input type for the textToSpeech function.
 * - TextToSpeechOutput - The return type for the textToSpeech function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import wav from 'wav';

const TextToSpeechInputSchema = z.object({
  text: z.string().describe('The text to convert to speech.'),
  persona: z.string().optional().describe('The selected interviewer persona to determine the voice.'),
});
export type TextToSpeechInput = z.infer<typeof TextToSpeechInputSchema>;

const TextToSpeechOutputSchema = z.object({
  audio: z.string().describe("The base64 encoded WAV audio data URI."),
});
export type TextToSpeechOutput = z.infer<typeof TextToSpeechOutputSchema>;

export async function textToSpeech(
  input: TextToSpeechInput
): Promise<TextToSpeechOutput> {
  return textToSpeechFlow(input);
}

// Helper function to convert raw PCM audio buffer to a Base64 encoded WAV data URI
async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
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
      const wavBuffer = Buffer.concat(bufs);
      resolve('data:audio/wav;base64,' + wavBuffer.toString('base64'));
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
  async (input) => {
    try {
      let speechConfig;
      if (input.persona === 'Friendly') {
        speechConfig = {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Algenib' },
          },
        };
      } else { // Default to 'Strict & Technical' or 'Standard'
        speechConfig = {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Arrakis' },
          },
        };
      }

      const { media } = await ai.generate({
        model: 'googleai/gemini-2.5-flash-preview-tts',
        config: {
          responseModalities: ['AUDIO'],
          speechConfig,
        },
        prompt: input.text,
      });
      
      if (!media?.url) {
        console.error('TTS Flow Error: No media URL returned from AI generate call.');
        throw new Error('No media returned from TTS model.');
      }
      
      const audioBuffer = Buffer.from(
        media.url.substring(media.url.indexOf(',') + 1),
        'base64'
      );

      const audioWav = await toWav(audioBuffer);

      return { audio: audioWav };

    } catch (error) {
      console.error("Error in textToSpeechFlow:", error);
      // It's possible to get quota errors or other API issues.
      // Throwing an error here will propagate it back to the client call.
      throw new Error('Failed to generate audio due to a server error.');
    }
  }
);
