import { $, api, attempt, bindPasswordToggles, mountShell, session } from './core.js';

const existing = session.user();
if (existing) location.replace(existing.role === 'admin' ? 'admin.html' : 'dashboard.html');

await mountShell(null);
bindPasswordToggles();

const params = new URLSearchParams(location.search);
if (params.has('registered')) $('#notice').innerHTML = '<div class="banner ok">Registration complete. Please log in.</div>';
if (params.has('expired')) $('#notice').innerHTML = '<div class="banner bad">Your session expired. Please log in again.</div>';

$('#loginForm').addEventListener('submit', attempt(async (event) => {
  event.preventDefault();
  const { token, user } = await api('login', { method: 'POST', body: { email: $('#email').value.trim(), password: $('#password').value } });
  session.save(token, user);
  location.href = user.role === 'admin' ? 'admin.html' : 'dashboard.html';
}));
