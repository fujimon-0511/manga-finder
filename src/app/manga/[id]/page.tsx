// 作品の詳細ページ：AniList の情報 ＋ 楽天ブックス・ウィキペディアの日本語情報 ＋ 試し読みリンク ＋ 似ている作品

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MangaCard } from "@/components/MangaCard";
import { cleanDescription, displayTitle, getManga, subTitle } from "@/lib/anilist";
import { formatFuzzyDate } from "@/lib/dates";
import { TAG_LABELS, genreLabel, statusLabel, tagLabel } from "@/lib/labels";
import { officialLinks, storeSearchLinks, translateLink } from "@/lib/links";
import { formatSalesDate, getRakutenSeries, isRakutenConfigured } from "@/lib/rakuten";
import { getWikiSynopsis } from "@/lib/wikipedia";

export const revalidate = 3600;

type Props = { params: Promise<{ id: string }> };

async function load(idText: string) {
  const id = Number.parseInt(idText, 10);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const manga = await getManga(id);
  if (!manga) notFound();
  return manga;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const m = await load((await params).id);
    return { title: displayTitle(m) };
  } catch {
    return { title: "作品詳細" };
  }
}

export default async function MangaPage({ params }: Props) {
  const manga = await load((await params).id);
  const title = displayTitle(manga);
  // 楽天ブックスで同じ作品の単行本を探し、日本語のあらすじ（できるだけ第1巻）を取得
  const series = await getRakutenSeries(title);
  const rakuten = series.books;
  const jpCaption = series.caption;
  const authors = manga.staff.edges.filter((e) => /story|art/i.test(e.role));
  // 楽天にあらすじがなければ、日本語版ウィキペディアから書き出しを取得
  const wiki = jpCaption ? null : await getWikiSynopsis(title, authors.flatMap((a) => a.node.name.native ?? []));
  const description = cleanDescription(manga.description);
  // 日本語訳を用意しているタグだけを表示（ネタバレタグは除外）
  const tags = manga.tags.filter((t) => !t.isMediaSpoiler && t.rank >= 60 && t.name in TAG_LABELS).slice(0, 8);
  const recs = manga.recommendations.nodes.flatMap((n) => (n.mediaRecommendation ? [n.mediaRecommendation] : []));
  const official = officialLinks(manga.externalLinks);

  return (
    <article className="detail">
      <div className="detail-top">
        <div className="detail-cover" style={{ backgroundColor: manga.coverImage.color ?? undefined }}>
          {manga.coverImage.large && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={manga.coverImage.large} alt={`${title} の表紙`} />
          )}
        </div>
        <div className="detail-info">
          <h1 className="detail-title">{title}</h1>
          {subTitle(manga) && <p className="detail-sub">{subTitle(manga)}</p>}
          {authors.length > 0 && (
            <p className="detail-authors">
              {authors.map((a) => `${a.node.name.native ?? a.node.name.full}（${roleLabel(a.role)}）`).join(" ／ ")}
            </p>
          )}
          <dl className="facts">
            <div><dt>連載状況</dt><dd><span className={`badge badge-inline badge-${(manga.status ?? "unknown").toLowerCase()}`}>{statusLabel(manga.status)}</span></dd></div>
            <div><dt>連載開始</dt><dd>{formatFuzzyDate(manga.startDate)}</dd></div>
            <div><dt>連載終了</dt><dd>{manga.status === "RELEASING" ? "連載中" : formatFuzzyDate(manga.endDate)}</dd></div>
            <div><dt>巻数</dt><dd>{manga.volumes ? `${manga.volumes}巻` : "—"}</dd></div>
            <div><dt>話数</dt><dd>{manga.chapters ? `${manga.chapters}話` : "—"}</dd></div>
            <div><dt>評価</dt><dd>{manga.averageScore ? `★${(manga.averageScore / 20).toFixed(1)}（${manga.averageScore}点）` : "—"}</dd></div>
          </dl>
          <ul className="chips">
            {manga.genres.map((g) => (
              <li key={g}>
                <Link className="chip chip-link" href={`/search?genres=${encodeURIComponent(g)}`}>{genreLabel(g)}</Link>
              </li>
            ))}
            {tags.map((t) => (
              <li key={t.name} className="chip chip-muted">#{tagLabel(t.name)}</li>
            ))}
          </ul>
        </div>
      </div>

      <section className="panel">
        <h2>あらすじ</h2>
        {jpCaption ? (
          <>
            <p className="description">{jpCaption}</p>
            <p className="help">出典：楽天ブックス（{series.captionFrom}）</p>
          </>
        ) : wiki ? (
          <>
            {wiki.kind === "about" && <p className="help">※あらすじの代わりに、作品の紹介文を表示しています。</p>}
            <p className="description">{wiki.text}</p>
            <p className="help">
              出典：ウィキペディア日本語版「
              <a href={wiki.url} target="_blank" rel="noopener noreferrer">{wiki.pageTitle} ↗</a>
              」より抜粋（
              <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ja" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>
              ）。続きにはネタバレが含まれることがあります。
            </p>
          </>
        ) : description ? (
          <>
            <p className="description" lang="en">{description}</p>
            <p className="help">
              ※日本語のあらすじが見つからなかったため、英語のあらすじを表示しています。{" "}
              <a href={translateLink(description)} target="_blank" rel="noopener noreferrer">Google翻訳で日本語にして読む ↗</a>
            </p>
          </>
        ) : (
          <p className="help">あらすじは登録されていません。</p>
        )}
      </section>

      {rakuten.length > 0 && (
        <section className="panel">
          <h2>単行本（楽天ブックス・1巻から）</h2>
          <ul className="books">
            {rakuten.map((b) => (
              <li key={b.isbn || b.itemUrl}>
                <a href={b.itemUrl} target="_blank" rel="noopener noreferrer" className="book">
                  {b.largeImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.largeImageUrl} alt="" loading="lazy" />
                  )}
                  <span className="book-title">{b.title}</span>
                  <span className="help">
                    {b.author} ／ {b.publisherName}
                    <br />
                    発売日：{formatSalesDate(b.salesDate)}
                    {b.itemPrice ? ` ／ ${b.itemPrice.toLocaleString()}円` : ""}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel">
        <h2>試し読み・購入</h2>
        <p className="help">各サイトの作品ページで、無料の試し読みができます（作品により試し読みがない場合もあります）。</p>
        {official.length > 0 && (
          <>
            <h3>公式サイト・公式配信</h3>
            <ul className="link-list">
              {official.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a>
                  <span className="help"> … {l.note}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <h3>電子書店で「{title}」を探す</h3>
        <ul className="store-links">
          {storeSearchLinks(title).map((l) => (
            <li key={l.label}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="btn">
                {l.label} ↗
              </a>
              <span className="help">{l.note}</span>
            </li>
          ))}
        </ul>
        {!isRakutenConfigured() && (
          <p className="help">※楽天ブックスAPIの設定をすると、日本語のあらすじや単行本の情報も表示されます。</p>
        )}
      </section>

      {recs.length > 0 && (
        <section>
          <h2 className="section-title">この作品が好きな人へのおすすめ</h2>
          <div className="grid">
            {recs.map((m) => (
              <MangaCard key={m.id} manga={m} />
            ))}
          </div>
        </section>
      )}

      <p className="help">
        <a href={manga.siteUrl} target="_blank" rel="noopener noreferrer">AniList の作品ページ ↗</a>
      </p>
    </article>
  );
}

function roleLabel(role: string): string {
  if (/story\s*&\s*art/i.test(role)) return "原作・作画";
  if (/story/i.test(role)) return "原作";
  if (/art/i.test(role)) return "作画";
  return role;
}
