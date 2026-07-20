import { groq } from "./client.js";

// Basic chat completion. Prompt from CLI arg or default.
const prompt = process.argv.slice(2).join(" ") || "Explain the importance of fast language models in one paragraph.";

const t0 = Date.now();
const res = await groq.chat.completions.create({
  model: "llama-3.3-70b-versatile",
  messages: [{ role: "user", content: prompt }],
});
const ms = Date.now() - t0;

console.log(res.choices[0].message.content);
console.log("\n---");
console.log(`model: ${res.model}`);
console.log(`tokens: ${res.usage.total_tokens} (prompt ${res.usage.prompt_tokens} / completion ${res.usage.completion_tokens})`);
console.log(`round-trip: ${ms}ms`);
