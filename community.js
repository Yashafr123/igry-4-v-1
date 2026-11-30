/* Community layer for the games site: remembered players, avatars, friends.
   Talks to /api/* (Vercel Functions + Neon). Games themselves stay untouched;
   best scores are read from the games' own localStorage (games4in1.bests)
   and submitted to the server so the players list shows real totals. */
(function () {
  'use strict';
  var TOKEN_KEY = 'games4in1.playerToken';
  var GUEST_KEY = 'games4in1.guestSession';
  var AVATARS = ['🦊', '🐼', '🦁', '🐯', '🐸', '🦉', '🐙', '🦄', '🐳', '🦋', '🐢', '🐱'];
  var STR = {
    he: { rememberQ: 'לזכור אותך באתר הזה?', nickPh: 'הכינוי שלך', remember: '💾 כן, לזכור אותי', guest: 'לשחק כאורח', players: 'שחקנים ומבקרים', friendsOnly: 'רק חברים', addFriend: 'הוסף לחברים', removeFriend: 'הסר מחברים', visits: 'ביקורים', best: 'שיא כולל', you: 'אתה', edit: 'ערוך פרופיל', forget: 'מחק אותי מהמאגר', close: 'סגור', save: 'שמור', pickAvatar: 'בחרו אווטאר', hi: 'שלום' },
    en: { rememberQ: 'Remember you on this site?', nickPh: 'Your nickname', remember: '💾 Yes, remember me', guest: 'Play as guest', players: 'Players & visitors', friendsOnly: 'Friends only', addFriend: 'Add friend', removeFriend: 'Remove friend', visits: 'visits', best: 'best total', you: 'you', edit: 'Edit profile', forget: 'Delete me from the database', close: 'Close', save: 'Save', pickAvatar: 'Pick an avatar', hi: 'Hi' },
    ru: { rememberQ: 'Запомнить тебя на этом сайте?', nickPh: 'Твой никнейм', remember: '💾 Да, запомнить меня', guest: 'Играть гостем', players: 'Игроки и посетители', friendsOnly: 'Только друзья', addFriend: 'В друзья', removeFriend: 'Убрать из друзей', visits: 'визитов', best: 'лучший итог', you: 'это ты', edit: 'Изменить профиль', forget: 'Удалить меня из базы', close: 'Закрыть', save: 'Сохранить', pickAvatar: 'Выбери аватарку', hi: 'Привет' }
  };
  function lang() {
    var l = (document.documentElement.lang || 'he').slice(0, 2);
    return STR[l] ? l : 'he';
  }
  function t(k) { return STR[lang()][k] || STR.he[k] || k; }
  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    var token = localStorage.getItem(TOKEN_KEY);
    if (token) opts.headers['x-token'] = token;
    var url = path.charAt(0) === '/' ? 'https://igry-4-v-1-prydmn71-bots-projects.vercel.app' + path : path;
    return fetch(url, opts).then(function (r) { return r.json().catch(function () { return {}; }); });
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var style = el('style');
  style.textContent =
    '.cm-fab{position:fixed;bottom:16px;right:16px;z-index:60;width:52px;height:52px;border-radius:50%;border:none;background:#2563eb;color:#fff;font-size:24px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}' +
    '.cm-panel{position:fixed;inset:auto 12px 78px 12px;max-height:70vh;overflow:auto;z-index:61;background:#fff;color:#111;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.3);padding:16px;font-family:inherit}' +
    '@media (min-width:640px){.cm-panel{left:auto;width:380px}}' +
    '.cm-row{display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px solid #eee}' +
    '.cm-ava{font-size:26px}' +
    '.cm-name{font-weight:700}' +
    '.cm-meta{font-size:12px;opacity:.7}' +
    '.cm-btn{border:1px solid #ddd;background:#f8fafc;border-radius:999px;padding:6px 12px;cursor:pointer;font-size:13px}' +
    '.cm-btn.primary{background:#2563eb;color:#fff;border-color:#2563eb}' +
    '.cm-overlay{position:fixed;inset:0;z-index:62;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.cm-card{background:#fff;color:#111;border-radius:18px;padding:20px;max-width:360px;width:100%;text-align:center}' +
    '.cm-avatars{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:12px 0}' +
    '.cm-av{font-size:26px;padding:6px;border-radius:12px;border:2px solid transparent;background:#f1f5f9;cursor:pointer}' +
    '.cm-av.sel{border-color:#2563eb;background:#dbeafe}' +
    '.cm-input{width:100%;box-sizing:border-box;padding:10px;border:1px solid #ddd;border-radius:10px;font-size:16px;margin-top:8px}';
  document.head.appendChild(style);

  var state = { me: null, players: [], friendIds: [], friendsOnly: false };

  function renderPanel() {
    var old = document.querySelector('.cm-panel');
    if (old) old.remove();
    var p = el('div', 'cm-panel');
    p.dir = lang() === 'he' ? 'rtl' : 'ltr';
    var head = el('div');
    head.style.display = 'flex'; head.style.justifyContent = 'space-between'; head.style.alignItems = 'center';
    head.appendChild(el('strong', null, '📖 ' + t('players')));
    var close = el('button', 'cm-btn', t('close'));
    close.onclick = function () { p.remove(); };
    head.appendChild(close);
    p.appendChild(head);
    if (state.me) {
      var mine = el('div', 'cm-row');
      mine.appendChild(el('span', 'cm-ava', state.me.avatar));
      var info = el('div');
      info.appendChild(el('div', 'cm-name', state.me.nickname + ' (' + t('you') + ')'));
      info.appendChild(el('div', 'cm-meta', state.me.visits + ' ' + t('visits')));
      mine.appendChild(info);
      p.appendChild(mine);
      var acts = el('div');
      acts.style.margin = '8px 0';
      var ed = el('button', 'cm-btn', t('edit'));
      ed.onclick = editProfile;
      var fg = el('button', 'cm-btn', t('forget'));
      fg.onclick = forgetMe;
      acts.appendChild(ed); acts.appendChild(document.createTextNode(' ')); acts.appendChild(fg);
      p.appendChild(acts);
    }
    var fwrap = el('label');
    fwrap.style.display = 'block'; fwrap.style.margin = '6px 0';
    var cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = state.friendsOnly;
    cb.onchange = function () { state.friendsOnly = cb.checked; renderPanel(); };
    fwrap.appendChild(cb); fwrap.appendChild(document.createTextNode(' ' + t('friendsOnly')));
    p.appendChild(fwrap);
    state.players.forEach(function (pl) {
      var isMe = state.me && pl.id === state.me.id;
      var isFriend = state.friendIds.indexOf(pl.id) >= 0;
      if (state.friendsOnly && !isFriend && !isMe) return;
      var row = el('div', 'cm-row');
      row.appendChild(el('span', 'cm-ava', pl.avatar));
      var inf = el('div');
      inf.style.flex = '1';
      inf.appendChild(el('div', 'cm-name', pl.nickname + (isMe ? ' (' + t('you') + ')' : '')));
      inf.appendChild(el('div', 'cm-meta', pl.visits + ' ' + t('visits') + ' · ' + t('best') + ': ' + (pl.best_total || 0)));
      row.appendChild(inf);
      if (state.me && !isMe) {
        var b = el('button', 'cm-btn' + (isFriend ? '' : ' primary'), isFriend ? t('removeFriend') : t('addFriend'));
        b.onclick = function () {
          api('/api/friend', { method: 'POST', body: JSON.stringify({ playerId: pl.id, op: isFriend ? 'remove' : 'add' }) })
            .then(function () { loadAll(true); });
        };
        row.appendChild(b);
      }
      p.appendChild(row);
    });
    document.body.appendChild(p);
  }
  function loadAll(reopen) {
    api('/api/players').then(function (d) {
      if (Array.isArray(d.players)) state.players = d.players;
      if (localStorage.getItem(TOKEN_KEY)) {
        api('/api/me').then(function (m) {
          if (m.player) { state.me = m.player; state.friendIds = m.friendIds || []; }
          if (reopen) renderPanel();
        });
      } else if (reopen) renderPanel();
    });
  }
  function showConsent() {
    var ov = el('div', 'cm-overlay');
    var card = el('div', 'cm-card');
    card.dir = lang() === 'he' ? 'rtl' : 'ltr';
    card.appendChild(el('div', null, '👋')).style.fontSize = '30px';
    card.appendChild(el('strong', null, t('rememberQ')));
    var input = el('input', 'cm-input');
    input.placeholder = t('nickPh'); input.maxLength = 24;
    card.appendChild(input);
    card.appendChild(el('div', 'cm-meta', t('pickAvatar')));
    var grid = el('div', 'cm-avatars');
    var chosen = AVATARS[1];
    AVATARS.forEach(function (a) {
      var b = el('button', 'cm-av' + (a === chosen ? ' sel' : ''), a);
      b.type = 'button';
      b.onclick = function () {
        chosen = a;
        grid.querySelectorAll('.cm-av').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel');
      };
      grid.appendChild(b);
    });
    card.appendChild(grid);
    var ok = el('button', 'cm-btn primary', t('remember'));
    ok.style.width = '100%'; ok.style.marginTop = '6px';
    ok.onclick = function () {
      var nick = input.value.trim();
      if (!nick) { input.focus(); return; }
      api('/api/register', { method: 'POST', body: JSON.stringify({ nickname: nick, avatar: chosen }) })
        .then(function (d) {
          if (d.token) {
            localStorage.setItem(TOKEN_KEY, d.token);
            state.me = d.player;
            ov.remove();
            loadAll(false); syncScores();
          }
        });
    };
    var guest = el('button', 'cm-btn', t('guest'));
    guest.style.width = '100%'; guest.style.marginTop = '6px';
    guest.onclick = function () { sessionStorage.setItem(GUEST_KEY, '1'); ov.remove(); };
    card.appendChild(ok); card.appendChild(guest);
    ov.appendChild(card);
    document.body.appendChild(ov);
  }
  function editProfile() {
    if (!state.me) return;
    var nick = prompt(t('nickPh'), state.me.nickname);
    if (nick === null) return;
    var av = prompt(t('pickAvatar') + ': ' + AVATARS.join(' '), state.me.avatar);
    if (av === null) return;
    api('/api/profile', { method: 'POST', body: JSON.stringify({ nickname: nick.trim() || state.me.nickname, avatar: AVATARS.indexOf(av) >= 0 ? av : state.me.avatar }) })
      .then(function (d) { if (d.player) state.me = d.player; loadAll(true); });
  }
  function forgetMe() {
    api('/api/forget', { method: 'POST', body: '{}' }).then(function () {
      localStorage.removeItem(TOKEN_KEY);
      state.me = null; state.friendIds = [];
      loadAll(true);
    });
  }
  function syncScores() {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    var bests = null;
    try { bests = JSON.parse(localStorage.getItem('games4in1.bests') || 'null'); } catch (e) { bests = null; }
    if (!bests || typeof bests !== 'object') return;
    Object.keys(bests).forEach(function (g) {
      var v = bests[g];
      var pts = typeof v === 'number' ? v : (v && typeof v.best === 'number' ? v.best : null);
      if (pts && pts > 0) api('/api/score', { method: 'POST', body: JSON.stringify({ game: String(g).slice(0, 40), points: Math.floor(pts) }) });
    });
  }
  function init() {
    var fab = el('button', 'cm-fab', '👥');
    fab.title = t('players');
    fab.onclick = function () {
      if (document.querySelector('.cm-panel')) { document.querySelector('.cm-panel').remove(); }
      else { loadAll(true); }
    };
    document.body.appendChild(fab);
    var token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      api('/api/checkin', { method: 'POST', body: '{}' }).then(function (d) {
        if (d.player) state.me = d.player; else localStorage.removeItem(TOKEN_KEY);
        loadAll(false); syncScores();
      });
    } else if (!sessionStorage.getItem(GUEST_KEY)) {
      setTimeout(showConsent, 800);
    }
    setInterval(syncScores, 60000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) syncScores(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
