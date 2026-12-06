import type { Metadata } from "next";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "マンガさがし", template: "%s | マンガさがし" },
  description: "ジャンル・年代・連載状況から漫画を検索。おすすめ診断で次に読む一冊が見つかります。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>
        <Header />
        <main className="container main">{children}</main>
        <footer className="footer">
          <div className="container">
            <p>
              作品データ:{" "}
              <a href="https://anilist.co/" target="_blank" rel="noopener noreferrer">AniList</a>
              {" ／ "}
              <a href="https://webservice.rakuten.co.jp/" target="_blank" rel="noopener noreferrer">
                Supported by Rakuten Developers
              </a>
            </p>
            <p>表紙画像・作品情報の著作権は各権利者に帰属します。試し読みは各公式サイト・電子書店でお楽しみください。</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
