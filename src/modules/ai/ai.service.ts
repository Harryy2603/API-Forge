import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY as string);

export class AIService {
  /**
   * Generates a strict JSON Schema based on a user's natural language prompt.
   */
  static async generateSchema(userPrompt: string): Promise<any> {
    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-3-flash-preview',
        systemInstruction: `You are a senior backend architect API generator. 
        The user will describe what kind of API they want.
        You must output a JSON object with EXACTLY TWO keys:
        1. "routePath": A single, lowercase, plural noun representing the endpoint URL (e.g., "books", "users", "products").
        2. "data": A JSON array with 2 sample objects representing the mock data based on the description.
        NEVER output markdown. NEVER output conversational text. ONLY output the raw JSON object.`,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const result = await model.generateContent(userPrompt);
      const responseText = result.response.text();
      
      // Parse the stringified JSON back into a JavaScript object
      const schemaObject = JSON.parse(responseText);
      return schemaObject;

    } catch (error) {
      console.error('[AIService] Failed to generate schema:', error);
      throw new Error('AI Schema Generation Failed');
    }
  }
}