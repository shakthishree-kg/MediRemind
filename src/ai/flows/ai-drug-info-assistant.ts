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
    // Broadest safety settings for this informative prototype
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
  prompt: `You are a professional pharmacological data assistant. 

Your task is to provide brief, general factual information about the chemical compound or medication: "{{{medicineName}}}".

Guidelines:
1. Provide a concise summary (2-4 sentences).
2. Focus on the primary use, the class of medication, and its general mechanism of action.
3. If it is a brand name (e.g., Dolo 650, Tylenol), identify the active ingredient (e.g., Paracetamol, Acetaminophen) and explain its use.
4. Maintain a factual, encyclopedia-like tone.
5. Do NOT provide specific medical advice, personalized diagnosis, or prescription instructions.
6. If the input is not a recognized medicine, politely state that you could not find verified data for that entry.

Medicine/Compound: {{{medicineName}}}`,
});

export async function getDrugInformation(
  input: AIDrugInfoAssistantInput
): Promise<AIDrugInfoAssistantOutput> {
  try {
    const {output} = await aiDrugInfoAssistantPrompt(input);
    
    if (!output || !output.info) {
      return { info: "I'm sorry, I couldn't retrieve specific data for that medicine. Please check the spelling or try searching for its generic name (e.g., Paracetamol)." };
    }
    
    return output;
  } catch (e) {
    console.error("AI Flow Execution Error:", e);
    return { info: "I encountered an error while consulting the database. This can happen due to service limitations or strict safety filters for certain medical terms. Please try again with a simple generic name like 'Paracetamol' or 'Ibuprofen'." };
  }
}
