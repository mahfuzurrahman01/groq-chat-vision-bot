import Groq from "groq-sdk";

// Server-only Groq client. Key from .env, never shipped to browser.
if (!process.env.GROQ_API_KEY) {
  throw new Error("Missing GROQ_API_KEY in .env");
}

export const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
