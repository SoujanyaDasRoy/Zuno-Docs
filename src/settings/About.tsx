import { version } from '../../package.json';
import { Zed } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';

/** The open-source projects inside Zuno, with the licence each one gives. */
const made = [
  ['React', 'Drawing the screens', 'MIT'],
  ['Motion', 'Movement', 'MIT'],
  ['Tiptap and ProseMirror', 'Writing', 'MIT'],
  ['Lucide', 'Icons', 'ISC'],
  ['Funnel Display, Geist and Noto Nastaliq Urdu', 'Letters', 'OFL'],
];

export { version };

export const About = () => (
  <div className="set">
    <div>
      <h2 className="h">Zuno Docs</h2>
      <p className="mut big">Version {version}</p>
      <ul className="may">
        <li>
          <span className="tile c-green">
            <Icon name="check" size={18} />
          </span>
          Use it for anything, for free.
        </li>
        <li>
          <span className="tile c-blue">
            <Icon name="wrench" size={18} />
          </span>
          Change it however you like.
        </li>
        <li>
          <span className="tile c-pink">
            <Icon name="code" size={18} />
          </span>
          If you give others a changed version, give them its code too.
        </li>
      </ul>
      <div className="row">
        <a className="btn outline" href="https://github.com/SoujanyaDasRoy/Zuno-Docs" target="_blank" rel="noreferrer">
          <Icon name="code" />
          See the code
        </a>
        <a className="btn outline" href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noreferrer">
          <Icon name="file-text" />
          Read the licence (AGPL, version 3 only)
        </a>
      </div>
      <table className="made">
        <thead>
          <tr>
            <th scope="col">Made with</th>
            <th scope="col">For</th>
            <th scope="col">Licence</th>
          </tr>
        </thead>
        <tbody>
          {made.map(([name, use, licence]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{use}</td>
              <td>{licence}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <figure className="show solid graph c-lime" aria-label="The Zuno sign">
      <span className="zed">
        <Zed />
      </span>
    </figure>
  </div>
);
