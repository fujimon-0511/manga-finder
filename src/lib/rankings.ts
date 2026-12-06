// ランキング（おすすめ一覧）の種類と、その検索条件です。

import type { SearchVariables } from "./anilist";

export type RankingType = "trending" | "popular" | "score" | "new" | "finished";

export const RANKINGS: { type: RankingType; title: string; description: string; vars: () => SearchVariables }[] = [
  {
    type: "trending",
    title: "🔥 いま話題",
    description: "最近よく読まれ、話題になっている作品",
    vars: () => ({ sort: ["TRENDING_DESC", "POPULARITY_DESC"] }),
  },
  {
    type: "new",
    title: "🆕 注目の新連載",
    description: "ここ2年ほどで連載が始まった人気作",
    vars: () => ({
      status: "RELEASING",
      startDate_greater: (new Date().getFullYear() - 2) * 10000,
      sort: ["POPULARITY_DESC"],
    }),
  },
  {
    type: "popular",
    title: "🏆 人気ランキング",
    description: "多くの人に読まれている定番作品",
    vars: () => ({ sort: ["POPULARITY_DESC"] }),
  },
  {
    type: "score",
    title: "⭐ 高評価ランキング",
    description: "読者の評価が特に高い作品",
    vars: () => ({ sort: ["SCORE_DESC"], popularity_greater: 3000 }),
  },
  {
    type: "finished",
    title: "✅ 完結済みの名作",
    description: "最後まで一気読みできる高評価作品",
    vars: () => ({ status: "FINISHED", sort: ["SCORE_DESC"], popularity_greater: 3000 }),
  },
];

export function findRanking(type: string | undefined) {
  return RANKINGS.find((r) => r.type === type) ?? RANKINGS[0];
}
