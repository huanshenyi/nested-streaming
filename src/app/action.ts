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

export async function runEducationWorkflow(formData: FormData): Promise<string> {
  const topic = formData.get("topic")?.toString();
  
  if (!topic) {
    return JSON.stringify({
      error: "トピックを入力してください！",
      workflowEvents: [],
      finalResult: null
    });
  }

  const workflow = mastra.getWorkflow("educationWorkflow")
  const run = await workflow.createRunAsync();

  try {
  const stream = await run.streamVNext({
    inputData: { topic: topic },
  })
    const workflowEvents: any[] = [];
    let finalResult = null;
    const x = await stream.result
    if(x) {
    console.log("stream result", x.steps)
//     stream result {
//   input: { topic: '数学' },
//   'teacher-question': {
//     payload: { topic: '数学' },
//     startedAt: 1754047291591,
//     status: 'success',
//     output: {
//       topic: '数学',
//       question: 'りんごが5個あります。友達に2個あげました。今、りんごは何個残っていますか？',
//       difficulty: 'やさしい'
//     },
//     endedAt: 1754047294235
//   },
//   'student-answer': {
//     payload: {
//       topic: '数学',
//       question: 'りんごが5個あります。友達に2個あげました。今、りんごは何個残っていますか？',
//       difficulty: 'やさしい'
//     },
//     startedAt: 1754047294235,
//     status: 'success',
//     output: {
//       topic: '数学',
//       question: 'りんごが5個あります。友達に2個あげました。今、りんごは何個残っていますか？',
//       difficulty: 'やさしい',
//       answer: 'わーい！数学の問題だね！りんごが5個あって、友達に2個あげたら、残りはどうなるのかな？\n' +
//         '\n' +
//         '5個から2個を引くんだよね！だから、5 - 2 = 3 になるよ！ \n' +
//         '\n' +
//         'だから、今はりんごが3個残ってるんだ！すごーい！これで合ってるかな？他にも問題があったら教えてね！',
//       enthusiasm: 'とても元気'
//     },
//     endedAt: 1754047296865
//   },
//   'combine-results': {
//     payload: {
//       topic: '数学',
//       question: 'りんごが5個あります。友達に2個あげました。今、りんごは何個残っていますか？',
//       difficulty: 'やさしい',
//       answer: 'わーい！数学の問題だね！りんごが5個あって、友達に2個あげたら、残りはどうなるのかな？\n' +
//         '\n' +
//         '5個から2個を引くんだよね！だから、5 - 2 = 3 になるよ！ \n' +
//         '\n' +
//         'だから、今はりんごが3個残ってるんだ！すごーい！これで合ってるかな？他にも問題があったら教えてね！',
//       enthusiasm: 'とても元気'
//     },
//     startedAt: 1754047296866,
//     status: 'success',
//     output: {
//       topic: '数学',
//       teacherQuestion: 'りんごが5個あります。友達に2個あげました。今、りんごは何個残っていますか？',
//       studentAnswer: 'わーい！数学の問題だね！りんごが5個あって、友達に2個あげたら、残りはどうなるのかな？\n' +
//         '\n' +
//         '5個から2個を引くんだよね！だから、5 - 2 = 3 になるよ！ \n' +
//         '\n' +
//         'だから、今はりんごが3個残ってるんだ！すごーい！これで合ってるかな？他にも問題があったら教えてね！',
//       teacherFeedback: '学生の回答態度: とても元気、難易度: やさしい',
//       completed: true
//     },
//     endedAt: 1754047296866
//   }
// }
    }

    // ワークフローストリームイベントの処理  
    for await (const chunk of stream) {
       
      workflowEvents.push(chunk);
      
      // ログ出力（デバッグ用）
      
    //   if (chunk.type === "step-start") {
    //     console.log("Step started:", chunk.payload.stepName);
    //   }
      
    //   if (chunk.type === "step-result") {
    //     console.log("Step completed:", chunk.payload.stepName, chunk.payload.status);
    //   }
      
    //   if (chunk.type === "step-output") {
    //     console.log("Nested agent output:", chunk.payload.output);
    // Nested agent output: {
    //   type: 'text-delta',
    //   runId: undefined,
    //   from: 'AGENT',
    //   payload: { text: 'あ' }
    // }
    //     console.log("Nested agent toolName:", chunk.payload.toolName);
    //   }
      
    //   if (chunk.type === "finish") {
    //     console.log("Workflow finished");
    //     finalResult = ""
    //   }
    }

    return JSON.stringify({
      error: null,
      workflowEvents: workflowEvents,
      finalResult: finalResult
    });

  } catch (error) {
    console.error("Workflow execution error:", error);
    return JSON.stringify({
      error: "ワークフロー実行中にエラーが発生しました。",
      workflowEvents: [],
      finalResult: null
    });
  }
}