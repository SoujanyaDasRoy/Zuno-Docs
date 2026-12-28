import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { describe, kindOf, sayKind, type Asset } from '../library/files.ts';
import { to } from '../library/links.ts';
import { useShown } from '../library/pictures.ts';
import { count, langOf } from '../library/text.ts';
import { Icon } from '../ui/Icon.tsx';
import { FileArt, fileKinds } from '../ui/FileArt.tsx';
import { spring } from '../ui/motion.ts';

/** Only pictures and films are shown as they are. Nothing else has to be read for that. */
const shows = (file: Asset) => ['picture', 'video'].includes(kindOf(file));

/** A file drawn as the thing it is. */
export const Art = ({ file }: { file: Asset }) => (
  <FileArt kind={kindOf(file)} name={file.name} say={sayKind(file)} url={useShown(shows(file) ? `picture:${file.id}` : '')} lang={langOf(file.name)} />
);

export const Uses = ({ times }: { times: number }) =>
  times ? (
    <span className="uses" role="img" aria-label={`Used in ${count(times, 'document')}`}>
      <Icon name="file-text" />
      {times}
    </span>
  ) : (
    <span>Not used</span>
  );

type Props = { file: Asset; line: ReactNode; more?: ReactNode; ref?: React.Ref<HTMLElement> };
/** A file on a mat in the colour of its kind. */
export const Card = ({ file, line, more, ref }: Props) => (
  <motion.article
    ref={ref}
    className={`doc file c-${fileKinds[kindOf(file)].hue} ${file.binned ? 'gone' : ''}`}
    layout="position"
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.12 } }}
    transition={spring}
  >
    <span className="mat graph" />
    <a href={to.asset(file.id)}>
      <span className="doc-p">
        <Art file={file} />
      </span>
      <span className="doc-m">
        <span className="grow">
          <b className="cut" dir="auto" lang={langOf(file.name)}>
            {file.name}
          </b>
          <span className="said-only">{describe(file)}, </span>
          <small>{line}</small>
        </span>
      </span>
    </a>
    {more && <span className="doc-x">{more}</span>}
  </motion.article>
);
