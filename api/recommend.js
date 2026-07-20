// Vercel serverless function: POST /api/recommend
// Uses Google's Gemini API (free tier available) — keeps GEMINI_API_KEY on the server.

const SYSTEM_PROMPT = `You are a product-matching engine for a small electronics catalog.
You will receive a JSON array of products (id, name, category, price, specs) and a shopper's natural-language request.
Return ONLY raw JSON (no markdown fences, no prose) in exactly this shape:
{"recommendations":[{"id":<product id number>,"reason":"<one short clause, under 12 words, on why this fits>"}]}
Rules:
- Only include products that genuinely satisfy the request (price limits, category, use-case).
- Order recommendations best-fit first.
- If nothing in the catalog fits, return {"recommendations":[]}.
- Never invent a product id that isn't in the list provided.`;

const MODEL = "gemini-2.0-flash";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { products, query } = req.body || {};

  if (!Array.isArray(products) || typeof query !== "string" || !query.trim()) {
    res.status(400).json({ error: "Request must include `products` (array) and `query` (string)" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "Server is missing GEMINI_API_KEY" });
    return;
  }

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [
            {
              role: "user",
              parts: [
                { text: `Catalog: ${JSON.stringify(products)}\n\nShopper request: "${query.trim()}"` },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!geminiRes.ok) {
  const detail = await geminiRes.text();
  const message =
    geminiRes.status === 429
      ? "Rate limit hit — wait a moment and try again."
      : "Gemini API error";
  res.status(geminiRes.status).json({ error: message, detail });
  return;
}

    const data = await geminiRes.json();
    const textBlock = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const cleaned = textBlock.trim().replace(/^```(json)?/i, "").replace(/```$/, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      res.status(502).json({ error: "Model did not return valid JSON", raw: textBlock });
      return;
    }

    const recs = Array.isArray(parsed.recommendations) ? parsed.recommendations : [];
    const validIds = new Set(products.map((p) => p.id));
    const safeRecs = recs.filter((r) => validIds.has(r.id));

    res.status(200).json({ recommendations: safeRecs });
  } catch (err) {
    res.status(500).json({ error: "Unexpected server error", detail: String(err) });
  }
}
