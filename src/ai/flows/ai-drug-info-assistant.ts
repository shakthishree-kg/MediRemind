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
    .describe('The name of the medicine (generic or brand) to get information about.'),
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
3. Handle both generic names and common brand names (e.g., Dolo 650, Tylenol, Advil). If a brand name is provided, identify the generic active ingredient (e.g., Paracetamol for Dolo 650) and explain its use.
4. Mention the class of drug if applicable (e.g., "It is an analgesic and antipyretic used to relieve pain and reduce fever").
5. Maintain a neutral, factual, and informative tone.
6. If you do not recognize the medicine name after trying to identify its generic form, politely state that you could not find verified information.

Medicine Name: {{{medicineName}}}`,
});

const aiDrugInfoAssistantFlow = ai.defineFlow(
  {
    name: 'aiDrugInfoAssistantFlow',
    inputSchema: AIDrugInfoAssistantInputSchema,
    outputSchema: AIDrugInfoAssistantOutputSchema,
  },
  async (input) => {
    try {
      const {output} = await aiDrugInfoAssistantPrompt(input);
      if (!output || !output.info) {
        return { info: "I'm sorry, I couldn't find specific information for that medicine. Please check the spelling or consult a healthcare professional." };
      }
      return output;
    } catch (e) {
      console.error("AI Flow Execution Error:", e);
      return { info: "I'm sorry, I encountered an error while retrieving medical information. Please try again later." };
    }
  }
);
