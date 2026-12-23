// Pehle se logged in ho to seedha home
if (session.id) location.replace('../home/home.html');

$('#authForm').onsubmit = async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    await api('/auth/signup', 'POST', f);
    const user = await api('/auth/login', 'POST', f);
    session.set(user.id);
    go('../home/home.html');
  } catch (err) { $('#err').textContent = err.message; }
};
