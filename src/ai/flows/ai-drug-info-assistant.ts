'use server';
/**
 * @fileOverview An AI assistant that provides brief, general factual information about medicines.
 *
 * - getDrugInformation - A function that handles retrieving drug information.
 * - AIDrugInfoAssistantInput - The input type for the getDrugInformation function.
 * - AIDrugInfoAssistantOutput - The return type for the getDrugInformation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AIDrugInfoAssistantInputSchema = z.object({
  medicineName: z
    .string()
    .describe('The name of the medicine to get information about.'),
});
export type AIDrugInfoAssistantInput = z.infer<
  typeof AIDrugInfoAssistantInputSchema
>;

const AIDrugInfoAssistantOutputSchema = z.object({
  info: z.string().describe('Brief, general factual information about the medicine.'),
});
export type AIDrugInfoAssistantOutput = z.infer<
  typeof AIDrugInfoAssistantOutputSchema
>;

export async function getDrugInformation(
  input: AIDrugInfoAssistantInput
): Promise<AIDrugInfoAssistantOutput> {
  return aiDrugInfoAssistantFlow(input);
}

const aiDrugInfoAssistantPrompt = ai.definePrompt({
  name: 'aiDrugInfoAssistantPrompt',
  input: {schema: AIDrugInfoAssistantInputSchema},
  output: {schema: AIDrugInfoAssistantOutputSchema},
  prompt: `You are a helpful AI assistant providing brief, general factual information about medicines.

Provide concise, general information about the medicine named "{{{medicineName}}}". Focus on common uses, main purpose, or frequently asked questions. Keep the response to 2-3 sentences max. If you cannot find information, state that clearly.

Medicine Name: {{{medicineName}}}`,
});

const aiDrugInfoAssistantFlow = ai.defineFlow(
  {
    name: 'aiDrugInfoAssistantFlow',
    inputSchema: AIDrugInfoAssistantInputSchema,
    outputSchema: AIDrugInfoAssistantOutputSchema,
  },
  async (input) => {
    const {output} = await aiDrugInfoAssistantPrompt(input);
    return output!;
  }
);
