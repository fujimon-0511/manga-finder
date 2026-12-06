// おすすめ診断の API です。
// ブラウザから回答を受け取り、AniList から候補を集めて点数順に返します。

import { NextResponse } from "next/server";
import { AniListError, searchManga } from "@/lib/anilist";
import { QUESTIONS, buildProfile, candidateQueries, isComplete, rankCandidates, type Answers } from "@/lib/quiz";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const answers = sanitize(body?.answers);
  if (!isComplete(answers)) {
    return NextResponse.json({ error: "すべての質問に答えてください。" }, { status: 400 });
  }
  const profile = buildProfile(answers);
  try {
    const lists = await Promise.all(candidateQueries(profile).map((v) => searchManga(v).then((r) => r.media)));
    return NextResponse.json({ results: rankCandidates(lists, profile, 12) });
  } catch (e) {
    const message = e instanceof AniListError ? e.message : "おすすめの取得に失敗しました。";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

/** 想定外の値が送られてきても大丈夫なように、知っている質問・選択肢だけを残します */
function sanitize(raw: unknown): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== "object") return out;
  for (const q of QUESTIONS) {
    const v = (raw as Record<string, unknown>)[q.id];
    if (!Array.isArray(v)) continue;
    const ids = v.filter((x): x is string => typeof x === "string" && q.options.some((o) => o.id === x));
    out[q.id] = q.multi ? ids : ids.slice(0, 1);
  }
  return out;
}
