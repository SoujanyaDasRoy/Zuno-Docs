import { factIcons } from './bits.tsx';
import { Icon, type IconName } from './Icon.tsx';
import { Menu, type MenuItem } from './Menu.tsx';

type Props = {
  name: string;
  /** What it filters by, for screen readers: "who edited it last" */
  by: string;
  icon: IconName;
  /** What it is set to, if anything. */
  value?: string;
  items: MenuItem[];
  onClear: () => void;
};
/** Narrows a list down. Press it to choose what to look for, and once more to take that away. */
export const Filter = ({ name, by, icon, value, items, onClear }: Props) =>
  value ? (
    <button
      type="button"
      className="btn dash"
      aria-pressed="true"
      aria-label={`${name}: ${value}. Remove this filter`}
      title="Remove this filter"
      onClick={onClear}
    >
      <Icon name={icon} size={14} />
      <span className="cut">
        {name}: {value}
      </span>
      <Icon name="x" size={14} />
    </button>
  ) : (
    <Menu label={`Filter by ${by}`} className="btn dash" align="start" items={items}>
      <Icon name="circle-plus" size={14} />
      {name}
    </Menu>
  );

type FactProps = {
  name: string;
  kind: keyof typeof factIcons;
  /** What you can ask about it, each with how to say it. */
  ways: [string, string][];
  value?: string;
  onPick: (way?: string) => void;
};
/** The same for a fact of your own: "Status: Waiting" */
export const FactFilter = ({ name, kind, ways, value, onPick }: FactProps) => (
  <Filter
    name={name}
    by={name}
    icon={factIcons[kind]}
    value={value && (ways.find(([way]) => way === value)?.[1] ?? value)}
    items={ways.map(([way, text]) => ({ text, pick: () => onPick(way) }))}
    onClear={() => onPick()}
  />
);
