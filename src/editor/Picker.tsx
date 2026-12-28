import { Extension, type Editor, type Range } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import { exitSuggestion, Suggestion, type SuggestionProps } from '@tiptap/suggestion';
import { AnimatePresence } from 'motion/react';
import { useEffect, useRef } from 'react';
import { library } from '../library/library.ts';
import { folderOf, nameOf } from '../library/places.ts';
import { search } from '../library/search.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Popup } from '../ui/Popup.tsx';
import { shared } from '../ui/shared.ts';
import { kindsHere, put, type BlockKind } from './blocks.ts';

/** The menus that open while you type: / for blocks and @ for documents. The cursor stays in the text. */

type Choice = {
  text: string;
  about: string;
  icon: IconName;
  hue: string;
  group: string;
  keys?: string;
  run: (editor: Editor, range: Range) => void;
};
type Open = { props: SuggestionProps<Choice, Choice>; key: PluginKey; at: number };
const picker = shared<Open | null>(null);

const blocks = (query: string): Choice[] => {
  const q = query.toLowerCase();
  // In each group, names that start with what you typed come first.
  const rank = (k: BlockKind) => Number(k.group === 'Add') * 2 + Number(!k.name.toLowerCase().startsWith(q));
  return kindsHere()
    .filter((k) => `${k.name} ${k.about} ${k.words}`.toLowerCase().includes(q))
    .sort((a, b) => rank(a) - rank(b))
    .map((k) => ({
      text: k.name,
      about: k.about,
      icon: k.icon,
      keys: k.keys,
      group: k.group,
      hue: k.group === 'Write' ? 'blue' : 'pink',
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).run();
        put(editor, k);
      },
    }));
};

const documents = (query: string): Choice[] => {
  const all = library();
  return search(all, query)
    .slice(0, 6)
    .map(({ doc }) => {
      const folder = folderOf(doc, all);
      return {
        text: nameOf(doc),
        about: folder?.name ?? 'Not in a folder',
        icon: 'file-text',
        hue: folder?.hue ?? 'grey',
        group: 'Link to a document',
        run: (editor, range) =>
          void editor
            .chain()
            .focus()
            .insertContentAt(range, [
              { type: 'docLink', attrs: { id: doc.id } },
              { type: 'text', text: ' ' },
            ])
            .run(),
      };
    });
};

const step = (by: number) => {
  const now = picker.get()!;
  const many = now.props.items.length;
  picker.set({ ...now, at: (now.at + by + many) % many });
};

const menu = (editor: Editor, char: string, find: (query: string) => Choice[]) => {
  const key = new PluginKey(`picker ${char}`);
  return Suggestion<Choice, Choice>({
    editor,
    char,
    pluginKey: key,
    allow: ({ state }) => !state.selection.$from.parent.type.spec.code,
    allowSpaces: true,
    // "yes / no" is a sentence, not a search.
    items: ({ query }) => (query.startsWith(' ') ? [] : find(query)),
    command: ({ editor: e, range, props }) => props.run(e, range),
    render: () => ({
      onStart: (props) => picker.set({ props, key, at: 0 }),
      onUpdate: (props) => picker.set({ props, key, at: 0 }),
      onExit: () => picker.get()?.key === key && picker.set(null),
      onKeyDown: ({ event }) => {
        const now = picker.get();
        if (!now?.props.items.length) return false;
        if (event.key === 'ArrowDown') step(1);
        else if (event.key === 'ArrowUp') step(-1);
        else if (event.key === 'Enter' || event.key === 'Tab') now.props.command(now.props.items[now.at]);
        else return false;
        return true;
      },
    }),
  });
};

export const Pickers = Extension.create({
  name: 'pickers',
  addProseMirrorPlugins() {
    return [menu(this.editor, '/', blocks), menu(this.editor, '@', documents)];
  },
});

export function Picker() {
  const now = picker.use();
  const list = useRef<HTMLDivElement>(null);
  const at = now?.at ?? 0;
  const dom = now?.props.editor.view.dom;

  // Tells screen readers which choice is lit, while the cursor stays in the text.
  useEffect(() => {
    if (!dom) return;
    list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    dom.setAttribute('aria-controls', 'picker');
    dom.setAttribute('aria-activedescendant', `pick-${at}`);
    return () => {
      dom.removeAttribute('aria-controls');
      dom.removeAttribute('aria-activedescendant');
    };
  }, [dom, at]);

  return (
    <AnimatePresence>
      {now && now.props.items.length > 0 && (
        <Popup key={now.key.toString()} className="picker" at={() => now.props.clientRect?.()} onPointerDown={(e) => e.preventDefault()}>
          <div ref={list} className="menu" id="picker" role="listbox" aria-label="What to add">
            {now.props.items.map((item, i) => (
              <div key={item.text + i}>
                {item.group !== now.props.items[i - 1]?.group && <p className="menu-l">{item.group}</p>}
                <button
                  type="button"
                  id={`pick-${i}`}
                  role="option"
                  aria-selected={i === at}
                  tabIndex={-1}
                  className={`mi ${i === at ? 'on' : ''}`}
                  onPointerMove={() => i !== at && picker.set({ ...now, at: i })}
                  onClick={() => now.props.command(item)}
                >
                  <span className={`tile c-${item.hue}`}>
                    <Icon name={item.icon} />
                  </span>
                  <span className="grow">
                    <span className="cut" dir="auto">
                      {item.text}
                    </span>
                    <small>{item.about}</small>
                  </span>
                  {item.keys && <span className="kbd">{item.keys}</span>}
                </button>
              </div>
            ))}
          </div>
          <div className="keys">
            <span>
              <span className="kbd">
                <Icon name="arrow-up" size={12} />
              </span>
              <span className="kbd">
                <Icon name="arrow-down" size={12} />
              </span>
              Move
            </span>
            <span>
              <span className="kbd">
                <Icon name="corner-down-left" size={12} />
              </span>
              Insert
            </span>
            <span className="grow" />
            <button type="button" tabIndex={-1} onClick={() => exitSuggestion(now.props.editor.view, now.key)}>
              <span className="kbd">Esc</span>
              Close
            </button>
          </div>
        </Popup>
      )}
    </AnimatePresence>
  );
}
