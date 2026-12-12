/**
 * The only file that knows which AI provider is used.
 * DeepSeek's API follows the OpenAI chat-completions format, so swapping provider means changing this file.
 */

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };

export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type ToolSpec = {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
};

export class AiNotConfiguredError extends Error {}

export function aiConfigured(): boolean {
  return Boolean(process.env.DEEPSEEK_API_KEY);
}

export async function chatCompletion(messages: ChatMessage[], tools: ToolSpec[]) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new AiNotConfiguredError("DEEPSEEK_API_KEY is not set");

  const res = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.AI_MODEL || "deepseek-chat",
      messages,
      tools,
      tool_choice: "auto",
      temperature: 0.3,
      max_tokens: 800,
    }),
    signal: AbortSignal.timeout(45_000),
  });

  if (!res.ok) throw new Error(`AI provider returned ${res.status}`);
  const data = (await res.json()) as {
    choices?: { message?: { content: string | null; tool_calls?: ToolCall[] } }[];
  };
  const message = data.choices?.[0]?.message;
  if (!message) throw new Error("AI provider returned no message");
  return message;
}
