import { useState } from 'react';
import { Link } from 'react-router';
import { GameArt } from '../../games/GameArt';
import { FEATURED, GAME_META } from '../../games/meta';
import styles from './GameLibrary.module.css';

function Tiles({ ids }: { ids: string[] }) {
  return (
    <ul className={styles.tiles}>
      {ids.map((id) => {
        const meta = GAME_META[id]!;
        return (
          <li key={id}>
            <Link to={`/games/${id}`}>
              <GameArt id={id} className={styles.art} />
              <strong>{meta.name}</strong>
              <small>
                {meta.difficulty} · about {meta.minutes} min
              </small>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function GameLibrary({ recent }: { recent: string[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const filtering = Boolean(query || category || difficulty);
  const needle = query.trim().toLowerCase();
  const found = Object.entries(GAME_META)
    .filter(
      ([, meta]) =>
        (!needle || `${meta.name} ${meta.blurb}`.toLowerCase().includes(needle)) &&
        (!category || meta.category === category) &&
        (!difficulty || meta.difficulty === difficulty),
    )
    .map(([id]) => id);
  const played = recent.filter((id) => GAME_META[id]).slice(0, 3);

  return (
    <section className={styles.library} aria-labelledby="library-title">
      <h2 id="library-title">Game library</h2>
      <div className={styles.filters}>
        <label>
          Search
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All</option>
            <option value="classic">Classics</option>
            <option value="original">Playroom originals</option>
          </select>
        </label>
        <label>
          Difficulty
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="">Any</option>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </label>
      </div>

      {!filtering && (
        <>
          {played.length > 0 && (
            <>
              <h3>Recently played</h3>
              <Tiles ids={played} />
            </>
          )}
          <h3>Featured</h3>
          <Tiles ids={FEATURED} />
          <h3>All {found.length} games</h3>
        </>
      )}
      {filtering && (
        <p role="status">
          {found.length} {found.length === 1 ? 'game' : 'games'} found
        </p>
      )}
      <Tiles ids={found} />
    </section>
  );
}
