import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Volume2, Star, CheckCircle, XCircle, HelpCircle, ArrowRight, RotateCcw, Home } from 'lucide-react';
import { type WordItem, type WordHistory } from '../types';

interface TypingProps {
  categoryName: string;
  categoryId: string;
  items: WordItem[];
  savedHistory: Record<string, WordHistory>;
  onSaveHistory: (word: string, isCorrect: boolean) => void;
  onToggleBookmark: (word: string) => void;
  onBack: () => void;
}

export const Typing: React.FC<TypingProps> = ({
  categoryName,
  categoryId,
  items,
  savedHistory,
  onSaveHistory,
  onToggleBookmark,
  onBack,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [hintLevel, setHintLevel] = useState(0); // 0: なし, 1: 最初の文字, 2: 奇数番目の文字, 3: 全表示(あきらめ)
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongItems, setWrongItems] = useState<WordItem[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const currentItem = items[currentIndex];
  
  const getWordKey = (word: string) => `${categoryId}:${word}`;
  const isBookmarked = currentItem ? !!savedHistory[getWordKey(currentItem.word)]?.isBookmarked : false;

  // ネイティブ音声発音
  const speakEnglish = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  };

  // フォーカスをあてる
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentIndex, isFinished]);

  // 新しい単語に移ったときの初期化
  useEffect(() => {
    if (currentItem && !isFinished) {
      setInputValue('');
      setIsSubmitted(false);
      setIsCorrect(false);
      setHintLevel(0);
    }
  }, [currentIndex, isFinished]);

  if (items.length === 0) {
    return (
      <div className="glass-panel fade-in" style={{ padding: '40px', textAlign: 'center' }}>
        <p style={{ marginBottom: '20px' }}>このカテゴリには学習可能な単語がありません。</p>
        <button onClick={onBack} className="btn btn-secondary">ダッシュボードへ戻る</button>
      </div>
    );
  }

  // 伏せ字（プレースホルダー）の生成
  const getMaskedWord = () => {
    const word = currentItem.word;
    return word.split('').map((char, index) => {
      // スペースや記号はそのまま表示
      if (/[^a-zA-Z]/.test(char)) return char;
      
      if (hintLevel === 0) {
        return '_';
      } else if (hintLevel === 1) {
        // 最初の1文字だけ表示
        return index === 0 ? char : '_';
      } else if (hintLevel === 2) {
        // 奇数番目の文字を表示
        return index % 2 === 0 ? char : '_';
      } else {
        // パス（全表示）
        return char;
      }
    }).join(' ');
  };

  // ヒント処理
  const handleShowHint = () => {
    if (hintLevel < 3) {
      setHintLevel(prev => prev + 1);
    }
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  // 送信判定
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitted || !inputValue.trim()) return;

    const answer = inputValue.trim().toLowerCase();
    const correctWord = currentItem.word.trim().toLowerCase();
    
    const isAnswerCorrect = answer === correctWord;
    
    setIsCorrect(isAnswerCorrect);
    setIsSubmitted(true);

    // ヒント全開（あきらめ）の場合は不正解とする
    const finalIsCorrect = isAnswerCorrect && hintLevel < 3;
    onSaveHistory(currentItem.word, finalIsCorrect);

    if (finalIsCorrect) {
      setCorrectCount(prev => prev + 1);
    } else {
      setWrongItems(prev => [...prev, currentItem]);
    }

    // 正解・不正解の判定時に発音を聞く
    speakEnglish(currentItem.word);
  };

  // 次へ進む
  const handleNext = () => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setIsFinished(true);
    }
  };

  // リスタート
  const handleRestart = () => {
    setCurrentIndex(0);
    setCorrectCount(0);
    setWrongItems([]);
    setIsFinished(false);
  };

  // 終了画面
  if (isFinished) {
    const scorePercent = items.length > 0 ? Math.round((correctCount / items.length) * 100) : 0;

    return (
      <div className="glass-panel fade-in" style={{ padding: '40px', maxWidth: '600px', margin: '30px auto', display: 'flex', flexDirection: 'column', gap: '24px', alignItems: 'center' }}>
        <h2 style={{ fontSize: '2rem', color: 'var(--accent-cyan)' }}>タイピング学習完了！</h2>
        <p style={{ color: 'var(--text-secondary)' }}>{categoryName} のスペル練習が完了しました。</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', width: '100%', margin: '10px 0' }}>
          <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>正解数</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--success)' }}>{correctCount} / {items.length}</div>
          </div>
          <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>正解率</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-blue)' }}>{scorePercent}%</div>
          </div>
        </div>

        {wrongItems.length > 0 && (
          <div style={{ width: '100%', textAlign: 'left' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '12px', color: 'var(--text-primary)' }}>要復習単語 ({wrongItems.length}語)</h3>
            <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '8px', padding: '8px' }}>
              {wrongItems.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px', borderBottom: idx < wrongItems.length - 1 ? '1px solid rgba(255, 255, 255, 0.03)' : 'none', fontSize: '0.9rem' }}>
                  <span style={{ fontWeight: 600, color: '#fff' }}>{item.word}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{item.meaning}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '16px', width: '100%', marginTop: '10px' }}>
          <button onClick={handleRestart} className="btn btn-secondary" style={{ flex: 1 }}>
            <RotateCcw size={18} />
            もう一度解く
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
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>タイピング練習</span>
        </div>
        <button
          onClick={() => speakEnglish(currentItem.word)}
          className="btn btn-secondary"
          style={{ padding: '8px 12px', color: 'var(--accent-cyan)' }}
          title="発音を聞く"
        >
          <Volume2 size={18} />
        </button>
      </div>

      {/* プログレスバー */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px', color: 'var(--text-secondary)' }}>
          <span>進捗</span>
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

      {/* 日本語問題表示カード */}
      <div className="glass-panel" style={{ padding: '30px', textAlign: 'center', position: 'relative', border: '1px solid rgba(138, 43, 226, 0.2)' }}>
        <button 
          onClick={() => onToggleBookmark(currentItem.word)}
          style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked ? 'var(--warning)' : 'var(--text-muted)' }}
        >
          <Star size={24} fill={isBookmarked ? 'var(--warning)' : 'none'} />
        </button>

        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>日本語訳</span>
        <h2 style={{ fontSize: '1.8rem', color: 'var(--accent-cyan)', marginBottom: '12px', fontWeight: 600 }}>
          {currentItem.meaning || '（訳なし）'}
        </h2>
        {currentItem.notes && (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            補足: {currentItem.notes}
          </p>
        )}
      </div>

      {/* 伏せ字表示 */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', margin: '10px 0' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>スペルヒント ({currentItem.word.length}文字)</span>
        <div style={{ fontSize: '1.8rem', letterSpacing: '2px', fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', fontWeight: 700 }}>
          {getMaskedWord()}
        </div>
      </div>

      {/* 入力フォーム */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '10px' }}>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isSubmitted}
            placeholder="ここに英単語を入力..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck="false"
            style={{
              flex: 1,
              padding: '16px 20px',
              fontSize: '1.2rem',
              background: 'rgba(0, 0, 0, 0.2)',
              border: '2px solid',
              borderColor: isSubmitted 
                ? (isCorrect ? 'var(--success)' : 'var(--error)') 
                : 'rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              color: '#fff',
              outline: 'none',
              fontFamily: 'var(--font-sans)',
              transition: 'var(--transition-fast)'
            }}
          />
          
          {!isSubmitted && (
            <button 
              type="button" 
              onClick={handleShowHint} 
              disabled={hintLevel >= 3}
              className="btn btn-secondary"
              style={{ width: '56px', height: '56px', borderRadius: '12px', padding: 0 }}
              title="ヒントを表示"
            >
              <HelpCircle size={20} />
            </button>
          )}
        </div>

        {!isSubmitted ? (
          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ height: '52px', borderRadius: '12px', fontSize: '1.05rem' }}
            disabled={!inputValue.trim()}
          >
            解答する (Enter)
          </button>
        ) : (
          <button 
            type="button" 
            onClick={handleNext} 
            className="btn"
            style={{ height: '52px', borderRadius: '12px', background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))', color: '#0b0c10', fontSize: '1.05rem', gap: '8px', fontWeight: 700 }}
          >
            {currentIndex < items.length - 1 ? '次の単語へ' : '結果画面へ'}
            <ArrowRight size={18} />
          </button>
        )}
      </form>

      {/* 解答後の正誤表示と例文解説 */}
      {isSubmitted && (
        <div className="fade-in glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px', border: '1px solid', borderColor: isCorrect ? 'rgba(46, 196, 182, 0.2)' : 'rgba(230, 57, 70, 0.2)', background: isCorrect ? 'rgba(46, 196, 182, 0.02)' : 'rgba(230, 57, 70, 0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isCorrect ? (
              <CheckCircle size={24} color="var(--success)" />
            ) : (
              <XCircle size={24} color="var(--error)" />
            )}
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: isCorrect ? 'var(--success)' : 'var(--error)' }}>
              {isCorrect ? '正解！' : '不正解...'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>正解のスペル:</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff', letterSpacing: '0.5px' }}>
              {currentItem.word}
            </div>
            {currentItem.pronunciation && (
              <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                /{currentItem.pronunciation}/
              </span>
            )}
          </div>

          {currentItem.example && (
            <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '12px', fontSize: '0.9rem' }}>
              <div style={{ color: 'var(--text-muted)', marginBottom: '4px', fontSize: '0.8rem' }}>例文:</div>
              <p style={{ fontStyle: 'italic', color: 'var(--text-primary)', marginBottom: '4px' }}>
                "{currentItem.example}"
              </p>
              {currentItem.example_translation && (
                <p style={{ color: 'var(--text-secondary)' }}>
                  {currentItem.example_translation}
                </p>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
