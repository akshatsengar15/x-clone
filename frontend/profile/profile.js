let profileTab = 'posts';

// ---------- profile ----------
async function renderProfile(handle) {
  const u = await api('/users/' + encodeURIComponent(handle));
  const mine = u.id === me.id;
  const list = u[profileTab];
  $('#center').innerHTML = `
    ${header(u.name, true)}
    <div class="profile-top">
      <div class="avatar big" style="${avBg(u)}">${initials(u)}</div>
      ${mine ? '<button class="btn outline small" id="editBtn">Edit profile</button>'
      : `<button class="btn small ${u.isFollowing ? 'outline' : ''}" id="followBtn">${u.isFollowing ? 'Following' : 'Follow'}</button>`}
    </div>
    <div class="pinfo">
      <h2>${esc(u.name)} ${u.isAI ? '<span class="badge">AI</span>' : ''}</h2>
      <div class="muted">@${esc(u.handle)}</div>
      <p>${esc(u.bio || '')}</p>
      <div class="muted">📅 Joined ${joined(u.createdAt)}</div>
      <div class="counts"><span><b>${u.followingCount}</b> Following</span><span><b>${u.followersCount}</b> Followers</span></div>
      <div id="editBox"></div>
    </div>
    <div class="tabs">
      ${['posts', 'replies', 'likes'].map((t) => `<button data-ptab="${t}" class="${profileTab === t ? 'on' : ''}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}
    </div>
    <div id="feed">${listHtml(list, `No ${profileTab} yet`)}</div>`;
  bindBack();
  document.querySelectorAll('[data-ptab]').forEach((b) => (b.onclick = () => { profileTab = b.dataset.ptab; renderProfile(handle); }));
  bindPosts($('#feed'), () => renderProfile(handle));

  const fb = $('#followBtn');
  if (fb) fb.onclick = async () => { await api(`/users/${u.id}/follow`, 'POST'); renderProfile(handle); };

  const eb = $('#editBtn');
  if (eb) eb.onclick = () => {
    $('#editBox').innerHTML = `
      <form class="edit-form" id="editForm">
        <input name="name" value="${esc(u.name)}" placeholder="Name" required>
        <textarea name="bio" rows="3" placeholder="Bio">${esc(u.bio || '')}</textarea>
        <button class="btn small" type="submit">Save</button>
      </form>`;
    $('#editForm').onsubmit = async (e) => {
      e.preventDefault();
      await api('/users/profile', 'PUT', Object.fromEntries(new FormData(e.target)));
      location.reload(); // sidebar mein bhi naya naam dikhe
    };
  };
}

startPage('profile', () => renderProfile(param('u') || me.handle));
