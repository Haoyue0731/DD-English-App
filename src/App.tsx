import { useState, useEffect, useMemo } from 'react';
import { BookOpen, Star, AlertTriangle, ArrowLeft, Zap } from 'lucide-react';
import { type ViewState, type WordItem, type LearningHistory, type WordDatabase } from './types';
import { Dashboard } from './components/Dashboard';
import { Flashcard } from './components/Flashcard';
import { Quiz } from './components/Quiz';
import { Typing } from './components/Typing';
import { Dictionary } from './components/Dictionary';

// 自動生成されたJSONデータをインポート
import rawWordData from './data/words.json';

const wordDatabase = rawWordData as unknown as WordDatabase;

// LocalStorageのキー
const HISTORY_STORAGE_KEY = 'dd_english_learning_history';

function App() {
  const [view, setView] = useState<ViewState>('dashboard');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [history, setHistory] = useState<LearningHistory>({});

  // 苦手克服モード用のサブ状態
  const [weaknessSubMode, setWeaknessSubMode] = useState<'select' | 'learning'>('select');
  const [weaknessLearningMode, setWeaknessLearningMode] = useState<'flashcard' | 'quiz' | 'typing' | null>(null);

  // 起動時にLocalStorageから履歴データを読み込む
  useEffect(() => {
    const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error('履歴データのパースに失敗しました:', e);
      }
    }
  }, []);

  // 履歴が更新されるたびにLocalStorageに保存
  const saveHistoryToStorage = (updatedHistory: LearningHistory) => {
    setHistory(updatedHistory);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updatedHistory));
  };

  // 学習履歴の更新（正解・不正解の記録）
  const handleSaveHistory = (catId: string, word: string, isCorrect: boolean) => {
    const key = `${catId}:${word}`;
    const now = new Date().toISOString();
    
    const existing = history[key] || { correctCount: 0, incorrectCount: 0, isBookmarked: false };
    
    const updatedHistory: LearningHistory = {
      ...history,
      [key]: {
        ...existing,
        correctCount: isCorrect ? existing.correctCount + 1 : existing.correctCount,
        incorrectCount: !isCorrect ? existing.incorrectCount + 1 : existing.incorrectCount,
        lastAttempted: now
      }
    };
    
    saveHistoryToStorage(updatedHistory);
  };

  // お気に入り（ブックマーク）のトグル
  const handleToggleBookmark = (catId: string, word: string) => {
    const key = `${catId}:${word}`;
    const existing = history[key] || { correctCount: 0, incorrectCount: 0, isBookmarked: false };
    
    const updatedHistory: LearningHistory = {
      ...history,
      [key]: {
        ...existing,
        isBookmarked: !existing.isBookmarked
      }
    };
    
    saveHistoryToStorage(updatedHistory);
  };

  // 全単語のフラットなリスト（ダミー選択肢の補充等で使用）
  const allWords = useMemo(() => {
    const list: WordItem[] = [];
    wordDatabase.categories.forEach(cat => {
      cat.items.forEach(item => {
        list.push(item);
      });
    });
    return list;
  }, []);

  // 苦手単語（不正解数が1以上の単語）のリストを構築
  const weaknessItems = useMemo(() => {
    const list: { item: WordItem; categoryId: string }[] = [];
    wordDatabase.categories.forEach(cat => {
      cat.items.forEach(item => {
        const key = `${cat.id}:${item.word}`;
        const record = history[key];
        if (record && record.incorrectCount > 0) {
          list.push({ item, categoryId: cat.id });
        }
      });
    });
    // ランダムシャッフル
    return list.sort(() => Math.random() - 0.5);
  }, [history]);

  // 選択されたカテゴリの取得
  const currentCategory = wordDatabase.categories.find(c => c.id === selectedCategoryId);

  // カテゴリ選択時の学習開始
  const handleSelectCategory = (catId: string, mode: 'flashcard' | 'quiz' | 'typing') => {
    setSelectedCategoryId(catId);
    setView(mode);
  };

  // ダッシュボードへの復帰
  const handleBackToDashboard = () => {
    setView('dashboard');
    setSelectedCategoryId(null);
    setWeaknessSubMode('select');
    setWeaknessLearningMode(null);
  };

  return (
    <div className="app-container">
      {/* グローバルヘッダー */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }} onClick={handleBackToDashboard}>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0b0c10', fontWeight: 800 }}>
            DD
          </div>
          <span style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-heading)', letterSpacing: '-0.03em' }}>
            DD English Studio
          </span>
        </div>
        
        {view !== 'dashboard' && (
          <button onClick={handleBackToDashboard} className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
            ホーム画面へ
          </button>
        )}
      </header>

      {/* ビューの切り替え */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        
        {/* 1. ダッシュボード画面 */}
        {view === 'dashboard' && (
          <Dashboard
            categories={wordDatabase.categories}
            history={history}
            onSelectCategory={handleSelectCategory}
            onSelectWeaknessMode={() => setView('weakness')}
            onSelectDictionary={() => setView('dictionary')}
          />
        )}

        {/* 2. 暗記カードモード */}
        {view === 'flashcard' && currentCategory && (
          <Flashcard
            categoryName={currentCategory.name}
            categoryId={currentCategory.id}
            items={currentCategory.items}
            savedHistory={history}
            onSaveHistory={(word, isCorrect) => handleSaveHistory(currentCategory.id, word, isCorrect)}
            onToggleBookmark={(word) => handleToggleBookmark(currentCategory.id, word)}
            onBack={handleBackToDashboard}
          />
        )}

        {/* 3. 4択クイズモード */}
        {view === 'quiz' && currentCategory && (
          <Quiz
            categoryName={currentCategory.name}
            categoryId={currentCategory.id}
            items={currentCategory.items}
            allItems={allWords}
            savedHistory={history}
            onSaveHistory={(word, isCorrect) => handleSaveHistory(currentCategory.id, word, isCorrect)}
            onToggleBookmark={(word) => handleToggleBookmark(currentCategory.id, word)}
            onBack={handleBackToDashboard}
          />
        )}

        {/* 4. タイピングモード */}
        {view === 'typing' && currentCategory && (
          <Typing
            categoryName={currentCategory.name}
            categoryId={currentCategory.id}
            items={currentCategory.items}
            savedHistory={history}
            onSaveHistory={(word, isCorrect) => handleSaveHistory(currentCategory.id, word, isCorrect)}
            onToggleBookmark={(word) => handleToggleBookmark(currentCategory.id, word)}
            onBack={handleBackToDashboard}
          />
        )}

        {/* 5. 辞書一覧モード */}
        {view === 'dictionary' && (
          <Dictionary
            categories={wordDatabase.categories}
            savedHistory={history}
            onToggleBookmark={handleToggleBookmark}
            onBack={handleBackToDashboard}
          />
        )}

        {/* 6. 苦手克服モード */}
        {view === 'weakness' && (
          <div className="fade-in" style={{ maxWidth: '650px', width: '100%', margin: '0 auto' }}>
            
            {weaknessSubMode === 'select' ? (
              <div className="glass-panel" style={{ padding: '40px', display: 'flex', flexDirection: 'column', gap: '24px', border: '1px solid rgba(255, 0, 127, 0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--accent-magenta)' }}>
                  <AlertTriangle size={32} />
                  <h2 style={{ fontSize: '1.8rem' }}>苦手克服モード</h2>
                </div>
                <p style={{ color: 'var(--text-secondary)' }}>
                  これまでの学習で一度でも間違えた単語（計 {weaknessItems.length} 語）をランダムに出題します。
                  復習に使う学習モードを選択してください。
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginTop: '10px' }}>
                  <button 
                    onClick={() => {
                      setWeaknessLearningMode('flashcard');
                      setWeaknessSubMode('learning');
                    }}
                    className="btn btn-secondary"
                    style={{ height: '80px', flexDirection: 'column', gap: '8px' }}
                  >
                    <BookOpen size={20} />
                    暗記カード
                  </button>
                  <button 
                    onClick={() => {
                      setWeaknessLearningMode('quiz');
                      setWeaknessSubMode('learning');
                    }}
                    className="btn btn-secondary"
                    style={{ height: '80px', flexDirection: 'column', gap: '8px' }}
                  >
                    <Star size={20} />
                    4択クイズ
                  </button>
                  <button 
                    onClick={() => {
                      setWeaknessLearningMode('typing');
                      setWeaknessSubMode('learning');
                    }}
                    className="btn btn-secondary"
                    style={{ height: '80px', flexDirection: 'column', gap: '8px' }}
                  >
                    <Zap size={20} />
                    タイピング
                  </button>
                </div>

                <button onClick={handleBackToDashboard} className="btn btn-secondary" style={{ marginTop: '10px' }}>
                  <ArrowLeft size={18} />
                  ダッシュボードへ戻る
                </button>
              </div>
            ) : (
              // 苦手克服の学習フェーズ
              <div>
                {weaknessLearningMode === 'flashcard' && (
                  <Flashcard
                    categoryName="苦手克服"
                    categoryId="weakness"
                    items={weaknessItems.map(w => w.item)}
                    savedHistory={history}
                    // 苦手克服モードでは、元のカテゴリIDに対して履歴を保存する
                    onSaveHistory={(word, isCorrect) => {
                      const itemMeta = weaknessItems.find(w => w.item.word === word);
                      if (itemMeta) {
                        handleSaveHistory(itemMeta.categoryId, word, isCorrect);
                      }
                    }}
                    onToggleBookmark={(word) => {
                      const itemMeta = weaknessItems.find(w => w.item.word === word);
                      if (itemMeta) {
                        handleToggleBookmark(itemMeta.categoryId, word);
                      }
                    }}
                    onBack={handleBackToDashboard}
                  />
                )}

                {weaknessLearningMode === 'quiz' && (
                  <Quiz
                    categoryName="苦手克服"
                    categoryId="weakness"
                    items={weaknessItems.map(w => w.item)}
                    allItems={allWords}
                    savedHistory={history}
                    onSaveHistory={(word, isCorrect) => {
                      const itemMeta = weaknessItems.find(w => w.item.word === word);
                      if (itemMeta) {
                        handleSaveHistory(itemMeta.categoryId, word, isCorrect);
                      }
                    }}
                    onToggleBookmark={(word) => {
                      const itemMeta = weaknessItems.find(w => w.item.word === word);
                      if (itemMeta) {
                        handleToggleBookmark(itemMeta.categoryId, word);
                      }
                    }}
                    onBack={handleBackToDashboard}
                  />
                )}

                {weaknessLearningMode === 'typing' && (
                  <Typing
                    categoryName="苦手克服"
                    categoryId="weakness"
                    items={weaknessItems.map(w => w.item)}
                    savedHistory={history}
                    onSaveHistory={(word, isCorrect) => {
                      const itemMeta = weaknessItems.find(w => w.item.word === word);
                      if (itemMeta) {
                        handleSaveHistory(itemMeta.categoryId, word, isCorrect);
                      }
                    }}
                    onToggleBookmark={(word) => {
                      const itemMeta = weaknessItems.find(w => w.item.word === word);
                      if (itemMeta) {
                        handleToggleBookmark(itemMeta.categoryId, word);
                      }
                    }}
                    onBack={handleBackToDashboard}
                  />
                )}
              </div>
            )}

          </div>
        )}

      </main>
      
      {/* グローバルフッター */}
      <footer style={{ marginTop: '40px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '20px', paddingBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        <span>&copy; {new Date().getFullYear()} DD English Studio. All rights reserved.</span>
        <span>ローカルフォルダ連携型英単語学習システム</span>
      </footer>
    </div>
  );
}

export default App;
