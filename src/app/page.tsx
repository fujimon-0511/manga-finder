// トップページ：検索ボックス、ジャンル一覧、おすすめ（話題・新連載・人気）を表示します。

import Link from "next/link";
import { MangaCard } from "@/components/MangaCard";
import { SearchForm } from "@/components/SearchForm";
import { searchManga } from "@/lib/anilist";
import { GENRE_LABELS } from "@/lib/labels";
import { findRanking } from "@/lib/rankings";

export const revalidate = 3600;

const HOME_SECTIONS = ["trending", "new", "popular"].map(findRanking);

export default async function Home() {
  const lists = await Promise.allSettled(
    HOME_SECTIONS.map((r) => searchManga({ ...r.vars(), countryOfOrigin: "JP", perPage: 6 })),
  );
  return (
    <>
      <section className="hero">
        <h1>次に読む漫画、ここで見つかる。</h1>
        <p>タイトル・ジャンル・年代・連載状況で検索したり、質問に答えておすすめを診断できます。</p>
        <SearchForm />
        <Link href="/quiz" className="quiz-banner">
          <span className="quiz-banner-icon" aria-hidden>🔮</span>
          <span>
            <strong>何を読むか迷ったら「おすすめ診断」</strong>
            <br />
            7つの質問に答えるだけで、あなたに合う漫画を探します →
          </span>
        </Link>
      </section>

      <section>
        <h2 className="section-title">ジャンルから探す</h2>
        <div className="chips">
          {Object.entries(GENRE_LABELS).map(([v, l]) => (
            <Link key={v} href={`/search?genres=${encodeURIComponent(v)}`} className="chip chip-link">
              {l}
            </Link>
          ))}
        </div>
      </section>

      {HOME_SECTIONS.map((s, i) => {
        const r = lists[i];
        return (
          <section key={s.type}>
            <div className="section-head">
              <h2 className="section-title">{s.title}</h2>
              <Link href={`/ranking?type=${s.type}&country=JP`}>もっと見る →</Link>
            </div>
            {r.status === "fulfilled" ? (
              <div className="grid">
                {r.value.media.map((m) => (
                  <MangaCard key={m.id} manga={m} />
                ))}
              </div>
            ) : (
              <p className="error-box">読み込みに失敗しました。時間をおいて再読み込みしてください。</p>
            )}
          </section>
        );
      })}
    </>
  );
}
