import { useTheme } from '@/hooks/useTheme';
import styles from './Masthead.module.css';

export default function Masthead({ onHelp }: { onHelp?: () => void }) {
  const { room, toggle } = useTheme();
  return (
    <header className={styles.masthead}>
      <span className={styles.name}>
        IntelliTable <span className={styles.version}>v2</span>
      </span>
      <nav className={styles.links}>
        <a href="https://github.com/andrewvallejo/intellitable">Source</a>
        <button type="button" onClick={toggle} aria-label={`Lightbox / Darkroom, now ${room}`}>
          <span className={room === 'lightbox' ? styles.on : styles.off}>Lightbox</span>
          <span className={styles.off}> / </span>
          <span className={room === 'darkroom' ? styles.on : styles.off}>Darkroom</span>
        </button>
        {onHelp && (
          <button type="button" onClick={onHelp} aria-label="Keys">?</button>
        )}
      </nav>
    </header>
  );
}
