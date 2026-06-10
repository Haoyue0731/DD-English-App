import fs from 'fs';
import path from 'path';
import xlsx from 'xlsx';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const workspaceDir = path.resolve(__dirname, '..');

// フォルダ作成のユーティリティ関数
const ensureDirectoryExistence = (filePath) => {
  const dirname = path.dirname(filePath);
  if (fs.existsSync(dirname)) {
    return true;
  }
  ensureDirectoryExistence(dirname);
  fs.mkdirSync(dirname);
};

// 文字列クレンジング
const cleanText = (text) => {
  if (text === null || text === undefined) return '';
  return String(text).trim();
};

// 発音記号の整形（隅付き括弧を除去）
const cleanPronunciation = (text) => {
  let cleaned = cleanText(text);
  if (cleaned.startsWith('【') && cleaned.endsWith('】')) {
    cleaned = cleaned.substring(1, cleaned.length - 1);
  }
  return cleaned;
};

// Excelファイルをパースする関数
const parseExcelFile = (filePath, fileType) => {
  const items = [];
  try {
    const workbook = xlsx.readFile(filePath);
    const firstSheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[firstSheetName];
    // ヘッダーを自動生成せず2次元配列として取得
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });

    if (data.length === 0) return items;

    // 1行目がヘッダー（例: word, meaning）であるか判定
    let startIndex = 0;
    const firstRow = data[0];
    const hasHeader = firstRow && firstRow[0] && (
      String(firstRow[0]).toLowerCase() === 'word' || 
      String(firstRow[0]).toLowerCase() === 'english' ||
      String(firstRow[0]).toLowerCase() === 'meaning'
    );

    if (hasHeader) {
      startIndex = 1;
    }

    for (let i = startIndex; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0) continue;

      const word = cleanText(row[0]);
      if (!word) continue; // 英語キーが空の場合はスキップ

      const meaning = cleanText(row[1]);

      let notes = '';
      let example = '';
      let example_translation = '';
      let pronunciation = '';

      const fileName = path.basename(filePath);

      // ファイル形式に応じたマッピングロジック
      if (fileName === 'happerEnglish-idiomBook1.xlsx') {
        example = cleanText(row[2]);
      } else if (filePath.includes('English\u3000vocubulary') || filePath.includes('English vocabulary')) {
        // [word, meaning, text1, text2, text3, text4, text5, text6]
        notes = cleanText(row[2]);
        example = cleanText(row[3]);
        example_translation = cleanText(row[4]);
        pronunciation = cleanPronunciation(row[7]);
      } else if (filePath.includes('英語熟語')) {
        // 熟語ファイル [word, meaning] のみ
      } else {
        // その他のファイル
        if (row.length > 2) {
          notes = cleanText(row[2]);
        }
      }

      items.push({
        word,
        meaning,
        notes,
        example,
        example_translation,
        pronunciation
      });
    }
  } catch (error) {
    console.error(`ファイル解析中にエラーが発生しました [\${filePath}]:`, error);
  }
  return items;
};

// メイン実行部
const main = () => {
  const result = {
    categories: []
  };

  // 1. ルート直下のExcelファイル
  const rootFiles = [
    { name: 'English words collection.xls', type: 'word', displayName: '総合英単語コレクション' },
    { name: 'happerEnglish-idiomBook1.xlsx', type: 'idiom', displayName: '日常会話表現集 (HapperEnglish)' }
  ];

  rootFiles.forEach(fileInfo => {
    const fullPath = path.join(workspaceDir, fileInfo.name);
    if (fs.existsSync(fullPath)) {
      console.log(`ルートファイルを解析中: \${fileInfo.name}`);
      const items = parseExcelFile(fullPath, fileInfo.type);
      if (items.length > 0) {
        result.categories.push({
          id: fileInfo.name.replace(/\.[^/.]+$/, ""),
          name: fileInfo.displayName,
          type: fileInfo.type,
          file: fileInfo.name,
          items
        });
      }
    }
  });

  // 2. English　vocubulary ディレクトリ内の全ファイルをスキャン
  // 全角スペースと半角スペースの両方を考慮してチェック
  let vocabDir = path.join(workspaceDir, 'English\u3000vocubulary');
  if (!fs.existsSync(vocabDir)) {
    vocabDir = path.join(workspaceDir, 'English vocabulary');
  }

  if (fs.existsSync(vocabDir)) {
    const files = fs.readdirSync(vocabDir);
    files.forEach(file => {
      if (file.endsWith('.xls') || file.endsWith('.xlsx')) {
        const fullPath = path.join(vocabDir, file);
        console.log(`単語ファイルを解析中: \${file}`);
        const items = parseExcelFile(fullPath, 'word');
        if (items.length > 0) {
          result.categories.push({
            id: file.replace(/\.[^/.]+$/, ""),
            name: file.replace(/\.[^/.]+$/, ""),
            type: 'word',
            file: `English vocabulary/\${file}`,
            items
          });
        }
      }
    });
  }

  // 3. 英語熟語 ディレクトリ内の全ファイルをスキャン
  const idiomDir = path.join(workspaceDir, '英語熟語');
  if (fs.existsSync(idiomDir)) {
    const files = fs.readdirSync(idiomDir);
    files.forEach(file => {
      if (file.endsWith('.xls') || file.endsWith('.xlsx')) {
        const fullPath = path.join(idiomDir, file);
        console.log(`熟語ファイルを解析中: \${file}`);
        const items = parseExcelFile(fullPath, 'idiom');
        if (items.length > 0) {
          result.categories.push({
            id: file.replace(/\.[^/.]+$/, ""),
            name: file.replace(/\.[^/.]+$/, ""),
            type: 'idiom',
            file: `英語熟語/\${file}`,
            items
          });
        }
      }
    });
  }

  // JSONデータの書き出し
  const outputPath = path.join(workspaceDir, 'src', 'data', 'words.json');
  ensureDirectoryExistence(outputPath);
  fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), 'utf-8');
  console.log(`データ変換が完了しました。保存先: \${outputPath}`);
  console.log(`総カテゴリ数: \${result.categories.length}`);
};

main();
