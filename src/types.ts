// 英単語・英熟語の個別アイテムの型定義
export interface WordItem {
  word: string;               // 英語の単語・熟語
  meaning: string;            // 日本語訳
  notes?: string;             // 補足（派生語、類義語など）
  example?: string;           // 例文（英語）
  example_translation?: string; // 例文の日本語訳
  pronunciation?: string;     // 発音記号
}

// カテゴリ（元Excelファイル単位）の型定義
export interface Category {
  id: string;                 // カテゴリID（ファイル名に基づく）
  name: string;               // 表示用カテゴリ名
  type: 'word' | 'idiom';     // 'word'（単語）または 'idiom'（熟語）
  file: string;               // 元のExcelファイルの相対パス
  items: WordItem[];          // 含まれる単語リスト
}

// データベース全体の型定義
export interface WordDatabase {
  categories: Category[];
}

// 個々の単語の学習履歴（統計）
export interface WordHistory {
  correctCount: number;       // 正解回数
  incorrectCount: number;     // 不正解回数
  isBookmarked: boolean;      // ブックマーク（お気に入り）登録フラグ
  lastAttempted?: string;     // 最終学習日時（ISO文字列）
}

// LocalStorageに保存される全履歴データ
// キー形式: "categoryID:word"
export interface LearningHistory {
  [key: string]: WordHistory;
}

// アプリケーション全体のビュー状態
export type ViewState = 'dashboard' | 'flashcard' | 'quiz' | 'typing' | 'dictionary' | 'weakness';
