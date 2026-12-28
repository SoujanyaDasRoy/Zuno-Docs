import type { IconName } from './Icon.tsx';
import { shared } from './shared.ts';

/** The tools above the text in Pages, group by group. You choose in Settings which of them show. */
export const toolGroups = [
  [
    { id: 'undo', name: 'Undo', icon: 'undo-2' },
    { id: 'redo', name: 'Redo', icon: 'redo-2' },
    { id: 'print', name: 'Print', icon: 'printer' },
  ],
  [
    { id: 'style', name: 'Text style', icon: 'heading' },
    { id: 'font', name: 'Font', icon: 'type' },
    { id: 'size', name: 'Text size', icon: 'a-large-small' },
  ],
  [
    { id: 'bold', name: 'Bold', icon: 'bold' },
    { id: 'italic', name: 'Italic', icon: 'italic' },
    { id: 'underline', name: 'Underline', icon: 'underline' },
    { id: 'highlight', name: 'Highlight', icon: 'highlighter' },
    { id: 'ink', name: 'Text colour', icon: 'baseline' },
  ],
  [
    { id: 'align', name: 'Alignment', icon: 'text-align-start' },
    { id: 'space', name: 'Line spacing', icon: 'unfold-vertical' },
    { id: 'bullets', name: 'Bulleted list', icon: 'list' },
    { id: 'tasks', name: 'Checklist', icon: 'list-todo' },
    { id: 'indent', name: 'List items out and in', icon: 'indent-increase' },
  ],
  [
    { id: 'link', name: 'Link', icon: 'link-2' },
    { id: 'picture', name: 'Picture or file', icon: 'image' },
    { id: 'table', name: 'Table', icon: 'table-2' },
    { id: 'comment', name: 'Comment', icon: 'message-square-plus' },
  ],
  [
    { id: 'setup', name: 'Page setup', icon: 'square-dashed' },
    { id: 'heads', name: 'Header and footer', icon: 'panel-top' },
    { id: 'break', name: 'Page break', icon: 'separator-horizontal' },
  ],
] as const satisfies { id: string; name: string; icon: IconName }[][];
export type ToolId = (typeof toolGroups)[number][number]['id'];

const read = (): ToolId[] => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem('zuno.tools')!);
    return Array.isArray(kept) ? kept : [];
  } catch {
    return [];
  }
};
const hidden = shared(read());
globalThis.addEventListener?.('storage', (e) => e.key === 'zuno.tools' && hidden.set(read()));

/** The tools you put away. */
export const useHidden = hidden.use;
export function hideTools(next: ToolId[]) {
  hidden.set(next);
  try {
    localStorage.setItem('zuno.tools', JSON.stringify(next));
  } catch {
    // Storage is blocked. The choice still works until the page closes.
  }
}
