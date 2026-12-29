import type { ComponentProps, ReactNode } from 'react';
import { providers } from '../library/auth.ts';
import { changeFolder, changeSpace, changeTag, library, removeFolder, removeTag, signOut, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { me } from '../library/people.ts';
import { isLive } from '../library/places.ts';
import { count } from '../library/text.ts';
import type { Folder, Hue, Tag } from '../library/types.ts';
import { ask } from '../ui/Ask.tsx';
import { Avatar, FolderMark, hueNames, Hues, PaperTag, Sign, TagMark } from '../ui/bits.tsx';
import { usePhone } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { changeLook, useLook, type Mode } from '../ui/look.ts';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { Segmented } from '../ui/Segmented.tsx';
import { toast, working } from '../ui/Toast.tsx';
import { newDoc, newFolder } from './actions.ts';
import { move } from './MoveDialog.tsx';
import { go, leave } from './route.ts';

/** The menus of a folder, a tag, the workspace and yourself. Each opens from more than one place. */

/** A row with the thing itself in every colour. The menu stays open, so you can try a few. */
const colours = (value: Hue, mark: (hue: Hue) => ReactNode, onPick: (hue: Hue) => void, lime = false): MenuItem => ({
  show: (
    <>
      <p className="menu-l two">
        Colour <b>{hueNames[value]}</b>
      </p>
      <Hues label="Colour" value={value} mark={mark} onPick={onPick} lime={lime} inMenu />
    </>
  ),
});

const folderMenu = (folder: Folder): MenuItem[] => [
  { text: 'New document here', icon: 'square-pen', pick: () => newDoc({ folder: folder.id }) },
  { text: 'New folder inside', icon: 'folder-plus', pick: () => newFolder(folder.id) },
  'line',
  {
    text: 'Rename',
    icon: 'pencil',
    pick: () =>
      ask({
        title: 'Rename this folder',
        label: 'Folder name',
        value: folder.name,
        check: (name) => !name && 'Give the folder a name first.',
        button: 'Rename',
        done: (name) => changeFolder(folder.id, { name }),
      }),
  },
  { text: 'Move to another folder', icon: 'folder-input', pick: () => move('folder', folder.id) },
  colours(
    folder.hue,
    (hue) => <FolderMark hue={hue} solid />,
    (hue) => changeFolder(folder.id, { hue }),
  ),
  'line',
  {
    text: 'Delete folder',
    icon: 'trash-2',
    red: true,
    pick: () =>
      ask({
        title: `Delete the folder “${folder.name}”?`,
        text: 'Everything in it moves up one level. No document is deleted.',
        button: 'Delete folder',
        red: true,
        done: () => leave(to.folder(folder.id), folder.parent ? to.folder(folder.parent) : to.recents, () => void removeFolder(folder)),
      }),
  },
];

const folderHead = (folder: Folder) => (
  <>
    <FolderMark hue={folder.hue} solid />
    <b className="cut" dir="auto">
      {folder.name}
    </b>
  </>
);

function tagMenu(tag: Tag): MenuItem[] {
  const { docs, tags } = library();
  const all = [...docs.values()].filter((d) => isLive(d) && d.tags.includes(tag.id)).length;
  return [
    {
      text: 'Rename',
      icon: 'pencil',
      pick: () =>
        ask({
          title: 'Rename this tag',
          label: 'Tag name',
          value: tag.name,
          check: (name) => {
            const taken = tags.find((t) => t.id !== tag.id && t.name.toLowerCase() === name.toLowerCase());
            return name ? taken && `There is already a tag called “${taken.name}”.` : 'Give the tag a name first.';
          },
          button: 'Rename',
          done: (name) => changeTag(tag.id, { name }),
        }),
    },
    colours(
      tag.hue,
      (hue) => <TagMark hue={hue} />,
      (hue) => changeTag(tag.id, { hue }),
    ),
    'line',
    {
      text: 'Delete tag',
      small: all ? (all === 1 ? 'Its document stays' : `Its ${all} documents stay`) : undefined,
      icon: 'trash-2',
      red: true,
      pick: () =>
        ask({
          title: (
            <>
              Delete the tag <PaperTag name={tag.name} hue={tag.hue} />?
            </>
          ),
          text: all ? `It comes off ${count(all, 'document')}. ${all === 1 ? 'The document stays.' : 'The documents stay.'}` : 'No document has it.',
          button: 'Delete tag',
          red: true,
          done: () => leave(to.tag(tag.id), to.recents, () => void removeTag(tag)),
        }),
    },
  ];
}

const tagHead = (tag: Tag) => <PaperTag name={tag.name} hue={tag.hue} />;

export type MoreProps = Pick<ComponentProps<typeof Menu>, 'className' | 'align'> & { folder?: Folder; tag?: Tag; size?: 16 | 20 };
/** The ⋯ button of a folder or a tag. */
export const More = ({ folder, tag, size = 16, ...button }: MoreProps) => (
  <Menu
    {...button}
    label={folder ? `More for the folder ${folder.name}` : `More for the tag ${tag!.name}`}
    head={folder ? folderHead(folder) : tagHead(tag!)}
    items={() => (folder ? folderMenu(folder) : tagMenu(tag!))}
  >
    <Icon name="ellipsis" size={size} />
  </Menu>
);

type ButtonProps = { className: string; children: ReactNode };

export function SpaceMenu({ className, children }: ButtonProps) {
  const space = useLibrary((l) => l.space);
  const folders = useLibrary((l) => l.folders.length);
  const docs = useLibrary((l) => l.docs);
  const phone = usePhone();
  const live = [...docs.values()].filter(isLive).length;
  return (
    <Menu
      label={`${space.name}, workspace`}
      className={className}
      align="start"
      head={
        <>
          <Sign hue={space.hue} />
          <span className="grow">
            <b className="cut" dir="auto">
              {space.name}
            </b>
            <small>
              {count(live, 'document')}, {count(folders, 'folder')}
            </small>
          </span>
        </>
      }
      items={[
        {
          text: 'Rename',
          icon: 'pencil',
          pick: () =>
            ask({
              title: 'Rename this workspace',
              label: 'Workspace name',
              value: space.name,
              check: (name) => !name && 'Give the workspace a name first.',
              button: 'Rename',
              done: (name) => changeSpace({ name }),
            }),
        },
        colours(
          space.hue,
          (hue) => <Sign hue={hue} small />,
          (hue) => changeSpace({ hue }),
          true,
        ),
        'line',
        { text: phone ? 'Change this list' : 'Change the sidebar', icon: 'panel-left', pick: () => go(to.sidebar) },
        { text: 'Workspace settings', icon: 'settings', pick: () => go(to.settings('workspace')) },
      ]}
    >
      {children}
    </Menu>
  );
}

/** Your name, and which account this is. That line stays empty until Zuno's server has said. */
export function Who() {
  const you = useLibrary((l) => l.people[me]);
  const account = useLibrary((l) => l.account);
  return (
    <span className="grow">
      <b className="cut" dir="auto">
        {you.name}
      </b>
      <small className="cut">{account ? account.email : account === null ? 'Not signed in' : '\u00a0'}</small>
    </span>
  );
}

async function leaveAccount() {
  const done = working('Signing out…');
  try {
    await signOut();
    done();
    toast('You’re signed out. Your documents are still in this browser.');
  } catch (error) {
    console.error(error);
    done();
    toast('Zuno’s server didn’t answer, so you’re still signed in. Try again in a moment.');
  }
}

export function YouMenu({ className, children }: ButtonProps) {
  const you = useLibrary((l) => l.people[me]);
  const account = useLibrary((l) => l.account);
  const phone = usePhone();
  return (
    <Menu
      label={account ? `${you.name}, ${account.email}, your menu` : `${you.name}, your menu`}
      className={className}
      align="start"
      head={
        <>
          <Avatar {...you} size={32} />
          <Who />
        </>
      }
      items={[
        { show: <ModeSwitch /> },
        ...(account === null ? [{ text: 'Sign in', icon: 'log-in' as const, pick: () => location.assign('../sign-in/') }] : []),
        { text: 'Your name and colour', icon: 'user-round', pick: () => go(to.settings('you')) },
        ...(account ? [{ text: 'Your account', icon: 'lock-keyhole' as const, pick: () => go(to.settings('account')) }] : []),
        ...(phone ? [] : [{ text: 'Keyboard shortcuts', icon: 'keyboard' as const, pick: () => go(to.settings('keyboard')) }]),
        'line',
        ...(phone ? [{ text: 'Recycle Bin', icon: 'trash-2' as const, pick: () => go(to.bin) }] : []),
        { text: 'Settings', icon: 'settings', pick: () => go(to.settings()) },
        ...(account ? [{ text: 'Sign out', small: `Signed in with ${providers[account.provider]}`, icon: 'log-out' as const, pick: leaveAccount }] : []),
      ]}
    >
      {children}
    </Menu>
  );
}

const ModeSwitch = () => (
  <Segmented<Mode>
    label="Light or dark"
    value={useLook().mode}
    onPick={(mode) => changeLook({ mode }, document.activeElement ?? undefined)}
    options={[
      { value: 'light', text: 'Light', icon: 'sun' },
      { value: 'dark', text: 'Dark', icon: 'moon' },
      { value: 'auto', text: 'Auto', icon: 'laptop' },
    ]}
  />
);
