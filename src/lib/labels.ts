// 画面に表示する日本語ラベルをまとめたファイルです。
// AniList の API は英語の値を返すので、ここで日本語に置き換えます。

/** AniList のジャンル（英語）→ 日本語表示 */
export const GENRE_LABELS: Record<string, string> = {
  Action: "アクション",
  Adventure: "冒険",
  Comedy: "コメディ",
  Drama: "ドラマ",
  Ecchi: "お色気",
  Fantasy: "ファンタジー",
  Horror: "ホラー",
  "Mahou Shoujo": "魔法少女",
  Mecha: "ロボット",
  Music: "音楽",
  Mystery: "ミステリー",
  Psychological: "心理・サスペンス",
  Romance: "恋愛",
  "Sci-Fi": "SF",
  "Slice of Life": "日常",
  Sports: "スポーツ",
  Supernatural: "超常・オカルト",
  Thriller: "スリラー",
};

/** 検索画面で選べるジャンル（成人向けジャンルは除外） */
export const SEARCHABLE_GENRES = Object.keys(GENRE_LABELS);

/** よく使うタグ（英語）→ 日本語表示。診断やタグ表示で使います。 */
export const TAG_LABELS: Record<string, string> = {
  School: "学園",
  Isekai: "異世界",
  Historical: "歴史・時代もの",
  Office: "お仕事・職場",
  Work: "お仕事",
  Tragedy: "悲劇",
  Iyashikei: "癒やし",
  "Super Power": "超能力",
  Survival: "サバイバル",
  Space: "宇宙",
  Food: "グルメ",
  Medicine: "医療",
  Military: "軍隊・戦争",
  Detective: "探偵",
  "Coming of Age": "青春・成長",
  Revenge: "復讐",
  Magic: "魔法",
  "Martial Arts": "格闘技",
  Samurai: "侍",
  Idol: "アイドル",
  Delinquents: "不良",
  Josei: "女性向け",
  Seinen: "青年向け",
  Shounen: "少年向け",
  Shoujo: "少女向け",
  "Post-Apocalyptic": "終末世界",
  Dystopian: "ディストピア",
  "Time Manipulation": "タイムリープ",
  Baseball: "野球",
  Basketball: "バスケ",
  Football: "サッカー",
  Boxing: "ボクシング",
  "Family Life": "家族",
  "Cute Girls Doing Cute Things": "かわいい日常",
  "Primarily Adult Cast": "大人が主役",
  "Male Protagonist": "男性主人公",
  "Female Protagonist": "女性主人公",
  Rural: "田舎",
  Urban: "都会",
  Episodic: "1話完結",
};

/** 連載状況 */
export const STATUS_LABELS: Record<string, string> = {
  RELEASING: "連載中",
  FINISHED: "完結",
  HIATUS: "休載中",
  NOT_YET_RELEASED: "連載開始前",
  CANCELLED: "打ち切り・中止",
};

/** 作品の国 */
export const COUNTRY_LABELS: Record<string, string> = {
  JP: "日本（漫画）",
  KR: "韓国（Webtoon等）",
  CN: "中国",
  TW: "台湾",
};

/** 並び順 */
export const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "POPULARITY_DESC", label: "人気順" },
  { value: "SCORE_DESC", label: "評価が高い順" },
  { value: "TRENDING_DESC", label: "いま話題順" },
  { value: "START_DATE_DESC", label: "新しい順" },
  { value: "START_DATE", label: "古い順" },
];

export const genreLabel = (g: string) => GENRE_LABELS[g] ?? g;
export const tagLabel = (t: string) => TAG_LABELS[t] ?? t;
export const statusLabel = (s: string | null | undefined) =>
  s ? (STATUS_LABELS[s] ?? s) : "不明";
