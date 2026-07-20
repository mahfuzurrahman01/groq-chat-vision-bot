import { groq } from "@/lib/groq";

export const runtime = "nodejs";

// Stream protocol: raw tokens, then a 0x1E (record separator) + JSON meta
// blob ({ usage }) as the final record. Client splits on 0x1E.
const SEP = "\x1e";

export async function POST(req) {
  const { prompt, model, system, temperature, maxTokens } = await req.json();
  if (!prompt) {
    return Response.json({ error: "prompt required" }, { status: 400 });
  }

  const messages = [];
  if (system?.trim()) messages.push({ role: "system", content: system });
  messages.push({ role: "user", content: prompt });

  const completion = await groq.chat.completions.create({
    model: model || "llama-3.3-70b-versatile",
    messages,
    stream: true,
    stream_options: { include_usage: true },
    ...(temperature != null ? { temperature: Number(temperature) } : {}),
    ...(maxTokens ? { max_tokens: Number(maxTokens) } : {}),
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let usage = null;
      try {
        for await (const chunk of completion) {
          const token = chunk.choices[0]?.delta?.content || "";
          if (token) controller.enqueue(encoder.encode(token));
          if (chunk.usage) usage = chunk.usage; // final chunk carries usage
        }
        controller.enqueue(encoder.encode(SEP + JSON.stringify({ usage })));
      } catch (err) {
        controller.enqueue(encoder.encode(`\n[stream error: ${err.message}]`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
