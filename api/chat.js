/* ==========================================================
   VIRTUAL WARDS — /api/chat
   Serverless function (runs on Vercel). Keeps the Gemini API key
   server-side only — it is read from an environment variable and
   never sent to the browser or committed to the repo.

   Expects a POST body in one of two shapes:

   1) AI patient interview:
      { mode: "patient", systemPrompt: string, history: [{role, text}] }

   2) AI instructor feedback:
      { mode: "feedback", systemPrompt: string, resultsSummary: object }
   ========================================================== */

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "Server is missing GEMINI_API_KEY. Set it in your Vercel project's Environment Variables." });
    return;
  }

  try {
    const { mode, systemPrompt, history, resultsSummary } = req.body;

    let contents;
    let finalSystemPrompt = systemPrompt || "";

    if (mode === "patient") {
      // Convert our chat history into Gemini's role format.
      contents = (history || []).map(m => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text }]
      }));
      if (contents.length === 0) {
        contents = [{ role: "user", parts: [{ text: "Hello?" }] }];
      }
    } else if (mode === "feedback") {
      finalSystemPrompt = systemPrompt || "";
      contents = [{
        role: "user",
        parts: [{ text: `Student results summary (JSON): ${JSON.stringify(resultsSummary)}` }]
      }];
    } else {
      res.status(400).json({ error: "Invalid mode. Use 'patient' or 'feedback'." });
      return;
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { role: "system", parts: [{ text: finalSystemPrompt }] },
          contents,
          generationConfig: { temperature: 0.8, maxOutputTokens: 300 }
        })
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error("Gemini API error:", errText);
      res.status(502).json({ error: "The AI service returned an error. Check your API key and quota." });
      return;
    }

    const data = await geminiRes.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.map(p => p.text).join(" ").trim() ||
      "The patient doesn't respond right away.";

    res.status(200).json({ text });
  } catch (err) {
    console.error("Handler error:", err);
    res.status(500).json({ error: "Unexpected server error." });
  }
};
