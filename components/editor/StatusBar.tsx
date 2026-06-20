"use client";

/**
 * components/editor/StatusBar.tsx
 * Bottom status bar — word count, reading time, font, citations, word goal, AI status.
 */
import React, { memo, useState, useRef, useEffect } from 'react';
import { Loader2, BookOpen, Clock, Type, FileText, Target } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';

interface StatusBarProps {
  wordCount:     number;
  fontFamily:    string;
  fontSize:      number;
  citationCount: number;
  isAILoading:   boolean;
}

function readingTime(words: number): string {
  const mins = Math.max(1, Math.round(words / 200));
  return `${mins} mnt baca`;
}

function GoalPopover({ onSet, onClose }: { onSet: (n: number) => void; onClose: () => void }) {
  const [val, setVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  return (
    <div className="absolute bottom-8 left-0 z-50 bg-slate-800 border border-white/10 rounded-xl shadow-xl p-3 w-48"
      onClick={(e) => e.stopPropagation()}>
      <p className="text-[10px] text-slate-400 mb-2 font-medium">Target kata</p>
      <div className="flex gap-1.5">
        <input ref={inputRef} type="number" value={val} onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && +val > 0) { onSet(+val); onClose(); } if (e.key === 'Escape') onClose(); }}
          placeholder="mis. 5000"
          className="flex-1 bg-slate-700 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400 placeholder-slate-500" />
        <button onClick={() => { if (+val > 0) { onSet(+val); onClose(); } }}
          className="px-2 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded-lg transition-colors">
          Set
        </button>
      </div>
      {useUIStore.getState().wordGoal > 0 && (
        <button onClick={() => { onSet(0); onClose(); }}
          className="mt-2 w-full text-[10px] text-red-400 hover:text-red-300 transition-colors">
          Hapus target
        </button>
      )}
    </div>
  );
}

export const StatusBar = memo(function StatusBar({
  wordCount, fontFamily, fontSize, citationCount, isAILoading,
}: StatusBarProps) {
  const { wordGoal, setWordGoal } = useUIStore();
  const [showGoalPop, setShowGoalPop] = useState(false);

  const pct = wordGoal > 0 ? Math.min(100, Math.round((wordCount / wordGoal) * 100)) : 0;
  const goalColor = pct >= 100 ? '#10b981' : pct >= 70 ? '#6366f1' : '#3b82f6';

  // Close popover on outside click
  useEffect(() => {
    if (!showGoalPop) return;
    const h = () => setShowGoalPop(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [showGoalPop]);

  return (
    <div className="h-7 bg-[#1E3F73] flex items-center px-4 gap-0 shrink-0 text-[10px] text-white/70 select-none relative">

      <div className="flex items-center gap-1 pr-3 border-r border-white/10">
        <FileText className="w-2.5 h-2.5 text-white/50" />
        <span className="text-white/90 font-medium">{wordCount.toLocaleString('id')}</span>
        <span>kata</span>
      </div>

      <div className="flex items-center gap-1 px-3 border-r border-white/10">
        <Clock className="w-2.5 h-2.5 text-white/50" />
        <span>{readingTime(wordCount)}</span>
      </div>

      <div className="flex items-center gap-1 px-3 border-r border-white/10">
        <Type className="w-2.5 h-2.5 text-white/50" />
        <span>{fontFamily}</span>
        <span className="text-white/40">·</span>
        <span>{fontSize}pt</span>
      </div>

      <div className="px-3 border-r border-white/10"><span>A4</span></div>

      <div className="flex items-center gap-1 px-3 border-r border-white/10">
        <BookOpen className="w-2.5 h-2.5 text-white/50" />
        <span className="text-white/90 font-medium">{citationCount}</span>
        <span>sitasi</span>
      </div>

      {/* Word goal */}
      <div className="flex items-center gap-2 px-3 border-r border-white/10 relative">
        <button
          onClick={(e) => { e.stopPropagation(); setShowGoalPop((v) => !v); }}
          className="flex items-center gap-1 hover:text-white transition-colors"
          title="Set target kata">
          <Target className="w-2.5 h-2.5 text-white/50" />
          {wordGoal > 0 ? (
            <span style={{ color: goalColor }} className="font-medium">{pct}%</span>
          ) : (
            <span>Target</span>
          )}
        </button>

        {/* Progress bar */}
        {wordGoal > 0 && (
          <div className="w-16 h-1 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500"
              style={{ width: `${pct}%`, backgroundColor: goalColor }} />
          </div>
        )}

        {showGoalPop && (
          <GoalPopover onSet={setWordGoal} onClose={() => setShowGoalPop(false)} />
        )}
      </div>

      {isAILoading && (
        <div className="flex items-center gap-1 px-3">
          <Loader2 className="w-2.5 h-2.5 animate-spin text-indigo-300" />
          <span className="text-indigo-300 font-medium">AI berpikir…</span>
        </div>
      )}

      <div className="flex-1" />
      <span className="text-white/25 pr-1">LuminaDoc v1.0</span>
    </div>
  );
});
