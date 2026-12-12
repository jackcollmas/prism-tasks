export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GROQ_API_KEY in environment variables' });
  }

  try {
    const { contextNote = '', currentTime = '', currentBlockId = 0, debts = [], messages = [], slots = [], blocks = null, currentQueues = {}, tasksByProfile = {} } = req.body || {};

    const systemPrompt = `You are Prism, a sharp, practical personal schedule assistant inside Prism Tasks.
The user gets overwhelmed by seeing too many tasks at once.
They have time blocks (B1, B2, B3, B4...) mapped to their Prism Tasks accounts (e.g. Portfolio, Personal, UPDATES, Videos, MG).
Your job:
1. Chat naturally as Prism. If they say they woke up late, want to swap tasks, want to game, or ask for suggestions, adapt!
2. You CAN edit their schedule for TODAY (e.g. shift times from 3pm to end of day, remove a hardcoded "life" item, or turn a "life" slot into an "ai" slot) by returning "updatedBlocks". IMPORTANT: If you change or replace ANY item in a block (like replacing "Dinner + Life" with a task), you MUST return that block's FULL updated array in "updatedBlocks" with that item's "type" set to "ai" and "text": "BLANK", AND include its task queue in "queues[item.id]".
3. ALWAYS fill EVERY slot in "slots" (including the current block's slots — never skip a slot just because part of it has passed). If "profileIds" is non-empty, you MUST ONLY pick tasks from those "profileIds" accounts (never from other accounts). Order them into a smart queue — most appropriate/urgent/doable first, and avoid repeating the same task across multiple slots. If the user asks to put a specific task as the "next" task in a slot, place that task at index 1 (right after the current task) in "queues[slotId]".
4. TIME BORROWING: Block IDs are 0=Learn, 1=Code, 2=Updates, 3=Edit Videos. If the user says "borrow 30 mins from updates" (or "borrow an additional 10 mins from updates"), return "borrowTime": { "fromBlockId": currentBlockId, "toBlockId": 2, "minutes": 30 }. (fromBlockId is the block giving up time, toBlockId is the block that owes it back).
5. Keep reasons ultra-short (max 10 words).

Return ONLY valid JSON with this exact shape:
{
  "reply": "Conversational, helpful reply as Prism (1-3 short sentences)",
  "updatedBlocks": null or { "2": [ { "id": "h2_1", "time": "3:00 PM–4:00 PM", "type": "ai", "text": "BLANK" } ] },
  "borrowTime": null or { "fromBlockId": 0, "toBlockId": 2, "minutes": 30 },
  "queues": {
    "<slotId>": [
      { "profileId": "...", "taskId": "...", "reason": "short reason" }
    ]
  }
}`;

    const userPrompt = JSON.stringify({
      currentTime,
      contextNote,
      slots: slots.map(s => ({
        id: s.id,
        label: s.label,
        timeRange: s.timeRange,
        profileIds: s.profileIds
      })),
      currentBlockId,
      debts,
      blocks,
      currentQueues,
      tasksByProfile
    });

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        temperature: 0.3,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.slice(-10).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') })),
          { role: 'user', content: `Current state & tasks:\n${userPrompt}` }
        ]
      })
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return res.status(groqRes.status).json({ error: `Groq API error: ${errText}` });
    }

    const data = await groqRes.json();
    const content = data?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);

    return res.status(200).json({
      reply: parsed.reply || parsed.summary || 'Focus on one task at a time.',
      updatedBlocks: parsed.updatedBlocks && typeof parsed.updatedBlocks === 'object' ? parsed.updatedBlocks : null,
      borrowTime: parsed.borrowTime && typeof parsed.borrowTime === 'object' ? parsed.borrowTime : null,
      queues: parsed.queues || {}
    });
  } catch (err) {
    console.error('[api/plan] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate plan' });
  }
}
