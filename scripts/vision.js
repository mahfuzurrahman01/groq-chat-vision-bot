import { groq } from "./client.js";
import { readFile } from "node:fs/promises";

// Vision / OCR. Usage:
//   node vision.js <image-url-or-local-path> [question]
const [src, ...rest] = process.argv.slice(2);
const question = rest.join(" ") || "Describe this image. If it contains text, transcribe it.";

if (!src) {
  console.error("Usage: node vision.js <image-url-or-local-path> [question]");
  process.exit(1);
}

// Build image_url: pass http(s) URLs directly, else read local file as base64 data URL.
let imageUrl;
if (/^https?:\/\//.test(src)) {
  imageUrl = src;
} else {
  const buf = await readFile(src);
  const ext = src.split(".").pop().toLowerCase();
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  imageUrl = `data:${mime};base64,${buf.toString("base64")}`;
}

const res = await groq.chat.completions.create({
  model: "meta-llama/llama-4-scout-17b-16e-instruct",
  messages: [
    {
      role: "user",
      content: [
        { type: "text", text: question },
        { type: "image_url", image_url: { url: imageUrl } },
      ],
    },
  ],
});

console.log(res.choices[0].message.content);
