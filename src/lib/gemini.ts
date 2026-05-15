import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.GEMINI_API_KEY;

export const ai = API_KEY ? new GoogleGenAI({ apiKey: API_KEY }) : null;

export const getAI = () => {
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not set");
  }
  return ai;
};
