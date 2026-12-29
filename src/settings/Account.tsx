import { useEffect, useState } from 'react';
import { listDevices, providers, signOutDevice, type DeviceSession } from '../library/auth.ts';
import { deleteAccount, signOut, signOutOfAll, useLibrary } from '../library/library.ts';
import { me, type Account as Who } from '../library/people.ts';
import { count } from '../library/text.ts';
import { ago } from '../library/when.ts';
import { ask } from '../ui/Ask.tsx';
import { Avatar } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { toast, working } from '../ui/Toast.tsx';
import { Pair } from './Data.tsx';

/** Asks Zuno's server for something, and only says it is done once the server has done it. */
async function tell(job: () => Promise<string | void>) {
  const done = working('One moment…');
  try {
    const said = await job();
    done();
    if (said) toast(said);
  } catch (error) {
    console.error(error);
    done();
    toast('Zuno’s server didn’t do it, so nothing changed. Try again in a moment.');
  }
}

export function Account() {
  const account = useLibrary((l) => l.account);
  if (account === undefined) return <p className="mut big data">Asking Zuno’s server who you are…</p>;
  return account ? <SignedIn key={account.id} account={account} /> : <SignedOut />;
}

const SignedOut = () => (
  <div className="data">
    <h2 className="h">You’re not signed in</h2>
    <p className="mut big">Zuno works without an account. Your documents stay in this browser either way.</p>
    <div className="row">
      <a className="btn primary" href="../sign-in/">
        Sign in
      </a>
      <a className="btn outline" href="../sign-up/">
        Make an account
      </a>
    </div>
  </div>
);

function SignedIn({ account }: { account: Who }) {
  const you = useLibrary((l) => l.people[me]);
  const [devices, setDevices] = useState<DeviceSession[] | 'none'>();
  const look = () => {
    setDevices(undefined);
    listDevices().then(
      (all) => setDevices(all.sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || b.createdAt.localeCompare(a.createdAt))),
      (error) => {
        console.error(error);
        setDevices('none');
      },
    );
  };
  useEffect(look, []);
  const with_ = providers[account.provider];

  const leaveAll = () =>
    ask({
      title: 'Sign out everywhere?',
      text: 'That goes for this browser too. Documents stay on the devices where they are.',
      button: 'Sign out everywhere',
      done: () =>
        void tell(async () => {
          await signOutOfAll();
          return 'You’re signed out on every device.';
        }),
    });
  const remove = () =>
    ask({
      title: 'Delete your account?',
      text: `Zuno’s server forgets your name, your email address and your devices. This can’t be undone. Your documents stay in this browser, and your ${with_} account stays as it is.`,
      button: 'Delete my account',
      red: true,
      done: () =>
        void tell(async () => {
          if ((await deleteAccount()) === 'deleted') return 'Your account is deleted. Your documents are still in this browser.';
          ask({
            title: 'Sign in once more first',
            text: 'You signed in more than a day ago. So that nobody else can delete your account, sign in again, then come back here.',
            button: 'Sign out and in again',
            done: () =>
              void tell(async () => {
                await signOut();
                location.assign('../sign-in/');
              }),
          });
        }),
    });

  return (
    <div className="data">
      <div className="whose">
        <Avatar {...you} size={64} />
        <div className="grow">
          <h2 className="h cut" dir="auto">
            {account.name || account.email}
          </h2>
          <p className="mut">
            {account.email}
            <br />
            You sign in with {with_}
          </p>
        </div>
      </div>
      <section aria-labelledby="devices">
        <h2 id="devices">Where you’re signed in</h2>
        {devices === 'none' ? (
          <div className="row">
            <p className="mut">Zuno’s server didn’t answer.</p>
            <button type="button" className="btn outline" onClick={look}>
              Try again
            </button>
          </div>
        ) : (
          <ul className="devices" aria-busy={!devices}>
            {devices?.map((d) => (
              <li key={d.id}>
                <span className={`tile ${d.isCurrent ? 'c-lime' : 'c-grey'}`}>
                  <Icon name="laptop" size={20} />
                </span>
                <span className="grow">
                  <b>{d.device}</b>
                  <small>
                    Signed in {ago(Date.parse(d.createdAt))}
                    {d.ipAddress && `, from ${d.ipAddress}`}
                  </small>
                </span>
                {d.isCurrent ? (
                  <span className="mut">This browser</span>
                ) : (
                  <button
                    type="button"
                    className="btn outline"
                    aria-label={`Sign out ${d.device}`}
                    onClick={() =>
                      void tell(async () => {
                        await signOutDevice(d.id);
                        look();
                        return `${d.device} is signed out.`;
                      })
                    }
                  >
                    Sign out
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <Pair icon="log-out" hue="orange" name="Sign out everywhere" about="For when you lost a device, or used one that isn’t yours.">
        <button type="button" className="btn outline" onClick={leaveAll}>
          Sign out everywhere{Array.isArray(devices) && devices.length > 1 && ` (${count(devices.length, 'device')})`}
        </button>
      </Pair>
      <Pair icon="trash-2" hue="pink" name="Delete your account" about="Your documents stay in this browser. This can’t be undone.">
        <button type="button" className="btn outline red" onClick={remove}>
          Delete my account
        </button>
      </Pair>
    </div>
  );
}
