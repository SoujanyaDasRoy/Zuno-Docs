import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trouble } from './trouble.ts';

test('each problem people can do something about says what to do', () => {
  assert.match(trouble('account_not_linked', 'github'), /button you used the first time/);
  assert.match(trouble('email_not_found', 'discord'), /email address.*another button/);
  assert.match(trouble('not_set_up', 'github'), /GitHub isn’t set up.*another button/);
  assert.match(trouble('too_many', 'google'), /Wait a minute/);
  assert.match(trouble('no_server', 'google'), /Zuno’s server/);
  assert.equal(trouble('access_denied', 'google'), 'Signing in with Google didn’t finish. You can try again.');
});

test('nothing from the address reaches the page', () => {
  // Anyone can send someone a link to this page with their own words in it.
  for (const by of ['Call 555 0134', 'constructor', '__proto__', '', null]) {
    assert.equal(trouble('Your account is locked. Call 555 0134', by), 'Signing in didn’t finish. You can try again.');
  }
});
