// 「逆質問でおすすめ診断」のロジックです。
// 質問の答えから「好みのプロフィール」を作り、
// AniList から候補を集めて、好みに合う順に点数をつけます。
// 画面（ブラウザ）とサーバーの両方から使うので、ここには通信処理を書きません。

import type { MangaSummary, MediaTag, SearchVariables } from "./anilist";
import { genreLabel, tagLabel } from "./labels";

type Effect = {
  genres?: Record<string, number>;
  tags?: Record<string, number>;
  status?: "RELEASING" | "FINISHED";
  era?: { from?: number; to?: number };
  country?: string;
  length?: "short" | "long";
};

export type QuizOption = { id: string; label: string; emoji: string; effect: Effect };
export type QuizQuestion = {
  id: string;
  text: string;
  hint?: string;
  multi: boolean;
  options: QuizOption[];
};

export const QUESTIONS: QuizQuestion[] = [
  {
    id: "mood",
    text: "いま、どんな気分になりたいですか？",
    hint: "いくつでも選べます",
    multi: true,
    options: [
      { id: "hot", label: "熱くなりたい", emoji: "🔥", effect: { genres: { Action: 3, Adventure: 2, Sports: 1 } } },
      { id: "laugh", label: "笑いたい", emoji: "😆", effect: { genres: { Comedy: 3 } } },
      { id: "cry", label: "泣きたい・感動したい", emoji: "😢", effect: { genres: { Drama: 3 }, tags: { Tragedy: 1, "Coming of Age": 1 } } },
      { id: "love", label: "キュンとしたい", emoji: "💕", effect: { genres: { Romance: 3 } } },
      { id: "think", label: "頭を使いたい・ハラハラしたい", emoji: "🧠", effect: { genres: { Mystery: 3, Psychological: 2, Thriller: 2 } } },
      { id: "scary", label: "ゾクッとしたい", emoji: "👻", effect: { genres: { Horror: 3, Supernatural: 1 } } },
      { id: "relax", label: "まったり癒やされたい", emoji: "🍵", effect: { genres: { "Slice of Life": 3 }, tags: { Iyashikei: 2 } } },
      { id: "escape", label: "非日常にひたりたい", emoji: "🐉", effect: { genres: { Fantasy: 3, "Sci-Fi": 2 } } },
    ],
  },
  {
    id: "setting",
    text: "好きな舞台はどれですか？",
    multi: false,
    options: [
      { id: "school", label: "学校", emoji: "🏫", effect: { tags: { School: 3 } } },
      { id: "isekai", label: "異世界・剣と魔法", emoji: "🗡️", effect: { tags: { Isekai: 2, Magic: 2 }, genres: { Fantasy: 2 } } },
      { id: "work", label: "職場・大人の世界", emoji: "💼", effect: { tags: { Office: 2, Work: 2, "Primarily Adult Cast": 2 } } },
      { id: "history", label: "歴史・時代もの", emoji: "🏯", effect: { tags: { Historical: 3, Samurai: 1 } } },
      { id: "future", label: "未来・宇宙・終末", emoji: "🚀", effect: { genres: { "Sci-Fi": 3 }, tags: { Space: 1, "Post-Apocalyptic": 1, Dystopian: 1 } } },
      { id: "sports", label: "スポーツの試合", emoji: "⚽", effect: { genres: { Sports: 4 } } },
      { id: "any", label: "こだわらない", emoji: "🌏", effect: {} },
    ],
  },
  {
    id: "tone",
    text: "作品の雰囲気はどちらが好みですか？",
    multi: false,
    options: [
      { id: "bright", label: "明るく前向き", emoji: "☀️", effect: { genres: { Comedy: 1, "Slice of Life": 1, Sports: 1 } } },
      { id: "dark", label: "ダークでシリアス", emoji: "🌑", effect: { genres: { Psychological: 2, Thriller: 1, Horror: 1 }, tags: { Tragedy: 1, Revenge: 1 } } },
      { id: "both", label: "どちらも好き", emoji: "⚖️", effect: {} },
    ],
  },
  {
    id: "length",
    text: "どのくらいの長さの作品を読みたいですか？",
    multi: false,
    options: [
      { id: "short", label: "サクッと（10巻くらいまで）", emoji: "📘", effect: { length: "short" } },
      { id: "long", label: "じっくり長編", emoji: "📚", effect: { length: "long" } },
      { id: "any", label: "どちらでも", emoji: "🤷", effect: {} },
    ],
  },
  {
    id: "status",
    text: "完結している作品と連載中の作品、どちらがいいですか？",
    multi: false,
    options: [
      { id: "finished", label: "完結済みで一気読みしたい", emoji: "✅", effect: { status: "FINISHED" } },
      { id: "releasing", label: "連載中を追いかけたい", emoji: "📅", effect: { status: "RELEASING" } },
      { id: "any", label: "どちらでも", emoji: "🤷", effect: {} },
    ],
  },
  {
    id: "era",
    text: "いつ頃の作品が読みたいですか？",
    multi: false,
    options: [
      { id: "new", label: "最近の作品（2015年〜）", emoji: "✨", effect: { era: { from: 2015 } } },
      { id: "heisei", label: "平成の名作（1989〜2014年）", emoji: "📼", effect: { era: { from: 1989, to: 2014 } } },
      { id: "showa", label: "昭和のレジェンド（〜1988年）", emoji: "🎞️", effect: { era: { to: 1988 } } },
      { id: "any", label: "こだわらない", emoji: "🌀", effect: {} },
    ],
  },
  {
    id: "country",
    text: "どこの国の作品がいいですか？",
    multi: false,
    options: [
      { id: "jp", label: "日本の漫画", emoji: "🇯🇵", effect: { country: "JP" } },
      { id: "kr", label: "韓国のWebtoon（縦読み）", emoji: "🇰🇷", effect: { country: "KR" } },
      { id: "any", label: "こだわらない", emoji: "🌐", effect: {} },
    ],
  },
];

