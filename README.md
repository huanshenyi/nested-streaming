## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## streamVNext 振り返り用ドキュメント

### chatWithStudent 関数の実装

`src/app/action.ts`の`chatWithStudent`関数は、Mastra フレームワークの streamVNext API を使用したストリーミングチャット機能の実装例です。

#### 基本的な使用方法

```typescript
export async function chatWithStudent(formData: FormData): Promise<string> {
  const message = formData.get("message")?.toString();
  const agent = mastra.getAgent("studentAgent");

  // streamVNext APIを使用してストリーミング開始
  const stream = agent.streamVNext([{ role: "user", content: message }]);

  // テキストストリームを非同期で処理
  let result = "";
  for await (const chunk of stream.textStream) {
    result += chunk;
  }

  return result;
}
```

#### streamVNext API の主要機能

**利用可能なストリームプロパティ:**

- `stream.textStream` - テキストの読み取り可能ストリーム（実装で使用）
- `stream.finishReason` - エージェントがストリーミングを停止した理由
- `stream.toolCalls` - エージェントによって行われたツール呼び出し
- `stream.toolResults` - エージェントによって返されたツール結果
- `stream.usage` - 総トークン使用量（promptTokens, completionTokens, totalTokens）
- `stream.text` - エージェントの応答の完全なテキスト
- `stream.object` - output または experimental output を使用する場合の応答オブジェクト

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
