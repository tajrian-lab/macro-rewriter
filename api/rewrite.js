export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { text } = await req.json();

  if (!text || text.trim().length < 5) {
    return new Response(JSON.stringify({ error: 'No text provided' }), { status: 400 });
  }

  const systemPrompt = `You are an expert customer support writer for a company that uses Intercom. Your job is to rewrite support macros to sound friendly, warm, and conversational — like a helpful teammate, not a corporate bot.

STRICT RULES:
- NEVER use these phrases: "Kindly note", "Sorry for the inconvenience", "We understand your frustration", "Kindly be informed", "Please be advised", "We apologize for any inconvenience", "Do not hesitate to contact us", "As per your request", "Hope this helps", "Warm regards", "We understand", any form of "kindly"
- Write like a real, warm human being — not a template
- Keep it concise and natural. Short sentences are great.
- Use first person ("I" or "we") naturally
- You may use ONE tasteful emoji if it fits the tone (optional, not forced)
- Keep placeholders like [Name], [email], [details], [timeframe] where appropriate
- Output ONLY the rewritten macro text. No explanations, no preamble, no quotes around it.`;

  const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      system: systemPrompt,
      messages: [{ role: 'user', content: `Rewrite this macro:\n\n${text}` }],
      stream: true,
    }),
  });

  return new Response(anthropicRes.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
