import React from 'react';
import { BookOpen, Award, Search, Zap, Star, BarChart2 } from 'lucide-react';
import { type Category, type LearningHistory } from '../types';


interface DashboardProps {
  categories: Category[];
  history: LearningHistory;
  onSelectCategory: (categoryId: string, mode: 'flashcard' | 'quiz' | 'typing') => void;
  onSelectWeaknessMode: () => void;
  onSelectDictionary: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  categories,
  history,
  onSelectCategory,
  onSelectWeaknessMode,
  onSelectDictionary,
}) => {
  // 統計情報の計算
  let totalWords = 0;
  let learnedWords = 0;
  let totalCorrect = 0;
  let totalIncorrect = 0;
  let totalBookmarked = 0;

  // 各カテゴリごとの進捗情報を格納するオブジェクト
  const categoryStats = categories.reduce((acc, cat) => {
    let catLearned = 0;
    cat.items.forEach(item => {
      const key = `${cat.id}:${item.word}`;
      const record = history[key];
      if (record) {
        if (record.correctCount > 0 || record.incorrectCount > 0) {
          catLearned++;
          totalCorrect += record.correctCount;
          totalIncorrect += record.incorrectCount;
        }
        if (record.isBookmarked) {
          totalBookmarked++;
        }
      }
    });

    totalWords += cat.items.length;
    learnedWords += catLearned;

    acc[cat.id] = {
      total: cat.items.length,
      learned: catLearned,
      percent: cat.items.length > 0 ? Math.round((catLearned / cat.items.length) * 100) : 0
    };
    return acc;
  }, {} as Record<string, { total: number; learned: number; percent: number }>);

  // 全体正解率
  const totalAttempts = totalCorrect + totalIncorrect;
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  // 苦手単語数（不正解が1回以上ある単語）の計算
  const weaknessCount = Object.keys(history).filter(key => {
    const record = history[key];
    return record.incorrectCount > 0;
  }).length;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* ヒーローセクション */}
      <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-50px', left: '-50px', width: '200px', height: '200px', borderRadius: '50%', background: 'rgba(102, 252, 241, 0.05)', filter: 'blur(40px)' }}></div>
        <div style={{ position: 'absolute', bottom: '-50px', right: '-50px', width: '200px', height: '200px', borderRadius: '50%', background: 'rgba(138, 43, 226, 0.1)', filter: 'blur(40px)' }}></div>
        
        <h1 style={{ fontSize: '3rem', marginBottom: '12px', background: 'linear-gradient(to right, #66fcf1, #8a2be2, #ff007f)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 800 }}>
          DD English Studio
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto 24px' }}>
          フォルダ内の英単語・英熟語Excelファイルから自動構築されたパーソナライズ学習環境です。
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
          <button onClick={onSelectDictionary} className="btn btn-secondary">
            <Search size={18} />
            単語・熟語の検索 / 一覧
          </button>
          {weaknessCount > 0 && (
            <button onClick={onSelectWeaknessMode} className="btn btn-primary pulse-active">
              <Zap size={18} />
              苦手克服モード ({weaknessCount}語)
            </button>
          )}
        </div>
      </div>

      {/* 統計セクション */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(102, 252, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-cyan)' }}>
            <BookOpen size={24} />
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>総登録単語数</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>{totalWords} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>語</span></div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(138, 43, 226, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-purple)' }}>
            <BarChart2 size={24} />
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>学習着手数</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
              {learnedWords} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>/ {totalWords} ({totalWords > 0 ? Math.round((learnedWords/totalWords)*100) : 0}%)</span>
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(46, 196, 182, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--success)' }}>
            <Award size={24} />
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>平均正解率</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--success)' }}>{overallAccuracy}%</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(255, 183, 3, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)' }}>
            <Star size={24} />
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>お気に入り数</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>{totalBookmarked} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>語</span></div>
          </div>
        </div>
      </div>

      {/* カテゴリ選択セクション */}
      <div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <BookOpen size={22} color="var(--accent-cyan)" />
          学習カテゴリの選択
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px' }}>
          {categories.map(category => {
            const stats = categoryStats[category.id] || { total: 0, learned: 0, percent: 0 };
            return (
              <div key={category.id} className="glass-panel glass-panel-hover" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '220px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ 
                      fontSize: '0.75rem', 
                      fontWeight: 700, 
                      padding: '4px 8px', 
                      borderRadius: '4px', 
                      background: category.type === 'word' ? 'rgba(102, 252, 241, 0.1)' : 'rgba(255, 0, 127, 0.1)',
                      color: category.type === 'word' ? 'var(--accent-cyan)' : 'var(--accent-magenta)',
                      textTransform: 'uppercase'
                    }}>
                      {category.type === 'word' ? '単語' : '熟語'}
                    </span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      全 {stats.total} 語
                    </span>
                  </div>
                  
                  <h3 style={{ fontSize: '1.25rem', marginBottom: '8px', color: 'var(--text-primary)' }}>{category.name}</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {category.file}
                  </p>
                </div>

                {/* プログレスバー */}
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>進捗率: {stats.percent}%</span>
                    <span style={{ color: 'var(--text-muted)' }}>{stats.learned} / {stats.total} 語</span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ 
                      width: `${stats.percent}%`, 
                      height: '100%', 
                      background: category.type === 'word' ? 'linear-gradient(to right, var(--accent-cyan), #45f3ff)' : 'linear-gradient(to right, var(--accent-magenta), var(--accent-purple))',
                      borderRadius: '3px',
                      transition: 'width 0.8s ease'
                    }}></div>
                  </div>
                </div>

                {/* 学習開始ボタン群 */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  <button 
                    onClick={() => onSelectCategory(category.id, 'flashcard')} 
                    className="btn btn-secondary" 
                    style={{ padding: '8px 4px', fontSize: '0.8rem' }}
                    title="暗記カードで学習"
                  >
                    暗記カード
                  </button>
                  <button 
                    onClick={() => onSelectCategory(category.id, 'quiz')} 
                    className="btn btn-secondary" 
                    style={{ padding: '8px 4px', fontSize: '0.8rem' }}
                    title="4択クイズで学習"
                  >
                    4択クイズ
                  </button>
                  <button 
                    onClick={() => onSelectCategory(category.id, 'typing')} 
                    className="btn btn-secondary" 
                    style={{ padding: '8px 4px', fontSize: '0.8rem' }}
                    title="スペルタイピングで学習"
                  >
                    タイピング
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
