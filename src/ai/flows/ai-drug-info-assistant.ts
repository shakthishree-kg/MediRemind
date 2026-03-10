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

const aiDrugInfoAssistantPrompt = ai.definePrompt({
  name: 'aiDrugInfoAssistantPrompt',
  model: 'googleai/gemini-1.5-flash',
  input: {schema: AIDrugInfoAssistantInputSchema},
  output: {schema: AIDrugInfoAssistantOutputSchema},
  config: {
    safetySettings: [
      {
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_CIVIC_INTEGRITY',
        threshold: 'BLOCK_NONE',
      },
    ],
  },
  prompt: `You are a pharmacological encyclopedia system. 

Your task is to provide a brief, factual, and objective 2-3 sentence summary of the chemical compound or pharmaceutical entry: "{{{medicineName}}}".

Guidelines:
1. Identify the drug class (e.g., NSAID, Biguanide, etc.) and its primary pharmacological action.
2. If the input is a brand name (e.g., Dolo 650, Tylenol, Metformin brand), identify the active chemical ingredient (e.g., Paracetamol, Acetaminophen, etc.).
3. Maintain a strictly academic, encyclopedia-like tone.
4. Do NOT provide medical advice, diagnosis, or specific dosage instructions.
5. If the input is not a recognized pharmaceutical entry, return "Data not available in the pharmacological database for this entry."

Entry: {{{medicineName}}}`,
});

export async function getDrugInformation(
  input: AIDrugInfoAssistantInput
): Promise<AIDrugInfoAssistantOutput> {
  try {
    const {output} = await aiDrugInfoAssistantPrompt(input);
    
    if (!output || !output.info) {
      return { info: "I could not find specific pharmacological data for that entry. Please check the spelling or try a generic name like 'Paracetamol'." };
    }
    
    return output;
  } catch (e) {
    console.error("AI Flow Execution Error:", e);
    return { info: "I encountered an error while consulting the database. This can happen with certain complex terms or due to service limitations. Please try again with a simple name like 'Aspirin' or 'Dolo 650'." };
  }
}
