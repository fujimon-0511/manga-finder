"use client";
// ページの表示中にエラーが起きたときに表示される画面です。

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="error-box">
      <h1>うまく表示できませんでした</h1>
      <p>{error.message.includes("アクセスが集中") ? error.message : "時間をおいてもう一度お試しください。"}</p>
      <button className="btn btn-primary" onClick={reset}>
        再読み込み
      </button>
    </div>
  );
}
