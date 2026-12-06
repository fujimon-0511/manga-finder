// ランキングページ：話題・新連載・人気・高評価・完結済みを切り替えて表示します。

import type { Metadata } from "next";
import Link from "next/link";
import { MangaCard } from "@/components/MangaCard";
import { AniListError, searchManga } from "@/lib/anilist";
import { COUNTRY_LABELS } from "@/lib/labels";
import { RANKINGS, findRanking } from "@/lib/rankings";

export const metadata: Metadata = { title: "ランキング" };

type Props = { searchParams: Promise<{ type?: string; country?: string }> };

export default async function RankingPage({ searchParams }: Props) {
  const sp = await searchParams;
  const ranking = findRanking(sp.type);
  const country = sp.country && sp.country in COUNTRY_LABELS ? sp.country : "";
  const href = (type: string, c: string) => `/ranking?type=${type}${c ? `&country=${c}` : ""}`;

  let items: Awaited<ReturnType<typeof searchManga>>["media"] = [];
  let error: string | null = null;
  try {
    items = (await searchManga({ ...ranking.vars(), countryOfOrigin: country || null, perPage: 30 })).media;
  } catch (e) {
    error = e instanceof AniListError ? e.message : "読み込みに失敗しました。";
  }

  return (
    <>
      <h1 className="page-title">おすすめランキング</h1>
      <nav className="tabs" aria-label="ランキングの種類">
        {RANKINGS.map((r) => (
          <Link key={r.type} href={href(r.type, country)} className={`tab ${r.type === ranking.type ? "is-on" : ""}`}>
            {r.title}
          </Link>
        ))}
      </nav>
      <nav className="tabs tabs-sub" aria-label="国">
        {[["", "すべての国"], ...Object.entries(COUNTRY_LABELS)].map(([c, l]) => (
          <Link key={c} href={href(ranking.type, c)} className={`tab ${c === country ? "is-on" : ""}`}>
            {l}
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
