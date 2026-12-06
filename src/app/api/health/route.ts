// 動作確認用：楽天APIの設定が読み込まれているかと、楽天APIの応答状況を返します。
// キーなどの値そのものは返しません（「入っているか」「形が正しいか」だけ）。

import { NextResponse } from "next/server";
import { isRakutenConfigured, rakutenDiagnose } from "@/lib/rakuten";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  const appId = process.env.RAKUTEN_APP_ID?.trim() ?? "";
  const accessKey = process.env.RAKUTEN_ACCESS_KEY?.trim() ?? "";
  return NextResponse.json({
    rakuten: {
      configured: isRakutenConfigured(),
      appIdLooksValid: UUID.test(appId),
      accessKeyLooksValid: accessKey.startsWith("pk_"),
      refererSet: Boolean(process.env.RAKUTEN_REFERER),
      check: await rakutenDiagnose(),
    },
  });
}
