import { useState } from 'react';
import type { AuctionView } from '../../../supabase/functions/_shared/games/secret-auction.ts';
import type { GameBoardProps } from '../types';
import styles from './SecretAuctionBoard.module.css';

export default function SecretAuctionBoard({ view, seat, canMove, onMove }: GameBoardProps<AuctionView>) {
  const [bid, setBid] = useState(10);
  const enemy = seat === 0 ? 1 : 0;
  const purse = view.coins[seat];
  const offer = Math.min(bid, purse);
  const waiting = view.myBid !== null;
  return (
    <div className={styles.house}>
      <div className={styles.purses}>
        <p>You: <strong>{view.score[seat]}</strong> treasure · {purse} coins</p>
        <p>Opponent: <strong>{view.score[enemy]}</strong> treasure · {view.coins[enemy]} coins</p>
      </div>
      {view.lot !== null && (
        <>
          <div className={styles.lot}>
            <span>Lot {view.round} of 9</span>
            <strong>{view.lot}</strong>
          </div>
          <p>Still to come: {view.left.join(', ') || 'nothing'}</p>
          <label className={styles.bid}>
            Your bid: <output>{waiting ? view.myBid : offer}</output>
            <input type="range" min={0} max={purse} value={waiting ? (view.myBid ?? 0) : offer} disabled={waiting || !canMove} onChange={(e) => setBid(Number(e.target.value))} />
          </label>
          <button type="button" className={styles.seal} disabled={waiting || !canMove} onClick={() => onMove({ round: view.round, bid: offer })}>
            {waiting ? 'Bid sealed' : 'Seal my bid'}
          </button>
          <p role="status">
            {waiting ? 'Waiting for your opponent…' : view.opponentLocked ? 'Your opponent has sealed a bid.' : 'Both bids are secret, and both get paid.'}
          </p>
        </>
      )}
      {view.sold.length > 0 && (
        <table className={styles.ledger}>
          <caption>Sold</caption>
          <thead><tr><th>Treasure</th><th>You bid</th><th>They bid</th></tr></thead>
          <tbody>
            {[...view.sold].reverse().map((sale) => (
              <tr key={sale.value}><td>{sale.value}</td><td>{sale.bids[seat]}</td><td>{sale.bids[enemy]}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
