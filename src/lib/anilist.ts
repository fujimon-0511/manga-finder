// AniList（無料の漫画・アニメデータベース）から情報を取得する処理です。
// API の説明: https://docs.anilist.co/
// この関数たちはサーバー側（Next.js のサーバー）で動きます。

const ENDPOINT = "https://graphql.anilist.co";

/** このサービスは日本の漫画だけを扱います（韓国・中国などの作品は除外） */
export const COUNTRY = "JP";

export type MediaTag = { name: string; rank: number; isMediaSpoiler: boolean };
export type ExternalLink = { site: string; url: string; type: string | null; language: string | null };

export type MangaSummary = {
  id: number;
  title: { native: string | null; romaji: string | null; english: string | null };
  coverImage: { large: string | null; color: string | null };
  status: string | null;
  startDate: { year: number | null; month: number | null; day: number | null };
  endDate: { year: number | null; month: number | null; day: number | null };
  genres: string[];
  averageScore: number | null;
  popularity: number | null;
  chapters: number | null;
  volumes: number | null;
  countryOfOrigin: string | null;
};

export type MangaDetail = MangaSummary & {
  description: string | null;
  tags: MediaTag[];
  externalLinks: ExternalLink[];
  siteUrl: string;
  staff: { edges: { role: string; node: { name: { native: string | null; full: string | null } } }[] };
  recommendations: { nodes: { mediaRecommendation: MangaSummary | null }[] };
};

export type PageInfo = { total: number; currentPage: number; lastPage: number; hasNextPage: boolean };

const SUMMARY_FIELDS = `
  id
  title { native romaji english }
  coverImage { large color }
  status
  startDate { year month day }
  endDate { year month day }
  genres
  averageScore
  popularity
  chapters
  volumes
  countryOfOrigin
`;

export class AniListError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

/** AniList に GraphQL で問い合わせる共通関数（結果は1時間キャッシュ） */
async function query<T>(gql: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: gql, variables }),
    next: { revalidate: 3600 },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.errors) {
    const msg = json?.errors?.[0]?.message ?? `HTTP ${res.status}`;
    throw new AniListError(
      res.status === 429
        ? "アクセスが集中しています。少し時間をおいてからもう一度お試しください。"
        : `漫画データの取得に失敗しました（${msg}）`,
      res.status,
    );
  }
  return json.data as T;
}

/** 検索条件。null や undefined の項目は「指定なし」として無視されます。 */
export type SearchVariables = {
  search?: string | null;
  genre_in?: string[] | null;
  tag_in?: string[] | null;
  status?: string | null;
  startDate_greater?: number | null;
  startDate_lesser?: number | null;
  endDate_greater?: number | null;
  endDate_lesser?: number | null;
  popularity_greater?: number | null;
  sort?: string[] | null;
  page?: number;
  perPage?: number;
};

const SEARCH_QUERY = `
query (
  $search: String, $genre_in: [String], $tag_in: [String], $status: MediaStatus,
  $startDate_greater: FuzzyDateInt, $startDate_lesser: FuzzyDateInt,
  $endDate_greater: FuzzyDateInt, $endDate_lesser: FuzzyDateInt,
  $popularity_greater: Int,
  $sort: [MediaSort], $page: Int, $perPage: Int
) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { total currentPage lastPage hasNextPage }
    media(
      type: MANGA, isAdult: false, format_in: [MANGA, ONE_SHOT],
      search: $search, genre_in: $genre_in, tag_in: $tag_in, status: $status,
      startDate_greater: $startDate_greater, startDate_lesser: $startDate_lesser,
      endDate_greater: $endDate_greater, endDate_lesser: $endDate_lesser,
      countryOfOrigin: ${COUNTRY}, popularity_greater: $popularity_greater,
      sort: $sort
    ) {
      ${SUMMARY_FIELDS}
      tags { name rank isMediaSpoiler }
    }
  }
}`;

export type SearchResult = { pageInfo: PageInfo; media: (MangaSummary & { tags: MediaTag[] })[] };

/** 漫画を条件で検索します */
export async function searchManga(vars: SearchVariables): Promise<SearchResult> {
  // 空の条件は送らない（AniList は null を「指定なし」として扱います）
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(vars)) {
    if (v === null || v === undefined || v === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    cleaned[k] = v;
  }
  cleaned.page ??= 1;
  cleaned.perPage ??= 24;
  const data = await query<{ Page: SearchResult }>(SEARCH_QUERY, cleaned);
  return data.Page;
}

const DETAIL_QUERY = `
query ($id: Int) {
  Media(id: $id, type: MANGA) {
    ${SUMMARY_FIELDS}
    description(asHtml: false)
    siteUrl
    tags { name rank isMediaSpoiler }
    externalLinks { site url type language }
    staff(perPage: 4, sort: RELEVANCE) {
      edges { role node { name { native full } } }
    }
    recommendations(perPage: 12, sort: RATING_DESC) {
      nodes { mediaRecommendation { ${SUMMARY_FIELDS} } }
    }
  }
}`;

/** 1作品の詳しい情報を取得します。見つからなければ null */
export async function getManga(id: number): Promise<MangaDetail | null> {
  try {
    const data = await query<{ Media: MangaDetail | null }>(DETAIL_QUERY, { id });
    const m = data.Media;
    // 日本以外の作品は「見つからない」扱い。おすすめも日本の作品だけに絞る
    if (!m || m.countryOfOrigin !== COUNTRY) return null;
    m.recommendations.nodes = m.recommendations.nodes.filter((n) => n.mediaRecommendation?.countryOfOrigin === COUNTRY);
    return m;
  } catch (e) {
    if (e instanceof AniListError && e.status === 404) return null;
    throw e;
  }
}

/** 一覧表示用のタイトル（日本語タイトルを優先） */
export function displayTitle(m: Pick<MangaSummary, "title">): string {
  return m.title.native ?? m.title.romaji ?? m.title.english ?? "（タイトル不明）";
}

/** サブタイトル（ローマ字や英語タイトル）。メインと同じなら null */
export function subTitle(m: Pick<MangaSummary, "title">): string | null {
  const main = displayTitle(m);
  const sub = m.title.english ?? m.title.romaji;
  return sub && sub !== main ? sub : null;
}

/** AniList のあらすじには <br> や <i> などのタグが混ざるので取り除きます */
export function cleanDescription(text: string | null): string {
  if (!text) return "";
  return text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
