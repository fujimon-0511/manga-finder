// 検索ページの URL（?q=...&genres=... など）を、AniList の検索条件に変換する処理です。
// URL に条件が入っているので、検索結果のページをそのままブックマーク・共有できます。

import type { SearchVariables } from "./anilist";
import { fromBound, toBound, toInt } from "./dates";
import { COUNTRY_LABELS, SEARCHABLE_GENRES, SORT_OPTIONS, STATUS_LABELS } from "./labels";

export type RawParams = Record<string, string | string[] | undefined>;

/** 検索フォームの状態（すべて文字列で持つ） */
export type SearchForm = {
  q: string;
  genres: string[];
  status: string;
  dateField: "start" | "end";
  fromY: string;
  fromM: string;
  fromD: string;
  toY: string;
  toM: string;
  toD: string;
  country: string;
  sort: string;
  page: number;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseSearchParams(p: RawParams): SearchForm {
  const genres = first(p.genres)
    .split(",")
    .filter((g) => SEARCHABLE_GENRES.includes(g));
  const status = first(p.status);
  const country = first(p.country);
  const sort = first(p.sort);
  return {
    q: first(p.q).trim().slice(0, 100),
    genres,
    status: status in STATUS_LABELS ? status : "",
    dateField: first(p.dateField) === "end" ? "end" : "start",
    fromY: digits(first(p.fromY), 4),
    fromM: digits(first(p.fromM), 2),
    fromD: digits(first(p.fromD), 2),
    toY: digits(first(p.toY), 4),
    toM: digits(first(p.toM), 2),
    toD: digits(first(p.toD), 2),
    country: country in COUNTRY_LABELS ? country : "",
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? sort : "",
    page: Math.min(Math.max(toInt(first(p.page)) ?? 1, 1), 200),
  };
}

function digits(v: string, max: number): string {
  return /^\d+$/.test(v) ? v.slice(0, max) : "";
}

/** 何か条件が入っているか（何もなければ検索しない） */
export function hasAnyCondition(f: SearchForm): boolean {
  return Boolean(f.q || f.genres.length || f.status || f.fromY || f.toY || f.country || f.sort);
}

/** フォームの状態 → AniList の検索条件 */
export function toSearchVariables(f: SearchForm): SearchVariables {
  const from = fromBound(toInt(f.fromY), toInt(f.fromM), toInt(f.fromD));
  const to = toBound(toInt(f.toY), toInt(f.toM), toInt(f.toD));
  const vars: SearchVariables = {
    search: f.q || null,
    genre_in: f.genres.length ? f.genres : null,
    status: f.status || null,
    countryOfOrigin: f.country || null,
    page: f.page,
    perPage: 24,
  };
  if (f.dateField === "end") {
    vars.endDate_greater = from;
    vars.endDate_lesser = to;
  } else {
    vars.startDate_greater = from;
    vars.startDate_lesser = to;
  }
  // キーワードがあるときは「キーワードに近い順」を優先
  vars.sort = f.sort ? [f.sort] : f.q ? ["SEARCH_MATCH"] : ["POPULARITY_DESC"];
  return vars;
}

/** フォームの状態 → URL のクエリ文字列（空の項目は省く） */
export function toQueryString(f: Partial<SearchForm>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) {
    if (k === "page" && v === 1) continue;
    if (k === "dateField" && v === "start") continue;
    if (Array.isArray(v)) {
      if (v.length) p.set(k, v.join(","));
    } else if (v !== "" && v !== undefined && v !== null) {
      p.set(k, String(v));
    }
  }
  return p.toString();
}
