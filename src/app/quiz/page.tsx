import type { Metadata } from "next";
import { Quiz } from "@/components/Quiz";

export const metadata: Metadata = { title: "おすすめ診断" };

export default function QuizPage() {
  return (
    <>
      <h1 className="page-title">🔮 おすすめ漫画診断</h1>
      <p className="help">いくつかの質問に答えると、あなたの好みに合いそうな漫画を選びます。</p>
      <Quiz />
    </>
  );
}
