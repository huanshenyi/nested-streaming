# Mastra ネストされたストリーミング デモ - Agent編

このプロジェクトは、**Mastraフレームワークのネストされたストリーミング機能**を可視化するデモアプリケーションです。現在は**Agent部分**が完成しており、今後**Workflow部分**を追加してより深いネストレベルのストリーミングを実現予定です。

![アプリケーション画面](image/image1.png)

## プロジェクトコンセプト

**ネストされたストリーミング**とは、Mastraエコシステム内で複数レベルの処理が連鎖的に実行される際の、階層化されたリアルタイムデータフローです：

```
Agent レベル
├── Tool呼び出しレベル
│   ├── 外部API呼び出し
│   └── 結果処理
└── 最終レスポンス生成

※ 今後追加予定:
Workflow レベル
├── Step 1: 天気データ取得
└── Step 2: Agent活用によるアクティビティ提案
```

## 現在の実装状況

### ✅ 完成: Agent部分
- **teacherAgent** による天気情報取得とアドバイス
- **streamVNext API** によるネストストリーミング
- **リアルタイム可視化** でストリームイベントを表示

### 🚧 予定: Workflow部分
- **weather-workflow** による複数ステップ処理
- **Agent + Workflow** のネストされた実行
- より複雑なストリーミング階層の実現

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

天気に関する質問（例：「今日の東京の天気を教えて」）をすることで、ネストされたストリーミングを体験できます。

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

### ネストされたストリーミングフロー

#### レベル1: Agent実行開始
```typescript
const stream = agent.streamVNext([{ role: "user", content: message }]);
```

#### レベル2: ストリームイベント監視
```typescript
for await (const chunk of stream) {
  // ネストレベル可視化
  switch(chunk.type) {
    case "start":         // Agent開始
    case "step-start":    // ステップ開始  
    case "tool-call":     // ★ Tool呼び出し（ネストレベル開始）
    case "tool-result":   // ★ Tool結果（ネストレベル完了）
    case "step-finish":   // ステップ完了
    case "finish":        // Agent完了
  }
}
```

#### レベル3: テキストストリーム処理
```typescript
for await (const chunk of stream.textStream) {
  result += chunk; // リアルタイムテキスト蓄積
}
```

### ネストストリーミングの可視化

現在のデモでは以下の階層でストリーミングを可視化します：

```
📊 Agent streamVNext
├── 🔧 tool-call
│   ├── toolName: "weatherTool"
│   └── args: { city: "Tokyo" }
├── 🌐 [外部API呼び出し実行中...]
├── 📥 tool-result  
│   └── result: { temperature: 25, condition: "sunny" }
├── 💭 [Agent思考・生成中...]
└── 📝 最終レスポンス生成
```

### コンソールでの詳細モニタリング

開発者コンソールで以下のネストレベルを確認できます：

```typescript
// Tool呼び出しレベル
console.log("tool-call args", chunk.payload.args)      // 入力パラメータ
console.log("tool-call toolName", chunk.payload.toolName) // 実行ツール名

// Tool結果レベル  
console.log("tool-result", chunk.payload.result)       // 実行結果データ
```

### UI表示によるネスト可視化

クライアント側で以下の階層情報をリアルタイム表示：

#### 🔧 ツール呼び出し表示
- **ツール名**: weatherTool
- **実行ID**: tool-call-uuid  
- **引数**: `{ "city": "Tokyo" }`

#### 📊 ツール結果表示
- **ツール名**: weatherTool
- **実行ID**: tool-call-uuid（対応関係明確化）
- **結果**: `{ "temperature": 25, "condition": "sunny", ... }`

#### 👨‍🏫 Agent最終レスポンス
- Tool結果を統合した教育的な回答
- 安全注意事項と学習要素を含む

#### 📈 使用量統計  
- **プロンプトトークン**: Tool呼び出し含む入力
- **完了トークン**: Tool結果統合含む出力
- **合計**: ネストされた処理全体のコスト

## 今後のWorkflow拡張

### 予定されているネスト構造

```typescript
// weather-workflow (今後実装)
Workflow レベル
├── Step 1: fetchWeather
│   └── 外部API呼び出し（Open-Meteo）
└── Step 2: planActivities  
    └── Agent呼び出し（weatherAgent）★ さらなるネスト
        ├── tool-call (Agent内)
        ├── tool-result (Agent内) 
        └── 最終回答生成
```

### より深いネストストリーミング体験

Workflow追加後は以下のような3階層ネストを実現予定：

1. **Workflowレベル**: ステップ間の連携
2. **Agentレベル**: 各ステップ内での思考・判断  
3. **Toolレベル**: 具体的な処理実行

これにより、Mastraエコシステムの真のネストストリーミング能力を完全に可視化できます。

## 技術詳細

### streamVNext APIの特徴

```typescript
// 利用可能なストリームプロパティ
stream.textStream    // テキストストリーム（レベル3）
stream.toolCalls     // ツール呼び出し履歴（レベル2）
stream.toolResults   // ツール実行結果（レベル2）  
stream.usage         // 全レベル統合使用量
stream.finishReason  // 終了理由
```

### ストリームイベント階層

```typescript
// レベル1: Agent制御
{ type: "start", from: "AGENT" }
{ type: "finish", from: "AGENT" }

// レベル2: Step制御  
{ type: "step-start", from: "AGENT" }
{ type: "step-finish", from: "AGENT" }

// レベル3: Tool制御（★ネストの核心）
{ type: "tool-call", from: "AGENT" }   // ネスト開始
{ type: "tool-result", from: "AGENT" } // ネスト完了
```

## より詳しく学ぶ

Next.jsについて詳しく学ぶには、以下のリソースをご覧ください：

- [Next.js Documentation](https://nextjs.org/docs) - Next.jsの機能とAPIについて学ぶ
- [Learn Next.js](https://nextjs.org/learn) - インタラクティブなNext.jsチュートリアル

[Next.js GitHub repository](https://github.com/vercel/next.js)もぜひチェックしてください - フィードバックやコントリビューションを歓迎します！

## Vercelでのデプロイ

Next.jsアプリをデプロイする最も簡単な方法は、Next.jsの作成者による[Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme)を使用することです。

詳細については、[Next.jsデプロイメントドキュメント](https://nextjs.org/docs/app/building-your-application/deploying)をご覧ください。