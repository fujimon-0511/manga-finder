// 通信を使わない「計算だけの関数」のテストです。`npm test` で実行できます。
import { describe, expect, it } from "vitest";
import { cleanDescription, displayTitle } from "../anilist";
import { formatFuzzyDate, fromBound, toBound } from "../dates";
import { officialLinks, storeSearchLinks } from "../links";
import { QUESTIONS, buildProfile, candidateQueries, isComplete, rankCandidates } from "../quiz";
import { formatSalesDate, normalizeRakutenItems, pickSeries, volumeNumber, type RakutenBook } from "../rakuten";
import { parseSearchParams, toQueryString, toSearchVariables } from "../search-params";
import { isMatchingPage, leadingText, pickSynopsis } from "../wikipedia";

describe("dates", () => {
  it("年だけの指定は、その年の1月1日〜12月31日を含む範囲になる", () => {
    expect(fromBound(2020)).toBe(20200100);
    expect(toBound(2020)).toBe(20201232);
  });
  it("年月日すべての指定", () => {
    expect(fromBound(2020, 4, 1)).toBe(20200400);
    expect(toBound(2020, 4, 1)).toBe(20200402);
  });
  it("年がなければ指定なし", () => {
    expect(fromBound(null, 4)).toBeNull();
  });
  it("日付の表示", () => {
    expect(formatFuzzyDate({ year: 1997, month: 7, day: 22 })).toBe("1997年7月22日");
    expect(formatFuzzyDate({ year: 1997, month: null, day: null })).toBe("1997年");
    expect(formatFuzzyDate(null)).toBe("不明");
  });
});

describe("search-params", () => {
  it("URL の条件を検索条件に変換する", () => {
    const f = parseSearchParams({ q: "ワンピース", genres: "Action,Comedy,Hentai", status: "RELEASING", fromY: "1990", toY: "1999" });
    expect(f.genres).toEqual(["Action", "Comedy"]); // 成人向け・不明なジャンルは除外
    const v = toSearchVariables(f);
    expect(v.search).toBe("ワンピース");
    expect(v.status).toBe("RELEASING");
    expect(v.startDate_greater).toBe(19900100);
    expect(v.startDate_lesser).toBe(19991232);
    expect(v.sort).toEqual(["SEARCH_MATCH"]);
  });
  it("終了日で探すときは endDate を使う", () => {
    const v = toSearchVariables(parseSearchParams({ dateField: "end", fromY: "2020", fromM: "3" }));
    expect(v.endDate_greater).toBe(20200300);
    expect(v.startDate_greater).toBeUndefined();
  });
  it("不正な値は無視する", () => {
    const f = parseSearchParams({ status: "DROP TABLE", sort: "x", page: "-5", fromY: "abc" });
    expect(f.status).toBe("");
    expect(f.sort).toBe("");
    expect(f.page).toBe(1);
    expect(f.fromY).toBe("");
  });
  it("URL に戻すと空の項目は省かれる", () => {
    expect(toQueryString({ q: "a", genres: ["Action"], status: "", page: 1, dateField: "start" })).toBe("q=a&genres=Action");
  });
});

describe("quiz", () => {
  const allAnswers = Object.fromEntries(QUESTIONS.map((q) => [q.id, [q.options[0].id]]));

  it("全問答えると完了になる", () => {
    expect(isComplete({})).toBe(false);
    expect(isComplete(allAnswers)).toBe(true);
  });

  it("回答からプロフィールと検索条件を作る", () => {
    const p = buildProfile({ ...allAnswers, mood: ["hot", "laugh"] });
    expect(p.genres.Action).toBeGreaterThan(0);
    expect(p.genres.Comedy).toBeGreaterThan(0);
    expect(p.status).toBe("FINISHED");
    const qs = candidateQueries(p);
    expect(qs.length).toBeGreaterThan(0);
    expect(qs[0].genre_in?.length).toBe(1);
    expect(qs[0].startDate_greater).toBe(20150000);
  });

  it("好みに合う作品が上位になる", () => {
    const p = buildProfile({ ...allAnswers, mood: ["love"], length: ["any"] });
    const base = {
      title: { native: null, romaji: null, english: null },
      coverImage: { large: null, color: null },
      status: "FINISHED",
      startDate: { year: 2018, month: 1, day: 1 },
      endDate: { year: 2020, month: 1, day: 1 },
      averageScore: 75,
      popularity: 10000,
      chapters: null,
      volumes: null,
      countryOfOrigin: "JP",
      tags: [],
    };
    const romance = { ...base, id: 1, genres: ["Romance"] };
    const horror = { ...base, id: 2, genres: ["Horror"] };
    const ranked = rankCandidates([[horror], [romance]], p);
    expect(ranked[0].id).toBe(1);
    expect(ranked[0].match).toBeGreaterThan(ranked[1].match);
    expect(ranked[0].reasons).toContain("恋愛");
  });
});

describe("anilist helpers", () => {
  it("日本語タイトルを優先する", () => {
    expect(displayTitle({ title: { native: "進撃の巨人", romaji: "Shingeki no Kyojin", english: null } })).toBe("進撃の巨人");
  });
  it("あらすじの HTML タグを取り除く", () => {
    expect(cleanDescription("Hello<br><br>\n<i>World</i>")).toBe("Hello\n\nWorld");
  });
});

