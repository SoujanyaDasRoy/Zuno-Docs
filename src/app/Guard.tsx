import { Component, type ReactNode } from 'react';
import { didntLoad, whyNot } from '../ui/late.ts';

type Props = {
  /** The address. Going to another one tries again. */
  at: string;
  children: ReactNode;
};
type State = { failed?: boolean; why?: 'offline' | 'old' | 'broken' };

const words = {
  offline: ['No internet right now', 'Zuno has to fetch this part first. Everything you wrote is still in this browser.'],
  old: ['A new version of Zuno is out', 'This page still runs the old one. Load it again to go on. Everything you wrote is still in this browser.'],
  broken: ['Something went wrong here', 'This page of Zuno stopped working. What was saved is still in this browser.'],
};

/** Shows why a page didn't come, instead of nothing. React can only catch that in a class. */
export class Guard extends Component<Props, State> {
  state: State = {};
  static getDerivedStateFromError = (): State => ({ failed: true });
  async componentDidCatch(error: unknown) {
    this.setState({ why: didntLoad(error) ? await whyNot() : 'broken' });
  }
  componentDidUpdate(before: Props) {
    if (this.state.failed && before.at !== this.props.at) this.setState({ failed: false, why: undefined });
  }
  render() {
    const { failed, why } = this.state;
    if (!failed) return this.props.children;
    if (!why) return null;
    const [title, text] = words[why];
    return (
      <main className="halt" tabIndex={-1}>
        <h1 className="h">{title}</h1>
        <p className="mut">{text}</p>
        <button type="button" className="btn primary" onClick={() => location.reload()}>
          {why === 'old' ? 'Load the new version' : 'Try again'}
        </button>
      </main>
    );
  }
}
