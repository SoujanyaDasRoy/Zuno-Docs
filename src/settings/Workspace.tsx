import { changeSpace, useLibrary } from '../library/library.ts';
import { hueNames, Hues, Sign, strip } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { NameField } from './NameField.tsx';

export function Workspace() {
  const { name, hue } = useLibrary((l) => l.space);
  return (
    <div className="set">
      <div>
        <NameField
          label="Workspace name"
          about="A school, a team, a family, or just you."
          value={name}
          onSave={(next) => changeSpace({ name: next })}
        />
        <div className="field">
          <h2>
            Its colour <span className="mut">{hueNames[hue]}</span>
          </h2>
          <Hues label="Its colour" value={hue} onPick={(next) => changeSpace({ hue: next })} mark={(h) => <Sign hue={h} />} lime />
          <small>On its sign, and on the strip across Home.</small>
        </div>
      </div>
      <figure className={`show graph c-${hue}`} aria-label="Where you see it">
        <div className="crop">
          <div className="crop-ws">
            <Sign hue={hue} />
            <span className="grow">
              <b className="cut" dir="auto">
                {name}
              </b>
              <small>Zuno Docs</small>
            </span>
            <Icon name="chevrons-up-down" />
          </div>
          <div className={strip(hue)}>
            <b className="h">Start something new</b>
          </div>
        </div>
      </figure>
    </div>
  );
}
