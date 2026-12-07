// Account sheet: guests add an email and password to keep their streaks; returning players sign in.
import { sb, createAccount, signIn, signOut } from '../lib/cloud.js';
import { forgetGames } from '../lib/store.js';
import { SOUNDS, nope } from '../ui/feedback.js';

const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

// Password box with an eye button that shows or hides what you typed (Job, 2026-12-07).
const EYE = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';
const EYE_OFF = '<path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.6 3.4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m3 3 18 18"/>';
const eyeSvg = on => `<svg viewBox="0 0 24 24" aria-hidden="true">${on ? EYE_OFF : EYE}</svg>`;
const pwField = (label, name, auto, extra = '') => `<label>${label}<span class="pw-box"><input name="${name}" type="password" autocomplete="${auto}" maxlength="72" required ${extra}><button type="button" class="pw-eye" aria-label="Show password" aria-pressed="false">${eyeSvg(false)}</button></span></label>`;

export async function openAccount(start = 'new') {
  const u = (await sb.auth.getSession()).data.session?.user;
  const d = document.createElement('dialog'); d.className = 'sheet';
  document.body.appendChild(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });

  // Sign up and Log in sit side by side at the top, so nobody has to hunt for the other one.
  const form = mode => `<form method="dialog" class="stack" novalidate>
    <div class="acct-tabs" role="tablist"><button type="button" role="tab" data-mode="new" aria-selected="${mode === 'new'}">Sign up</button><button type="button" role="tab" data-mode="in" aria-selected="${mode === 'in'}">Log in</button></div>
    <h2 class="display">${mode === 'new' ? 'Save your <em>streak</em>' : 'Welcome <em>back</em>'}</h2>
    <p class="muted">${mode === 'new' ? 'Add an email and password to keep your streaks on any phone.' : 'Log in to pick up your streaks.'}</p>
    <label>Email<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
    ${pwField('Password', 'pw', mode === 'new' ? 'new-password' : 'current-password', 'minlength="8"')}
    ${mode === 'new' ? pwField('Password again', 'pw2', 'new-password') : ''}
    <p class="err" role="alert"></p>
    <button class="btn wide">${mode === 'new' ? 'Create account' : 'Log in'}</button>
  </form>`;

  const draw = mode => {
    d.innerHTML = form(mode);
    const f = d.querySelector('form'), err = d.querySelector('.err');
    d.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => b.dataset.mode !== mode && draw(b.dataset.mode)));
    // the eye shows or hides every password box at once, so "Password again" is easy to compare
    d.querySelectorAll('.pw-eye').forEach(eye => eye.addEventListener('click', () => {
      const show = eye.getAttribute('aria-pressed') !== 'true';
      d.querySelectorAll('.pw-eye').forEach(x => {
        x.previousElementSibling.type = show ? 'text' : 'password';
        x.setAttribute('aria-pressed', show); x.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); x.innerHTML = eyeSvg(show);
      });
      SOUNDS.tap();
    }));
    // a wrong entry: say what's wrong, shake the form, light up the box at fault
    const wrong = (msg, field) => { err.textContent = msg; nope(f, field); };
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const email = f.email.value.trim(), pw = f.pw.value;
      if (!/^\S+@\S+\.\S+$/.test(email)) return wrong('That email doesn’t look right.', f.email);
      if (pw.length < 8) return wrong('Use at least 8 characters.', f.pw);
      if (mode === 'new' && pw !== f.pw2.value) return wrong('The passwords don’t match.', f.pw2);
      const b = f.querySelector('.btn'); b.disabled = true; err.textContent = '';
      try {
        await (mode === 'new' ? createAccount(email, pw) : signIn(email, pw));
        // Signing in switches to that account's games (they come back from the server); a new account
        // keeps the guest's, since it's the same player.
        if (mode === 'in') forgetGames();
        SOUNDS.ok(); d.close(); location.reload();
      } catch (x) {
        // One vague message for sign-in, so nobody can test which emails have accounts.
        b.disabled = false;
        wrong(mode === 'in' ? 'Wrong email or password.' : /rate|many/i.test(x.message) ? 'Too many tries. Wait a few minutes.' : 'Couldn’t create the account. Try another email.',
          mode === 'in' ? f.pw : f.email);
      }
    });
  };

  if (u && !u.is_anonymous) {
    d.innerHTML = `<div class="stack"><h2 class="display">Your <em>account</em></h2><p class="muted">Signed in as ${esc(u.email)}</p>
      <button class="btn wide" data-close>Done</button><button class="link center" data-out>Sign out</button></div>`;
    d.querySelector('[data-close]').addEventListener('click', () => d.close());
    d.querySelector('[data-out]').addEventListener('click', async () => { await signOut(); forgetGames(); location.hash = ''; location.reload(); });
  } else draw(start === 'in' ? 'in' : 'new');
  d.showModal(); SOUNDS.tap();
}
