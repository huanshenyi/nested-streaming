"use client";

import { useState } from "react";
import { runEducationWorkflow } from "./action";

// ワークフローストリームイベントの型定義
interface WorkflowEvent {
  type: string;
  from: string;
  runId?: string;
  payload: any;
}

interface StepProgress {
  type: string;
  stepName: string;
  message: string;
  data: any;
}

interface WorkflowResponse {
  error: string | null;
  workflowEvents: WorkflowEvent[];
  finalResult: any;
}

interface WorkflowState {
  isRunning: boolean;
  currentStep: string;
  steps: {
    [stepName: string]: {
      status: 'pending' | 'running' | 'completed' | 'error';
      startTime?: number;
      endTime?: number;
      result?: any;
      nestedOutputs?: any[];
    };
  };
  workflowEvents: WorkflowEvent[];
  finalResult: any;
  error?: string;
}

export function WorkflowForm() {
  const [state, setState] = useState<WorkflowState>({
    isRunning: false,
    currentStep: '',
    steps: {},
    workflowEvents: [],
    finalResult: null
  });

  async function handleSubmit(formData: FormData) {
    setState({
      isRunning: true,
      currentStep: '',
      steps: {},
      workflowEvents: [],
      finalResult: null
    });
    
    try {
      const response = await runEducationWorkflow(formData);
      const parsedResult: WorkflowResponse = JSON.parse(response);
      
      if (parsedResult.error) {
        setState(prev => ({
          ...prev,
          isRunning: false,
          error: parsedResult.error
        }));
        return;
      }

      // ワークフローイベントを処理してステート更新
      const processedSteps: any = {};
      
      parsedResult.workflowEvents.forEach(event => {
        switch (event.type) {
          case 'step-start':
            processedSteps[event.payload.stepName] = {
              status: 'running',
              startTime: event.payload.startedAt,
              nestedOutputs: []
            };
            break;
            
          case 'step-result':
            if (processedSteps[event.payload.stepName]) {
              processedSteps[event.payload.stepName].status = 
                event.payload.status === 'success' ? 'completed' : 'error';
              processedSteps[event.payload.stepName].endTime = event.payload.endedAt;
              processedSteps[event.payload.stepName].result = event.payload.result;
            }
            break;
            
          case 'step-output':
            const stepName = getStepNameFromRunId(event.runId, parsedResult.workflowEvents);
            if (stepName && processedSteps[stepName]) {
              processedSteps[stepName].nestedOutputs = 
                processedSteps[stepName].nestedOutputs || [];
              processedSteps[stepName].nestedOutputs.push(event.payload);
            }
            break;
        }
      });

      setState(prev => ({
        ...prev,
        isRunning: false,
        steps: processedSteps,
        workflowEvents: parsedResult.workflowEvents,
        finalResult: parsedResult.finalResult
      }));

    } catch (error) {
      setState(prev => ({
        ...prev,
        isRunning: false,
        error: "ワークフロー実行中にエラーが発生しました。"
      }));
    }
  }

  // RunIdからステップ名を推定するヘルパー関数
  function getStepNameFromRunId(runId: string | undefined, events: WorkflowEvent[]): string | null {
    if (!runId) return null;
    
    // 最新のstep-startイベントのステップ名を返す（簡単な実装）
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i].type === 'step-start') {
        return events[i].payload.stepName;
      }
    }
    return null;
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          🔄 ワークフロー実行（ネストストリーミング）
        </h2>
        <p className="text-gray-600">
          Workflow → Step → Agent → Tool の4層ネストストリーミングを体験
        </p>
      </div>

      <form action={handleSubmit} className="mb-6">
        <div className="mb-4">
          <label htmlFor="topic" className="block text-sm font-medium text-gray-700 mb-2">
            授業のトピックを入力してください
          </label>
          <input
            name="topic"
            id="topic"
            type="text"
            placeholder="例：算数、理科、国語、歴史"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
            disabled={state.isRunning}
          />
        </div>
        <button
          type="submit"
          disabled={state.isRunning}
          className="bg-green-500 hover:bg-green-700 disabled:bg-green-300 text-white font-bold py-2 px-4 rounded transition-colors"
        >
          {state.isRunning ? "ワークフロー実行中..." : "授業開始！"}
        </button>
      </form>

      {/* エラー表示 */}
      {state.error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <h3 className="text-lg font-semibold text-red-800 mb-2">⚠️ エラー</h3>
          <div className="text-red-700">{state.error}</div>
        </div>
      )}

      {/* ワークフロー実行中インジケーター */}
      {state.isRunning && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600 mr-2"></div>
            <span className="text-green-800 font-medium">ワークフロー実行中...</span>
          </div>
        </div>
      )}

      {/* ステップ進行状況表示 */}
      {Object.keys(state.steps).length > 0 && (
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            📊 ワークフローステップ進行状況
          </h3>
          
          {Object.entries(state.steps).map(([stepName, stepData], index) => (
            <div key={stepName} className="mb-6 border border-gray-200 rounded-lg p-4">
              <div className="flex items-center mb-3">
                <div className={`w-3 h-3 rounded-full mr-3 ${
                  stepData.status === 'completed' ? 'bg-green-500' :
                  stepData.status === 'running' ? 'bg-yellow-500 animate-pulse' :
                  stepData.status === 'error' ? 'bg-red-500' : 'bg-gray-300'
                }`}></div>
                <h4 className="text-lg font-semibold text-gray-800">
                  ステップ {index + 1}: {stepName}
                </h4>
                <span className={`ml-2 px-2 py-1 rounded text-xs font-medium ${
                  stepData.status === 'completed' ? 'bg-green-100 text-green-800' :
                  stepData.status === 'running' ? 'bg-yellow-100 text-yellow-800' :
                  stepData.status === 'error' ? 'bg-red-100 text-red-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {stepData.status === 'completed' ? '完了' :
                   stepData.status === 'running' ? '実行中' :
                   stepData.status === 'error' ? 'エラー' : '待機中'}
                </span>
              </div>

              {/* ネストされたエージェント出力 */}
              {stepData.nestedOutputs && stepData.nestedOutputs.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                  <h5 className="text-md font-semibold text-blue-800 mb-2">
                    🤖 ネストされたエージェント出力
                  </h5>
                  {stepData.nestedOutputs.map((output, outputIndex) => (
                    <div key={outputIndex} className="bg-white rounded p-2 mb-2 border border-blue-100">
                      <div className="text-sm text-blue-600 mb-1">
                        ツール: {output.toolName} | ID: {output.toolCallId}
                      </div>
                      <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                        {JSON.stringify(output.output, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              )}

              {/* ステップ結果 */}
              {stepData.result && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                  <h5 className="text-md font-semibold text-gray-800 mb-2">📋 ステップ結果</h5>
                  <pre className="text-sm bg-white p-3 rounded border overflow-x-auto">
                    {JSON.stringify(stepData.result, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 最終結果表示 */}
      {state.finalResult && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <h3 className="text-lg font-semibold text-yellow-800 mb-3">
            🎓 授業完了！最終結果
          </h3>
          <div className="bg-white rounded-lg p-4 border border-yellow-100">
            <div className="grid gap-4">
              <div>
                <strong className="text-yellow-700">トピック:</strong>
                <div className="text-yellow-600">{state.finalResult.topic}</div>
              </div>
              <div>
                <strong className="text-yellow-700">先生の問題:</strong>
                <div className="text-yellow-600 whitespace-pre-wrap">
                  {state.finalResult.teacherQuestion}
                </div>
              </div>
              <div>
                <strong className="text-yellow-700">学生の回答:</strong>
                <div className="text-yellow-600 whitespace-pre-wrap">
                  {state.finalResult.studentAnswer}
                </div>
              </div>
              {state.finalResult.teacherFeedback && (
                <div>
                  <strong className="text-yellow-700">先生からのフィードバック:</strong>
                  <div className="text-yellow-600">{state.finalResult.teacherFeedback}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* デバッグ: 全ワークフローイベント表示 */}
      {process.env.NODE_ENV === 'development' && state.workflowEvents.length > 0 && (
        <details className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <summary className="font-semibold text-gray-800 cursor-pointer">
            🔍 ワークフローデバッグ情報 ({state.workflowEvents.length} イベント)
          </summary>
          <pre className="mt-4 bg-white p-3 rounded text-xs overflow-x-auto border">
            {JSON.stringify(state.workflowEvents, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}