/** 回答: 質問ID → 選んだ選択肢IDの配列 */
export type Answers = Record<string, string[]>;

export type Profile = {
  genres: Record<string, number>;
  tags: Record<string, number>;
  status: "RELEASING" | "FINISHED" | null;
  era: { from?: number; to?: number } | null;
  country: string | null;
  length: "short" | "long" | null;
};

/** 回答から好みのプロフィールを作ります */
export function buildProfile(answers: Answers): Profile {
  const profile: Profile = { genres: {}, tags: {}, status: null, era: null, country: null, length: null };
  for (const q of QUESTIONS) {
    for (const optId of answers[q.id] ?? []) {
      const opt = q.options.find((o) => o.id === optId);
      if (!opt) continue;
      const e = opt.effect;
      for (const [g, w] of Object.entries(e.genres ?? {})) profile.genres[g] = (profile.genres[g] ?? 0) + w;
      for (const [t, w] of Object.entries(e.tags ?? {})) profile.tags[t] = (profile.tags[t] ?? 0) + w;
      if (e.status) profile.status = e.status;
      if (e.era) profile.era = e.era;
      if (e.country) profile.country = e.country;
      if (e.length) profile.length = e.length;
    }
  }
  return profile;
}

/** 重みの大きい順に並べたキー */
export function topKeys(weights: Record<string, number>, n: number): string[] {
  return Object.entries(weights)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([k]) => k);
}

/**
 * 候補を集めるための検索条件を作ります。
 * AniList のジャンル指定は「すべて含む（AND）」なので、
 * 上位のジャンルごとに別々に検索して、あとでまとめます。
 */
