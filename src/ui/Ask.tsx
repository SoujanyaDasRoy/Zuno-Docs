import { useState, type FormEvent, type ReactNode } from 'react';
import { usePhone } from './hooks.ts';
import { Icon } from './Icon.tsx';
import { Modal } from './Modal.tsx';
import { shared } from './shared.ts';

type Question = {
  title: ReactNode;
  text?: ReactNode;
  /** Names the box to type in. Without it, this is a yes or no question. */
  label?: string;
  value?: string;
  /** Says what is wrong with an answer, or nothing if it will do. */
  check?: (answer: string) => string | false | undefined;
  button: string;
  red?: boolean;
  cancel?: string;
  /** Something wise to do before saying yes. */
  first?: { button: string; run: () => void };
  done: (answer: string) => void;
};
const question = shared<Question | null>(null);

/** Asks for a name, or for a yes. Nothing happens if the person closes it. */
export const ask = (q: Question) => question.set(q);

export function Asker() {
  const q = question.use();
  const phone = usePhone();
  const label = typeof q?.title === 'string' ? q.title : (q?.button ?? '');
  return (
    <Modal open={!!q} onClose={() => question.set(null)} label={label} className="dlg" sheet={phone}>
      {q && <Form q={q} />}
    </Modal>
  );
}

function Form({ q }: { q: Question }) {
  const [wrong, setWrong] = useState<string | false>();
  const close = () => question.set(null);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const box = e.currentTarget.querySelector('input');
    const answer = box?.value.trim() ?? '';
    const problem = q.check?.(answer);
    setWrong(problem);
    if (problem) return box?.focus();
    close();
    q.done(answer);
  };

  return (
    <form onSubmit={submit}>
      <h2>{q.title}</h2>
      {q.text && (
        // A link in the question leads away from it.
        <div className="mut dlg-t" onClick={(e) => (e.target as Element).closest('a') && close()}>
          {q.text}
        </div>
      )}
      {q.label && (
        <>
          <div className={`input dlg-i ${wrong ? 'wrong' : ''}`}>
            <input
              aria-label={q.label}
              aria-invalid={!!wrong}
              aria-describedby="wrong"
              placeholder={q.label}
              defaultValue={q.value}
              maxLength={120}
              autoComplete="off"
              autoFocus
              dir="auto"
              onFocus={(e) => e.currentTarget.select()}
              onChange={() => setWrong(undefined)}
            />
          </div>
          <div id="wrong" role="alert">
            {wrong && (
              <p className="say">
                <Icon name="circle-alert" />
                {wrong}
              </p>
            )}
          </div>
        </>
      )}
      <div className="row dlg-b">
        {q.first && (
          <>
            <button type="button" className="btn primary" onClick={q.first.run}>
              {q.first.button}
            </button>
            <span className="grow" />
          </>
        )}
        <button type="button" className="btn outline" onClick={close}>
          {q.cancel ?? 'Cancel'}
        </button>
        <button type="submit" className={q.red ? 'btn outline red' : 'btn primary'}>
          {q.button}
        </button>
      </div>
    </form>
  );
}
