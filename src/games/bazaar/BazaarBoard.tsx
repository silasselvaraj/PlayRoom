import { bonus, GOODS, HAND_LIMIT, type BazaarView } from '../../../supabase/functions/_shared/games/bazaar.ts';
import type { GameBoardProps } from '../types';
import styles from './BazaarBoard.module.css';

const ICONS = ['🌼', '🧣', '🦪', '🍵', '🪙'];

export default function BazaarBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<BazaarView>) {
  const active = canMove && myTurn;
  const enemy = seat === 0 ? 1 : 0;
  const full = view.hand.length >= HAND_LIMIT;
  const { note } = view;
  return (
    <div className={styles.souk}>
      <p>You {view.coins[seat]} coins · Them {view.coins[enemy]} coins</p>
      <p>Opponent holds {view.opponentCards}. {view.deck} left in the cart.</p>
      {note && (
        <p role="status">
          {note.seat === seat ? 'You' : 'They'} {note.what === 'take' ? `took ${GOODS[note.good]}` : `sold ${note.count} ${GOODS[note.good]} for ${note.paid}`}.
        </p>
      )}
      <h2>Market</h2>
      <div className={styles.goods} role="group" aria-label="Market">
        {view.market.map((good, i) => (
          <button key={i} type="button" disabled={!active || full} aria-label={`Take ${GOODS[good]}`} onClick={() => onMove({ type: 'take', index: i })}>
            <span aria-hidden="true">{ICONS[good]}</span>
            {GOODS[good]}
          </button>
        ))}
      </div>
      <h2>Your stock ({view.hand.length}/{HAND_LIMIT})</h2>
      {GOODS.map((name, good) => {
        const held = view.hand.filter((g) => g === good).length;
        const prices = view.prices[good]!;
        const value = (count: number) => Array.from({ length: count }, (_, i) => prices[i] ?? 1).reduce((a, b) => a + b, bonus(count));
        return (
          <div key={name} className={styles.row}>
            <span className={styles.name}>{ICONS[good]} {name} <small>{prices.length ? `next ${prices.slice(0, 3).join(', ')}` : 'sold out: 1'}</small></span>
            <b>×{held}</b>
            <button type="button" disabled={!active || !held} aria-label={`Sell one ${name}`} onClick={() => onMove({ type: 'sell', good, count: 1 })}>
              Sell 1
            </button>
            <button type="button" disabled={!active || held < 2} aria-label={`Sell all ${name}`} onClick={() => onMove({ type: 'sell', good, count: held })}>
              All{held > 1 ? ` · ${value(held)}` : ''}
            </button>
          </div>
        );
      })}
    </div>
  );
}
