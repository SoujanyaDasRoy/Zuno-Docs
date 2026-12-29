import { providers, type AuthProvider } from '../library/auth.ts';

/**
 * Says in plain words why signing in didn't work.
 * Both `code` and `by`, the button that was used, may come from the address, where anyone can write anything.
 * So they only choose between these sentences, and are never shown themselves.
 */
export function trouble(code: string, by: string | null) {
  const how = by && Object.hasOwn(providers, by) ? ` with ${providers[by as AuthProvider]}` : '';
  switch (code) {
    case 'account_not_linked':
      return 'This email already has a Zuno account. Use the button you used the first time.';
    case 'email_not_found':
      return 'Zuno needs an email address, and that account doesn’t share one. Try another button.';
    case 'not_set_up':
      return `Signing in${how} isn’t set up on this server yet. Try another button.`;
    case 'too_many':
      return 'That was a lot of tries. Wait a minute, then try again.';
    case 'no_server':
      return 'Zuno’s server can’t sign you in right now. Check your connection, or try again later.';
    default:
      return `Signing in${how} didn’t finish. You can try again.`;
  }
}
