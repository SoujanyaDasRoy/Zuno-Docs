import type { Editor } from '@tiptap/core';
import { AnimatePresence } from 'motion/react';
import { useEffect, useRef } from 'react';
import { madeBy } from '../library/activity.ts';
import { createTag, library, save, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { folderOf } from '../library/places.ts';
import { langOf, linesOf } from '../library/text.ts';
import type { Doc } from '../library/types.ts';
import { date } from '../library/when.ts';
import { ask } from '../ui/Ask.tsx';
import { Avatar, FolderMark, PaperTag, TagMark } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { after, firstLine } from './lines.ts';

/** What stands above the text: the title, who made the document and when, and its tags. */

type TitleProps = { doc: Doc; editor: Editor | null; still?: boolean; onChange: (title: string) => void };
export function Title({ doc, editor, still, onChange }: TitleProps) {
  const box = useRef<HTMLTextAreaElement>(null);
  // A new document starts with its name.
  useEffect(() => {
    if (!doc.title && !doc.binned && !linesOf(doc.body).length) box.current?.focus();
  }, []);
  return (
    <h1 className="title" data-text={doc.title || 'Untitled'} lang={langOf(doc.title)}>
      <textarea
        ref={box}
        rows={1}
        aria-label="Title"
        placeholder="Untitled"
        dir="auto"
        enterKeyHint="next"
        readOnly={still || !!doc.binned}
        value={doc.title}
        onChange={(e) => onChange(e.target.value.replace(/\s*\n\s*/g, ' '))}
        onKeyDown={(e) => {
          const end = e.currentTarget.selectionStart === doc.title.length;
          if (e.nativeEvent.isComposing || (e.key !== 'Enter' && !(e.key === 'ArrowDown' && end))) return;
          e.preventDefault();
          // To the first line, or to a new one if there is none.
          editor?.chain().focus(firstLine(editor.state.doc) ?? 'start').command(after).run();
        }}
      />
    </h1>
  );
}

/** The document's paper tags, and a menu to add or remove some. */
export function Tags({ doc, add = 'Add a tag' }: { doc: Doc; add?: string }) {
  const tags = useLibrary((l) => l.tags);
  const tag = (id: string, on: boolean) => {
    const others = library()
      .docs.get(doc.id)!
      .tags.filter((t) => t !== id);
    save(doc.id, { tags: on ? [...others, id] : others });
  };
  const items: MenuItem[] = [
    ...tags.map((t): MenuItem => {
      const on = doc.tags.includes(t.id);
      return { text: t.name, front: <TagMark hue={t.hue} />, on, pick: () => tag(t.id, !on) };
    }),
    'line',
    {
      text: 'New tag',
      icon: 'plus',
      pick: () =>
        ask({
          title: 'New tag',
          text: 'A document can have as many tags as you like.',
          label: 'Tag name',
          check: (name) => !name && 'Give the tag a name first.',
          button: 'Add tag',
          done: (name) => tag(createTag(name).id, true),
        }),
    },
  ];
  return (
    <>
      <AnimatePresence initial={false}>
        {tags
          .filter((t) => doc.tags.includes(t.id))
          .map((t) => (
            <PaperTag key={t.id} name={t.name} hue={t.hue} href={to.tag(t.id)} />
          ))}
      </AnimatePresence>
      {!doc.binned && (
        <Menu label="Add or remove tags" className="btn ghost sm add" align="start" items={items}>
          <Icon name="plus" size={14} />
          {add}
        </Menu>
      )}
    </>
  );
}

/** Who and when, and the tags. */
export function Details({ doc }: { doc: Doc }) {
  const author = useLibrary((l) => l.people[madeBy(doc)]);
  const folder = useLibrary((l) => folderOf(doc, l));
  return (
    <div className="props">
      <span>
        <Avatar {...author} size={20} />
        {author.name}
      </span>
      <span>
        <Icon name="calendar" size={14} />
        {date(doc.created)}
      </span>
      {doc.binned && folder && (
        <span>
          <FolderMark hue={folder.hue} />
          {folder.name}
        </span>
      )}
      <Tags doc={doc} />
    </div>
  );
}
