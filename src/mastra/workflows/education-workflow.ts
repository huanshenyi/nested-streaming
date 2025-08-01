import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';

// ステップ間データフローのスキーマ定義
const topicInputSchema = z.object({
  topic: z.string().describe('授業のトピック')
});

const questionDataSchema = z.object({
  topic: z.string().describe('問題のトピック'),
  question: z.string().describe('先生が出題した問題'),
  difficulty: z.string().describe('問題の難易度')
});

const answerDataSchema = z.object({
  topic: z.string().describe('問題のトピック'),
  question: z.string().describe('出題された問題'),
  difficulty: z.string().describe('問題の難易度'),
  answer: z.string().describe('学生の回答'),
  enthusiasm: z.string().describe('学生の熱意レベル')
});

const finalResultSchema = z.object({
  topic: z.string(),
  teacherQuestion: z.string(),
  studentAnswer: z.string(),
  teacherFeedback: z.string(),
  completed: z.boolean()
});

// Step 1: 先生エージェントが問題を出題
const teacherQuestionStep = createStep({
  id: 'teacher-question',
  description: '先生エージェントが指定されたトピックで問題を出題する',
  inputSchema: topicInputSchema,
  outputSchema: questionDataSchema,
  execute: async ({ inputData, mastra, writer }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    // 先生エージェント取得
    const teacherAgent = mastra?.getAgent('teacherAgent');
    if (!teacherAgent) {
      throw new Error('Teacher agent not found');
    }

    // 出題プロンプト作成
    const prompt = `あなたは小学生の先生です。「${inputData.topic}」に関する問題を1つ出題してください。

要件:
- 小学生レベルの問題にしてください
- 考えて答えられる問題にしてください
- 問題文は明確で分かりやすくしてください
- 難易度も教えてください（やさしい、ふつう、むずかしい）

フォーマット:
トピック: ${inputData.topic}
問題: [ここに問題文]
難易度: [やさしい/ふつう/むずかしい]`;

    // 先生エージェントに問題出題を依頼（ネストストリーミング）
    const response = teacherAgent.streamVNext([
      {
        role: 'user',
        content: prompt,
      },
    ]);

    // ネストされたAgentストリームをWorkflowストリームにパイプ
    await response.pipeTo(writer);

    // 最終テキスト取得
    const questionText = await response.text;
    
    // 結果を解析（簡単な解析）
    const lines = questionText.split('\n').filter(line => line.trim());
    let question = questionText;
    let difficulty = 'ふつう';
    
    // 問題文抽出の試行
    for (const line of lines) {
      if (line.includes('問題:') || line.includes('問題：')) {
        question = line.replace(/問題[:：]\s*/, '').trim();
      }
      if (line.includes('難易度:') || line.includes('難易度：')) {
        const diffMatch = line.match(/難易度[:：]\s*(やさしい|ふつう|むずかしい)/);
        if (diffMatch) {
          difficulty = diffMatch[1];
        }
      }
    }

    const result = {
      topic: inputData.topic,
      question: question,
      difficulty: difficulty
    };

    return result;
  },
});

// Step 2: 学生エージェントが回答 (前のステップの出力を inputData として受信)
const studentAnswerStep = createStep({
  id: 'student-answer',
  description: '学生エージェントが出題された問題に回答する',
  inputSchema: questionDataSchema, // 前のステップの outputSchema と一致
  outputSchema: answerDataSchema,
  execute: async ({ inputData, mastra, writer }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    // 学生エージェント取得
    const studentAgent = mastra?.getAgent('studentAgent');
    if (!studentAgent) {
      throw new Error('Student agent not found');
    }

    // 回答プロンプト作成（inputDataから前のステップのデータを取得）
    const prompt = `先生から次の問題が出されました。一生懸命考えて答えてください！

トピック: ${inputData.topic}
問題: ${inputData.question}
難易度: ${inputData.difficulty}

あなたらしく、元気いっぱいに答えてくださいね！分からないところがあったら「分からない」と素直に言っても大丈夫です。`;

    // 学生エージェントに回答を依頼（ネストストリーミング）
    const response = studentAgent.streamVNext([
      {
        role: 'user',
        content: prompt,
      },
    ]);

    // ネストされたAgentストリームをWorkflowストリームにパイプ
    await response.pipeTo(writer);

    // 最終テキスト取得
    const answerText = await response.text;
    
    // 熱意レベルを判定（テキストの長さと感嘆符で簡単に判定）
    let enthusiasm = 'ふつう';
    const exclamationCount = (answerText.match(/[！!]/g) || []).length;
    const textLength = answerText.length;
    
    if (exclamationCount >= 3 && textLength > 50) {
      enthusiasm = 'とても元気';
    } else if (exclamationCount >= 1 || textLength > 30) {
      enthusiasm = 'げんき';
    } else {
      enthusiasm = 'おとなしめ';
    }

    const result = {
      topic: inputData.topic,
      question: inputData.question,
      difficulty: inputData.difficulty,
      answer: answerText,
      enthusiasm: enthusiasm
    };

    return result;
  },
});

// Step 3: 結果統合 (前のステップの出力を inputData として受信)
const combineResultsStep = createStep({
  id: 'combine-results',
  description: '先生の問題と学生の回答を統合して最終結果を作成',
  inputSchema: answerDataSchema, // 前のステップの outputSchema と一致
  outputSchema: finalResultSchema,
  execute: async ({ inputData, writer }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    // inputData から前のステップの全データを取得
    const finalResult = {
      topic: inputData.topic,
      teacherQuestion: inputData.question,
      studentAnswer: inputData.answer,
      teacherFeedback: `学生の回答態度: ${inputData.enthusiasm}、難易度: ${inputData.difficulty}`,
      completed: true
    };

    return finalResult;
  },
});

// ワークフロー定義（サンプルコードと同じパターン）
const educationWorkflow = createWorkflow({
  id: 'education-workflow',
  inputSchema: topicInputSchema,
  outputSchema: finalResultSchema,
})
  .then(teacherQuestionStep)  // topicInputSchema → questionDataSchema
  .then(studentAnswerStep)   // questionDataSchema → answerDataSchema  
  .then(combineResultsStep); // answerDataSchema → finalResultSchema

educationWorkflow.commit();

export { educationWorkflow };