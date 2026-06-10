import { useEffect, useCallback, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  Star,
  StarOff,
  Eye,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { speakWord } from '@/services/tts';
import { useMinimalWindowFit } from '@/hooks/useMinimalWindowFit';
import { useMinimalWindowDrag } from '@/hooks/useMinimalWindowDrag';
import { minimalFitControl } from '@/hooks/minimalFitControl';
import {
  getMinimalCardBackground,
  shouldUseMinimalPanelGlass,
} from '@/utils/glassStyle';
import styles from './WordCard.module.css';

interface WordCardProps {
  suspendMinimalFit?: boolean;
}

export function WordCard({ suspendMinimalFit = false }: WordCardProps) {
  const settings = useAppStore((s) => s.settings);
  const minimalActive = useAppStore((s) => s.minimalActive);
  const setMinimalActive = useAppStore((s) => s.setMinimalActive);
  const mode = useAppStore((s) => s.mode);
  const currentBook = useAppStore((s) => s.currentBook);
  const wordIndex = useAppStore((s) => s.wordIndex);
  const reviewIndex = useAppStore((s) => s.reviewIndex);
  const reviewQueue = useAppStore((s) => s.reviewQueue);
  const revealed = useAppStore((s) => s.revealed);
  const reveal = useAppStore((s) => s.reveal);
  const nextWord = useAppStore((s) => s.nextWord);
  const prevWord = useAppStore((s) => s.prevWord);
  const vocabList = useAppStore((s) => s.vocabList);
  const addToVocab = useAppStore((s) => s.addToVocab);
  const removeCurrentFromVocab = useAppStore((s) => s.removeCurrentFromVocab);
  const getCurrentWord = useAppStore((s) => s.getCurrentWord);
  const reviewRemembered = useAppStore((s) => s.reviewRemembered);
  const reviewForgotten = useAppStore((s) => s.reviewForgotten);
  const nextReview = useAppStore((s) => s.nextReview);
  const prevReview = useAppStore((s) => s.prevReview);

  const word = getCurrentWord();
  const minimalMode = minimalActive && mode !== 'vocab';

  const [minimalToast, setMinimalToast] = useState<string | null>(null);

  const minimalRef = useMinimalWindowFit(minimalMode, suspendMinimalFit, [
    mode,
    currentBook?.id,
    word?.id,
    word?.word,
    word?.translation,
    word?.phonetic,
    word?.examples.length,
    reviewQueue.length,
    minimalToast,
  ]);

  const showMinimalToast = useCallback((message: string) => {
    setMinimalToast(message);
  }, []);

  useEffect(() => {
    if (!minimalToast) return;
    const timer = window.setTimeout(() => setMinimalToast(null), 1000);
    return () => window.clearTimeout(timer);
  }, [minimalToast]);

  const handleAddToVocab = useCallback(() => {
    if (addToVocab() && minimalMode) showMinimalToast('已加入生词本');
  }, [addToVocab, minimalMode, showMinimalToast]);

  const handleRemoveFromVocab = useCallback(() => {
    if (removeCurrentFromVocab() && minimalMode) showMinimalToast('已从生词本移除');
  }, [removeCurrentFromVocab, minimalMode, showMinimalToast]);

  const handleReveal = useCallback(() => {
    if (!word || revealed) return;
    reveal();
    speakWord(word.word);
  }, [word, revealed, reveal]);

  useMinimalWindowDrag(minimalMode, minimalRef, handleReveal);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;

      switch (e.key) {
        case ' ':
        case 'Enter':
          e.preventDefault();
          if (!revealed) {
            handleReveal();
          } else if (word) {
            speakWord(word.word);
          }
          break;
        case 'ArrowRight':
          e.preventDefault();
          mode === 'learn' ? nextWord() : nextReview();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          mode === 'learn' ? prevWord() : prevReview();
          break;
        case 's':
        case 'S':
          if (mode === 'learn') handleAddToVocab();
          break;
        case 'd':
        case 'D':
          if (mode === 'learn') handleRemoveFromVocab();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          minimalFitControl.forceResume();
          setMinimalActive(!minimalActive);
          break;
        case '1':
          if (mode === 'review' && revealed) reviewRemembered();
          break;
        case '2':
          if (mode === 'review' && revealed) reviewForgotten();
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    mode,
    revealed,
    word,
    minimalActive,
    handleReveal,
    nextWord,
    prevWord,
    handleAddToVocab,
    handleRemoveFromVocab,
    setMinimalActive,
    nextReview,
    prevReview,
    reviewRemembered,
    reviewForgotten,
  ]);

  const minimalPanelGlass = shouldUseMinimalPanelGlass(settings);
  const wordTextStyle: React.CSSProperties = { color: settings.wordColor };
  const translationTextStyle: React.CSSProperties = { color: settings.translationColor };
  const minimalCardStyle: React.CSSProperties = {
    background: getMinimalCardBackground(settings),
    backdropFilter: settings.backgroundMode === 'image' ? 'blur(14px)' : undefined,
    WebkitBackdropFilter: settings.backgroundMode === 'image' ? 'blur(14px)' : undefined,
  };

  const renderMinimalShell = (body: React.ReactNode) => (
    <div
      ref={minimalRef}
      className={styles.minimalCard}
      style={minimalCardStyle}
      title="拖动任意位置移动窗口"
    >
      <div className={styles.minimalBody} data-minimal-body>
        {body}
      </div>
      {minimalToast && <div className={styles.minimalToast}>{minimalToast}</div>}
    </div>
  );

  if (minimalMode) {
    if (mode === 'learn' && !currentBook) {
      return renderMinimalShell(
        <div className={`${styles.wordArea} ${styles.wordAreaGlass}`}>
          <p className={styles.minimalStatus}>加载单词书中...</p>
          <p className={styles.minimalHint}>请稍候</p>
        </div>
      );
    }

    if (mode === 'review' && reviewQueue.length === 0) {
      return renderMinimalShell(
        <div className={`${styles.wordArea} ${styles.wordAreaGlass}`}>
          <p className={styles.minimalStatus}>暂无待复习单词</p>
          <p className={styles.minimalHint}>按 M 退出极简模式</p>
        </div>
      );
    }

    if (!word) {
      return renderMinimalShell(
        <div className={`${styles.wordArea} ${styles.wordAreaGlass}`}>
          <p className={styles.minimalStatus}>加载中...</p>
        </div>
      );
    }
  } else {
    if (mode === 'learn' && !currentBook) {
      return (
        <div className={styles.empty}>
          <p>请先选择一本单词书</p>
          <p className={styles.hint}>支持 JSON 格式，可点击导入按钮添加</p>
        </div>
      );
    }

    if (mode === 'review' && reviewQueue.length === 0) {
      return (
        <div className={styles.empty}>
          <p>暂无待复习单词</p>
          <p className={styles.hint}>将单词加入生词本后，将按艾宾浩斯曲线提醒复习</p>
        </div>
      );
    }

    if (!word) {
      return (
        <div className={styles.empty}>
          <p>加载中...</p>
        </div>
      );
    }
  }

  const inVocab = vocabList.some((v) => v.wordId === word.id);
  const total = mode === 'learn' ? currentBook!.words.length : reviewQueue.length;
  const index = mode === 'learn' ? wordIndex : reviewIndex;
  const isImageBg =
    settings.backgroundMode === 'image' && Boolean(settings.backgroundImage);
  const wordAreaGlass = minimalMode ? minimalPanelGlass : isImageBg;

  const wordArea = (
    <div
      data-minimal-click={minimalMode ? true : undefined}
      className={`${styles.wordArea} ${wordAreaGlass ? styles.wordAreaGlass : ''} ${!revealed ? styles.clickable : ''}`}
      onClick={minimalMode ? undefined : handleReveal}
      title="点击或按空格显示释义并发音"
    >
      <h1
        className={`${styles.word} ${wordAreaGlass ? styles.wordOnGlass : ''}`}
        style={wordTextStyle}
      >
        {word.word}
      </h1>
      {word.phonetic && <span className={styles.phonetic}>{word.phonetic}</span>}
      {!revealed && (
        <div className={styles.tapHint}>
          <Eye size={14} />
          点击或按空格查看释义
        </div>
      )}
    </div>
  );

  const minimalDetail = (
    <div
      key={word.id}
      data-minimal-detail
      className={`${styles.detail} ${minimalPanelGlass ? styles.detailGlass : ''} ${styles.minimalDetail} ${
        revealed ? styles.minimalDetailVisible : styles.minimalDetailHidden
      }`}
      aria-hidden={!revealed}
    >
      {revealed && (
        <div
          className={`${styles.translation} ${styles.translationGlass}`}
          style={translationTextStyle}
        >
          {word.translation}
        </div>
      )}
      <span data-minimal-measure className={styles.minimalMeasure}>
        {word.translation}
      </span>
    </div>
  );

  const detail =
    !minimalMode &&
    revealed && (
      <div className={`${styles.detail} ${wordAreaGlass ? styles.detailGlass : ''}`}>
        <div
          className={`${styles.translation} ${wordAreaGlass ? styles.translationGlass : ''}`}
          style={translationTextStyle}
        >
          {word.translation}
        </div>
        {word.examples.length > 0 && (
          <ul className={styles.examples}>
            {word.examples.map((ex, i) => (
              <li key={i}>
                <p className={styles.exEn}>{ex.en}</p>
                {ex.zh && <p className={styles.exZh}>{ex.zh}</p>}
              </li>
            ))}
          </ul>
        )}
        <button
          className={styles.speakBtn}
          onClick={() => speakWord(word.word)}
          title="快捷键：空格 / 回车"
        >
          <Volume2 size={15} />
          再次发音
        </button>
      </div>
    );

  if (minimalMode) {
    return renderMinimalShell(
      <>
        {wordArea}
        {minimalDetail}
      </>
    );
  }

  return (
    <div className={styles.card}>
      <div className={styles.counter}>
        {index + 1} / {total}
      </div>

      {wordArea}
      {detail}

      <div className={styles.footer}>
        <div className={styles.toolbar}>
          <button
            className={styles.navBtn}
            onClick={mode === 'learn' ? prevWord : prevReview}
            disabled={index === 0}
          >
            <ChevronLeft size={18} />
          </button>

          {mode === 'learn' && (
            <button
              className={`${styles.vocabBtn} ${inVocab ? styles.inVocab : ''}`}
              onClick={addToVocab}
              disabled={inVocab}
              title="快捷键 S"
            >
              {inVocab ? <Star size={16} /> : <StarOff size={16} />}
              {inVocab ? '已加入生词本' : '加入生词本'}
            </button>
          )}

          {mode === 'review' && revealed && (
            <div className={styles.reviewBtns}>
              <button className={styles.forgotBtn} onClick={reviewForgotten}>
                忘了 (2)
              </button>
              <button className={styles.rememberBtn} onClick={reviewRemembered}>
                记住了 (1)
              </button>
            </div>
          )}

          <button
            className={styles.navBtn}
            onClick={mode === 'learn' ? nextWord : nextReview}
            disabled={index >= total - 1}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className={styles.shortcuts}>
          空格/回车：显示释义 / 再次发音 · ←→：切换 · S：加入生词本 · D：移出生词本 · M：极简模式
        </div>
      </div>
    </div>
  );
}
