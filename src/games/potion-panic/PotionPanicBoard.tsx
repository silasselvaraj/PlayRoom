import { GOAL, type Card, type PotionView } from '../../../supabase/functions/_shared/games/potion-panic.ts';
import type { GameBoardProps } from '../types';
import styles from './PotionPanicBoard.module.css';

const FACE: Record<Card, [string, string]> = {
  moonflower: ['🌸', 'Moonflower'], scale: ['🐉', 'Dragon Scale'], slime: ['🐸', 'Frog Slime'],
  crystal: ['💎', 'Crystal'], ember: ['🔥', 'Ember'], forage: ['🧺', 'Forage: draw two'],
  spill: ['💥', 'Spill: they lose an ingredient'], swipe: ['🫳', 'Swipe: steal a card'], ward: ['🛡️', 'Ward: blocks sabotage'],
};

function story(log: NonNullable<PotionView['log']>, mine: boolean) {
  const who = mine ? 'You' : 'Your rival';
  if (log.what === 'brew') return `${who} brewed a potion!`;
  if (log.what === 'blocked') return `${who} tried sabotage, but a ward stopped it.`;
  if (log.what === 'discard') return `${who} discarded ${FACE[log.card!][1]}.`;
  return `${who} played ${FACE[log.what][1].split(':')[0]}.`;
}

export default function PotionPanicBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<PotionView>) {
  const them = seat === 0 ? 1 : 0;
  const active = canMove && myTurn;
  const bottles = (n: number) => `${'🧪'.repeat(n)}${'▫️'.repeat(GOAL - n)}`;
  const recipe = (title: string, r: PotionView['recipe'], n: number) => (
    <section className={styles.scroll}>
      <h2>{title}</h2>
      <p className={styles.name}>{r.name}</p>
      <p>{r.needs.map((need, i) => <span key={i} role="img" aria-label={FACE[need][1]} title={FACE[need][1]}>{FACE[need][0]}</span>)}</p>
      <p aria-label={`${n} of ${GOAL} potions`}>{bottles(n)}</p>
    </section>
  );

  return (
    <div className={styles.lab}>
      <div className={styles.recipes}>
        {recipe('Your recipe', view.recipe, view.brewed[seat])}
        {recipe('Rival recipe', view.opponentRecipe, view.brewed[them])}
      </div>
      <p>
        Rival holds {view.opponentCards} cards. {view.deckSize} left in the satchel.
      </p>
      {view.log && <p role="status">{story(view.log, view.log.seat === seat)}</p>}
      <button type="button" className={styles.brew} disabled={!active || !view.canBrew} onClick={() => onMove({ type: 'brew' })}>
        Brew {view.recipe.name}
      </button>
      <ul className={styles.hand} aria-label="Your cards">
        {view.hand.map((card, index) => (
          <li key={index}>
            <span aria-hidden="true">{FACE[card][0]}</span>
            <small>{FACE[card][1]}</small>
            {['forage', 'spill', 'swipe'].includes(card) && (
              <button type="button" disabled={!active} onClick={() => onMove({ type: 'play', index })}>
                Play
              </button>
            )}
            <button type="button" disabled={!active} aria-label={`Discard ${FACE[card][1]}`} onClick={() => onMove({ type: 'discard', index })}>
              Discard
            </button>
          </li>
        ))}
      </ul>
      <p>On your turn do one thing: brew, play a card or discard one.</p>
    </div>
  );
}
