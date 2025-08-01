# Mastra ネストされたストリーミング デモ - 完全版

このプロジェクトは、**Mastraフレームワークのネストされたストリーミング機能**を完全に可視化するデモアプリケーションです。**Agent部分**と**Workflow部分**の両方が完成し、2層から4層までのネストレベルのストリーミングを体験できます。

![Agent画面](image/image1.png)

![Workflow画面](image/image2.png)

## プロジェクトコンセプト

**ネストされたストリーミング**とは、Mastraエコシステム内で複数レベルの処理が連鎖的に実行される際の、階層化されたリアルタイムデータフローです：

```
Agent レベル (2層ネスト)
├── Tool呼び出しレベル
│   ├── 外部API呼び出し
│   └── 結果処理
└── 最終レスポンス生成

Workflow レベル (4層ネスト) ✅ 完成！
├── Step 1: 先生問題出題
│   └── teacherAgent → weatherTool
├── Step 2: 学生回答
│   └── studentAgent
└── Step 3: 結果統合
    └── データ結合処理
```

## 完成した実装

### ✅ Agent部分（2層ネスト）
- **teacherAgent** による天気情報取得とアドバイス
- **streamVNext API** によるネストストリーミング
- **リアルタイム可視化** でストリームイベントを表示

### ✅ Workflow部分（4層ネスト）**NEW!**
- **education-workflow** による授業シミュレーション
- **3ステップ処理**: 先生出題 → 学生回答 → 結果統合
- **ネストされたAgent実行** で更に深いストリーミング階層

## 開始方法

開発サーバーを起動します：

```bash
npm run dev
# または
yarn dev
# または  
pnpm dev
# または
bun dev
```

