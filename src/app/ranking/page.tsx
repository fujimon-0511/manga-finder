// ランキングページ：話題・新連載・人気・高評価・完結済みを切り替えて表示します。

import type { Metadata } from "next";
import Link from "next/link";
import { MangaCard } from "@/components/MangaCard";
import { AniListError, searchManga } from "@/lib/anilist";
import { RANKINGS, findRanking } from "@/lib/rankings";

export const metadata: Metadata = { title: "ランキング" };

type Props = { searchParams: Promise<{ type?: string }> };

export default async function RankingPage({ searchParams }: Props) {
  const ranking = findRanking((await searchParams).type);

  let items: Awaited<ReturnType<typeof searchManga>>["media"] = [];
  let error: string | null = null;
  try {
    items = (await searchManga({ ...ranking.vars(), perPage: 30 })).media;
  } catch (e) {
    error = e instanceof AniListError ? e.message : "読み込みに失敗しました。";
  }

  return (
    <>
      <h1 className="page-title">おすすめランキング</h1>
      <nav className="tabs" aria-label="ランキングの種類">
        {RANKINGS.map((r) => (
          <Link key={r.type} href={`/ranking?type=${r.type}`} className={`tab ${r.type === ranking.type ? "is-on" : ""}`}>
            {r.title}
          </Link>
        ))}
      </nav>
      <p className="help">{ranking.description}</p>
      {error ? (
        <p className="error-box">{error}</p>
      ) : (
        <div className="grid">
          {items.map((m, i) => (
            <MangaCard key={m.id} manga={m} rank={i + 1} />
          ))}
        </div>
      )}
    </>
  );
}