describe("links", () => {
  it("SNS と重複を除いた公式リンク", () => {
    const links = officialLinks([
      { site: "Twitter", url: "https://x.com/a", type: "SOCIAL", language: null },
      { site: "MANGA Plus", url: "https://m/1", type: "STREAMING", language: "English" },
      { site: "MANGA Plus", url: "https://m/1", type: "STREAMING", language: "English" },
      { site: "少年ジャンプ+", url: "https://j/1", type: "STREAMING", language: "Japanese" },
    ]);
    expect(links.map((l) => l.url)).toEqual(["https://j/1", "https://m/1"]);
  });
  it("書店検索リンクはタイトルを URL エンコードする", () => {
    expect(storeSearchLinks("葬送のフリーレン")[0].url).toContain(encodeURIComponent("葬送のフリーレン"));
  });
});

describe("rakuten", () => {
  it("formatVersion 1 と 2 の両方を読める", () => {
    const v1 = normalizeRakutenItems({ Items: [{ Item: { title: "A", itemPrice: 500 } }] });
    const v2 = normalizeRakutenItems({ Items: [{ title: "B", itemPrice: "0" }] });
    expect(v1[0].title).toBe("A");
    expect(v1[0].itemPrice).toBe(500);
    expect(v2[0].title).toBe("B");
    expect(v2[0].itemPrice).toBeNull();
    expect(normalizeRakutenItems(null)).toEqual([]);
  });
  it("発売日の表示を整える", () => {
    expect(formatSalesDate("2020年04月03日頃")).toBe("2020年4月3日");
  });
});

describe("rakuten series", () => {
  const book = (title: string, itemCaption = "", salesDate = "2020年01月01日"): RakutenBook => ({
    title, itemCaption, salesDate, author: "", publisherName: "", itemUrl: "", largeImageUrl: "", isbn: title, itemPrice: null, reviewAverage: null,
  });

  it("書名の最後の数字を巻数として読む", () => {
    expect(volumeNumber("葬送のフリーレン（1）")).toBe(1);
    expect(volumeNumber("ONE PIECE 105")).toBe(105);
    expect(volumeNumber("ＳＬＡＭ　ＤＵＮＫ　１２")).toBe(12);
    expect(volumeNumber("葬送のフリーレン 公式ファンブック")).toBeNull();
  });

  it("同じ作品の単行本だけを巻数順に選び、第1巻のあらすじを使う", () => {
    const s = pickSeries(
      [
        book("葬送のフリーレン（2）", "2巻のあらすじです。魔法使いの旅はまだまだ続いていきます。"),
        book("小説 葬送のフリーレン", "小説版のあらすじです。これは選ばれてはいけない本の説明文。"),
        book("葬送のフリーレン（1）", "魔王を倒した勇者一行の、その後の物語。エルフの魔法使いフリーレンの旅。"),
        book("葬送のフリーレン 公式ファンブック", "ファンブックの説明文です。これも選ばれてはいけない本です。"),
      ],
      "葬送のフリーレン",
    );
    expect(s.books.map((b) => b.title)).toEqual(["葬送のフリーレン（1）", "葬送のフリーレン（2）"]);
    expect(s.caption).toContain("エルフの魔法使い");
    expect(s.captionFrom).toBe("葬送のフリーレン（1）");
  });

  it("全角・半角や空白の違いがあっても同じ作品とみなす", () => {
    const s = pickSeries([book("ＯＮＥ　ＰＩＥＣＥ　１", "海賊王を目指す少年ルフィの大冒険が今始まる！仲間を集めて旅へ。")], "ONE PIECE");
    expect(s.books).toHaveLength(1);
    expect(s.caption).toContain("ルフィ");
  });

  it("見つからないときは空", () => {
    expect(pickSeries([], "なにか")).toEqual({ books: [], caption: null, captionFrom: null });
  });
});

describe("wikipedia", () => {
  const page = (title: string, extract: string, isDisambiguation = false) => ({ title, extract, isDisambiguation });
  const story = "外科医のテンマは、銃撃された少年の命を救う。しかしその日から、彼の運命は大きく変わっていく。";

  it("作品名と作者名が合う記事だけを使う", () => {
    const text = "『MONSTER』は、浦沢 直樹による日本の漫画。";
    expect(isMatchingPage(page("MONSTER (漫画)", text), "MONSTER", ["浦沢直樹"])).toBe(true);
    expect(isMatchingPage(page("MONSTER (漫画)", text), "MONSTER", ["別の作者"])).toBe(false);
    expect(isMatchingPage(page("モンスター", text, true), "MONSTER", [])).toBe(false);
    expect(isMatchingPage(page("浦沢直樹", "浦沢直樹は日本の漫画家。"), "MONSTER", ["浦沢直樹"])).toBe(false);
  });
  it("あらすじの章を優先し、見出しだけの行や注意書きは除く", () => {
    const text = "冒頭の紹介文。\n\n== 概要 ==\n概要の文章。\n\n== あらすじ ==\n※この見出しはアニメ版のもの。\n\n=== 第1部 ===\n第一部「出会い」\n" + story + "\n\n== 登場人物 ==\nテンマ。";
    expect(pickSynopsis(text)).toEqual({ text: story, kind: "story" });
  });
  it("あらすじの章がなければ作品紹介を使い、短すぎれば null", () => {
    expect(pickSynopsis(story + "\n\n== 書誌情報 ==\n全18巻。")).toEqual({ text: story, kind: "about" });
    expect(pickSynopsis("短い。")).toBeNull();
  });
  it("文の切れ目で止め、上限を超えない", () => {
    expect(leadingText("一つ目の文。二つ目の文。三つ目の文。", 12)).toBe("一つ目の文。二つ目の文。");
  });
});
