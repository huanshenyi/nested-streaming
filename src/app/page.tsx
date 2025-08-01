import { Form } from "./form";

export default async function Page() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-yellow-50 py-8">
      <div className="container mx-auto px-4">
        <h1 className="text-3xl font-bold text-center mb-8 text-blue-800">
          🧒 小学生エージェントとお話ししよう！
        </h1>
        <div className="bg-white rounded-lg shadow-lg p-6">
          <Form />
        </div>
      </div>
    </div>
  );
}
