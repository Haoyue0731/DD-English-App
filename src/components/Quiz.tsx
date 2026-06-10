import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Volume2, Star, CheckCircle2, XCircle, RotateCcw, Home, Award } from 'lucide-react';
import { type WordItem, type WordHistory } from '../types';

interface QuizProps {
  categoryName: string;
  categoryId: string;
  items: WordItem[];
  allItems: WordItem[]; // 全体からダミー選択肢を補填するために使用
  savedHistory: Record<string, WordHistory>;
  onSaveHistory: (word: string, isCorrect: boolean) => void;
  onToggleBookmark: (word: string) => void;
  onBack: () => void;
}

export const Quiz: React.FC<QuizProps> = ({
  categoryName,
  categoryId,
  items,
  allItems,
  savedHistory,
  onSaveHistory,
  onToggleBookmark,
  onBack,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [choices, setChoices] = useState<string[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10); // 制限時間10秒
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongItems, setWrongItems] = useState<WordItem[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [autoPlaySound, setAutoPlaySound] = useState(true);

  const timerRef = useRef<any>(null);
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

  // 4択の選択肢を生成するロジック
  const generateChoices = (correctAnswer: string) => {
    if (!correctAnswer) return ['（訳なし）', 'ダミー1', 'ダミー2', 'ダミー3'];

    const uniqueAnswers = new Set<string>();
    uniqueAnswers.add(correctAnswer);

    // 1. 同一カテゴリから補填
    const categoryMeanings = items
      .map(item => item.meaning.trim())
      .filter(m => m !== '' && m !== correctAnswer);
    
    // 2. それでも足りない場合は全体から補填
    const allMeanings = allItems
      .map(item => item.meaning.trim())
      .filter(m => m !== '' && m !== correctAnswer);

    const pool = [...categoryMeanings, ...allMeanings];

    // ランダムに3つのダミーを選択
    while (uniqueAnswers.size < 4 && pool.length > 0) {
      const randomIndex = Math.floor(Math.random() * pool.length);
      const dummy = pool[randomIndex];
      if (dummy) {
        uniqueAnswers.add(dummy);
      }
      pool.splice(randomIndex, 1); // 重複を避けるためプールから削除
    }

    // 補填が足りない場合のプレースホルダー
    while (uniqueAnswers.size < 4) {
      uniqueAnswers.add(`ダミー選択肢 ${uniqueAnswers.size}`);
    }

    // 配列にしてシャッフル
    return Array.from(uniqueAnswers).sort(() => Math.random() - 0.5);
  };

  // 問題切り替え時のセットアップ
  useEffect(() => {
    if (currentItem && !isFinished) {
      setChoices(generateChoices(currentItem.meaning));
      setSelectedChoice(null);
      setIsAnswered(false);
      setTimeLeft(10);

      if (autoPlaySound) {
        speakEnglish(currentItem.word);
      }
    }
  }, [currentIndex, isFinished]);

  // タイマー処理
  useEffect(() => {
    if (isFinished || isAnswered) return;

    if (timeLeft === 0) {
      // 時間切れ = 不正解扱い
      handleAnswer('');
      return;
    }

    timerRef.current = setTimeout(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeLeft, isAnswered, isFinished]);

  // 解答処理
  const handleAnswer = (choice: string) => {
    if (isAnswered) return;
    
    if (timerRef.current) clearTimeout(timerRef.current);
    
    setSelectedChoice(choice);
    setIsAnswered(true);

    const isCorrect = choice.trim() === currentItem.meaning.trim();

    onSaveHistory(currentItem.word, isCorrect);

    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
      const newCombo = combo + 1;
      setCombo(newCombo);
      if (newCombo > maxCombo) {
        setMaxCombo(newCombo);
      }
    } else {
      setCombo(0);
      setWrongItems(prev => [...prev, currentItem]);
    }

    // 解答時に発音（自動発音がONかつ出題時にまだ発音していない場合、または復習として再度発音）
    if (!autoPlaySound) {
      // ユーザーの正誤確認のために発音
      speakEnglish(currentItem.word);
    }
  };

  // 次の問題へ
  const handleNext = () => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setIsFinished(true);
    }
  };

  // クイズのリセット
  const handleRestart = () => {
    setCurrentIndex(0);
    setCorrectCount(0);
    setCombo(0);
    setMaxCombo(0);
    setWrongItems([]);
    setIsFinished(false);
  };

  // 終了画面
  if (isFinished) {
    const scorePercent = items.length > 0 ? Math.round((correctCount / items.length) * 100) : 0;

    return (
      <div className="glass-panel fade-in" style={{ padding: '40px', maxWidth: '600px', margin: '30px auto', display: 'flex', flexDirection: 'column', gap: '24px', alignItems: 'center' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(102, 252, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-cyan)' }}>
          <Award size={36} />
        </div>
        
        <h2 style={{ fontSize: '2rem', color: 'var(--accent-cyan)', textAlign: 'center' }}>クイズ結果</h2>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>{categoryName} のクイズが完了しました。</p>

        {/* スコア統計 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', width: '100%', margin: '10px 0' }}>
          <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>正解数</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--success)' }}>{correctCount} / {items.length}</div>
          </div>
          <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>正解率</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-blue)' }}>{scorePercent}%</div>
          </div>
          <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>最大コンボ</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--warning)' }}>{maxCombo}</div>
          </div>
        </div>

        {/* 間違えた単語リスト（復習用） */}
        {wrongItems.length > 0 && (
          <div style={{ width: '100%', textAlign: 'left' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '12px', color: 'var(--text-primary)' }}>復習が必要な単語 ({wrongItems.length}語)</h3>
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
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>4択クイズ</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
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

      {/* プログレスとタイマー */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-secondary)' }}>問題: {currentIndex + 1} / {items.length}</span>
          
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {combo > 1 && (
              <span style={{ 
                color: 'var(--accent-magenta)', 
                fontWeight: 700, 
                fontSize: '0.9rem', 
                background: 'rgba(255, 0, 127, 0.1)', 
                padding: '2px 8px', 
                borderRadius: '12px',
                animation: 'pulse-cyan 1s infinite'
              }}>
                {combo} COMBO!
              </span>
            )}
            <span style={{ 
              color: timeLeft <= 3 ? 'var(--error)' : 'var(--accent-cyan)', 
              fontWeight: 700,
              fontSize: '1rem',
              fontFamily: 'var(--font-mono)'
            }}>
              残り時間: {timeLeft}s
            </span>
          </div>
        </div>
        
        {/* 進行状況バー */}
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

      {/* 出題カード */}
      <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', position: 'relative', border: '1px solid rgba(102, 252, 241, 0.15)' }}>
        <button 
          onClick={() => onToggleBookmark(currentItem.word)}
          style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked ? 'var(--warning)' : 'var(--text-muted)' }}
        >
          <Star size={24} fill={isBookmarked ? 'var(--warning)' : 'none'} />
        </button>

        <button
          onClick={() => speakEnglish(currentItem.word)}
          style={{ position: 'absolute', top: '20px', left: '20px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-cyan)' }}
        >
          <Volume2 size={24} />
        </button>

        <h1 style={{ fontSize: '2.5rem', marginBottom: '8px', wordBreak: 'break-word', color: '#fff' }}>
          {currentItem.word}
        </h1>
        {currentItem.pronunciation && (
          <p style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '1rem' }}>
            /{currentItem.pronunciation}/
          </p>
        )}
      </div>

      {/* 4つの選択肢 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {choices.map((choice, index) => {
          let btnStyle: React.CSSProperties = {
            width: '100%',
            padding: '16px 20px',
            textAlign: 'left',
            fontSize: '1rem',
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '12px',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            transition: 'var(--transition-fast)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          };

          const isCorrectChoice = choice.trim() === currentItem.meaning.trim();
          
          if (isAnswered) {
            if (isCorrectChoice) {
              // 正解の選択肢は常に緑
              btnStyle.background = 'rgba(46, 196, 182, 0.15)';
              btnStyle.borderColor = 'var(--success)';
              btnStyle.color = 'var(--success)';
            } else if (selectedChoice === choice) {
              // 自分が選んで間違えた選択肢は赤
              btnStyle.background = 'rgba(230, 57, 70, 0.15)';
              btnStyle.borderColor = 'var(--error)';
              btnStyle.color = 'var(--error)';
            } else {
              // それ以外の選択肢は非活性風
              btnStyle.opacity = 0.5;
              btnStyle.cursor = 'default';
            }
          } else {
            // ホバー時のエフェクトはインラインCSSだと難しいため、通常はJSで管理
          }

          return (
            <button
              key={index}
              style={btnStyle}
              onClick={() => handleAnswer(choice)}
              disabled={isAnswered}
            >
              <span>{choice}</span>
              {isAnswered && isCorrectChoice && <CheckCircle2 size={18} color="var(--success)" />}
              {isAnswered && selectedChoice === choice && !isCorrectChoice && <XCircle size={18} color="var(--error)" />}
            </button>
          );
        })}
      </div>

      {/* 下部フィードバックと「次へ」ボタン */}
      {isAnswered && (
        <div className="fade-in glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', border: '1px solid rgba(255, 255, 255, 0.05)', background: 'rgba(255, 255, 255, 0.01)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, color: selectedChoice === currentItem.meaning ? 'var(--success)' : 'var(--error)' }}>
              {selectedChoice === currentItem.meaning ? '正解！' : selectedChoice === '' ? '時間切れ！' : '不正解...'}
            </span>
            <button onClick={handleNext} className="btn btn-primary" style={{ padding: '8px 20px' }}>
              {currentIndex < items.length - 1 ? '次の問題へ' : '結果を見る'}
            </button>
          </div>
          
          {/* 例文表示 */}
          {currentItem.example && (
            <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '10px', fontSize: '0.85rem' }}>
              <p style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                "{currentItem.example}"
              </p>
              {currentItem.example_translation && (
                <p style={{ color: 'var(--text-muted)' }}>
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
