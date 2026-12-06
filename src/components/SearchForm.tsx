"use client";
// 検索フォーム（ブラウザ側で動く部品）。
// 「検索する」を押すと、条件を URL に入れて検索ページへ移動します。

import { useRouter } from "next/navigation";
import { useState } from "react";
import { decadeOptions } from "@/lib/dates";
import { COUNTRY_LABELS, GENRE_LABELS, SORT_OPTIONS, STATUS_LABELS } from "@/lib/labels";
import { toQueryString, type SearchForm as Form } from "@/lib/search-params";

const EMPTY: Form = {
  q: "",
  genres: [],
  status: "",
  dateField: "start",
  fromY: "",
  fromM: "",
  fromD: "",
  toY: "",
  toM: "",
  toD: "",
  country: "",
  sort: "",
  page: 1,
};

export function SearchForm({ initial }: { initial?: Form }) {
  const router = useRouter();
  const [form, setForm] = useState<Form>(initial ?? EMPTY);
  const [open, setOpen] = useState(
    Boolean(initial && (initial.genres.length || initial.status || initial.fromY || initial.toY || initial.country)),
  );
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const toggleGenre = (g: string) =>
    set("genres", form.genres.includes(g) ? form.genres.filter((x) => x !== g) : [...form.genres, g]);

  const applyDecade = (v: string) => {
    const d = decadeOptions().find((o) => o.value === v);
    setForm((f) => ({
      ...f,
      fromY: d ? String(d.from) : "",
      toY: d ? String(d.to) : "",
      fromM: "",
      fromD: "",
      toM: "",
      toD: "",
    }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/search?${toQueryString({ ...form, page: 1 })}`);
  };

  return (
    <form className="search-form" onSubmit={submit}>
      <div className="search-row">
        <input
          type="search"
          className="input input-lg"
          placeholder="タイトルで探す（例：ワンピース、葬送のフリーレン）"
          value={form.q}
          onChange={(e) => set("q", e.target.value)}
          aria-label="キーワード"
        />
        <button type="submit" className="btn btn-primary">
          検索する
        </button>
      </div>

      <button type="button" className="link-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? "▲ 詳しい条件を閉じる" : "▼ ジャンル・年代・連載状況で絞り込む"}
      </button>

      {open && (
        <div className="filters">
          <fieldset>
            <legend>ジャンル（複数選ぶと「すべてを含む」作品に絞り込みます）</legend>
            <div className="chips">
              {Object.entries(GENRE_LABELS).map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={`chip chip-toggle ${form.genres.includes(value) ? "is-on" : ""}`}
                  aria-pressed={form.genres.includes(value)}
                  onClick={() => toggleGenre(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="filter-grid">
            <label>
              連載状況
              <select className="input" value={form.status} onChange={(e) => set("status", e.target.value)}>
                <option value="">すべて</option>
                {Object.entries(STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label>
              国
              <select className="input" value={form.country} onChange={(e) => set("country", e.target.value)}>
                <option value="">すべて</option>
                {Object.entries(COUNTRY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label>
              並び順
              <select className="input" value={form.sort} onChange={(e) => set("sort", e.target.value)}>
                <option value="">おまかせ</option>
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <fieldset>
            <legend>年代・日付</legend>
            <div className="radio-row">
              <label>
                <input type="radio" checked={form.dateField === "start"} onChange={() => set("dateField", "start")} />
                連載開始日で探す
              </label>
              <label>
                <input type="radio" checked={form.dateField === "end"} onChange={() => set("dateField", "end")} />
                連載終了日で探す
              </label>
            </div>
            <label className="decade">
              年代からえらぶ
              <select
                className="input"
                value={decadeOptions().find((d) => String(d.from) === form.fromY && String(d.to) === form.toY)?.value ?? ""}
                onChange={(e) => applyDecade(e.target.value)}
              >
                <option value="">指定しない／下で細かく指定</option>
                {decadeOptions().map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="date-range">
              <DateInputs label="いつから" y={form.fromY} m={form.fromM} d={form.fromD}
                onChange={(y, m, d) => setForm((f) => ({ ...f, fromY: y, fromM: m, fromD: d }))} />
              <span className="date-sep">〜</span>
              <DateInputs label="いつまで" y={form.toY} m={form.toM} d={form.toD}
                onChange={(y, m, d) => setForm((f) => ({ ...f, toY: y, toM: m, toD: d }))} />
            </div>
            <p className="help">年だけ・年と月だけの指定もできます。</p>
          </fieldset>

          <div className="filter-actions">
            <button type="button" className="btn" onClick={() => setForm(EMPTY)}>
              条件をクリア
            </button>
            <button type="submit" className="btn btn-primary">
              この条件で検索
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

function DateInputs(props: {
  label: string;
  y: string;
  m: string;
  d: string;
  onChange: (y: string, m: string, d: string) => void;
}) {
  const only = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);
  return (
    <div className="date-inputs" role="group" aria-label={props.label}>
      <span className="date-label">{props.label}</span>
      <input className="input input-year" inputMode="numeric" placeholder="年" value={props.y}
        onChange={(e) => props.onChange(only(e.target.value, 4), props.m, props.d)} aria-label={`${props.label}（年）`} />
      <select className="input" value={props.m} onChange={(e) => props.onChange(props.y, e.target.value, props.d)} aria-label={`${props.label}（月）`}>
        <option value="">月</option>
        {Array.from({ length: 12 }, (_, i) => (
          <option key={i} value={String(i + 1)}>{i + 1}月</option>
        ))}
      </select>
      <select className="input" value={props.d} disabled={!props.m}
        onChange={(e) => props.onChange(props.y, props.m, e.target.value)} aria-label={`${props.label}（日）`}>
        <option value="">日</option>
        {Array.from({ length: 31 }, (_, i) => (
          <option key={i} value={String(i + 1)}>{i + 1}日</option>
        ))}
      </select>
    </div>
  );
}
