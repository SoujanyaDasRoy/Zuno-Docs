import { changeSpace, useLibrary } from '../library/library.ts';
import { Icon } from '../ui/Icon.tsx';
import { plain } from '../ui/paper.ts';
import { PaperBox } from '../ui/PaperBox.tsx';
import { hideTools, toolGroups, useHidden, type ToolId } from '../ui/tools.ts';

/** The paper new documents start with, and the tools above the text. */
export function Pages({ phone }: { phone: boolean }) {
  const paper = useLibrary((l) => l.space.paper) ?? plain;
  const hidden = useHidden();
  const flip = (id: ToolId) => hideTools(hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id]);
  return (
    <div className="set whole">
      <section className="field">
        <h2>Paper for new documents</h2>
        <PaperBox paper={paper} onChange={(next) => changeSpace({ paper: next })} />
        <small>Documents you already have keep their own paper. You can change it in Page setup, in the document itself.</small>
      </section>
      <section className="field">
        <h2 id="tools-h">
          Tools above the text <span className="mut">{phone ? 'on a computer or tablet' : 'in Pages'}</span>
        </h2>
        <div className="chips" role="group" aria-labelledby="tools-h">
          {toolGroups.map((group, i) => (
            <div key={i}>
              {group.map(({ id, name, icon }) => {
                const on = !hidden.includes(id);
                return (
                  <button key={id} type="button" className="chip" aria-pressed={on} onClick={() => flip(id)}>
                    <Icon name={icon} />
                    {name}
                    <Icon name={on ? 'check' : 'plus'} size={14} />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="row">
          <small className="grow">Press a tool to put it away, and again to get it back. Shortcuts keep working either way.</small>
          {hidden.length > 0 && (
            <button type="button" className="btn outline" onClick={() => hideTools([])}>
              Show them all
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