[http://localhost:3000](http://localhost:3000) をブラウザで開いて結果を確認してください。

### 体験方法
- **Agentタブ**: 天気に関する質問（例：「今日の東京の天気を教えて」）
- **Workflowタブ**: 授業トピック（例：「数学」「理科」「国語」）

## Agent vs Workflow 比較

| 項目 | Agent (2層ネスト) | Workflow (4層ネスト) |
|------|-------------------|---------------------|
| **構造** | Agent → Tool → Result | Workflow → Step → Agent → Tool |
| **処理** | 単一エージェント実行 | 複数ステップの連続実行 |
| **データフロー** | 線形処理 | ステップ間データ受け渡し |
| **用途** | 単発の問い合わせ | 複雑な業務プロセス |
| **可視化** | ツール呼び出しレベル | ワークフローレベル |

## Agent部分の技術実装

### teacherAgent構成

```typescript
export const teacherAgent = new Agent({
  name: 'Teacher Agent',
  instructions: `優しくて頼りになる小学校の先生...`,
  model: openai('gpt-4o-mini'),
  tools: { weatherTool },      // ★ ネストの起点
  memory: new Memory({
    storage: new LibSQLStore({
      url: 'file:../mastra.db',
    }),
  }),
});
```

### 2層ネストストリーミングフロー

#### レベル1: Agent実行開始
```typescript
const stream = agent.streamVNext([{ role: "user", content: message }]);
```

#### レベル2: ストリームイベント監視
```typescript
for await (const chunk of stream) {
  switch(chunk.type) {
    case "tool-call":     // ★ Tool呼び出し（ネストレベル開始）
    case "tool-result":   // ★ Tool結果（ネストレベル完了）
  }
}
```

## Workflow部分の技術実装 **NEW!**

### education-workflow構成

```typescript
const educationWorkflow = createWorkflow({
  id: 'education-workflow',
  inputSchema: topicInputSchema,
  outputSchema: finalResultSchema,
})
  .then(teacherQuestionStep)  // Step 1: 先生出題
  .then(studentAnswerStep)    // Step 2: 学生回答  
  .then(combineResultsStep);  // Step 3: 結果統合
```

### 4層ネストストリーミングフロー

#### レベル1: Workflow実行開始
```typescript
const stream = await run.streamVNext({ inputData: { topic: topic } });
```

#### レベル2: ワークフローステップ監視
```typescript
for await (const chunk of stream) {
  switch(chunk.type) {
    case "step-start":    // ステップ開始
    case "step-result":   // ステップ完了
    case "step-output":   // ★ ネストされたAgent出力
  }
}
```

#### レベル3: 各ステップ内でのAgent実行
```typescript
// teacherQuestionStep内
const response = teacherAgent.streamVNext([...]);
await response.pipeTo(writer); // ★ Workflow内にAgent出力をネスト
```

#### レベル4: Agent内でのTool実行
```typescript
// teacherAgent実行時（天気関連質問の場合）
case "tool-call":     // weatherTool呼び出し
case "tool-result":   // weatherTool結果
```

### ステップ間データフロー

Workflowでは前のステップの出力が次のステップの入力として自動的に渡されます：

```typescript
// Step 1 出力 → Step 2 入力
const teacherQuestionStep = createStep({
  inputSchema: topicInputSchema,           // { topic: string }
  outputSchema: questionDataSchema,        // { topic, question, difficulty }
  execute: async ({ inputData }) => {
    // inputData.topic でワークフロー入力を取得
    return { topic, question, difficulty };
  }
});

// Step 2 出力 → Step 3 入力
const studentAnswerStep = createStep({
  inputSchema: questionDataSchema,         // Step 1の出力を自動受信
  outputSchema: answerDataSchema,          // { topic, question, difficulty, answer, enthusiasm }
  execute: async ({ inputData }) => {
    // inputData.question で前ステップの問題を取得
    return { ...inputData, answer, enthusiasm };
  }
});
```

## 実際の実行結果例

以下は「数学」トピックでのWorkflow実行結果です：

### Step 1: teacher-question
```javascript
{
  payload: { topic: '数学' },
  output: {
    topic: '数学',
    question: 'りんごが5個あります。友達に2個あげました。今、りんごは何個残っていますか？',
    difficulty: 'やさしい'
  },
  status: 'success'
}
```

### Step 2: student-answer
```javascript
{
  payload: { topic: '数学', question: 'りんごが5個...', difficulty: 'やさしい' },
  output: {
    topic: '数学',
    question: 'りんごが5個あります。友達に2個あげました。今、りんごは何個残っていますか？',
    answer: 'わーい！数学の問題だね！5個から2個を引くんだよね！だから、5 - 2 = 3 になるよ！',
    enthusiasm: 'とても元気'
  },
  status: 'success'
}
```

### Step 3: combine-results
```javascript
{
  output: {
    topic: '数学',
    teacherQuestion: 'りんごが5個あります。友達に2個あげました。今、りんごは何個残っていますか？',
    studentAnswer: 'わーい！数学の問題だね！5個から2個を引くんだよね！だから、5 - 2 = 3 になるよ！',
    teacherFeedback: '学生の回答態度: とても元気、難易度: やさしい',
    completed: true
  }
}
```

## ネストストリーミングの可視化

### Agentレベル（2層）
```
📊 Agent streamVNext
├── 🔧 tool-call (weatherTool)
│   ├── toolName: "weatherTool"
│   └── args: { city: "Tokyo" }
├── 🌐 [外部API呼び出し実行中...]
├── 📥 tool-result  
│   └── result: { temperature: 25, condition: "sunny" }
└── 📝 最終レスポンス生成
```

### Workflowレベル（4層）
```
🔄 Workflow streamVNext
├── 📋 step-start: teacher-question
│   └── 🤖 teacherAgent streamVNext
│       ├── 🔧 tool-call (必要に応じて)
│       ├── 📥 tool-result
│       └── 📤 step-output (ネストされた出力)
├── ✅ step-result: teacher-question完了
├── 📋 step-start: student-answer
│   └── 🤖 studentAgent streamVNext
│       └── 📤 step-output (ネストされた出力)
├── ✅ step-result: student-answer完了
├── 📋 step-start: combine-results
├── ✅ step-result: combine-results完了
└── 🏁 finish: ワークフロー完了
```

## UI機能

### Agentタブ
- **🔧 ツール呼び出し表示**: 天気ツールの実行詳細
- **📊 ツール結果表示**: API結果のJSON表示
- **👨‍🏫 エージェント応答**: 教育的な最終回答
- **📈 使用量統計**: トークン使用量の詳細

### Workflowタブ **NEW!**
- **📊 ステップ進行状況**: 各ステップのリアルタイム実行状況
- **🤖 ネストされたAgent出力**: ステップ内でのAgent実行詳細
- **📋 ステップ結果**: 各ステップの入出力データ
- **🎓 最終結果**: 統合された授業結果
- **🔍 デバッグ情報**: 全ワークフローイベントの詳細

## コンソールでの詳細モニタリング

### Agentレベル
```typescript
// Tool呼び出しレベル
console.log("tool-call args", chunk.payload.args)      
console.log("tool-call toolName", chunk.payload.toolName)

// Tool結果レベル  
console.log("tool-result", chunk.payload.result)       
```

### Workflowレベル
```typescript
// Workflowステップレベル
console.log("Step started:", chunk.payload.stepName)
console.log("Step completed:", chunk.payload.stepName, chunk.payload.status)

// ネストされたAgent出力レベル
console.log("Nested agent output:", chunk.payload.output)
```

## 技術詳細

### streamVNext APIの階層別特徴

#### Agentレベル
```typescript
// 利用可能なプロパティ
stream.textStream    // テキストストリーム
stream.toolCalls     // ツール呼び出し履歴
stream.toolResults   // ツール実行結果  
stream.usage         // トークン使用量
```

#### Workflowレベル
```typescript
// 利用可能なプロパティ
stream.result        // ワークフロー最終結果とステップ詳細
// ストリームイベント
{ type: "step-start", payload: { stepName, args, stepCallId } }
{ type: "step-result", payload: { stepName, result, status } }
{ type: "step-output", payload: { output, toolCallId, toolName } }
{ type: "finish", payload: { totalUsage } }
```

### ストリームイベント完全階層

```typescript
// Workflowレベル
{ type: "start", from: "WORKFLOW" }
{ type: "step-start", from: "WORKFLOW" }
{ type: "step-output", from: "USER" }      // ★ ネストされたAgent出力
{ type: "step-result", from: "WORKFLOW" }
{ type: "finish", from: "WORKFLOW" }

// Agentレベル（step-output内にネスト）
{ type: "start", from: "AGENT" }
{ type: "tool-call", from: "AGENT" }       // ★ さらにネストされたTool
{ type: "tool-result", from: "AGENT" }
{ type: "finish", from: "AGENT" }
```

## より詳しく学ぶ

Next.jsについて詳しく学ぶには、以下のリソースをご覧ください：

- [Next.js Documentation](https://nextjs.org/docs) - Next.jsの機能とAPIについて学ぶ
- [Learn Next.js](https://nextjs.org/learn) - インタラクティブなNext.jsチュートリアル

[Next.js GitHub repository](https://github.com/vercel/next.js)もぜひチェックしてください - フィードバックやコントリビューションを歓迎します！

## Vercelでのデプロイ

Next.jsアプリをデプロイする最も簡単な方法は、Next.jsの作成者による[Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme)を使用することです。

詳細については、[Next.jsデプロイメントドキュメント](https://nextjs.org/docs/app/building-your-application/deploying)をご覧ください。