export function candidateQueries(p: Profile): SearchVariables[] {
  const base: SearchVariables = {
    status: p.status,
    countryOfOrigin: p.country,
    startDate_greater: p.era?.from ? p.era.from * 10000 : null,
    startDate_lesser: p.era?.to ? (p.era.to + 1) * 10000 : null,
    // あまりに知られていない作品は除く（昭和は母数が少ないので基準を下げる）
    popularity_greater: p.era?.to && p.era.to < 1989 ? 200 : 1000,
    perPage: 50,
  };
  const genres = topKeys(p.genres, 3);
  const tags = topKeys(p.tags, 1).filter((t) => (p.tags[t] ?? 0) >= 3);
  const sorts = [["SCORE_DESC"], ["POPULARITY_DESC"]];
  const queries: SearchVariables[] = [];
  if (genres.length === 0) {
    sorts.forEach((sort) => queries.push({ ...base, tag_in: tags.length ? tags : null, sort }));
  } else {
    for (const g of genres) {
      queries.push({ ...base, genre_in: [g], sort: sorts[queries.length % 2] });
    }
    if (tags.length) queries.push({ ...base, tag_in: tags, sort: ["SCORE_DESC"] });
  }
  return queries;
}

export type ScoredManga = MangaSummary & {
  tags: MediaTag[];
  match: number; // 0〜100 のマッチ度
  reasons: string[];
};

/** 1作品が好みにどれくらい合うか点数をつけます */
export function scoreManga(m: MangaSummary & { tags: MediaTag[] }, p: Profile): { raw: number; reasons: string[] } {
  let raw = 0;
  const reasons: string[] = [];
  for (const g of m.genres) {
    const w = p.genres[g];
    if (w) {
      raw += w;
      reasons.push(genreLabel(g));
    }
  }
  for (const t of m.tags ?? []) {
    const w = p.tags[t.name];
    if (w && t.rank >= 50) {
      raw += (w * t.rank) / 100;
      reasons.push(tagLabel(t.name));
    }
  }
  // 長さの好み
  const vols = m.volumes ?? (m.chapters ? Math.ceil(m.chapters / 9) : null);
  if (p.length && vols) {
    const isShort = vols <= 10;
    if ((p.length === "short") === isShort) {
      raw += 3;
      reasons.push(isShort ? "サクッと読める" : "読みごたえ十分");
    } else {
      // 長さの希望に合わない作品は大きく減点（10巻からどれだけ離れているかで調整）
      raw -= 3 + Math.min(Math.abs(vols - 10) / 10, 3);
    }
  }
  // 評価と人気を少しだけ加点
  raw += ((m.averageScore ?? 60) - 60) / 10;
  raw += Math.log10(Math.max(m.popularity ?? 1, 1)) / 2;
  return { raw, reasons: [...new Set(reasons)].slice(0, 5) };
}

/** 候補をまとめて点数順に並べ、上位を返します */
export function rankCandidates(
  lists: (MangaSummary & { tags: MediaTag[] })[][],
  p: Profile,
  limit = 12,
): ScoredManga[] {
  const byId = new Map<number, MangaSummary & { tags: MediaTag[] }>();
  for (const list of lists) for (const m of list) byId.set(m.id, m);
  const scored = [...byId.values()].map((m) => ({ m, ...scoreManga(m, p) }));
  scored.sort((a, b) => b.raw - a.raw);
  const best = scored[0]?.raw ?? 1;
  const worst = scored[Math.min(scored.length - 1, limit * 2)]?.raw ?? 0;
  return scored.slice(0, limit).map(({ m, raw, reasons }) => ({
    ...m,
    reasons,
    // 1位を98%として、相対的なマッチ度に変換
    match: Math.round(70 + (28 * (raw - worst)) / Math.max(best - worst, 0.0001)),
  }));
}

/** 回答がすべて揃っているか */
export function isComplete(answers: Answers): boolean {
  return QUESTIONS.every((q) => (answers[q.id]?.length ?? 0) > 0);
}
