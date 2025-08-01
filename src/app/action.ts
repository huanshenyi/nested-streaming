"use server";

import { mastra } from "../mastra";

export async function getWeatherInfo(formData: FormData) {
  const city = formData.get("city")?.toString();
  const agent = mastra.getAgent("weatherAgent");

  const result = await agent.generate(`What's the weather like in ${city}?`);

  return result.text;
}

export async function chatWithStudent(formData: FormData): Promise<string> {
  const message = formData.get("message")?.toString();
  
  if (!message) {
    return JSON.stringify({
      text: "メッセージを入力してください！",
      toolCalls: [],
      toolResults: []
    });
  }

  const agent = mastra.getAgent("studentAgent");

  if (!agent) {
    return JSON.stringify({
      text: "小学生エージェントが見つかりません。",
      toolCalls: [],
      toolResults: []
    });
  }

  const stream = agent.streamVNext([{ role: "user", content: message }]);
  
  let result = "";

  for await (const chunk of stream.textStream) {
    result += chunk;
  }

//   stream.finishReason - エージェントがストリーミングを停止した理由。rest: string | null
// stream.toolCalls - エージェントによって行われたツール呼び出し。rest: []
// stream.toolResults - エージェントによって返されたツール結果。 rest: []
// stream.usage - エージェント/ワークフローをツールとして含む、エージェントの総トークン使用量。rest: {promptTokens: number, completionTokens: number, totalTokens: number}
// stream.text - エージェントの応答の完全なテキスト。
// stream.object - outputまたはexperimental outputを使用する場合のエージェントの応答オブジェクト。
// stream.textStream - エージェントの応答のテキストを出力する読み取り可能なストリーム。
  return result
}