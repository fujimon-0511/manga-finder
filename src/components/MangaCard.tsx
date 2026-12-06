// 漫画1冊分のカード（表紙・タイトル・連載状況・ジャンル）です。

import Link from "next/link";
import { displayTitle, type MangaSummary } from "@/lib/anilist";
import { genreLabel, statusLabel } from "@/lib/labels";

type Props = {
  manga: MangaSummary;
  rank?: number;
  match?: number;
  reasons?: string[];
};

export function MangaCard({ manga, rank, match, reasons }: Props) {
  const title = displayTitle(manga);
  return (
    <Link href={`/manga/${manga.id}`} className="card">
      <div className="card-cover" style={{ backgroundColor: manga.coverImage.color ?? undefined }}>
        {manga.coverImage.large && (
          // 外部サイトの画像なので通常の img タグを使います
          // eslint-disable-next-line @next/next/no-img-element
          <img src={manga.coverImage.large} alt={`${title} の表紙`} loading="lazy" />
        )}
        {rank !== undefined && <span className="card-rank">{rank}</span>}
        <span className={`badge badge-${(manga.status ?? "unknown").toLowerCase()}`}>{statusLabel(manga.status)}</span>
      </div>
      <div className="card-body">
        <h3 className="card-title">{title}</h3>
        <p className="card-meta">
          {manga.startDate.year ? `${manga.startDate.year}年〜` : "開始年不明"}
          {manga.averageScore ? ` ・ ★${(manga.averageScore / 20).toFixed(1)}` : ""}
        </p>
        {match !== undefined && <p className="card-match">マッチ度 {match}%</p>}
        <ul className="chips chips-small">
          {(reasons ?? manga.genres.slice(0, 3).map(genreLabel)).map((g) => (
            <li key={g} className="chip">
              {g}
            </li>
          ))}
        </ul>
      </div>
    </Link>
  );
}

export function MangaGrid({ items }: { items: MangaSummary[] }) {
  if (items.length === 0) return <p className="empty">該当する漫画が見つかりませんでした。条件を変えてみてください。</p>;
  return (
    <div className="grid">
      {items.map((m) => (
        <MangaCard key={m.id} manga={m} />
      ))}
    </div>
  );
}
