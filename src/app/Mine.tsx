import { motion, Reorder, useDragControls } from 'motion/react';
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { changeList, inside, newId, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { reorder, type Section } from '../library/list.ts';
import { Search } from '../search/Search.tsx';
import { ask } from '../ui/Ask.tsx';
import { Mark, strip } from '../ui/bits.tsx';
import { usePhone } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { Menu } from '../ui/Menu.tsx';
import { toast } from '../ui/Toast.tsx';
import { back } from './route.ts';
import { tops } from './Sidebar.tsx';

/** Changing what your sidebar shows, in the sidebar itself. On a phone it is a page, for the lists under Folders. */
export function Mine({ children }: { children?: ReactNode }) {
  const list = useLibrary((l) => l.list);
  // These say what the things in a section are called now.
  useLibrary((l) => l.docs);
  useLibrary((l) => l.folders);
  useLibrary((l) => l.tags);
  const space = useLibrary((l) => l.space);
  const phone = usePhone();
  /** The section that something is being put in. */
  const [filling, setFilling] = useState<string>();

  const change = (id: string, how: Partial<Section>) => changeList({ own: list.own.map((s) => (s.id === id ? { ...s, ...how } : s)) });
  const naming = (title: string, button: string, value: string | undefined, done: (name: string) => void) =>
    ask({ title, label: 'Section name', value, button, check: (name) => !name && 'Give the section a name first.', done });

  const tick = (id: string, name: string) => (
    <input
      type="checkbox"
      id={`show-${id}`}
      className="check"
      aria-label={`Show ${name}`}
      checked={!list.off.includes(id)}
      onChange={(e) => changeList({ off: e.target.checked ? list.off.filter((x) => x !== id) : [...list.off, id] })}
    />
  );
  const words = (id: string, name: string, mark?: ReactNode) => (
    <label className="er-l" htmlFor={`show-${id}`}>
      {mark}
      <span className="grow cut" dir="auto">
        {name}
      </span>
    </label>
  );

  const own = (section: Section) => {
    const things = inside(section);
    const here = things.map((t) => t.address);
    const holds = (next: string[]) => change(section.id, { holds: reorder(section.holds, next) });
    return (
      <div className="eg in">
        <Reorder.Group as="div" axis="y" className="eg" values={here} onReorder={holds}>
          {things.map((t) => (
            <Line key={t.address} value={t.address} name={t.name} all={here} onOrder={holds}>
              <Mark kind={t.kind} hue={t.hue} />
              <span className="grow cut" dir="auto">
                {t.name}
              </span>
              <button
                type="button"
                className="btn ghost icon"
                aria-label={`Take ${t.name} out`}
                title="Take it out"
                onClick={() => change(section.id, { holds: section.holds.filter((a) => a !== t.address) })}
              >
                <Icon name="x" size={14} />
              </button>
            </Line>
          ))}
        </Reorder.Group>
        <button type="button" className="btn dash" onClick={() => setFilling(section.id)}>
          <Icon name="plus" size={14} />
          Put something here
        </button>
      </div>
    );
  };

  const names: Record<string, string> = { starred: 'Starred', folders: 'Folders', tags: 'Tags' };
  // On a phone, Starred has a place of its own at the bottom of the screen.
  const sections = list.sections.filter((id) => !(phone && id === 'starred'));
  const order = (next: string[]) => changeList({ sections: reorder(list.sections, next) });
  const orderRows = (rows: string[]) => changeList({ rows });
  const section = list.own.find((s) => s.id === filling);

  const lines = (
    <>
      <p className="tip">Drag to move things. Untick what you don’t need.</p>
      {!phone && (
        <Reorder.Group as="div" axis="y" className="eg" values={list.rows} onReorder={orderRows}>
          {list.rows.map((id) => (
            <Line key={id} value={id} name={tops[id].name} all={list.rows} onOrder={orderRows} off={list.off.includes(id)}>
              {words(id, tops[id].name, <Icon name={tops[id].icon} />)}
              {tick(id, tops[id].name)}
            </Line>
          ))}
        </Reorder.Group>
      )}
      <Reorder.Group as="div" axis="y" className="eg" values={sections} onReorder={order}>
        {sections.map((id) => {
          const mine = list.own.find((s) => s.id === id);
          const name = mine?.name ?? names[id];
          return (
            <Line key={id} value={id} name={name} all={sections} onOrder={order} off={list.off.includes(id)} group below={mine && own(mine)}>
              {words(id, name)}
              {mine && (
                <Menu
                  label={`More for ${name}`}
                  items={[
                    { text: 'Rename', icon: 'pencil', pick: () => naming('Rename this section', 'Rename', name, (next) => change(id, { name: next })) },
                    'line',
                    {
                      text: 'Delete section',
                      small: 'What it shows stays',
                      icon: 'trash-2',
                      red: true,
                      pick: () => changeList({ own: list.own.filter((s) => s.id !== id), sections: list.sections.filter((s) => s !== id) }),
                    },
                  ]}
                >
                  <Icon name="ellipsis" />
                </Menu>
              )}
              {tick(id, name)}
            </Line>
          );
        })}
      </Reorder.Group>
      <button
        type="button"
        className="btn dash"
        onClick={() =>
          naming('New section', 'Add section', undefined, (name) => {
            const id = newId();
            changeList({ own: [...list.own, { id, name, holds: [] }], sections: [...list.sections, id] });
          })
        }
      >
        <Icon name="plus" size={14} />
        Add a section
      </button>
      <Search label="Put something in this section"
        open={!!section}
        onClose={() => setFilling(undefined)}
        phone={phone}
        onPick={(address) => {
          if (section!.holds.includes(address)) toast('That is already in this section.');
          else change(section!.id, { holds: [...section!.holds, address] });
        }}
      />
    </>
  );
  const done = () => back(phone ? to.folders : to.recents);

  if (phone)
    return (
      <>
        <header className={`ph-bar ${strip(space.hue)}`}>
          <span className="grow" />
          <button type="button" className="btn outline done" onClick={done}>
            Done
          </button>
        </header>
        <motion.main tabIndex={-1} layoutScroll className="ph-s">
          <div className={`ph-top ${strip(space.hue)}`}>
            <h1 className="h">Your list</h1>
          </div>
          <div className="mine ph-set">{lines}</div>
        </motion.main>
      </>
    );
  return (
    <>
      <div className="mine-h">
        <h2>Your sidebar</h2>
        <button type="button" className="btn primary sm" onClick={done}>
          Done
        </button>
      </div>
      <motion.div layoutScroll className="side-s">
        {lines}
      </motion.div>
      {children}
    </>
  );
}

type LineProps = {
  value: string;
  name: string;
  /** Every line it can change places with, in order. */
  all: string[];
  onOrder: (next: string[]) => void;
  group?: boolean;
  off?: boolean;
  children: ReactNode;
  /** What moves along with it. */
  below?: ReactNode;
};
/** One line you can drag by its grip, or move with the arrow keys once the grip has the focus. */
function Line({ value, name, all, onOrder, group, off, children, below }: LineProps) {
  const drag = useDragControls();
  const move = (e: KeyboardEvent) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const from = all.indexOf(value);
    const other = all[from + step];
    if (other) onOrder(all.with(from, other).with(from + step, value));
  };
  return (
    <Reorder.Item as="div" value={value} dragListener={false} dragControls={drag} className="ln" whileDrag={{ rotate: -2.5, x: 12 }}>
      <div className={`er ${group ? 'group' : ''} ${off ? 'off' : ''}`}>
        <button
          type="button"
          className="grip"
          aria-label={`Move ${name}. Use the up and down arrow keys.`}
          title="Drag to move"
          onPointerDown={(e) => drag.start(e)}
          onKeyDown={move}
        >
          <Icon name="grip-vertical" />
        </button>
        {children}
      </div>
      {below}
    </Reorder.Item>
  );
}
