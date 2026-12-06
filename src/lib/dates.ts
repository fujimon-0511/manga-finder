// 日付まわりの小さな関数です。
// AniList では日付を「YYYYMMDD」の数字（例：2020年4月1日 → 20200401）で扱います。

export type FuzzyDate = {
  year: number | null;
  month: number | null;
  day: number | null;
};

/** 年月日の入力（文字列でもOK）を数字に。空や不正な値は null */
export function toInt(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * 「〜から」の日付を AniList 用の数字に変換します。
 * 月や日が空なら、その年（月）の最初の日として扱います。
 * AniList の検索条件は「より大きい（greater）」なので 1 を引いて「その日を含む」ようにします。
 */
export function fromBound(year: number | null, month?: number | null, day?: number | null): number | null {
  if (!year) return null;
  return year * 10000 + (month ?? 1) * 100 + (day ?? 1) - 1;
}

/**
 * 「〜まで」の日付を AniList 用の数字に変換します。
 * 月や日が空なら、その年（月）の最後として扱います。
 * 検索条件は「より小さい（lesser）」なので 1 を足して「その日を含む」ようにします。
 */
export function toBound(year: number | null, month?: number | null, day?: number | null): number | null {
  if (!year) return null;
  return year * 10000 + (month ?? 12) * 100 + (day ?? 31) + 1;
}

/** 表示用：2020年4月1日 / 2020年4月 / 2020年 / 不明 */
export function formatFuzzyDate(d: FuzzyDate | null | undefined): string {
  if (!d || !d.year) return "不明";
  let s = `${d.year}年`;
  if (d.month) s += `${d.month}月`;
  if (d.month && d.day) s += `${d.day}日`;
  return s;
}

/** 年代プリセット（1970年代〜） */
export function decadeOptions(now = new Date()): { value: string; label: string; from: number; to: number }[] {
  const out = [];
  const current = Math.floor(now.getFullYear() / 10) * 10;
  for (let y = 1960; y <= current; y += 10) {
    out.push({ value: String(y), label: `${y}年代`, from: y, to: y + 9 });
  }
  return out.reverse();
}
