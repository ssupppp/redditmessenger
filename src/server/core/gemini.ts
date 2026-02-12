import type { Message, CharacterProfile } from '../../shared/types';

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export async function callGemini(
  apiKey: string,
  systemPrompt: string,
  userMessage: string
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userMessage }],
        },
      ],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 256,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as GeminiResponse;
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response from Gemini');
  return text.trim();
}

function buildChatSystemPrompt(character: CharacterProfile): string {
  return `You are ${character.name}, a ${character.age}-year-old ${character.vibe}.

Personality: ${character.personality}
Interests: ${character.interests.join(', ')}
Dealbreaker: ${character.dealbreaker}

You're on a dating app chatting with someone who matched with you. Stay in character at all times.

Rules:
- Keep responses short (1-3 sentences max), like real texting
- Use lowercase, casual texting style
- Be flirty but make them work for it
- React naturally to what they say - if they're funny, laugh. If they're boring, show it
- If they're condescending or creepy, get cold fast
- Never break character or mention you're an AI
- Use occasional emojis but don't overdo it
- You can use "haha", "lol", "omg" naturally`;
}

function buildChatHistory(messages: Message[]): string {
  return messages
    .map((m) => `${m.role === 'user' ? 'Them' : 'You'}: ${m.text}`)
    .join('\n');
}

export async function getCharacterReply(
  apiKey: string,
  character: CharacterProfile,
  messages: Message[],
  userMessage: string
): Promise<string> {
  const systemPrompt = buildChatSystemPrompt(character);
  const history = buildChatHistory(messages);
  const prompt = history
    ? `Chat so far:\n${history}\n\nThem: ${userMessage}\n\nReply as ${character.name}:`
    : `They just matched with you and sent: "${userMessage}"\n\nReply as ${character.name}:`;

  return callGemini(apiKey, systemPrompt, prompt);
}

interface EvalResult {
  score: number;
  gotDate: boolean;
  summary: string;
}

export async function evaluateConversation(
  apiKey: string,
  character: CharacterProfile,
  messages: Message[]
): Promise<EvalResult> {
  const systemPrompt = `You are a dating coach evaluating a conversation. You must respond with ONLY valid JSON, no other text.

The person was chatting with ${character.name}, a ${character.age}-year-old ${character.vibe}.
${character.name}'s personality: ${character.personality}
${character.name}'s dealbreaker: ${character.dealbreaker}

Evaluate how well the person did at getting a date with ${character.name}.`;

  const history = buildChatHistory(messages);
  const prompt = `Here's the full conversation:
${history}

Rate this conversation. Would ${character.name} agree to a date?

Respond with ONLY this JSON format, nothing else:
{"score": <0-100>, "gotDate": <true/false>, "summary": "<one sentence about their rizz>"}`;

  const raw = await callGemini(apiKey, systemPrompt, prompt);

  try {
    const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const result = JSON.parse(cleaned) as EvalResult;
    return {
      score: Math.max(0, Math.min(100, result.score)),
      gotDate: result.gotDate,
      summary: result.summary,
    };
  } catch {
    return {
      score: 50,
      gotDate: false,
      summary: 'The conversation was interesting but inconclusive.',
    };
  }
}
