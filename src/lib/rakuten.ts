// 楽天ブックス書籍検索API から、日本語のあらすじ・発売日・書影を取得する処理です。
// 使うには楽天ウェブサービス（https://webservice.rakuten.co.jp/）でアプリを登録し、
// 次の環境変数を設定してください（.env.local または Vercel の Environment Variables）。
//   RAKUTEN_APP_ID      … アプリID（applicationId）
//   RAKUTEN_ACCESS_KEY  … アクセスキー（pk_ で始まる値）
//   RAKUTEN_REFERER     … 登録した「許可するサイト」のURL（例: https://xxxx.vercel.app/）※任意
// 設定されていない場合は、楽天の情報なしでサイトは普通に動きます。

const ENDPOINT =
  process.env.RAKUTEN_BOOKS_ENDPOINT ??
  "https://openapi.rakuten.co.jp/services/api/BooksBook/Search/20170404";

/** 楽天ブックスの「漫画（コミック）」ジャンルID */
export const COMIC_GENRE_ID = "001001";

export type RakutenBook = {
  title: string;
  author: string;
  publisherName: string;
  salesDate: string;
  itemCaption: string;
  itemUrl: string;
  largeImageUrl: string;
  isbn: string;
  itemPrice: number | null;
  reviewAverage: number | null;
};

export function isRakutenConfigured(): boolean {
  return Boolean(process.env.RAKUTEN_APP_ID && process.env.RAKUTEN_ACCESS_KEY);
}

/** API の結果（新旧どちらの形式でも）を RakutenBook の配列にそろえます */
export function normalizeRakutenItems(json: unknown): RakutenBook[] {
  const items = (json as { Items?: unknown[] } | null)?.Items;
  if (!Array.isArray(items)) return [];
  return items
    .map((raw) => {
      // formatVersion=1 は { Item: {...} }、formatVersion=2 は {...} の形
      const it = ((raw as { Item?: unknown }).Item ?? raw) as Record<string, unknown>;
      const str = (k: string) => (typeof it[k] === "string" ? (it[k] as string) : "");
      const num = (k: string) => {
        const n = Number(it[k]);
        return Number.isFinite(n) && n > 0 ? n : null;
      };
      return {
        title: str("title"),
        author: str("author"),
        publisherName: str("publisherName"),
        salesDate: str("salesDate"),
        itemCaption: str("itemCaption"),
        itemUrl: str("itemUrl"),
        largeImageUrl: str("largeImageUrl"),
        isbn: str("isbn"),
        itemPrice: num("itemPrice"),
        reviewAverage: num("reviewAverage"),
      };
    })
    .filter((b) => b.title);
}

/**
 * タイトルで漫画の単行本を検索します。
 * 未設定・エラーのときは空の配列を返します（サイト全体は止めない）。
 */
export async function searchRakutenComics(title: string, hits = 5): Promise<RakutenBook[]> {
  if (!isRakutenConfigured() || !title.trim()) return [];
  const params = new URLSearchParams({
    applicationId: process.env.RAKUTEN_APP_ID!,
    accessKey: process.env.RAKUTEN_ACCESS_KEY!,
    format: "json",
    formatVersion: "2",
    title: title.slice(0, 60),
    booksGenreId: COMIC_GENRE_ID,
    sort: "standard",
    hits: String(hits),
    outOfStockFlag: "1",
  });
  const headers: Record<string, string> = { accessKey: process.env.RAKUTEN_ACCESS_KEY! };
  if (process.env.RAKUTEN_REFERER) {
    headers.Referer = process.env.RAKUTEN_REFERER;
    headers.Origin = new URL(process.env.RAKUTEN_REFERER).origin;
  }
  try {
    const res = await fetch(`${ENDPOINT}?${params}`, { headers, next: { revalidate: 86400 } });
    if (!res.ok) {
      console.warn(`[rakuten] HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      return [];
    }
    return normalizeRakutenItems(await res.json());
  } catch (e) {
    console.warn("[rakuten] request failed", e);
    return [];
  }
}

/** 楽天の発売日（例: "2020年04月03日頃"）を短く整えます */
export function formatSalesDate(s: string): string {
  return s.replace(/頃$/, "").replace(/年0?/, "年").replace(/月0?/, "月");
}
