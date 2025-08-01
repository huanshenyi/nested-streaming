"use client";

import { useState } from "react";
import { Form } from "./form";
import { WorkflowForm } from "./workflowform";

type TabType = 'agent' | 'workflow';

export default function Page() {
  const [activeTab, setActiveTab] = useState<TabType>('agent');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-yellow-50 py-8">
      <div className="container mx-auto px-4">
        <h1 className="text-3xl font-bold text-center mb-8 text-blue-800">
          Mastra ネストされたストリーミング デモ
        </h1>
        
        {/* タブナビゲーション */}
        <div className="bg-white rounded-lg shadow-lg mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('agent')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'agent'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                🤖 Agent レベル
                <span className="ml-2 px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                  完成
                </span>
              </button>
              <button
                onClick={() => setActiveTab('workflow')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'workflow'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                🔄 Workflow レベル
                <span className="ml-2 px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                  NEW
                </span>
              </button>
            </nav>
          </div>
          
          {/* タブ説明 */}
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
            {activeTab === 'agent' ? (
              <div className="text-sm text-gray-600">
                <strong>Agent レベル:</strong> teacherAgent + weatherTool による2層ネストストリーミング
                <div className="mt-1 text-xs">Agent → Tool → Result の階層表示</div>
              </div>
            ) : (
              <div className="text-sm text-gray-600">
                <strong>Workflow レベル:</strong> 先生出題 → 学生回答 による4層ネストストリーミング
                <div className="mt-1 text-xs">Workflow → Step → Agent → Tool の階層表示</div>
              </div>
            )}
          </div>
        </div>

        {/* タブコンテンツ */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          {activeTab === 'agent' ? (
            <Form />
          ) : (
            <WorkflowForm />
          )}
        </div>

        {/* フッター情報 */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <div>Mastraフレームワークによるネストされたストリーミングの可視化デモ</div>
          <div className="mt-1">
            現在: {activeTab === 'agent' ? 'Agent' : 'Workflow'}レベルの実装
            {activeTab === 'agent' && ' | Workflowタブで更に深いネストを体験できます'}
          </div>
        </div>
      </div>
    </div>
  );
}