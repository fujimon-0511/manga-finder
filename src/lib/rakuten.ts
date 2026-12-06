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

/** タイトルを比べやすい形にそろえます（全角→半角、空白・記号を除去、小文字化） */
export function normalizeTitle(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s・･:：!！?？、。,.\-‐―~〜'"“”「」『』【】]/g, "");
}

/** 書名の最後の数字を巻数とみなします（例: 「葬送のフリーレン（1）」→ 1）。なければ null */
export function volumeNumber(bookTitle: string): number | null {
  const m = bookTitle.normalize("NFKC").match(/(\d+)\D{0,3}$/);
  return m ? Number(m[1]) : null;
}

export type SeriesInfo = {
  /** 同じシリーズの単行本（巻数の小さい順） */
  books: RakutenBook[];
  /** 日本語のあらすじ（できるだけ第1巻のもの） */
  caption: string | null;
  /** あらすじを取った本の書名 */
  captionFrom: string | null;
};

/**
 * 検索結果から「その作品の単行本」だけを選び、あらすじを決めます。
 * 楽天のタイトル検索は部分一致なので、関連本（画集・小説版など）が混ざることがあり、
 * 書名が作品タイトルで始まり、巻数がついているものを優先します。
 */
export function pickSeries(books: RakutenBook[], title: string): SeriesInfo {
  const target = normalizeTitle(title);
  const same = books.filter((b) => normalizeTitle(b.title).startsWith(target));
  const numbered = same.filter((b) => volumeNumber(b.title) !== null);
  const series = (numbered.length ? numbered : same).sort(
    (a, b) => (volumeNumber(a.title) ?? 9999) - (volumeNumber(b.title) ?? 9999) || a.salesDate.localeCompare(b.salesDate),
  );
  const withCaption = series.find((b) => b.itemCaption.trim().length >= 20);
  return {
    books: series.slice(0, 6),
    caption: withCaption?.itemCaption.trim() ?? null,
    captionFrom: withCaption?.title ?? null,
  };
}

/**
 * タイトルで漫画の単行本を検索し、その作品のシリーズ情報を返します。
 * 未設定・エラーのときは空の結果を返します（サイト全体は止めない）。
 */
export async function getRakutenSeries(title: string): Promise<SeriesInfo> {
  return pickSeries(await searchRakutenComics(title, 30), title);
}

/**
 * タイトルで漫画の単行本を検索します（発売日の古い順 ＝ 第1巻から）。
 * 楽天APIは1秒に1回までの制限があるため、結果は1日キャッシュします。
 */
export async function searchRakutenComics(title: string, hits = 30): Promise<RakutenBook[]> {
  if (!isRakutenConfigured() || !title.trim()) return [];
  try {
    const res = await fetch(buildRequest(title, hits).url, { ...buildRequest(title, hits).init, next: { revalidate: 86400 } });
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

/** 楽天APIへのリクエスト（URLとヘッダー）を組み立てます */
function buildRequest(title: string, hits: number): { url: string; init: RequestInit } {
  // コピー時に紛れ込みやすい前後の空白・改行は取り除く
  const appId = (process.env.RAKUTEN_APP_ID ?? "").trim();
  const accessKey = (process.env.RAKUTEN_ACCESS_KEY ?? "").trim();
  const referer = (process.env.RAKUTEN_REFERER ?? "").trim();
  const params = new URLSearchParams({
    applicationId: appId,
    format: "json",
    formatVersion: "2",
    title: title.slice(0, 60),
    booksGenreId: COMIC_GENRE_ID,
    sort: "+releaseDate",
    hits: String(hits),
    outOfStockFlag: "1",
  });
  params.set("accessKey", accessKey);
  const headers: Record<string, string> = { accessKey };
  if (referer) {
    headers.Referer = referer;
    headers.Origin = new URL(referer).origin;
  }
  return { url: `${ENDPOINT}?${params}`, init: { headers } };
}

/**
 * 動作確認用：楽天APIに1回だけ問い合わせて、結果の状態を返します。
 * キーなどの秘密の値は返しません（楽天からのエラーメッセージだけ返します）。
 */
type Diagnosis = { status: number | null; items: number; error: string | null };

export async function rakutenDiagnose(): Promise<Diagnosis> {
  if (!isRakutenConfigured()) return { status: null, items: 0, error: "not configured" };
  try {
    const { url, init } = buildRequest("ONE PIECE", 3);
    const res = await fetch(url, { ...init, cache: "no-store" });
    const json = await res.json().catch(() => null);
    const err = json?.errors?.errorMessage ?? json?.error_description ?? json?.message ?? null;
    return { status: res.status, items: normalizeRakutenItems(json).length, error: res.ok ? null : String(err) };
  } catch (e) {
    return { status: null, items: 0, error: e instanceof Error ? e.message : "request failed" };
  }
}

/** 楽天の発売日（例: "2020年04月03日頃"）を短く整えます */
export function formatSalesDate(s: string): string {
  return s.replace(/頃$/, "").replace(/年0?/, "年").replace(/月0?/, "月");
}
