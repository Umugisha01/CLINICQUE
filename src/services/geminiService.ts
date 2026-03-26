import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getAiTriage(reason: string, medicalHistory: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Analyze the following patient symptom/reason for visit and medical history.
        Suggest a priority level (low, medium, high, emergency) and a brief triage summary.
        
        Reason for visit: ${reason}
        Medical History: ${medicalHistory}
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            priority: {
              type: Type.STRING,
              enum: ["low", "medium", "high", "emergency"],
              description: "The suggested priority level."
            },
            summary: {
              type: Type.STRING,
              description: "A brief triage summary for the medical staff."
            }
          },
          required: ["priority", "summary"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("AI Triage error:", error);
    return { priority: "medium", summary: "AI triage unavailable. Manual review required." };
  }
}
