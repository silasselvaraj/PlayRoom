import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../components/ui/Toast';
import { IdentityProvider } from '../features/identity/IdentityProvider';
import type { IdentityService, Profile } from '../features/identity/identityService';
import { App } from './App';

const ada: Profile = { id: 'u1', username: 'Ada', avatarId: 'owl' };

// A test double for the identity boundary only; the app never ships one.
function fakeService(overrides: Partial<IdentityService> = {}): IdentityService {
  return {
    restore: async () => ({ userId: null, profile: null }),
    save: async (username, avatarId) => ({ id: 'u1', username, avatarId }),
    signOut: async () => {},
    onSignedOut: () => () => {},
    ...overrides,
  };
}

function renderApp(service: IdentityService | null, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <IdentityProvider service={service}>
          <App />
        </IdentityProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('App', () => {
  it('says so when Supabase is not configured, and blocks entry', () => {
    renderApp(null);
    expect(screen.getByRole('alert')).toHaveTextContent('not connected');
    expect(screen.getByRole('button', { name: 'Enter the playroom' })).toBeDisabled();
  });

  it('validates the username before contacting the server', async () => {
    const save = vi.fn();
    renderApp(fakeService({ save }));
    await userEvent.type(await screen.findByLabelText('Username'), 'a!');
    await userEvent.click(screen.getByRole('button', { name: 'Enter the playroom' }));
    expect(screen.getByRole('alert')).toHaveTextContent('at least 3');
    expect(save).not.toHaveBeenCalled();
  });

  it('creates a guest with the chosen name and avatar', async () => {
    const save = vi.fn(fakeService().save);
    renderApp(fakeService({ save }));
    await userEvent.type(await screen.findByLabelText('Username'), 'Ada');
    await userEvent.click(screen.getByRole('radio', { name: 'Owl' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enter the playroom' }));
    expect(save).toHaveBeenCalledWith('Ada', 'owl');
    expect(await screen.findByRole('heading', { name: "You're in, Ada" })).toBeInTheDocument();
  });

  it('shows why a username was refused', async () => {
    const save = async () => {
      throw { code: '23505', message: 'violates "profiles_username_unique"' };
    };
    renderApp(fakeService({ save }));
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    await userEvent.type(await screen.findByLabelText('Username'), 'Ada');
    await userEvent.click(screen.getByRole('button', { name: 'Enter the playroom' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('taken');
  });

  it('restores a returning player', async () => {
    renderApp(fakeService({ restore: async () => ({ userId: 'u1', profile: ada }) }));
    expect(await screen.findByRole('heading', { name: "You're in, Ada" })).toBeInTheDocument();
  });

  it('offers a retry, not a new identity, when restoring fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderApp(
      fakeService({
        restore: async () => {
          throw new TypeError('Failed to fetch');
        },
      }),
      '/settings',
    );
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
