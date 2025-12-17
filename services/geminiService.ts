import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { AIActionType } from "../types";

// Initialize the API client
// Note: In a real app, ensure error handling if process.env.API_KEY is missing
const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const MODEL_FAST = 'gemini-2.5-flash';
const MODEL_SMART = 'gemini-3-pro-preview';

/**
 * Generates a prompt based on the user's action and selection.
 */
const constructPrompt = (action: AIActionType, selectedText: string, contextText: string): string => {
  const isTurkish = /[ığüşöçĞÜŞİÖÇ]/.test(contextText); // Simple heuristic detection
  const langInstruction = isTurkish 
    ? "Yanıtını Türkçe olarak ver. Metnin diliyle uyumlu ol." 
    : "Respond in English, matching the document's language.";

  switch (action) {
    case AIActionType.CONTINUE:
      return `
        ${langInstruction}
        You are a co-author. Continue writing the following text naturally. 
        Maintain the tone, style, and formatting. Do not repeat the last sentence.
        
        Context (Current Document):
        "${contextText.slice(-1000)}"
      `;
    
    case AIActionType.FIX_GRAMMAR:
      return `
        ${langInstruction}
        Correct the grammar and spelling of the following text. 
        Keep the meaning exactly the same, just polish it.
        
        Text to fix:
        "${selectedText}"
      `;

    case AIActionType.CHANGE_TONE_PROFESSIONAL:
      return `
        ${langInstruction}
        Rewrite the following text to sound more professional, academic, and formal.
        
        Text to rewrite:
        "${selectedText}"
      `;

    case AIActionType.CHANGE_TONE_CASUAL:
      return `
        ${langInstruction}
        Rewrite the following text to sound more casual, friendly, and conversational.
        
        Text to rewrite:
        "${selectedText}"
      `;

    case AIActionType.SUMMARIZE:
      return `
        ${langInstruction}
        Provide a concise summary of the following text. Use bullet points if appropriate.
        
        Text to summarize:
        "${selectedText}"
      `;
    
    case AIActionType.EXPAND:
      return `
        ${langInstruction}
        Expand on the ideas in the following text. Add more detail, examples, or depth.
        
        Text to expand:
        "${selectedText}"
      `;

    case AIActionType.MAKE_LIST:
        return `
            ${langInstruction}
            Convert the following text into a structured markdown list (bullet points or numbered).
            
            Text to convert:
            "${selectedText}"
        `;

    default:
      return selectedText;
  }
};

/**
 * Streams content generation for the editor.
 */
export const streamEdit = async function* (
  action: AIActionType,
  selectedText: string,
  fullDocumentContent: string
): AsyncGenerator<string, void, unknown> {
  if (!apiKey) {
    throw new Error("API Key is missing.");
  }

  const prompt = constructPrompt(action, selectedText, fullDocumentContent);
  
  // Use Flash for speed in editing/writing tasks
  const modelId = MODEL_FAST; 

  try {
    const responseStream = await ai.models.generateContentStream({
      model: modelId,
      contents: prompt,
      config: {
        temperature: 0.7, // Creativity balance
      }
    });

    for await (const chunk of responseStream) {
       yield chunk.text || '';
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

/**
 * Chat interaction for the sidebar sidekick.
 */
export const sendChatMessage = async function* (
  history: { role: 'user' | 'model'; text: string }[],
  currentDocContext: string,
  newMessage: string
): AsyncGenerator<string, void, unknown> {
    if (!apiKey) throw new Error("API Key missing");

    // We inject the document context into the system instruction or first message
    const systemInstruction = `
      You are an intelligent writing assistant named "Word Asistan".
      You have access to the user's current document content.
      Answer questions based on the document or help brainstorm.
      Always reply in the primary language of the user's message (likely Turkish or English).
      
      Current Document Content Snippet (Last 2000 chars):
      "${currentDocContext.slice(-2000)}"
    `;

    const chat = ai.chats.create({
        model: MODEL_SMART, // Use Pro for better reasoning in chat
        config: {
            systemInstruction: systemInstruction,
        },
        history: history.map(h => ({
            role: h.role,
            parts: [{ text: h.text }]
        }))
    });

    const resultStream = await chat.sendMessageStream({
        message: newMessage
    });

    for await (const chunk of resultStream) {
        yield chunk.text || '';
    }
}