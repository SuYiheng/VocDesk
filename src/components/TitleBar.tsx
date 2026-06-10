import { Minus, X, Settings, BookOpen, RotateCcw, Star } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import styles from './TitleBar.module.css';

interface TitleBarProps {
  onOpenSettings: () => void;
}

export function TitleBar({ onOpenSettings }: TitleBarProps) {
  const mode = useAppStore((s) => s.mode);
  const setMode = useAppStore((s) => s.setMode);
  const dueCount = useAppStore((s) => s.getDueCount());
  const vocabCount = useAppStore((s) => s.vocabList.length);

  return (
    <div className={styles.bar}>
      <div className={styles.drag} />
      <div className={styles.left}>
        <span className={styles.logo}>VocDesk</span>
        <div className={styles.tabs}>
          <button
            className={mode === 'learn' ? styles.tabActive : styles.tab}
            onClick={() => setMode('learn')}
          >
            <BookOpen size={14} />
            单词
          </button>
          <button
            className={mode === 'review' ? styles.tabActive : styles.tab}
            onClick={() => setMode('review')}
          >
            <RotateCcw size={14} />
            回顾
            {dueCount > 0 && <span className={styles.badge}>{dueCount}</span>}
          </button>
          <button
            className={mode === 'vocab' ? styles.tabActive : styles.tab}
            onClick={() => setMode('vocab')}
          >
            <Star size={14} />
            生词本
            {vocabCount > 0 && <span className={styles.vocabBadge}>{vocabCount}</span>}
          </button>
        </div>
      </div>
      <div className={styles.actions}>
        <button className={styles.iconBtn} onClick={onOpenSettings} title="设置">
          <Settings size={16} />
        </button>
        <button
          className={styles.iconBtn}
          onClick={() => window.electronAPI?.minimize()}
          title="最小化"
        >
          <Minus size={16} />
        </button>
        <button
          className={`${styles.iconBtn} ${styles.closeBtn}`}
          onClick={() => window.electronAPI?.close()}
          title="关闭"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
