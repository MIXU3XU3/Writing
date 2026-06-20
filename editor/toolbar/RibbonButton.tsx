"use client";

/**
 * editor/toolbar/RibbonButton.tsx
 * Renders a single toolbar item (button or toggle).
 * Selects and inputs are handled by RibbonBar, not here.
 * RULES: < 100 lines, memoized, no inline logic in JSX.
 */
import React, { memo, useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import type { ToolbarItem } from '@/types/toolbar.types';
import { executeCommand } from '@/editor/commands/index';

interface RibbonButtonProps {
  item: ToolbarItem;
  editor: Editor;
  onSpecialAction: (id: string) => void;
  small?: boolean;
}

export const RibbonButton = memo(function RibbonButton({
  item, editor, onSpecialAction, small = false,
}: RibbonButtonProps) {
  const isActive = item.activeState?.(editor) ?? false;
  const isDisabled = item.disabledState?.(editor) ?? false;

  const handleClick = useCallback(() => {
    // Commands whose params are built by RibbonBar's handleSpecialCommand —
    // executing them directly would run with empty params (e.g. blank bibliography).
    const needsParentHandler = item.command === 'insertBibliography' || item.command === 'paste';
    if (item.specialAction || needsParentHandler) {
      onSpecialAction(item.specialAction ?? item.command!);
      return;
    }
    if (item.command) {
      // Special: link prompt
      if (item.command === 'insertLink') {
        const url = window.prompt('URL:');
        if (url) executeCommand('insertLink', editor, { href: url });
        return;
      }
      executeCommand(item.command, editor, item.params);
    }
  }, [item, editor, onSpecialAction]);

  const Icon = item.icon;
  const title = item.shortcut ? `${item.label} (${item.shortcut})` : item.label;

  // Style-type items (Normal, H1, H2, H3) — text-only buttons
  if (!Icon) {
    return (
      <button
        onClick={handleClick}
        disabled={isDisabled}
        title={title}
        className={`px-2 py-1 text-xs rounded border transition-colors
          ${isActive ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-300 hover:bg-gray-100 text-gray-700'}
          ${isDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        {item.label}
      </button>
    );
  }

  // Standard icon button
  return (
    <button
      onClick={handleClick}
      disabled={isDisabled}
      title={title}
      className={`flex flex-col items-center justify-center gap-0.5 rounded transition-colors leading-none
        ${small ? 'px-1 py-0.5 min-w-[24px]' : 'px-1.5 py-1 min-w-[32px]'}
        ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}
        ${isDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <Icon className={small ? 'w-3 h-3' : 'w-4 h-4'} />
      {!small && <span className="text-[10px] whitespace-nowrap">{item.label}</span>}
    </button>
  );
});
