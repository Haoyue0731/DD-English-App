import React, { useState, useMemo } from 'react';
import { ArrowLeft, Search, Star, Volume2, ChevronDown, ChevronUp, X, Filter } from 'lucide-react';
import { type Category, type WordItem, type WordHistory } from '../types';

interface DictionaryProps {
  categories: Category[];
  savedHistory: Record<string, WordHistory>;
  onToggleBookmark: (categoryId: string, word: string) => void;
  onBack: () => void;
}

export const Dictionary: React.FC<DictionaryProps> = ({
  categories,
  savedHistory,
  onToggleBookmark,
  onBack,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [expandedWord, setExpandedWord] = useState<string | null>(null);

  // 音声発音
  const speakEnglish = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  };

  // 全単語のフラットリストの生成（カテゴリIDを保持）
  const allItemsWithMeta = useMemo(() => {
    const list: { item: WordItem; categoryId: string; categoryName: string }[] = [];
    categories.forEach(cat => {
      cat.items.forEach(item => {
        list.push({
          item,
          categoryId: cat.id,
          categoryName: cat.name,
        });
      });
    });
    return list;
  }, [categories]);

  // フィルタリング・検索の適用
  const filteredItems = useMemo(() => {
    return allItemsWithMeta.filter(({ item, categoryId }) => {
      // 1. カテゴリフィルター
      if (selectedCategory !== 'all' && categoryId !== selectedCategory) {
        return false;
      }

      const wordKey = `${categoryId}:${item.word}`;
      const isBookmarked = !!savedHistory[wordKey]?.isBookmarked;

      // 2. ブックマークフィルター
      if (showBookmarkedOnly && !isBookmarked) {
        return false;
      }

      // 3. 検索キーワードフィルター
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        const wordMatch = item.word.toLowerCase().includes(query);
        const meaningMatch = item.meaning.toLowerCase().includes(query);
        const notesMatch = item.notes?.toLowerCase().includes(query) || false;
        
        return wordMatch || meaningMatch || notesMatch;
      }

      return true;
    });
  }, [allItemsWithMeta, searchQuery, selectedCategory, showBookmarkedOnly, savedHistory]);

  const toggleExpand = (wordKey: string) => {
    if (expandedWord === wordKey) {
      setExpandedWord(null);
    } else {
      setExpandedWord(wordKey);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* ヘッダー */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button onClick={onBack} className="btn btn-secondary">
          <ArrowLeft size={18} />
          ダッシュボードへ
        </button>
        <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>単語・熟語 辞書一覧</h2>
        <div style={{ width: '100px' }}></div> {/* レイアウトバランス用 */}
      </div>

      {/* 検索・フィルターパネル */}
      <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* 検索入力欄 */}
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={20} color="var(--text-muted)" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="英単語、日本語訳、意味で検索..."
            style={{
              width: '100%',
              padding: '14px 44px 14px 48px',
              fontSize: '1rem',
              background: 'rgba(0, 0, 0, 0.2)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '10px',
              color: '#fff',
              outline: 'none',
            }}
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* フィルターコントロール */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
          
          {/* カテゴリ選択 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '240px', flex: 1 }}>
            <Filter size={16} color="var(--text-muted)" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{
                flex: 1,
                padding: '10px',
                background: 'rgba(31, 40, 51, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '0.9rem',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="all">すべてのカテゴリ</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.items.length}語)
                </option>
              ))}
            </select>
          </div>

          {/* ブックマークのみトグル */}
          <button
            onClick={() => setShowBookmarkedOnly(!showBookmarkedOnly)}
            className="btn"
            style={{
              padding: '10px 16px',
              fontSize: '0.9rem',
              background: showBookmarkedOnly ? 'rgba(255, 183, 3, 0.15)' : 'rgba(255, 255, 255, 0.03)',
              border: '1px solid',
              borderColor: showBookmarkedOnly ? 'var(--warning)' : 'rgba(255, 255, 255, 0.1)',
              color: showBookmarkedOnly ? 'var(--warning)' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Star size={16} fill={showBookmarkedOnly ? 'var(--warning)' : 'none'} />
            お気に入りのみ表示
          </button>
        </div>
      </div>

      {/* 検索結果統計 */}
      <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
        <span>検索結果: <strong>{filteredItems.length}</strong> 件</span>
        {searchQuery && <span>キーワード「{searchQuery}」</span>}
      </div>

      {/* リスト一覧 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredItems.length > 0 ? (
          filteredItems.map(({ item, categoryId, categoryName }) => {
            const wordKey = `${categoryId}:${item.word}`;
            const isExpanded = expandedWord === wordKey;
            const isBookmarked = !!savedHistory[wordKey]?.isBookmarked;

            return (
              <div 
                key={wordKey} 
                className="glass-panel" 
                style={{ 
                  borderRadius: '12px', 
                  border: isExpanded ? '1px solid rgba(102, 252, 241, 0.25)' : '1px solid rgba(255,255,255,0.05)',
                  overflow: 'hidden'
                }}
              >
                {/* 行ヘッダー（常に表示） */}
                <div 
                  onClick={() => toggleExpand(wordKey)}
                  style={{ 
                    padding: '16px 20px', 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    cursor: 'pointer',
                    background: isExpanded ? 'rgba(255, 255, 255, 0.01)' : 'transparent',
                    userSelect: 'none'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: 0, paddingRight: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '1.2rem', fontWeight: 700, color: '#fff', wordBreak: 'break-word' }}>
                        {item.word}
                      </span>
                      {item.pronunciation && (
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          /{item.pronunciation}/
                        </span>
                      )}
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>
                        {categoryName}
                      </span>
                    </div>
                    
                    {!isExpanded && (
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.meaning}
                      </span>
                    )}
                  </div>

                  {/* アクションボタン群 */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => speakEnglish(item.word)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-cyan)', padding: '6px' }}
                      title="発音を聞く"
                    >
                      <Volume2 size={18} />
                    </button>
                    <button
                      onClick={() => onToggleBookmark(categoryId, item.word)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked ? 'var(--warning)' : 'var(--text-muted)', padding: '6px' }}
                      title="お気に入りトグル"
                    >
                      <Star size={18} fill={isBookmarked ? 'var(--warning)' : 'none'} />
                    </button>
                    <div style={{ color: 'var(--text-muted)', padding: '6px', cursor: 'pointer' }} onClick={() => toggleExpand(wordKey)}>
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>
                </div>

                {/* 詳細パネル（展開時のみ表示） */}
                {isExpanded && (
                  <div className="fade-in" style={{ padding: '0 20px 20px 20px', borderTop: '1px solid rgba(255, 255, 255, 0.03)', background: 'rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '16px' }}>
                      
                      {/* 日本語訳 */}
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>意味</div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--accent-cyan)' }}>{item.meaning}</div>
                      </div>

                      {/* 補足 */}
                      {item.notes && (
                        <div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>補足情報</div>
                          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{item.notes}</div>
                        </div>
                      )}

                      {/* 例文 */}
                      {item.example && (
                        <div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>例文</div>
                          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                            <p style={{ fontStyle: 'italic', fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                              "{item.example}"
                            </p>
                            {item.example_translation && (
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                {item.example_translation}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 学習履歴 */}
                      {savedHistory[wordKey] && (
                        <div style={{ display: 'flex', gap: '16px', fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '10px' }}>
                          <span>正解回数: <strong style={{ color: 'var(--success)' }}>{savedHistory[wordKey].correctCount}</strong></span>
                          <span>不正解回数: <strong style={{ color: 'var(--error)' }}>{savedHistory[wordKey].incorrectCount}</strong></span>
                          {savedHistory[wordKey].lastAttempted && (
                            <span>最終学習日: {new Date(savedHistory[wordKey].lastAttempted!).toLocaleDateString()}</span>
                          )}
                        </div>
                      )}

                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            一致する英単語・英熟語が見つかりませんでした。
          </div>
        )}
      </div>

    </div>
  );
};
