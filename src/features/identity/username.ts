// Mirrors the profiles_username_format constraint in the database.
const PATTERN = /^[A-Za-z0-9]+([ _-][A-Za-z0-9]+)*$/;

export const USERNAME_MAX = 20;

export function usernameError(value: string): string | null {
  const name = value.trim();
  if (name.length < 3) return 'Use at least 3 characters.';
  if (name.length > USERNAME_MAX) return `Use at most ${USERNAME_MAX} characters.`;
  if (!PATTERN.test(name)) return 'Use letters and numbers, with single spaces, - or _ between them.';
  return null;
}
