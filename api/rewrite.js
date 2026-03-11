export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  let text;
  try {
    const body = await req.json();
    text = body.text;
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  if (!text || text.trim().length < 5) {
    return new Response(JSON.stringify({ error: 'No text provided' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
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

  try {
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 1000,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Rewrite this macro:\n\n${text}` }
        ],
      }),
    });

    const data = await groqRes.json();

    if (!groqRes.ok) {
      return new Response(JSON.stringify({ error: data.error?.message || 'Groq API error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    const result = data.choices?.[0]?.message?.content || '';

    return new Response(JSON.stringify({ result }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Unknown error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
}
