import type { Editor } from '@tiptap/core';
import { Fragment, type Node } from '@tiptap/pm/model';
import { NodeSelection, Selection, TextSelection } from '@tiptap/pm/state';
import { useEditorState } from '@tiptap/react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../ui/Icon.tsx';
import { Popup } from '../ui/Popup.tsx';
import { Segmented } from '../ui/Segmented.tsx';
import { shared } from '../ui/shared.ts';
import { Tray } from '../ui/Tray.tsx';
import { cleanTex, isFormula, load, mistakeOf, moveFormula, oneStep } from './formula.ts';

/** The box under an equation, to write it in. The equation itself is drawn in the document as you type. */

/** The equation whose box is open, and the document as it was before. What you do in the box becomes one step to undo. */
const writing = shared<{ id: number; pos: number; before: Node; back?: ReturnType<typeof moveFormula>['back'] } | null>(null);
let opened = 0;

const formulaAt = ({ state: { selection } }: Editor) =>
  selection instanceof NodeSelection && isFormula(selection.node)
    ? { pos: selection.from, tex: selection.node.attrs.tex as string, alone: selection.node.isBlock }
    : null;

/** Changes the document without the undo history noticing. */
const quiet = (editor: Editor, change: (tr: Editor['state']['tr']) => void) => {
  const { tr } = editor.state;
  change(tr);
  editor.view.dispatch(tr.setMeta('addToHistory', false));
};

/** Opens the box for an equation. Without a place, for the one that is selected. */
export function writeFormula(editor: Editor, pos?: number) {
  if (!editor.isEditable) return false;
  if (pos !== undefined) editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
  close(editor);
  const now = formulaAt(editor);
  if (now) writing.set({ id: opened++, pos: now.pos, before: editor.state.doc });
  return !!now;
}

/** Adds an equation: on its own line, or in the sentence you are writing. */
export function addFormula(editor: Editor) {
  const { doc, schema, selection } = editor.state;
  const { $to } = selection;
  const { equation, formula, paragraph } = schema.nodes;
  let { pos } = $to;
  quiet(editor, (tr) => {
    const line = $to.parent;
    if (line.type === paragraph && !line.content.size && $to.node(-1).canReplaceWith($to.index(-1), $to.indexAfter(-1), equation))
      tr.replaceWith((pos = $to.before()), $to.after(), equation.create());
    else if (line.canReplaceWith($to.index(), $to.index(), formula)) tr.insert(pos, formula.create());
    else tr.insert((pos = $to.depth ? $to.after(1) : pos), equation.create());
    tr.setSelection(NodeSelection.create(tr.doc, pos));
  });
  writing.set({ id: opened++, pos, before: doc });
}

function close(editor: Editor) {
  const open = writing.get();
  if (!open) return;
  writing.set(null);
  const { doc, schema, selection } = editor.state;
  const node = open.pos < doc.content.size ? doc.nodeAt(open.pos) : null;
  // Another tab changed the document, and the equation is gone.
  if (!isFormula(node)) return;
  // Nobody wrote anything, so it goes away again.
  if (!node!.attrs.tex.trim())
    quiet(editor, (tr) => {
      tr.replaceWith(open.pos, open.pos + 1, node!.isBlock ? schema.nodes.paragraph.create() : Fragment.empty);
      if (selection.from === open.pos) tr.setSelection(TextSelection.create(tr.doc, open.pos + (node!.isBlock ? 1 : 0)));
    });
  oneStep(editor, open.before);
}

export function FormulaBox({ editor, phone }: { editor: Editor; phone: boolean }) {
  const open = writing.use();
  const now = useEditorState({ editor, selector: ({ editor: e }) => formulaAt(e) });
  // The box belongs to the equation that is selected, so it closes when you go somewhere else.
  const here = !!open && now?.pos === open.pos;
  useEffect(() => {
    if (!here) close(editor);
  }, [here]);
  useEffect(() => () => close(editor), [editor]);

  /** Back to the text, right after the equation. */
  const done = () => {
    if (now?.tex.trim())
      quiet(editor, (tr) => {
        const after = now.pos + 1;
        if (now.alone && !Selection.findFrom(tr.doc.resolve(after), 1, true)) tr.insert(after, editor.schema.nodes.paragraph.create());
        tr.setSelection(now.alone ? Selection.near(tr.doc.resolve(after)) : TextSelection.create(tr.doc, after));
      });
    close(editor);
    editor.view.focus();
  };
  const move = () => {
    const { tr, pos, back } = moveFormula(editor.state, open!.pos, open!.back);
    editor.view.dispatch(tr.setMeta('addToHistory', false));
    writing.set({ ...open!, pos, back });
  };

  const el = () => {
    const at = now && !editor.isDestroyed ? editor.view.nodeDOM(now.pos) : null;
    // While the box goes away, there may be plain words where the equation was.
    return at instanceof HTMLElement ? at : null;
  };
  const inside = here && (
    <Writer
      key={open.id}
      tex={now.tex}
      onWrite={(tex) => quiet(editor, (tr) => tr.setNodeAttribute(open.pos, 'tex', cleanTex(tex)))}
      onDone={done}
      place={
        <Segmented
          label="Where it goes"
          value={now.alone ? 'line' : 'text'}
          options={[
            { value: 'line', text: 'On its own line' },
            { value: 'text', text: 'In the text' },
          ]}
          onPick={(value) => (value === 'line') !== now.alone && move()}
        />
      }
    />
  );
  return (
    <AnimatePresence>
      {inside &&
        (phone ? (
          <Tray key="box" label="Equation" className="eqbox" onClose={done} about={el}>
            {inside}
          </Tray>
        ) : (
          <Popup
            key="box"
            className="eqbox"
            role="dialog"
            aria-label="Equation"
            tabIndex={-1}
            at={() => {
              const [box, column] = [el()?.getBoundingClientRect(), editor.isDestroyed ? null : editor.view.dom.getBoundingClientRect()];
              return box && column && new DOMRect(column.left, box.top, column.width, box.height);
            }}
            // Going to another window to copy a formula leaves the box open.
            onBlur={(e) => e.target !== document.activeElement && !e.currentTarget.contains(e.relatedTarget) && close(editor)}
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return;
              e.stopPropagation();
              done();
            }}
          >
            {inside}
          </Popup>
        ))}
    </AnimatePresence>
  );
}

