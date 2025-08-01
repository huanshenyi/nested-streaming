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
      toolResults: [],
      usage: null
    });
  }

  const agent = mastra.getAgent("teacherAgent");

  if (!agent) {
    return JSON.stringify({
      text: "先生エージェントが見つかりません。",
      toolCalls: [],
      toolResults: [],
      usage: null
    });
  }

  const stream = agent.streamVNext([{ role: "user", content: message }]);


  for await (const chunk of stream) {
    // chunk.from
    // chunk.type
    // chunk.runId
    // chunk.payload
    if(chunk.type === "tool-call") {
        console.log("tool-call args", chunk.payload.args)
        console.log("tool-call toolName", chunk.payload.toolName)
    }
    if(chunk.type === "tool-result"){
        console.log("tool-result", chunk.payload.result);
    }
    // if(chunk.type === "step-finish") {
    //   console.log("step-finish", chunk.payload.response)
    // }
  }

//   stream.finishReason - エージェントがストリーミングを停止した理由。rest: string | null
// stream.toolCalls - エージェントによって行われたツール呼び出し。rest: []
// stream.toolResults - エージェントによって返されたツール結果。 rest: []
// stream.usage - エージェント/ワークフローをツールとして含む、エージェントの総トークン使用量。rest: {promptTokens: number, completionTokens: number, totalTokens: number}
// stream.text - エージェントの応答の完全なテキスト。
// stream.object - outputまたはexperimental outputを使用する場合のエージェントの応答オブジェクト。
// stream.textStream - エージェントの応答のテキストを出力する読み取り可能なストリーム。
let result = "";
for await (const chunk of stream.textStream) {
    result += chunk;
}
const toolCalls = await stream.toolCalls;
const toolResults = await stream.toolResults;
const usage = await stream.usage;
  
  return JSON.stringify({
    text: result,
    toolCalls: toolCalls,
    toolResults: toolResults,
    usage: usage
  });
}