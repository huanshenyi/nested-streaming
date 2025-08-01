"use client";

import { useState } from "react";
import { chatWithStudent } from "./action";

interface ToolCall {
  toolCallId: string;
  toolName: string;
  args: Record<string, unknown>;
}

interface ToolResult {
  toolCallId: string;
  toolName: string;
  result: Record<string, unknown>;
}

interface Usage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

interface ChatResponse {
  text: string;
  toolCalls: ToolCall[];
  toolResults: ToolResult[];
  usage: Usage | null;
}

export function Form() {
  const [result, setResult] = useState<ChatResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setIsLoading(true);
    setResult(null);
    
    try {
      const res = await chatWithStudent(formData);
      const parsedResult: ChatResponse = JSON.parse(res);
      setResult(parsedResult);
    } catch (error) {
      setResult({
        text: "エラーが発生しました。もう一度試してください。",
        toolCalls: [],
        toolResults: [],
        usage: null
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <form action={handleSubmit} className="mb-6">
        <div className="mb-4">
          <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
            先生エージェントに話しかけてみよう！
          </label>
          <textarea
            name="message"
            id="message"
            placeholder="こんにちは先生！今日の天気を教えてください"
            required
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="bg-blue-500 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-2 px-4 rounded transition-colors"
        >
          {isLoading ? "返事を待ってるよ..." : "話しかける"}
        </button>
      </form>
      
      {result && (
        <div className="space-y-4">
          {/* ツール呼び出し情報 */}
          {result.toolCalls.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-blue-800 mb-3">🔧 ツール呼び出し</h3>
              {result.toolCalls.map((toolCall, index) => (
                <div key={index} className="bg-white rounded-md p-3 mb-2 border border-blue-100">
                  <div className="font-medium text-blue-700">ツール名: {toolCall.toolName}</div>
                  <div className="text-sm text-blue-600 mb-2">ID: {toolCall.toolCallId}</div>
                  <div className="text-sm">
                    <strong>引数:</strong>
                    <pre className="mt-1 bg-gray-100 p-2 rounded text-xs overflow-x-auto">
                      {JSON.stringify(toolCall.args, null, 2)}
                    </pre>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ツール結果情報 */}
          {result.toolResults.length > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-green-800 mb-3">📊 ツール結果</h3>
              {result.toolResults.map((toolResult, index) => (
                <div key={index} className="bg-white rounded-md p-3 mb-2 border border-green-100">
                  <div className="font-medium text-green-700">ツール名: {toolResult.toolName}</div>
                  <div className="text-sm text-green-600 mb-2">ID: {toolResult.toolCallId}</div>
                  <div className="text-sm">
                    <strong>結果:</strong>
                    <pre className="mt-1 bg-gray-100 p-2 rounded text-xs overflow-x-auto">
                      {JSON.stringify(toolResult.result, null, 2)}
                    </pre>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* エージェントの応答 */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-yellow-800 mb-2">👨‍🏫 先生エージェントの返事:</h3>
            <div className="whitespace-pre-wrap text-yellow-700">{result.text}</div>
          </div>

          {/* 使用量情報 */}
          {result.usage && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-purple-800 mb-3">📈 トークン使用量</h3>
              <div className="bg-white rounded-md p-3 border border-purple-100">
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="text-center">
                    <div className="font-medium text-purple-700">プロンプト</div>
                    <div className="text-lg font-bold text-purple-600">{result.usage.promptTokens}</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-purple-700">完了</div>
                    <div className="text-lg font-bold text-purple-600">{result.usage.completionTokens}</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-purple-700">合計</div>
                    <div className="text-lg font-bold text-purple-600">{result.usage.totalTokens}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}