'use server';
/**
 * @fileOverview This file implements a Genkit flow that analyzes an image and recommends optimal compression settings.
 *
 * - recommendCompressionSettings - A function that handles the image analysis and recommendation process.
 * - AIRecommendedCompressionSettingsInput - The input type for the recommendCompressionSettings function.
 * - AIRecommendedCompressionSettingsOutput - The return type for the recommendCompressionSettings function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AIRecommendedCompressionSettingsInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "The image data as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    )
});
export type AIRecommendedCompressionSettingsInput = z.infer<typeof AIRecommendedCompressionSettingsInputSchema>;

const AIRecommendedCompressionSettingsOutputSchema = z.object({
  recommendedFormat: z
    .enum(['jpeg', 'png', 'webp'])
    .describe("The best output format ('jpeg', 'png', or 'webp')."),
  recommendedQuality: z
    .number()
    .int()
    .min(1)
    .max(100)
    .describe('An integer between 1 and 100 for the compression quality.'),
  recommendedMaxWidth: z
    .number()
    .int()
    .optional()
    .describe('An optional integer for the maximum width if resizing is beneficial.'),
  recommendedMaxHeight: z
    .number()
    .int()
    .optional()
    .describe('An optional integer for the maximum height if resizing is beneficial.'),
  reasoning: z.string().describe('A brief explanation for the recommended choices.'),
});
export type AIRecommendedCompressionSettingsOutput = z.infer<typeof AIRecommendedCompressionSettingsOutputSchema>;

export async function recommendCompressionSettings(
  input: AIRecommendedCompressionSettingsInput
): Promise<AIRecommendedCompressionSettingsOutput> {
  return aiRecommendedCompressionSettingsFlow(input);
}

const recommendCompressionSettingsPrompt = ai.definePrompt({
  name: 'recommendCompressionSettingsPrompt',
  input: {schema: AIRecommendedCompressionSettingsInputSchema},
  output: {schema: AIRecommendedCompressionSettingsOutputSchema},
  prompt: `You are an expert image optimization specialist for web performance. Your goal is to analyze the provided image and recommend optimal compression settings to achieve the best balance between file size and visual quality for web usage. Consider the image content, dominant colors, transparency needs, and detail levels when making your recommendations.\n\nProvide your recommendations in a structured JSON format.\n\nImage to analyze: {{media url=imageDataUri}}`,
});

const aiRecommendedCompressionSettingsFlow = ai.defineFlow(
  {
    name: 'aiRecommendedCompressionSettingsFlow',
    inputSchema: AIRecommendedCompressionSettingsInputSchema,
    outputSchema: AIRecommendedCompressionSettingsOutputSchema,
  },
  async input => {
    const {output} = await recommendCompressionSettingsPrompt(input);
    return output!;
  }
);
