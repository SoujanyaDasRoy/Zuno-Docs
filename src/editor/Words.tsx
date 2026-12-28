import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { useState, type KeyboardEvent } from 'react';
import { Yes } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { Tool } from './Tool.tsx';
import { fontOf, fonts, give, inks, linesAt, lookAt, ownLook, readSize, rtlFonts, space, spacings, weights } from './words.ts';

/** The menus for how words look: their font, size and colour, and the space between lines. */

export const useLook = (editor: Editor) =>
  useEditorState({
    editor,
    selector: ({ editor: e }) => ({ ...lookAt(e.state, ownLook(e.view)), lines: linesAt(e.state), can: e.can().setMark('ink') }),
  });
type Look = ReturnType<typeof useLook>;
type Part = { editor: Editor; look: Look };

/** Changes the selected words. It leaves the keyboard where it is, because a menu may still be open. */
const change = (editor: Editor, ...[kind, value]: [Parameters<typeof give>[1], Parameters<typeof give>[2]]) =>
  editor.view.dispatch(give(editor.state, kind, value, ownLook(editor.view)));

export function Weights({ editor, look }: Part) {
  const { letters = 'Aa', noLight, lang } = fontOf(look.font);
  return (
    <div className="weights" role="group" aria-label="How heavy">
      {weights.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          role="menuitemradio"
          aria-checked={id === look.weight}
          tabIndex={-1}
          disabled={noLight && id === 'light'}
          title={noLight && id === 'light' ? 'This font has no light letters' : undefined}
          onClick={() => change(editor, 'weight', id)}
        >
          <span data-font={look.font} data-weight={id} lang={lang} aria-hidden="true">
            {letters}
          </span>
          <span>{name}</span>
          {id === look.weight && <Yes />}
        </button>
      ))}
    </div>
  );
}

/** `big` is for a phone's panel. */
export function FontMenu({ editor, look, big }: Part & { big?: boolean }) {
  const rows = (some: typeof fonts): MenuItem[] =>
    some.map(({ id, name, sign, about, lang }) => ({
      text: about,
      front: (
        <span className="name" data-font={id} lang={lang}>
          {sign ?? name}
        </span>
      ),
      on: id === look.font,
      pick: () => {
        change(editor, 'font', id);
        editor.commands.focus();
      },
    }));
  return (
    <Menu
      label={`Font: ${fontOf(look.font).name}`}
      className={big ? 'btn outline' : 'btn pick font'}
      align="start"
      head={<b>Font</b>}
      disabled={!look.can}
      items={[
        ...rows(fonts),
        { show: <p className="menu-l">Written from right to left</p> },
        ...rows(rtlFonts),
        'line',
        { show: <p className="menu-l">How heavy</p> },
        { show: <Weights editor={editor} look={look} /> },
      ]}
    >
      <span className="cut">{fontOf(look.font).name}</span>
      <Icon name={big ? 'chevron-right' : 'chevron-down'} size={big ? 16 : 14} />
    </Menu>
  );
}

export function Size({ editor, look: { points, can } }: Part) {
  /** What is being typed, until it is used. */
  const [typed, setTyped] = useState<string | null>(null);
  const use = () => {
    const size = typed === null ? null : readSize(typed);
    if (size !== null) change(editor, 'points', size);
    setTyped(null);
  };
  const step = (by: number) => change(editor, 'points', (now) => now + by);
  const keys = (e: KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (by) {
      setTyped(null);
      step(by);
    } else if (e.key === 'Enter' || e.key === 'Escape') {
      if (e.key === 'Enter') use();
      else setTyped(null);
      editor.commands.focus();
    } else return;
    e.preventDefault();
  };
  return (
    <span className="step">
      <Tool icon="minus" label="Smaller text" off={!can || points <= 6} onClick={() => step(-1)} />
      <input
        className="num"
        aria-label="Text size"
        title="Text size"
        inputMode="decimal"
        autoComplete="off"
        disabled={!can}
        value={typed ?? points.toLocaleString()}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setTyped(e.target.value)}
        onBlur={use}
        onKeyDown={keys}
      />
      <Tool icon="plus" label="Larger text" off={!can || points >= 48} onClick={() => step(1)} />
    </span>
  );
}

const inkOf = (look: Look) => inks.find((i) => i.id === look.ink) ?? inks[0];

/** The nine colours to choose from: in a menu, or as buttons in a phone's panel. */
export const InkRow = ({ editor, look, menu }: Part & { menu?: boolean }) => (
  <div className="inks" role="group" aria-label="Text colour">
    {inks.map((ink) => {
      const on = ink === inkOf(look);
      return (
        <button
          key={ink.name}
          type="button"
          {...(menu ? { role: 'menuitemradio', 'aria-checked': on, tabIndex: -1 } : { 'aria-pressed': on })}
          aria-label={ink.name}
          title={ink.name}
          data-ink={ink.id ?? undefined}
          onClick={() => change(editor, 'ink', ink.id)}
        >
          A{on && <Yes />}
        </button>
      );
    })}
  </div>
);

/** Each colour has one shade for the light theme and one for the dark, so words can always be read. */
export function Inks({ editor, look }: Part) {
  const now = inkOf(look);
  return (
    <>
      <p className="menu-l two">
        <span>Text colour</span>
        <b>{now.name}</b>
      </p>
      <InkRow editor={editor} look={look} menu />
      <p className="both" aria-hidden="true">
        {(['light', 'dark'] as const).map((theme) => (
          <span key={theme} className={theme}>
            <span data-ink={now.id ?? undefined}>Until midnight</span>
            <small>In the {theme} theme</small>
          </span>
        ))}
      </p>
    </>
  );
}

export const InkMenu = ({ editor, look }: Part) => (
  <Menu
    label="Text colour"
    className="btn icon"
    align="start"
    disabled={!look.can}
    items={[{ show: <Inks editor={editor} look={look} /> }]}
  >
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 16l6-12 6 12M8 12h8" />
      <path className="under" data-ink={look.ink ?? undefined} d="M4 21h16" />
    </svg>
  </Menu>
);

/** Three lines, as far apart as the choice makes them. */
export const Spacing = ({ id }: { id: string | null }) => (
  <span className={`rows ${id ?? ''}`} aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);

export const SpaceMenu = ({ editor, look }: Part) => (
  <Menu
    label="Line spacing"
    className="btn icon"
    align="start"
    disabled={look.lines === undefined}
    items={spacings.map(({ id, name }) => ({
      text: name,
      front: <Spacing id={id} />,
      on: id === look.lines,
      pick: () => {
        editor.view.dispatch(space(editor.state, id));
        editor.commands.focus();
      },
    }))}
  >
    <Icon name="unfold-vertical" />
  </Menu>
);
