// 検索ページ：URL の条件で AniList を検索し、結果を一覧表示します。

import type { Metadata } from "next";
import Link from "next/link";
import { MangaGrid } from "@/components/MangaCard";
import { SearchForm } from "@/components/SearchForm";
import { AniListError, searchManga, type SearchResult } from "@/lib/anilist";
import { genreLabel, statusLabel } from "@/lib/labels";
import { hasAnyCondition, parseSearchParams, toQueryString, toSearchVariables, type RawParams, type SearchForm as Form } from "@/lib/search-params";

export const metadata: Metadata = { title: "漫画を検索" };

type Props = { searchParams: Promise<RawParams> };

export default async function SearchPage({ searchParams }: Props) {
  const form = parseSearchParams(await searchParams);
  let result: SearchResult | null = null;
  let error: string | null = null;
  if (hasAnyCondition(form)) {
    try {
      result = await searchManga(toSearchVariables(form));
    } catch (e) {
      error = e instanceof AniListError ? e.message : "検索に失敗しました。";
    }
  }

  return (
    <>
      <h1 className="page-title">漫画を検索</h1>
      {/* key を付けて、URL が変わったらフォームを初期化し直す */}
      <SearchForm key={toQueryString(form)} initial={form} />

      {!hasAnyCondition(form) && (
        <p className="empty">キーワードを入れるか、ジャンル・年代・連載状況を選んで検索してください。</p>
      )}
      {error && <p className="error-box">{error}</p>}
      {result && (
        <section>
          <p className="result-summary">
            {summary(form)} …{" "}
            {/* AniList の件数は 5,000 件で頭打ちになるため、その場合は「以上」と表示 */}
            <strong>{result.pageInfo.total.toLocaleString()}</strong> 件{result.pageInfo.total >= 5000 ? "以上" : ""}
          </p>
          <MangaGrid items={result.media} />
          <Pagination form={form} hasNext={result.pageInfo.hasNextPage} />
        </section>
      )}
    </>
  );
}

function summary(f: Form): string {
  const parts: string[] = [];
  if (f.q) parts.push(`「${f.q}」`);
  if (f.genres.length) parts.push(f.genres.map(genreLabel).join("×"));
  if (f.status) parts.push(statusLabel(f.status));
  if (f.fromY || f.toY) {
    const d = (y: string, m: string, dd: string) => (y ? `${y}年${m ? `${m}月` : ""}${m && dd ? `${dd}日` : ""}` : "");
    parts.push(`${f.dateField === "end" ? "終了" : "開始"} ${d(f.fromY, f.fromM, f.fromD)}〜${d(f.toY, f.toM, f.toD)}`);
  }
  return parts.join(" ・ ") || "検索結果";
}

function Pagination({ form, hasNext }: { form: Form; hasNext: boolean }) {
  if (form.page === 1 && !hasNext) return null;
  return (
    <nav className="pagination" aria-label="ページ移動">
      {form.page > 1 ? (
        <Link className="btn" href={`/search?${toQueryString({ ...form, page: form.page - 1 })}`}>← 前へ</Link>
      ) : (
        <span />
      )}
      <span>{form.page} ページ目</span>
      {hasNext ? (
        <Link className="btn" href={`/search?${toQueryString({ ...form, page: form.page + 1 })}`}>次へ →</Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
