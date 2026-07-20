import { groq } from "./client.js";
import { createReadStream } from "node:fs";

// Speech-to-text (Whisper). Usage:
//   node speech.js <audio-file>   (mp3, wav, m4a, flac, ogg, webm...)
const file = process.argv[2];
if (!file) {
  console.error("Usage: node speech.js <audio-file>");
  process.exit(1);
}

const res = await groq.audio.transcriptions.create({
  file: createReadStream(file),
  model: "whisper-large-v3-turbo",
  response_format: "verbose_json", // includes duration + segments
});

console.log(res.text);
if (res.duration) console.log(`\n--- duration: ${res.duration}s`);
