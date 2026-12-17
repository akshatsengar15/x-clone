// Backend ka address. Server 5001 port pe chalta hai.
const API = 'http://localhost:5001/api';

// Logged-in user ki id browser ke localStorage mein save hoti hai
const session = {
  get id() { return localStorage.getItem('userId'); },
  set(id) { localStorage.setItem('userId', id); },
  clear() { localStorage.removeItem('userId'); },
};

// Har request mein x-user-id header apne aap lagta hai
async function api(path, method = 'GET', body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-user-id': session.id || '' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
