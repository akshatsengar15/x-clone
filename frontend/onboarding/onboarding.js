if (!session.id) location.replace('../login/login.html');

$('#obForm').onsubmit = async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  f.handle = f.handle.replace('@', '');
  f.follow = [...document.querySelectorAll('.follow-list input:checked')].map((c) => c.value);
  try { await api('/users/onboarding', 'PUT', f); go('../home/home.html'); }
  catch (err) { $('#err').textContent = err.message; }
};
