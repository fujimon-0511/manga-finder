// 日本語版ウィキペディアから、作品のあらすじ（書き出し部分）を取得する処理です。
// 楽天ブックスのあらすじが取れないときの代わりに使います。登録やキーは不要です。
// 文章は CC BY-SA 4.0 で公開されているため、表示するときは必ず出典（記事へのリンク）を付けてください。

import { normalizeTitle } from "./rakuten";

const ENDPOINT = "https://ja.wikipedia.org/w/api.php";
/** ウィキペディアの利用ルールに従い、連絡先としてサイトのURLを名乗る（名乗らないと回数制限が厳しい） */
const USER_AGENT = "MangaFinder/1.0 (+https://manga-finder-three.vercel.app)";
/** 長く載せるとネタバレになりやすいので、書き出しだけを使う */
const MAX_LENGTH = 200;

export type WikiPage = { title: string; extract: string; isDisambiguation: boolean };
export type WikiSynopsis = {
  text: string;
  /** story = あらすじの章から / about = 概要・冒頭の作品紹介から */
  kind: "story" | "about";
  pageTitle: string;
  url: string;
};

/** 記事名の末尾の「 (漫画)」などを取り除きます */
const baseTitle = (s: string) => s.replace(/\s*[（(][^（()）]*[)）]\s*$/, "");
const noSpace = (s: string) => s.normalize("NFKC").replace(/\s/g, "");

/** 記事が本当にその漫画のものかを、作品名と作者名で確かめます（同名の別作品を防ぐため） */
export function isMatchingPage(page: WikiPage, title: string, authors: string[]): boolean {
  if (page.isDisambiguation || !page.extract.includes("漫画")) return false;
  const target = normalizeTitle(title);
  if (!target) return false;
  const intro = page.extract.split(/^==/m)[0];
  const titleOk = normalizeTitle(baseTitle(page.title)) === target || noSpace(intro).startsWith(`『${noSpace(title)}』`);
  if (!titleOk) return false;
  const text = noSpace(page.extract);
  return authors.length === 0 || authors.some((a) => text.includes(noSpace(a)));
}

/** 「第一部」などの見出しだけの行や、「※」の注意書き、章立ての説明の行を取り除きます */
function storyLines(body: string): string {
  return body
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /[。！？]/.test(l) && !/^[※【（(]/.test(l) && !/見出し|サブタイトル/.test(l))
    .join("\n");
}

/** 文の切れ目（。など）で区切りながら、最大文字数までを取り出します */
export function leadingText(body: string, max = MAX_LENGTH): string {
  const sentences = storyLines(body).match(/[^。！？\n]*(?:[。！？]+[」』）]*|\n|$)/g) ?? [];
  let out = "";
  for (const s of sentences) {
    if (out && (out + s).trim().length > max) break;
    out += s;
  }
  out = out.trim();
  return out.length > max ? `${out.slice(0, max)}…` : out;
}

/** 記事の本文から、あらすじ → 概要 → 冒頭文 の順に探して書き出しを返します */
export function pickSynopsis(extract: string): { text: string; kind: WikiSynopsis["kind"] } | null {
  // 「== 見出し ==」の行で章に分ける。[冒頭文, "==", 見出し, 本文, "==", 見出し, 本文, ...]
  const parts = extract.split(/^(={2,6})\s*(.+?)\s*\1\s*$/m);
  const sections: { level: number; heading: string; body: string }[] = [];
  for (let i = 1; i < parts.length; i += 3) {
    sections.push({ level: parts[i].length, heading: parts[i + 1], body: parts[i + 2] ?? "" });
  }
  const find = (pattern: RegExp): string => {
    const at = sections.findIndex((s) => pattern.test(s.heading));
    if (at < 0) return "";
    // 章の本文が空なら、その中の最初の小見出しの本文を使う
    for (let i = at; i < sections.length && (i === at || sections[i].level > sections[at].level); i++) {
      const text = leadingText(sections[i].body);
      if (text.length >= 30) return text;
    }
    return "";
  };
  const story = find(/^(あらすじ|ストーリー|物語|粗筋|内容)/);
  if (story) return { text: story, kind: "story" };
  const about = find(/^(概要|作品概要|作品内容)/) || leadingText(parts[0]);
  return about.length >= 20 ? { text: about, kind: "about" } : null;
}

async function callApi(params: Record<string, string>): Promise<unknown> {
  const query = new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params });
  const res = await fetch(`${ENDPOINT}?${query}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(5000),
    next: { revalidate: 86400 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchPage(title: string): Promise<WikiPage | null> {
  const json = (await callApi({
    titles: title,
    prop: "extracts|pageprops",
    explaintext: "1",
    exsectionformat: "wiki",
    ppprop: "disambiguation",
    redirects: "1",
  })) as { query?: { pages?: { title: string; extract?: string; pageprops?: { disambiguation?: string } }[] } };
  const p = json.query?.pages?.[0];
  if (!p?.extract) return null;
  return { title: p.title, extract: p.extract, isDisambiguation: p.pageprops?.disambiguation !== undefined };
}

async function searchTitles(keyword: string): Promise<string[]> {
  const json = (await callApi({ list: "search", srsearch: keyword, srlimit: "3" })) as {
    query?: { search?: { title: string }[] };
  };
  return json.query?.search?.map((s) => s.title) ?? [];
}

/**
 * 作品名と作者名から、日本語のあらすじを探します。
 * 見つからない・通信に失敗したときは null を返します（ページ全体は止めない）。
 */
export async function getWikiSynopsis(title: string, authors: string[]): Promise<WikiSynopsis | null> {
  const tried = new Set<string>();
  const tryPage = async (name: string): Promise<WikiSynopsis | null> => {
    if (tried.has(name)) return null;
    tried.add(name);
    const page = await fetchPage(name);
    if (!page || !isMatchingPage(page, title, authors)) return null;
    const picked = pickSynopsis(page.extract);
    if (!picked) return null;
    const url = `https://ja.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`;
    return { ...picked, pageTitle: page.title, url };
  };
  try {
    const direct = (await tryPage(title)) ?? (await tryPage(`${title} (漫画)`));
    if (direct) return direct;
    // 記事名の表記が違うとき（記号・副題など）は、検索で候補を探す
    for (const name of await searchTitles([title, authors[0] ?? "漫画"].join(" "))) {
      const found = await tryPage(name);
      if (found) return found;
    }
  } catch (e) {
    console.warn("[wikipedia] request failed", e);
  }
  return null;
}
