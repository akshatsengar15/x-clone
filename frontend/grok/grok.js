// ---------- grok (Stage 4 ke baad AI chat yahan judega) ----------
function renderGrok() {
  const ais = [['grok', 'Auto-picks the best model for your question'], ['gemini', 'Google Gemini'], ['groq', 'Fast inference via Groq'], ['openrouter', 'Many models, one API']];
  $('#center').innerHTML = `${header('Grok')}
    <div class="empty">
      <h2>✨ Ask the AIs</h2>
      <p class="muted">Kisi bhi post ya reply mein inhe tag karo:</p>
      ${ais.map(([h, d]) => `<a class="urow" href="../profile/profile.html?u=${h}"><div class="avatar">${h[0].toUpperCase()}</div><div><b>@${h}</b><div class="muted">${d}</div></div></a>`).join('')}
    </div>`;
}

startPage('grok', renderGrok);
