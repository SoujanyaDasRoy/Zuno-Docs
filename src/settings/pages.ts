import type { IconName } from '../ui/Icon.tsx';

/** The pages of Settings, in the order of their tabs. Search finds each one by its name and by the other words for it. */
export const pages = [
  { id: 'you', name: 'You', icon: 'user-round', words: 'your name picture photo colour profile' },
  { id: 'account', name: 'Account', icon: 'lock-keyhole', words: 'sign out in devices delete email' },
  { id: 'look', name: 'Look', icon: 'palette', words: 'light dark automatic theme text size high contrast' },
  { id: 'workspace', name: 'Workspace', icon: 'library', words: 'workspace name colour sign' },
  { id: 'pages', name: 'Pages', icon: 'files', words: 'paper size margins A4 letter toolbar tools print' },
  { id: 'keyboard', name: 'Keyboard', icon: 'keyboard', words: 'keyboard shortcuts keys' },
  { id: 'data', name: 'Your data', icon: 'hard-drive', words: 'download everything backup storage space examples delete' },
  { id: 'about', name: 'About', icon: 'info', words: 'version licence' },
] as const satisfies { id: string; name: string; icon: IconName; words: string }[];

export type PageId = (typeof pages)[number]['id'];
