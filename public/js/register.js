import { $, api, attempt, bindPasswordToggles, esc, loadConfig, mountShell } from './core.js';

await mountShell(null);
bindPasswordToggles();

const config = await loadConfig();
$('#constituency').innerHTML =
  '<option value="">Select your constituency</option>' + config.constituencies.map((c) => `<option>${esc(c)}</option>`).join('');

// Password strength: one point each for length, mixed case, a digit and a symbol.
const LEVELS = [
  { text: 'Too short', color: '#8b1e2d' }, { text: 'Weak', color: '#8b1e2d' }, { text: 'Fair', color: '#b8913b' },
  { text: 'Good', color: '#4f7f3a' }, { text: 'Strong', color: '#2e6b3f' }
];
const rate = (pw) => [pw.length >= 8, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;

$('#password').addEventListener('input', (event) => {
  const score = event.target.value ? rate(event.target.value) : -1;
  const fill = $('#meterFill');
  fill.style.width = score < 0 ? '0' : (score + 1) * 20 + '%';
  fill.style.background = score < 0 ? 'none' : LEVELS[score].color;
  $('#meterText').textContent = score < 0 ? '' : 'Password strength: ' + LEVELS[score].text;
});

$('#registerForm').addEventListener('submit', attempt(async (event) => {
  event.preventDefault();
  if ($('#password').value !== $('#confirm').value) throw new Error('Passwords do not match');
  await api('register', {
    method: 'POST',
    body: {
      name: $('#name').value, email: $('#email').value, epic: $('#epic').value, age: Number($('#age').value),
      constituency: $('#constituency').value, residence: $('#residence').value,
      password: $('#password').value, declaration: $('#declaration').checked
    }
  });
  location.href = 'login.html?registered=1';
}));