const Drawn = ({ d }: { d: string }) => (
  <svg viewBox="0 0 26 26" aria-hidden="true">
    <path d={d} />
  </svg>
);
const X = ({ children }: { children: ReactNode }) => (
  <span>
    <i>x</i>
    {children}
  </span>
);
/** What each button writes before and after the cursor. */
const PIECES: [name: string, picture: ReactNode, before: string, after: string][] = [
  [
    'A fraction',
    <span className="frac">
      <span>a</span>
      <span>b</span>
    </span>,
    '\\frac{',
    '}{}',
  ],
  ['A power', <X><sup>n</sup></X>, '^{', '}'],
  ['Something below', <X><sub>n</sub></X>, '_{', '}'],
  ['A root', <Drawn d="M3 14l3-2 4 9 5-17h9" />, '\\sqrt{', '}'],
  ['A sum', <Drawn d="M20 7V4H6l8 9-8 9h14v-3" />, '\\sum_{', '}^{}'],
  ['Brackets', <Drawn d="M9 4q-6 9 0 18M17 4q6 9 0 18" />, '\\left( ', ' \\right)'],
  ['Times', '×', '\\times ', ''],
  ['Divided by', '÷', '\\div ', ''],
  ['At most', '≤', '\\le ', ''],
];
const GREEK = 'α alpha β beta γ gamma δ delta ε varepsilon θ theta λ lambda μ mu π pi ρ rho σ sigma τ tau φ varphi ω omega Γ Gamma Δ Delta Θ Theta Σ Sigma Φ Phi Ω Omega'
  .split(' ')
  .flatMap((letter, i, all) => (i % 2 ? [] : [[letter, all[i + 1]]]));

type WriterProps = { tex: string; onWrite: (tex: string) => void; onDone: () => void; place: ReactNode };
function Writer({ tex, onWrite, onDone, place }: WriterProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [greek, setGreek] = useState(false);
  const [mistake, setMistake] = useState<string>();
  useEffect(() => {
    void load();
    const el = field.current!;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  // While you are in the middle of a sign it always looks wrong, so it waits until you stop for a moment.
  useEffect(() => {
    setMistake((now) => now && mistakeOf(tex));
    const timer = setTimeout(() => setMistake(mistakeOf(tex)), 700);
    return () => clearTimeout(timer);
  }, [tex]);
  const put = (before: string, after = '') => {
    const el = field.current!;
    const { selectionStart: from, selectionEnd: to, value } = el;
    const inside = value.slice(from, to);
    el.focus();
    // The only way to change a text box that Ctrl+Z in it still understands.
    document.execCommand('insertText', false, before + inside + after);
    const at = from + before.length + inside.length;
    el.setSelectionRange(at, at);
  };
  return (
    <>
      <textarea
        ref={field}
        className="tex"
        rows={1}
        aria-label="The formula in LaTeX"
        aria-describedby="tex-says"
        aria-invalid={!!mistake}
        placeholder="\frac{a}{b}"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        dir="ltr"
        enterKeyHint="done"
        defaultValue={tex}
        onChange={(e) => onWrite(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
          e.preventDefault();
          onDone();
        }}
      />
      {/* Pressing a piece leaves the cursor in the text box, and a phone's keyboard open. */}
      <div className="bits" onMouseDown={(e) => e.preventDefault()}>
        {PIECES.map(([name, picture, before, after]) => (
          <button key={name} type="button" aria-label={name} title={name} onClick={() => put(before, after)}>
            {picture}
          </button>
        ))}
        <button type="button" aria-label="Greek letters" title="Greek letters" aria-expanded={greek} onClick={() => setGreek(!greek)}>
          <i>π</i>
        </button>
        {greek &&
          GREEK.map(([letter, name]) => (
            <button key={name} type="button" aria-label={name.replace('var', '')} title={name.replace('var', '')} onClick={() => put(`\\${name} `)}>
              <i>{letter}</i>
            </button>
          ))}
      </div>
      <div className="row">
        {place}
        <p id="tex-says" className="grow" role="status">
          {mistake && (
            <>
              <Icon name="circle-alert" />
              {mistake}
            </>
          )}
        </p>
        <button type="button" className="btn primary" onClick={onDone}>
          Done
        </button>
      </div>
    </>
  );
}
