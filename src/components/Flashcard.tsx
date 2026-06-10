import React, { useState, useEffect } from 'react';
import { ArrowLeft, Volume2, Star, Check, X, RotateCcw, Home } from 'lucide-react';
import { type WordItem, type WordHistory } from '../types';

interface FlashcardProps {
  categoryName: string;
  categoryId: string;
  items: WordItem[];
  savedHistory: Record<string, WordHistory>;
  onSaveHistory: (word: string, isCorrect: boolean) => void;
  onToggleBookmark: (word: string) => void;
  onBack: () => void;
}

export const Flashcard: React.FC<FlashcardProps> = ({
  categoryName,
  categoryId,
  items,
  savedHistory,
  onSaveHistory,
  onToggleBookmark,
  onBack,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [autoPlaySound, setAutoPlaySound] = useState(true);
  const [sessionResults, setSessionResults] = useState<{ word: string; status: 'correct' | 'incorrect' }[]>([]);
  const [isFinished, setIsFinished] = useState(false);

  const currentItem = items[currentIndex];

  // 履歴やお気に入りの状態をリアルタイムで取得するヘルパー
  const getWordKey = (word: string) => `${categoryId}:${word}`;
  const isBookmarked = currentItem ? !!savedHistory[getWordKey(currentItem.word)]?.isBookmarked : false;

  // Web Speech APIによる音声合成（英語発音）
  const speakEnglish = (text: string) => {
    if ('speechSynthesis' in window) {
      // 進行中の音声をキャンセル
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      
      // 利用可能な英語の声を探す（優先的にGoogle音声や英語ネイティブ音声）
      const voices = window.speechSynthesis.getVoices();
      const enVoice = voices.find(v => v.lang.startsWith('en-') && v.name.includes('Google')) || 
                      voices.find(v => v.lang.startsWith('en-'));
      if (enVoice) {
        utterance.voice = enVoice;
      }
      utterance.rate = 0.9; // 少しゆっくり発音
      window.speechSynthesis.speak(utterance);
    }
  };

  // カードが変わったとき、自動再生がONなら英語を発音する
  useEffect(() => {
    if (currentItem && autoPlaySound && !isFinished) {
      // 音声リストの読み込みを待つための処理（Chrome用）
      if (window.speechSynthesis && window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => {
          speakEnglish(currentItem.word);
        };
      } else {
        // カードの回転アニメーションを考慮して少しだけ遅延させる
        const timer = setTimeout(() => {
          speakEnglish(currentItem.word);
        }, 100);
        return () => clearTimeout(timer);
      }
    }
  }, [currentIndex, autoPlaySound, isFinished]);

  if (items.length === 0) {
    return (
      <div className="glass-panel fade-in" style={{ padding: '40px', textAlign: 'center' }}>
        <p style={{ marginBottom: '20px' }}>このカテゴリには学習可能な単語がありません。</p>
        <button onClick={onBack} className="btn btn-secondary">ダッシュボードへ戻る</button>
      </div>
    );
  }

  // 「覚えた」または「まだ」ボタンのハンドラー
  const handleScore = (isCorrect: boolean) => {
    const word = currentItem.word;
    onSaveHistory(word, isCorrect);
    
    setSessionResults(prev => [...prev, { word, status: isCorrect ? 'correct' : 'incorrect' }]);
    
    // カードを一旦表面に戻してから次のカードへ
    setIsFlipped(false);
    
    setTimeout(() => {
      if (currentIndex < items.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        setIsFinished(true);
      }
    }, 150); // カードめくりトランジションに合わせる
  };

  // セッションをやり直す
  const handleRestart = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setSessionResults([]);
    setIsFinished(false);
  };

  // 結果画面
  if (isFinished) {
    const correctCount = sessionResults.filter(r => r.status === 'correct').length;
    const incorrectCount = sessionResults.filter(r => r.status === 'incorrect').length;
    const accuracy = sessionResults.length > 0 ? Math.round((correctCount / sessionResults.length) * 100) : 0;

    return (
      <div className="glass-panel fade-in" style={{ padding: '40px', maxWidth: '600px', margin: '40px auto', display: 'flex', flexDirection: 'column', gap: '24px', alignItems: 'center' }}>
        <h2 style={{ fontSize: '2rem', color: 'var(--accent-cyan)' }}>学習完了！</h2>
        <p style={{ color: 'var(--text-secondary)' }}>{categoryName} の暗記カード学習が完了しました。</p>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', width: '100%', margin: '20px 0' }}>
          <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>覚えた</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--success)' }}>{correctCount}</div>
          </div>
          <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>まだ</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--error)' }}>{incorrectCount}</div>
          </div>
          <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>正解率</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--accent-blue)' }}>{accuracy}%</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', width: '100%' }}>
          <button onClick={handleRestart} className="btn btn-secondary" style={{ flex: 1 }}>
            <RotateCcw size={18} />
            もう一度挑戦
          </button>
          <button onClick={onBack} className="btn btn-primary" style={{ flex: 1 }}>
            <Home size={18} />
            ダッシュボード
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ maxWidth: '650px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* ナビゲーションバー */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button onClick={onBack} className="btn btn-secondary" style={{ padding: '8px 12px' }}>
          <ArrowLeft size={18} />
          戻る
        </button>
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>{categoryName}</h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>暗記カード</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <input 
              type="checkbox" 
              checked={autoPlaySound} 
              onChange={(e) => setAutoPlaySound(e.target.checked)} 
              style={{ accentColor: 'var(--accent-cyan)' }}
            />
            自動発音
          </label>
        </div>
      </div>

      {/* プログレスバー */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px', color: 'var(--text-secondary)' }}>
          <span>進捗状況</span>
          <span>{currentIndex + 1} / {items.length} 語</span>
        </div>
        <div style={{ width: '100%', height: '4px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '2px' }}>
          <div 
            style={{ 
              width: `${((currentIndex + 1) / items.length) * 100}%`, 
              height: '100%', 
              background: 'linear-gradient(to right, var(--accent-cyan), var(--accent-blue))',
              borderRadius: '2px',
              transition: 'width 0.3s ease'
            }}
          ></div>
        </div>
      </div>

      {/* 3Dフリップカード */}
      <div className="perspective-container">
        <div 
          className={`flip-card-inner ${isFlipped ? 'flipped' : ''}`}
          onClick={() => setIsFlipped(!isFlipped)}
        >
          {/* カード表面（英語） */}
          <div className="flip-card-front glass-panel" style={{ border: '2px solid rgba(102, 252, 241, 0.2)', background: 'linear-gradient(135deg, rgba(31, 40, 51, 0.8), rgba(11, 12, 16, 0.9))' }}>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(currentItem.word);
              }}
              style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked ? 'var(--warning)' : 'var(--text-muted)' }}
              title="お気に入りに登録"
            >
              <Star size={24} fill={isBookmarked ? 'var(--warning)' : 'none'} />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                speakEnglish(currentItem.word);
              }}
              style={{ position: 'absolute', top: '20px', left: '20px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-cyan)' }}
              title="発音を聞く"
            >
              <Volume2 size={24} />
            </button>

            <div style={{ textAlign: 'center' }}>
              <h1 style={{ fontSize: '2.8rem', fontWeight: 700, marginBottom: '16px', letterSpacing: '-0.02em', color: '#fff', wordBreak: 'break-word' }}>
                {currentItem.word}
              </h1>
              {currentItem.pronunciation && (
                <p style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '1.1rem' }}>
                  /{currentItem.pronunciation}/
                </p>
              )}
            </div>

            <span style={{ position: 'absolute', bottom: '20px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              タップしてカードを裏返す
            </span>
          </div>

          {/* カード裏面（訳・例文） */}
          <div className="flip-card-back glass-panel" style={{ border: '2px solid rgba(138, 43, 226, 0.3)', background: 'linear-gradient(135deg, rgba(31, 40, 51, 0.9), rgba(18, 24, 36, 0.95))' }}>
            <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative' }}>
              
              {/* ブックマーク（裏面にも配置） */}
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBookmark(currentItem.word);
                }}
                style={{ position: 'absolute', top: '0px', right: '0px', background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked ? 'var(--warning)' : 'var(--text-muted)' }}
              >
                <Star size={24} fill={isBookmarked ? 'var(--warning)' : 'none'} />
              </button>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '20px', textAlign: 'center', padding: '10px 0' }}>
                <div>
                  <h3 style={{ fontSize: '1.8rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
                    {currentItem.meaning || '（訳が登録されていません）'}
                  </h3>
                  {currentItem.notes && (
                    <p style={{ color: 'var(--text-muted)', marginTop: '8px', fontSize: '0.9rem' }}>
                      【補足】 {currentItem.notes}
                    </p>
                  )}
                </div>

                {/* 例文セクション */}
                {currentItem.example && (
                  <div style={{ width: '100%', background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.04)' }}>
                    <p style={{ fontStyle: 'italic', fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '8px', wordBreak: 'break-word', lineHeight: '1.4' }}>
                      "{currentItem.example}"
                    </p>
                    {currentItem.example_translation && (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {currentItem.example_translation}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <span style={{ alignSelf: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                タップして英語に戻す
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* スコア・操作ボタン */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '10px' }}>
        <button 
          onClick={() => handleScore(false)} 
          className="btn btn-secondary" 
          style={{ height: '56px', borderRadius: '14px', borderColor: 'rgba(230, 57, 70, 0.3)', color: 'var(--error)', background: 'rgba(230, 57, 70, 0.05)', fontSize: '1.1rem', gap: '10px' }}
        >
          <X size={20} />
          まだ覚えてない
        </button>
        <button 
          onClick={() => handleScore(true)} 
          className="btn" 
          style={{ height: '56px', borderRadius: '14px', background: 'linear-gradient(135deg, var(--success), #38b000)', color: '#0b0c10', fontSize: '1.1rem', gap: '10px', fontWeight: 700 }}
        >
          <Check size={20} />
          覚えた！
        </button>
      </div>

    </div>
  );
};
