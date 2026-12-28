import type { Editor } from '@tiptap/core';
import { AnimatePresence } from 'motion/react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '../ui/Icon.tsx';
import { svg } from '../ui/icons.ts';
import { Popup } from '../ui/Popup.tsx';
import { shared } from '../ui/shared.ts';
import { toast } from '../ui/Toast.tsx';
import { Tray } from '../ui/Tray.tsx';
import { findLangs, isLang } from './code.ts';

/** The two buttons above some code: pick its language, and copy it. */

/** The language button that was pressed, while its list is open. */
const choosing = shared<HTMLElement | null>(null);

export function pressCode(editor: Editor, button: HTMLElement) {
  if (button.dataset.code === 'copy') return copy(button);
  if (editor.isEditable) choosing.set(choosing.get() === button ? null : button);
}

const codeOf = (button: HTMLElement) => button.closest('.codebox')!.querySelector('code')!;

function copy(button: HTMLElement) {
  const say = (icon: 'check' | 'copy', word: string) => (button.innerHTML = `${svg(icon)}<span>${word}</span>`);
  navigator.clipboard.writeText(codeOf(button).textContent!).then(
    () => {
      say('check', 'Copied');
      setTimeout(() => say('copy', 'Copy'), 1800);
    },
    () => toast('Your browser didn’t allow copying. Select the code and copy it yourself.'),
  );
}

export function LanguageBox({ editor, phone }: { editor: Editor; phone: boolean }) {
  const button = choosing.use();
  useEffect(() => {
    button?.setAttribute('aria-expanded', 'true');
    return () => button?.removeAttribute('aria-expanded');
  }, [button]);
  const close = () => choosing.set(null);
  const pick = (id: string) => {
    close();
    // Another tab can change the document while the list is open. Then the button is gone.
    if (!button!.isConnected) return;
    const $code = editor.state.doc.resolve(editor.view.posAtDOM(codeOf(button!), 0));
    editor.view.dispatch(editor.state.tr.setNodeAttribute($code.before(), 'language', id || null));
    editor.commands.focus();
  };
  const list = button?.isConnected && <List now={editor.state.doc.resolve(editor.view.posAtDOM(codeOf(button), 0)).parent.attrs.language} onPick={pick} />;
  return (
    <AnimatePresence>
      {list &&
        (phone ? (
          <Tray label="Language" className="langs" onClose={close} about={() => button.closest('.codebox')}>
            {list}
          </Tray>
        ) : (
          <Popup
            className="langs"
            role="dialog"
            aria-label="Language"
            align="end"
            tabIndex={-1}
            at={() => button.getBoundingClientRect()}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== button && close()}
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return;
              close();
              button.focus();
            }}
          >
            {list}
          </Popup>
        ))}
    </AnimatePresence>
  );
}

function List({ now, onPick }: { now: string | null; onPick: (id: string) => void }) {
  const [words, setWords] = useState('');
  const found = findLangs(words);
  const [at, setAt] = useState(() => found.findIndex((l) => isLang(l, now)));
  const box = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => box.current!.focus({ preventScroll: true }), []);
  useEffect(() => void list.current!.querySelector('.on')?.scrollIntoView({ block: 'nearest' }), [at]);
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && found.length) setAt((at + step + found.length) % found.length);
    else if (e.key === 'Enter' && found.length) onPick(found[Math.max(0, at)].id);
    else return;
    e.preventDefault();
  };
  return (
    <>
      <div className="input">
        <Icon name="search" />
        <input
          ref={box}
          role="combobox"
          aria-label="Find a language"
          aria-expanded="true"
          aria-controls="langs"
          aria-activedescendant={at < 0 ? undefined : `lang-${at}`}
          placeholder="Find a language"
          autoComplete="off"
          value={words}
          onChange={(e) => {
            setWords(e.target.value);
            setAt(0);
          }}
          onKeyDown={keys}
        />
      </div>
      <div ref={list} className="menu" id="langs" role="listbox" aria-label="Language">
        {found.map((l, i) => (
          <button
            key={l.id}
            type="button"
            id={`lang-${i}`}
            role="option"
            aria-selected={isLang(l, now)}
            tabIndex={-1}
            className={`mi ${i === at ? 'on' : ''}`}
            onClick={() => onPick(l.id)}
          >
            <span className="grow">{l.name}</span>
            {isLang(l, now) && <Icon name="check" />}
          </button>
        ))}
        {!found.length && <p className="none">Zuno can’t colour that one. Plain text works for everything.</p>}
      </div>
    </>
  );
}
