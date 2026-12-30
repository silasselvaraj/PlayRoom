import { Link, NavLink, Outlet } from 'react-router';
import { useIdentity } from '../../features/identity/IdentityProvider';
import { Avatar } from '../avatars/avatars';
import { Logo } from '../brand/Logo';
import styles from './AppShell.module.css';

export function AppShell() {
  const { state } = useIdentity();
  return (
    <>
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <header className={styles.header}>
        <Link to="/" className={styles.home} aria-label="PLAYROOM home">
          <Logo />
        </Link>
        {state.status === 'ready' && (
          <nav aria-label="Main" className={styles.nav}>
            <NavLink to="/play">Games</NavLink>
            <NavLink to="/leaderboard">Leaderboard</NavLink>
            <NavLink to="/profile">Profile</NavLink>
            <NavLink to="/settings" className={styles.player}>
              <Avatar id={state.profile.avatarId} size={34} />
              <span className={styles.name}>{state.profile.username}</span>
              <span className="visually-hidden">, settings</span>
            </NavLink>
          </nav>
        )}
      </header>
      <main id="main" className={styles.main}>
        <Outlet />
      </main>
    </>
  );
}
