# 📚 マンガさがし

読みたい**日本の漫画**を探すための検索サービスです。

**🌐 公開中： https://manga-finder-three.vercel.app**

## できること

| 機能 | 内容 |
| --- | --- |
| 🔍 検索 | タイトル（日本語OK）で漫画を検索。表紙・作者・あらすじ・巻数・評価を表示 |
| 🏷️ ジャンル検索 | アクション・恋愛・ミステリーなど18ジャンルで絞り込み（複数選択可） |
| 📅 年代検索 | 連載**開始日**または**終了日**を「年／年月／年月日」で範囲指定。「1990年代」などの年代プリセットあり |
| 📌 連載状況 | 連載中・完結・休載中などで絞り込み |
| 🏆 おすすめ・ランキング | いま話題・注目の新連載・人気・高評価・完結済みの名作 |
| 🔮 おすすめ診断 | 6つの質問（複数選択あり）に答えると、好みに合う漫画をマッチ度つきで表示 |
| 📖 試し読み | 公式サイト・公式配信と、各電子書店（Kindle・BOOK☆WALKER・ebookjapan など）の試し読みページへ案内 |
| 🤝 似ている作品 | 作品ページに「この作品が好きな人へのおすすめ」を表示 |

> 漫画の中身をこのサイトに載せることは著作権上できないため、試し読みは公式サイト・電子書店へのリンクで案内しています。

## しくみ（アーキテクチャ）

```
ブラウザ ──▶ Next.js（Vercel 上で動くサーバー）──┬─▶ AniList API（作品情報・ジャンル・年代・おすすめ）
                                                    └─▶ 楽天ブックスAPI（日本語あらすじ・単行本・発売日）
```

- **Next.js 15（App Router）+ TypeScript** … 画面とサーバー処理を1つのプロジェクトで作れるフレームワーク
- **AniList API** … 無料・登録不要の漫画データベース。検索・ジャンル・年代・おすすめに使用
- **ウィキペディア日本語版** … 楽天であらすじが取れないときの日本語あらすじに使用（登録不要）
- **楽天ブックスAPI** … 日本語のあらすじ・単行本情報に使用（設定は任意。未設定でもサイトは動きます）
- **Vercel** … Next.js を公開するためのホスティングサービス

### フォルダ構成

```
src/
├─ app/                 … ページ（URL ごとに1フォルダ）
│  ├─ page.tsx          … トップページ
│  ├─ search/           … 検索ページ
│  ├─ ranking/          … ランキングページ
│  ├─ quiz/             … おすすめ診断ページ
│  ├─ manga/[id]/       … 作品の詳細ページ
│  └─ api/quiz/         … 診断結果を計算する API
├─ components/          … 画面の部品（カード・検索フォーム・診断）
└─ lib/                 … データ取得や計算の処理
   ├─ anilist.ts        … AniList との通信
   ├─ rakuten.ts        … 楽天ブックスAPI との通信
   ├─ wikipedia.ts      … ウィキペディアからあらすじを取得
   ├─ quiz.ts           … 診断の質問と点数計算
   ├─ search-params.ts  … 検索条件の変換
   ├─ links.ts          … 試し読みリンクの作成
   └─ labels.ts         … 日本語ラベル
```

## 自分のパソコンで動かす

Node.js 20 以上が必要です。

```bash
npm install
npm run dev
```

ブラウザで http://localhost:3000 を開きます。

### 楽天ブックスAPI を使う場合（任意）

1. [楽天ウェブサービス](https://webservice.rakuten.co.jp/) でアプリを登録し、**アプリID** と **アクセスキー**（`pk_` で始まる値）を取得します。
   - 「許可するサイト」には公開先の URL（例: `https://xxxx.vercel.app`）と `http://localhost:3000` を登録します。
2. `.env.example` をコピーして `.env.local` を作り、値を入れます。

```bash
cp .env.example .env.local
```

公開先（Vercel）では、プロジェクトの **Settings → Environment Variables** に同じ値を登録します。

## テスト・チェック

```bash
npm test          # 計算処理のテスト
npm run lint      # コードの書き方チェック
npm run typecheck # 型チェック
npm run build     # 本番用ビルド
```

GitHub に push するとプルリクエストごとに自動で実行されます（`.github/workflows/ci.yml`）。

## 公開（デプロイ）

Vercel と GitHub がつながっているので、操作は不要です。

- **main ブランチにマージ** → 本番サイト（https://manga-finder-three.vercel.app）が自動で更新されます
- **プルリクエストを作成** → 確認用のプレビューURLが自動で作られ、プルリクエストに表示されます

## データ提供

- 作品データ: [AniList](https://anilist.co/)
- 日本語あらすじ: [ウィキペディア日本語版](https://ja.wikipedia.org/)（[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.ja)、書き出しを抜粋）
- 書籍データ: [Supported by Rakuten Developers](https://webservice.rakuten.co.jp/)

表紙画像・作品情報の著作権は各権利者に帰属します。
