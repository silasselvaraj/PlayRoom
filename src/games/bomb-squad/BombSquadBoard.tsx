import { LEVELS, STRIKES, type BombView } from '../../../supabase/functions/_shared/games/bomb-squad.ts';
import type { GameBoardProps } from '../types';
import styles from './BombSquadBoard.module.css';

export default function BombSquadBoard({ view, canMove, myTurn, onMove }: GameBoardProps<BombView>) {
  const active = canMove && myTurn;
  const { device, manual } = view;
  return (
    <div className={styles.bunker}>
      <p>
        Level {view.level} of {LEVELS} · mistakes {view.strikes}/{STRIKES}
      </p>
      <p role="status">
        {view.note === 'strike' ? 'Wrong! ' : view.note === 'ok' ? 'Good. ' : ''}
        {view.defusing ? 'You have the device. Tell your partner what you see.' : 'You have the manual. Ask what your partner sees.'}
      </p>
      {device && (
        <>
          <p className={styles.serial}>Serial {device.serial}</p>
          <div role="group" aria-label="Wires">
            {device.wires.map((colour, i) => (
              <button
                key={i}
                type="button"
                className={`${styles.wire} ${device.cut.includes(i) ? styles.cut : ''}`}
                style={{ color: colour }}
                disabled={!active || device.wireDone || device.cut.includes(i)}
                aria-label={`Cut wire ${i + 1}, ${colour}`}
                onClick={() => onMove({ type: 'cut', wire: i })}
              >
                {i + 1}. {colour}
                <span />
              </button>
            ))}
          </div>
          <div className={styles.keys} role="group" aria-label="Keypad">
            {device.keys.map((symbol, i) => (
              <button key={symbol} type="button" disabled={!active || device.pressed.includes(symbol)} aria-pressed={device.pressed.includes(symbol)} onClick={() => onMove({ type: 'press', key: i })}>
                {symbol}
              </button>
            ))}
          </div>
        </>
      )}
      {manual && (
        <div className={styles.manual}>
          <h2>Wires</h2>
          <p>Follow the first rule that applies.</p>
          <ol>{manual.rules.map((rule) => <li key={rule}>{rule}</li>)}</ol>
          <h2>Keypad</h2>
          <p>Press the four symbols in the order they appear here.</p>
          <p className={styles.order}>{manual.order.join('  ')}</p>
        </div>
      )}
    </div>
  );
}
