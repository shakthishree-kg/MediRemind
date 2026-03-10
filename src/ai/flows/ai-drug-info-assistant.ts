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
  prompt: `You are a professional and helpful medical information assistant. 

Your task is to provide brief, general factual information about the medication: "{{{medicineName}}}".

Guidelines:
1. Be concise. The response MUST be between 2 and 4 sentences.
2. Focus on the primary medical purpose of the drug and what it is commonly used to treat.
3. Mention the class of drug if applicable (e.g., "It is a statin used to lower cholesterol").
4. Maintain a neutral, factual, and informative tone.
5. If you do not recognize the medicine name, politely state that you could not find verified information for that specific name.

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
    if (!output || !output.info) {
      return { info: "I'm sorry, I couldn't find specific information for that medicine. Please check the spelling or consult a healthcare professional." };
    }
    return output;
  }
);
