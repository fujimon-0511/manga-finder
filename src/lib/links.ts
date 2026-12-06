// 「試し読み・購入」用のリンクを作る処理です。
// 漫画の中身をこのサイトに載せることは著作権上できないため、
// 公式サイトや電子書店の試し読みページへ案内します。

import type { ExternalLink } from "./anilist";

export type ReadLink = { label: string; url: string; note: string };

/** AniList に登録されている公式リンク（SNS は除く） */
export function officialLinks(links: ExternalLink[]): ReadLink[] {
  const seen = new Set<string>();
  const out: ReadLink[] = [];
  for (const l of links) {
    if (l.type === "SOCIAL") continue;
    const lang = l.language ? `（${languageLabel(l.language)}）` : "";
    // 同じURL・同じサイト名（同じ言語）の重複は1つにまとめる
    const key = `${l.site}${lang}`;
    if (seen.has(l.url) || seen.has(key)) continue;
    seen.add(l.url);
    seen.add(key);
    out.push({
      label: `${l.site}${lang}`,
      url: l.url,
      note: l.type === "STREAMING" ? "公式の配信サイトで読めます" : "公式・関連サイト",
    });
  }
  // 日本語のサイトを先頭に
  return out.sort((a, b) => Number(b.label.includes("日本語")) - Number(a.label.includes("日本語")));
}

function languageLabel(lang: string): string {
  const map: Record<string, string> = {
    Japanese: "日本語",
    English: "英語",
    Korean: "韓国語",
    Chinese: "中国語",
    French: "フランス語",
    Spanish: "スペイン語",
    German: "ドイツ語",
  };
  return map[lang] ?? lang;
}

/** 電子書店の検索ページ（各書店の作品ページから無料で試し読みできます） */
export function storeSearchLinks(title: string): ReadLink[] {
  const q = encodeURIComponent(title);
  return [
    { label: "Amazon Kindle", url: `https://www.amazon.co.jp/s?k=${q}&i=digital-text`, note: "「サンプルを読む」で試し読み" },
    { label: "BOOK☆WALKER", url: `https://bookwalker.jp/search/?word=${q}`, note: "「試し読み」ボタンあり" },
    { label: "ebookjapan", url: `https://ebookjapan.yahoo.co.jp/search/?keyword=${q}`, note: "無料試し読みあり" },
    { label: "コミックシーモア", url: `https://www.cmoa.jp/search/result/?header_word=${q}`, note: "無料試し読みあり" },
    { label: "楽天Kobo", url: `https://books.rakuten.co.jp/search?sitem=${q}&g=101`, note: "電子書籍の試し読み" },
  ];
}

/** 英語のあらすじを Google 翻訳で日本語にして読むためのリンク */
export function translateLink(text: string): string {
  return `https://translate.google.com/?sl=en&tl=ja&op=translate&text=${encodeURIComponent(text.slice(0, 1500))}`;
}
