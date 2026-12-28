import { AnimatePresence } from 'motion/react';
import { Fragment, useEffect, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { usePhone } from './hooks.ts';
import { Icon, type IconName } from './Icon.tsx';
import { Modal } from './Modal.tsx';
import { Popup } from './Popup.tsx';

export type MenuItem =
  | 'line'
  /** Something else that fits in a menu, such as a row of colours. Using it doesn't close the menu. */
  | { show: ReactNode }
  | {
      text: string;
      pick: () => void;
      small?: string;
      icon?: IconName;
      front?: ReactNode;
      keys?: string;
      red?: boolean;
      on?: boolean;
      /** Takes the line itself off the list, with a cross behind it or the Delete key. */
      away?: { label: string; run: () => void };
    };

type Props = ComponentProps<'button'> & {
  label: string;
  /** A function is asked each time the menu opens. */
  items: MenuItem[] | (() => MenuItem[]);
  align?: 'start' | 'end';
  /** Says what the menu is about. Only on a phone, where the menu covers the thing you pressed. */
  head?: ReactNode;
};

/** A button with a menu under it. On a phone the menu comes up from the bottom instead. */
export function Menu({ label, items, children, className = 'btn ghost icon', align = 'end', head, ...rest }: Props) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const phone = usePhone();
  const close = () => {
    button.current?.focus();
    setOpen(false);
  };
  const list = open && <Items items={typeof items === 'function' ? items() : items} close={close} label={label} />;

  return (
    <>
      <button
        ref={button}
        type="button"
        className={className}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        // Without this, pressing the button again would first close the menu and then open it once more.
        onPointerDown={(e) => open && e.preventDefault()}
        onClick={() => setOpen(!open)}
        {...rest}
      >
        {children}
      </button>
      {phone ? (
        <Modal open={open} onClose={close} label={label} sheet>
          {head && <div className="menu-h">{head}</div>}
          {list}
        </Modal>
      ) : (
        <AnimatePresence>
          {open && (
            <Popup
              at={() => button.current?.getBoundingClientRect()}
              align={align}
              onBlur={(e: FocusEvent<HTMLElement>) => {
                const to = e.relatedTarget;
                if (!e.currentTarget.contains(to) && to !== button.current) setOpen(false);
              }}
            >
              {list}
            </Popup>
          )}
        </AnimatePresence>
      )}
    </>
  );
}

function Items({ items, close, label }: { items: MenuItem[]; close: () => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  /** Up and down go from line to line. A row of colours counts as one line: left and right move inside it. */
  const stops = () =>
    [...ref.current!.querySelectorAll<HTMLElement>('.mi, [role="group"]')].map((el) =>
      el.matches('.mi') ? el : (el.querySelector<HTMLElement>('[aria-checked="true"], [aria-pressed="true"]') ?? el.querySelector('button')!),
    );
  useEffect(() => {
    const first = ref.current!.querySelector<HTMLElement>('.mi.on') ?? stops()[0];
    first?.focus({ preventScroll: true });
  }, []);

  const keys = (e: KeyboardEvent) => {
    const all = stops();
    const here = document.activeElement!;
    const row = here.closest('[role="group"]');
    const side = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === 'Delete') return here.closest('.mi-2')?.querySelector<HTMLElement>('.btn')?.click();
    if (row && side) {
      const inRow = [...row.querySelectorAll('button')];
      inRow[(inRow.indexOf(here as HTMLButtonElement) + side + inRow.length) % inRow.length].focus();
      e.preventDefault();
      return e.stopPropagation();
    }
    const at = all.findIndex((x) => x === here || (row && row.contains(x)));
    const letter = e.key.length === 1 && !e.ctrlKey && !e.metaKey && e.key !== ' ' && e.key.toLowerCase();
    const to =
      e.key === 'ArrowDown'
        ? at + 1
        : e.key === 'ArrowUp'
          ? at - 1 + all.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? all.length - 1
              : letter
                ? all.findIndex((x, i) => i > at && x.textContent!.toLowerCase().startsWith(letter))
                : null;
    if (e.key === 'Escape' || e.key === 'Tab') close();
    else if (to === null || to < 0) return;
    else all[to % all.length].focus();
    e.preventDefault();
    e.stopPropagation();
  };

  const run = (job: () => void) => () => {
    // Closed first, because an open dialog on a phone keeps the focus from going to the text.
    flushSync(close);
    job();
  };

  return (
    <div ref={ref} className="menu" role="menu" aria-label={label} onKeyDown={keys}>
      {items.map((item, i) => {
        if (item === 'line') return <div key={i} className="hr" role="separator" />;
        if ('show' in item) return <Fragment key={i}>{item.show}</Fragment>;
        const line = (
          <button
            key={i}
            type="button"
            role={item.on === undefined ? 'menuitem' : 'menuitemradio'}
            aria-checked={item.on}
            aria-keyshortcuts={item.away && 'Delete'}
            tabIndex={-1}
            className={`mi ${item.red ? 'red' : ''} ${item.on ? 'on' : ''}`}
            onClick={run(item.pick)}
          >
            {item.front ?? (item.icon && <Icon name={item.icon} />)}
            <span className={item.small ? 'grow' : 'grow cut'} dir="auto">
              {item.text}
              {item.small && <small>{item.small}</small>}
            </span>
            {item.keys && <span className="kbd">{item.keys}</span>}
            {item.on && <Icon name="check" />}
          </button>
        );
        return item.away ? (
          <div key={i} className="mi-2" role="none">
            {line}
            <button type="button" tabIndex={-1} className="btn ghost sm icon" aria-label={item.away.label} title={item.away.label} onClick={run(item.away.run)}>
              <Icon name="x" size={14} />
            </button>
          </div>
        ) : (
          line
        );
      })}
    </div>
  );
}
