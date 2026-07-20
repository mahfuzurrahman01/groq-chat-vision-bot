import { groq } from "@/lib/groq";

export const runtime = "nodejs";

// Vision/OCR. POST multipart: image (File), question (string).
export async function POST(req) {
  const form = await req.formData();
  const image = form.get("image");
  const question = form.get("question") || "Describe this image. Transcribe any text.";

  if (!image || typeof image === "string") {
    return Response.json({ error: "image file required" }, { status: 400 });
  }

  const buf = Buffer.from(await image.arrayBuffer());
  const mime = image.type || "image/jpeg";
  const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;

  try {
    const res = await groq.chat.completions.create({
      model: process.env.GROQ_VISION_MODEL || "meta-llama/llama-4-scout-17b-16e-instruct",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: String(question) },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    });
    return Response.json({ text: res.choices[0].message.content });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
