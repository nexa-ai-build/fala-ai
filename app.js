/* FALA AI — messaging app client. Stage 1: accounts, chats list, realtime text chat. */
(function () {
  'use strict';
  const CFG = window.FALA_CONFIG;
  function safeStorage() {
    try { localStorage.setItem('__fala_t', '1'); localStorage.removeItem('__fala_t'); return localStorage; }
    catch (e) {
      const m = new Map();
      return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
    }
  }
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storage: safeStorage() }
  });
  const F = window.FALA = window.FALA || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const S = {
    user: null, profile: null, convs: [], conv: null, msgs: [], contacts: [], statuses: [],
    calls: [], lang: 'ar', archived: false, media: new Map(), chan: null, convChan: null,
    online: new Set(), typing: new Map(), rec: null, recChunks: [], recStart: 0, recTimer: null,
    aiConvId: null, call: null, pendingFiles: null, booted: false
  };
  window.__fala = S;

  /* ---------- i18n ---------- */
  const I18N = {
    ar: {
      tagline: 'مراسلة فورية، حالات، مكالمات، ومساعد ذكي جوه محادثاتك',
      login: 'تسجيل الدخول', signup: 'حساب جديد', email: 'البريد الإلكتروني', password: 'كلمة المرور',
      name: 'الاسم', username: 'اسم المستخدم', createAccount: 'إنشاء الحساب', forgot: 'نسيت كلمة المرور؟',
      privateChat: 'محادثاتك خاصة بحسابك', chats: 'المحادثات', archived: 'الأرشيف',
      searchPh: 'ابحث في المحادثات والرسائل', typeMsg: 'اكتب رسالة', recording: 'جاري التسجيل… اضغط إيقاف للإرسال',
      statuses: 'الحالات', newStatus: 'حالة جديدة', calls: 'المكالمات', contacts: 'جهات الاتصال',
      addContact: 'إضافة', profile: 'الملف الشخصي', language: 'اللغة', aboutApp: 'عن التطبيق',
      logout: 'تسجيل الخروج', about: 'نبذة', save: 'حفظ', aiSub: 'مساعدك الذكي',
      askAi: 'اسأل FALA أي حاجة', settings: 'الإعدادات', mute: 'كتم', end: 'إنهاء', speaker: 'مكبر',
      now: 'الآن', online: 'متصل', offline: 'آخر ظهور', typing: 'بيكتب…',
      noChats: 'لسه مفيش محادثات. اضغط + وابدأ محادثة.', noContacts: 'لسه مفيش جهات اتصال محفوظة.',
      noCalls: 'لسه مفيش مكالمات.', noStatus: 'لسه مفيش حالات من جهات اتصالك.',
      deletedMsg: 'تم حذف هذه الرسالة', you: 'أنت', sendFailed: 'الرسالة لم تُرسل',
      loginFailed: 'البريد أو كلمة المرور غير صحيحة', signupFailed: 'تعذر إنشاء الحساب',
      signedOut: 'تم تسجيل الخروج', saved: 'تم الحفظ', copied: 'تم النسخ',
      archive: 'أرشفة', unarchive: 'إزالة من الأرشيف', pin: 'تثبيت', unpin: 'إلغاء التثبيت',
      muteChat: 'كتم الإشعارات', unmuteChat: 'إلغاء الكتم', deleteChat: 'حذف المحادثة',
      clearChat: 'مسح الرسائل', deleteMsg: 'حذف الرسالة', reply: 'رد', cancel: 'إلغاء',
      askFala: 'اسأل FALA عن المحادثة', summarize: 'لخّص المحادثة', draft: 'اكتب رد مقترح',
      newChat: 'محادثة جديدة', searchUser: 'ابحث باسم المستخدم', add: 'إضافة',
      startChat: 'ابدأ محادثة', myStatus: 'حالتي', addStatus: 'إضافة حالة',
      textStatus: 'نص', photoStatus: 'صورة', videoStatus: 'فيديو', statusHint: 'اكتب حالتك…',
      publish: 'نشر', viewers: 'مشاهدات', callAudio: 'مكالمة صوتية', callVideo: 'مكالمة فيديو',
      ringing: 'بيرن…', calling: 'جاري الاتصال…', inCall: 'في مكالمة', callEnded: 'انتهت المكالمة',
      incoming: 'مكالمة واردة', accept: 'رد', decline: 'رفض', missed: 'مكالمة فائتة',
      aiThinking: 'FALA بيفكر…', aiError: 'مساعد FALA مش متاح دلوقتي',
      offlineQueue: 'لا يوجد اتصال — هيتابع أول ما النت يرجع',
      wrongPass: 'كلمة المرور قصيرة (٦ حروف على الأقل)',
      usernameTaken: 'اسم المستخدم محجوز، جرّب اسم تاني',
      notFound: 'مفيش مستخدم بالاسم ده',
      deviceCode: 'كود الجهاز', copy: 'نسخ', copied2: 'تم نسخ الكود', joinInvite: 'دخول بكود دعوة',
      oldAccount: 'دخول بحساب قديم (إيميل)', addByCode: 'أضف جهاز بكوده', codeHint: 'مثال: A7K2Q9',
      inviteCode: 'كود الدعوة', inviteHint: 'أي حد عنده الكود ده يقدر يدخل المحادثة', join: 'دخول',
      codeNotFound: 'مفيش جهاز بالكود ده', inviteNotFound: 'كود الدعوة غير صحيح', back: 'رجوع'
    },
    en: {
      tagline: 'Instant messaging, status, calls, and an AI assistant inside your chats',
      login: 'Sign in', signup: 'New account', email: 'Email', password: 'Password',
      name: 'Name', username: 'Username', createAccount: 'Create account', forgot: 'Forgot password?',
      privateChat: 'Your chats stay in your account', chats: 'Chats', archived: 'Archived',
      searchPh: 'Search chats and messages', typeMsg: 'Type a message', recording: 'Recording… tap stop to send',
      statuses: 'Status', newStatus: 'New status', calls: 'Calls', contacts: 'Contacts',
      addContact: 'Add', profile: 'Profile', language: 'Language', aboutApp: 'About',
      logout: 'Sign out', about: 'About', save: 'Save', aiSub: 'Your AI assistant',
      askAi: 'Ask FALA anything', settings: 'Settings', mute: 'Mute', end: 'End', speaker: 'Speaker',
      now: 'now', online: 'online', offline: 'last seen', typing: 'typing…',
      noChats: 'No chats yet. Tap + to start one.', noContacts: 'No saved contacts yet.',
      noCalls: 'No calls yet.', noStatus: 'No status from your contacts yet.',
      deletedMsg: 'This message was deleted', you: 'You', sendFailed: 'Message not sent',
      loginFailed: 'Wrong email or password', signupFailed: 'Could not create the account',
      signedOut: 'Signed out', saved: 'Saved', copied: 'Copied',
      archive: 'Archive', unarchive: 'Unarchive', pin: 'Pin', unpin: 'Unpin',
      muteChat: 'Mute notifications', unmuteChat: 'Unmute', deleteChat: 'Delete chat',
      clearChat: 'Clear messages', deleteMsg: 'Delete message', reply: 'Reply', cancel: 'Cancel',
      askFala: 'Ask FALA about this chat', summarize: 'Summarize chat', draft: 'Draft a reply',
      newChat: 'New chat', searchUser: 'Search by username', add: 'Add',
      startChat: 'Start chat', myStatus: 'My status', addStatus: 'Add status',
      textStatus: 'Text', photoStatus: 'Photo', videoStatus: 'Video', statusHint: 'Type your status…',
      publish: 'Publish', viewers: 'views', callAudio: 'Voice call', callVideo: 'Video call',
      ringing: 'Ringing…', calling: 'Calling…', inCall: 'In call', callEnded: 'Call ended',
      incoming: 'Incoming call', accept: 'Accept', decline: 'Decline', missed: 'Missed call',
      aiThinking: 'FALA is thinking…', aiError: 'FALA assistant is unavailable right now',
      offlineQueue: 'Offline — will retry when the network is back',
      wrongPass: 'Password is too short (6 characters min)',
      usernameTaken: 'Username is taken, try another',
      notFound: 'No user with that username',
      deviceCode: 'Device code', copy: 'Copy', copied2: 'Code copied', joinInvite: 'Join with invite code',
      oldAccount: 'Sign in with an old email account', addByCode: 'Add a device by code', codeHint: 'e.g. A7K2Q9',
      inviteCode: 'Invite code', inviteHint: 'Anyone with this code can join the chat', join: 'Join',
      codeNotFound: 'No device with that code', inviteNotFound: 'Invite code is not valid', back: 'Back'
    }
  };
  const t = (k) => (I18N[S.lang] && I18N[S.lang][k]) || I18N.ar[k] || k;

  function applyLang() {
    document.documentElement.lang = S.lang;
    document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    document.body.dir = document.documentElement.dir;
    $$('[data-i18n]').forEach((n) => { n.textContent = t(n.getAttribute('data-i18n')); });
    $$('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.getAttribute('data-i18n-ph')); });
    const lv = $('#lang-val'); if (lv) lv.textContent = S.lang === 'ar' ? 'العربية' : 'English';
  }

  /* ---------- ui helpers ---------- */
  let toastTimer = null;
  function toast(msg) {
    const n = $('#toast'); if (!n) return;
    n.textContent = msg; n.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => n.classList.remove('show'), 3200);
  }
  function openSheet(title, nodes) {
    $('#sheet-title').textContent = title;
    const body = $('#sheet-body'); body.innerHTML = '';
    nodes.forEach((n) => body.appendChild(n));
    $('#sheet').hidden = false;
  }
  function closeSheet() { $('#sheet').hidden = true; }
  function sheetItem(icon, label, sub, cls, onClick) {
    const b = el('button', 'sheet-item' + (cls ? ' ' + cls : ''));
    b.innerHTML = '<svg class="ic"><use href="#' + icon + '"/></svg><span>' + esc(label) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
    b.addEventListener('click', () => { closeSheet(); onClick(); });
    return b;
  }
  const two = (n) => (n < 10 ? '0' + n : '' + n);
  function timeShort(iso) {
    if (!iso) return '';
    const d = new Date(iso), now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    if (sameDay) return two(d.getHours()) + ':' + two(d.getMinutes());
    const y = new Date(now.getTime() - 86400000);
    if (d.toDateString() === y.toDateString()) return S.lang === 'ar' ? 'أمس' : 'Yesterday';
    return two(d.getDate()) + '/' + two(d.getMonth() + 1);
  }
  function dayLabel(iso) {
    const d = new Date(iso), now = new Date();
    if (d.toDateString() === now.toDateString()) return S.lang === 'ar' ? 'اليوم' : 'Today';
    const y = new Date(now.getTime() - 86400000);
    if (d.toDateString() === y.toDateString()) return S.lang === 'ar' ? 'أمس' : 'Yesterday';
    return d.toLocaleDateString(S.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long' });
  }
  function lastSeen(iso) {
    if (!iso) return '';
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 90) return t('online');
    if (diff < 3600) return Math.round(diff / 60) + (S.lang === 'ar' ? ' د' : 'm');
    if (diff < 86400) return Math.round(diff / 3600) + (S.lang === 'ar' ? ' س' : 'h');
    return timeShort(iso);
  }
  function initials(name) {
    const s = String(name || '?').trim();
    return s ? s.slice(0, 2).toUpperCase() : '?';
  }
  async function mediaUrl(path) {
    if (!path) return null;
    const c = S.media.get(path);
    if (c && c.exp > Date.now() + 30000) return c.url;
    const { data, error } = await sb.storage.from('fala-media').createSignedUrl(path, 3600);
    if (error || !data) return null;
    S.media.set(path, { url: data.signedUrl, exp: Date.now() + 3600 * 1000 });
    return data.signedUrl;
  }
  async function prefetchMedia(paths) {
    const need = paths.filter((p) => p && (!S.media.get(p) || S.media.get(p).exp < Date.now() + 60000));
    if (!need.length) return;
    const { data, error } = await sb.storage.from('fala-media').createSignedUrls(need, 3600);
    if (error || !data) return;
    data.forEach((d) => { if (d.signedUrl) S.media.set(d.path, { url: d.signedUrl, exp: Date.now() + 3600 * 1000 }); });
  }
  function paintAvatar(node, profileOrName, path) {
    if (!node) return;
    node.innerHTML = '';
    node.textContent = initials(profileOrName);
    if (path) {
      mediaUrl(path).then((u) => {
        if (!u) return;
        const img = el('img'); img.src = u; img.alt = '';
        node.innerHTML = ''; node.appendChild(img);
      });
    }
  }

  /* ---------- auth ---------- */
  function showAuth(msg) {
    $('#splash').hidden = true;
    $('#shell').hidden = true;
    $('#auth').hidden = false;
    const m = $('#auth-msg'); if (m) { m.textContent = msg || ''; m.className = 'auth-msg'; }
  }
  function authMsg(msg, ok) {
    const m = $('#auth-msg'); m.textContent = msg || ''; m.className = 'auth-msg' + (ok ? ' ok' : '');
  }
  $$('[data-authtab]').forEach((b) => b.addEventListener('click', () => {
    const tab = b.getAttribute('data-authtab');
    $$('#auth-tabs .seg-btn').forEach((x) => x.classList.toggle('is-on', x === b));
    $('#form-login').hidden = tab !== 'login';
    $('#form-signup').hidden = tab !== 'signup';
    authMsg('');
  }));

  $('#form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    const { error } = await sb.auth.signInWithPassword({
      email: $('#login-email').value.trim(), password: $('#login-pass').value
    });
    btn.disabled = false;
    if (error) { authMsg(t('loginFailed') + ' (' + error.message + ')'); return; }
  });

  $('#form-signup').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    const username = $('#su-username').value.trim();
    const { data, error } = await sb.auth.signUp({
      email: $('#su-email').value.trim(),
      password: $('#su-pass').value,
      options: { data: { name: $('#su-name').value.trim(), username } }
    });
    btn.disabled = false;
    if (error) {
      const msg = /already|registered/i.test(error.message) ? t('usernameTaken') : t('signupFailed') + ' (' + error.message + ')';
      authMsg(msg); return;
    }
    if (data.session) { await startApp(); }
    else { authMsg(t('signup') + ' ✓ — ' + t('login'), true); }
  });

  $('#btn-forgot').addEventListener('click', async () => {
    const email = $('#login-email').value.trim();
    if (!email) { authMsg(t('email')); return; }
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    authMsg(error ? error.message : (S.lang === 'ar' ? 'بعتنالك لينك على الإيميل' : 'Reset link sent'), !error);
  });

  async function signOut() {
    await sb.auth.signOut();
    S.user = null; S.profile = null; S.convs = []; S.conv = null;
    if (S.chan) { sb.removeChannel(S.chan); S.chan = null; }
    showAuth(t('signedOut'));
  }
  $('#btn-logout').addEventListener('click', signOut);

  /* ---------- router ---------- */
  function showScreen(id) {
    $$('.screen').forEach((s) => s.classList.toggle('is-on', s.id === 's-' + id));
    $$('.tab').forEach((b) => b.classList.toggle('is-on', b.getAttribute('data-tab') === id));
    if (['chats', 'status', 'calls', 'settings'].indexOf(id) >= 0) $('#topbar').hidden = false;
    else $('#topbar').hidden = true;
  }
  $$('.tab').forEach((b) => b.addEventListener('click', () => {
    const tab = b.getAttribute('data-tab');
    showScreen(tab);
    if (tab === 'status' && F.loadStatuses) F.loadStatuses();
    if (tab === 'calls' && F.loadCalls) F.loadCalls();
    if (tab === 'settings' && F.renderSettingsCard) F.renderSettingsCard();
  }));
  $$('[data-back]').forEach((b) => b.addEventListener('click', () => {
    if (S.conv) { S.conv = null; if (F.leaveConvChannel) F.leaveConvChannel(); if (F.loadConversations) F.loadConversations(); }
    showScreen('chats');
  }));

  /* ---------- boot ---------- */
  async function boot() {
    const { data } = await sb.auth.getSession();
    if (data && data.session) { await startApp(); return; }
    // No account needed: create an anonymous device session automatically.
    const { error } = await sb.auth.signInAnonymously();
    if (error) {
      showAuth((S.lang === 'ar' ? 'مش قادر أبدأ جلسة الجهاز: ' : 'Could not start the device session: ') + (error.message || '') + (S.lang === 'ar' ? ' — اضغط تحديث الصفحة.' : ' — reload the page.'));
      return;
    }
    await startApp();
    sb.auth.onAuthStateChange((evt, session) => {
      if (evt === 'SIGNED_IN' && session && !S.booted) startApp();
      if (evt === 'SIGNED_OUT') { S.booted = false; showAuth(); }
    });
  }

  async function startApp() {
    if (S.booted || S.booting) return;
    S.booting = true;
    try { await startAppInner(); } finally { S.booting = false; }
  }

  async function startAppInner() {
    const { data: u } = await sb.auth.getUser();
    if (!u || !u.user) { showAuth(); return; }
    S.user = u.user;
    let prof = null;
    for (let i = 0; i < 4 && !prof; i++) {
      const r = await sb.from('fala_profiles').select('*').eq('id', S.user.id).maybeSingle();
      prof = r.data;
      if (!prof) await new Promise((res) => setTimeout(res, 500));
    }
    S.profile = prof || { id: S.user.id, name: S.user.email, username: S.user.email.split('@')[0], lang: 'ar' };
    S.lang = S.profile.lang === 'en' ? 'en' : 'ar';
    applyLang();
    $('#splash').hidden = true; $('#auth').hidden = true; $('#shell').hidden = false;
    const vn = $('#ver'); if (vn) vn.textContent = 'v' + (window.FALA_CONFIG.version || '1.0');
    S.booted = true;
    if (F.renderSettingsCard) F.renderSettingsCard();
    if (F.loadConversations) await F.loadConversations();
    if (F.subscribeRealtime) F.subscribeRealtime();
    if (F.subscribePresence) F.subscribePresence();
    showScreen('chats');
    heartbeat();
    setInterval(heartbeat, 60000);
    if (F.pollIncomingCalls) F.pollIncomingCalls();
  }

  async function heartbeat() {
    if (!S.user) return;
    await sb.from('fala_profiles').update({ last_seen: new Date().toISOString() }).eq('id', S.user.id);
  }

  Object.assign(F, { S, sb, t, toast, openSheet, closeSheet, sheetItem, esc, el, timeShort, dayLabel, mediaUrl, prefetchMedia, paintAvatar, showScreen, initials, lastSeen, applyLang, authMsg, signOut, startApp });
  boot();
})();
/* FALA AI — part 2: conversations, realtime, chat, media, voice. */
(function () {
  'use strict';
  const F = window.FALA, S = F.S, sb = F.sb, t = F.t, esc = F.esc, el = F.el, $ = (s) => document.querySelector(s), $$ = (s) => Array.prototype.slice.call(document.querySelectorAll(s));
  const uid = () => (S.user ? S.user.id : null);

  /* ================= conversations ================= */
  F.loadConversations = async function () {
    const { data, error } = await sb.rpc('fala_conv_list');
    if (error) { console.warn('conv_list', error); return; }
    S.convs = data || [];
    await F.prefetchMedia(S.convs.map((c) => c.other_avatar).filter(Boolean));
    F.renderConversations();
  };

  function previewOf(c) {
    if (!c.last_at) return '';
    let body = c.last_body || '';
    if (c.last_kind === 'image') body = '📷 ' + (S.lang === 'ar' ? 'صورة' : 'Photo');
    else if (c.last_kind === 'video') body = '🎬 ' + (S.lang === 'ar' ? 'فيديو' : 'Video');
    else if (c.last_kind === 'audio') body = '🎙 ' + (S.lang === 'ar' ? 'رسالة صوتية' : 'Voice message');
    else if (c.last_kind === 'file') body = '📎 ' + (S.lang === 'ar' ? 'ملف' : 'File');
    else if (c.last_kind === 'call') body = '📞 ' + (S.lang === 'ar' ? 'مكالمة' : 'Call');
    if (c.last_sender === uid() && !c.last_is_ai) body = (S.lang === 'ar' ? 'أنت: ' : 'You: ') + body;
    return body;
  }

  F.renderConversations = function () {
    const list = $('#conv-list');
    if (!list) return;
    const rows = S.convs.filter((c) => (S.archived ? c.archived : !c.archived) && !c.hidden);
    list.innerHTML = '';
    if (!rows.length) {
      if (S.archived) { list.appendChild(el('div', 'empty', S.lang === 'ar' ? 'الأرشيف فاضي.' : 'Archive is empty.')); return; }
      list.appendChild(onboardCard());
      return;
    }
    rows.forEach((c) => {
      const b = el('button', 'conv');
      const name = c.kind === 'ai' ? 'FALA AI' : (c.other_name || c.title || '—');
      const av = el('span', 'avatar');
      if (c.kind === 'ai') av.innerHTML = '<svg class="ic" style="color:var(--gold)"><use href="#i-spark"/></svg>';
      else F.paintAvatar(av, name, c.other_avatar);
      const main = el('div', 'conv-main');
      main.innerHTML =
        '<div class="conv-top"><span class="conv-name">' + (c.pinned ? '<svg class="ic pin-mark" style="width:13px;height:13px;vertical-align:-2px;display:inline"><use href="#i-pin"/></svg> ' : '') + esc(name) +
        '</span><span class="conv-time">' + F.timeShort(c.last_at) + '</span></div>' +
        '<div class="conv-bottom"><span class="conv-last">' + esc(previewOf(c)) + '</span>' +
        (c.unread ? '<span class="unread">' + (c.unread > 99 ? '99+' : c.unread) + '</span>' : '') + '</div>';
      b.appendChild(av); b.appendChild(main);
      b.addEventListener('click', () => F.openChat(c));
      list.appendChild(b);
    });
    updateTabBadge();
  };

  function updateTabBadge() {
    const n = S.convs.filter((c) => !c.hidden).reduce((a, c) => a + (c.unread || 0), 0);
    const b = $('#tab-badge');
    if (!b) return;
    b.hidden = !n; b.textContent = n > 99 ? '99+' : String(n);
  }

  $('#btn-archived').addEventListener('click', () => { S.archived = !S.archived; $('#btn-archived').textContent = S.archived ? (S.lang === 'ar' ? 'المحادثات' : 'Chats') : t('archived'); F.renderConversations(); });
  $('#btn-open-archived').addEventListener('click', () => { S.archived = true; F.showScreen('chats'); F.renderConversations(); });

  /* ================= realtime ================= */
  F.subscribeRealtime = function () {
    if (S.chan) sb.removeChannel(S.chan);
    S.chan = sb.channel('fala-global')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'fala_messages' }, (p) => {
        const m = p.new;
        if (S.conv && S.conv.id === m.conversation_id) F.appendMessage(m, true);
        clearTimeout(F._convTimer);
        F._convTimer = setTimeout(async () => {
          if (S.conv) { await sb.rpc('fala_mark_read', { conv: S.conv.id }); }
          F.loadConversations();
        }, 500);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'fala_messages' }, (p) => {
        const m = p.new;
        if (S.conv && S.conv.id === m.conversation_id) F.patchMessage(m);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'fala_statuses' }, () => { if (S.statusOpen) F.loadStatuses(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fala_calls' }, (p) => { if (F.onCallChange) F.onCallChange(p); })
      .subscribe();
  };

  F.subscribePresence = function () {
    const ch = sb.channel('fala-online', { config: { presence: { key: uid() } } });
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState();
      S.online = new Set(Object.keys(st).map((k) => (st[k][0] || {}).user_id).filter(Boolean));
      F.renderConversations();
      if (S.conv) updateChatSub();
    });
    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') await ch.track({ user_id: uid(), at: Date.now() });
    });
    S.presence = ch;
  };

  /* ================= chat ================= */
  F.openChat = async function (conv) {
    S.conv = conv;
    S.msgs = [];
    F.showScreen('chat');
    const name = conv.kind === 'ai' ? 'FALA AI' : (conv.other_name || conv.title || '');
    $('#chat-title').textContent = name;
    $('#chat-sub').textContent = '';
    F.paintAvatar($('#chat-avatar'), name, conv.other_avatar);
    const isAi = conv.kind === 'ai';
    $('#btn-call').hidden = isAi; $('#btn-vcall').hidden = isAi;
    $('#thread').innerHTML = '<div class="empty">…</div>';
    const { data, error } = await sb.from('fala_messages').select('*')
      .eq('conversation_id', conv.id).is('deleted_at', null)
      .order('created_at', { ascending: true }).limit(300);
    if (error) { $('#thread').innerHTML = '<div class="empty">' + esc(error.message) + '</div>'; return; }
    S.msgs = data || [];
    await F.prefetchMedia(S.msgs.map((m) => m.media_path).filter(Boolean));
    F.renderThread();
    await sb.rpc('fala_mark_read', { conv: conv.id });
    const c = S.convs.find((x) => x.id === conv.id); if (c) c.unread = 0;
    updateTabBadge(); F.renderConversations();
    F.joinConvChannel(conv.id);
    if (!isAi) loadPeerRead(conv.id);
    setTimeout(() => { const th = $('#thread'); if (th) th.scrollTop = th.scrollHeight; }, 30);
  };

  async function loadPeerRead(convId) {
    const { data } = await sb.from('fala_participants').select('user_id,last_read_at').eq('conversation_id', convId);
    if (!data) return;
    const peer = data.find((p) => p.user_id !== uid());
    S.peerRead = peer ? peer.last_read_at : null;
    F.renderThread();
  }

  F.joinConvChannel = function (convId) {
    F.leaveConvChannel();
    const ch = sb.channel('conv:' + convId, { config: { broadcast: { self: false }, presence: { key: uid() } } });
    ch.on('broadcast', { event: 'typing' }, (p) => {
      if (!p.payload || p.payload.user === uid()) return;
      S.typing.set(convId, Date.now());
      updateChatSub();
      clearTimeout(S._typingTimer);
      S._typingTimer = setTimeout(() => { S.typing.delete(convId); updateChatSub(); }, 4000);
    });
    ch.on('broadcast', { event: 'read' }, () => { loadPeerRead(convId); });
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState();
      S.convOnline = new Set(Object.keys(st).map((k) => (st[k][0] || {}).user_id).filter(Boolean));
      updateChatSub();
    });
    ch.subscribe(async (st) => { if (st === 'SUBSCRIBED') await ch.track({ user_id: uid() }); });
    S.convChan = ch;
  };
  F.leaveConvChannel = function () {
    if (S.convChan) { sb.removeChannel(S.convChan); S.convChan = null; }
    S.convOnline = new Set(); S.typing.delete(S.conv ? S.conv.id : '');
  };

  function updateChatSub() {
    if (!S.conv) return;
    const sub = $('#chat-sub');
    if (!sub) return;
    if (S.typing.has(S.conv.id)) { sub.textContent = t('typing'); sub.className = 'typing'; return; }
    sub.className = '';
    if (S.conv.kind === 'ai') { sub.textContent = t('aiSub'); return; }
    const online = S.convOnline && S.convOnline.has(S.conv.other_id);
    sub.textContent = online ? t('online') : (t('offline') + ' ' + F.lastSeen(S.conv.other_last_seen));
  }

  F.renderThread = function () {
    const th = $('#thread'); if (!th) return;
    th.innerHTML = '';
    let lastDay = '';
    S.msgs.forEach((m) => {
      const d = F.dayLabel(m.created_at);
      if (d !== lastDay) { lastDay = d; th.appendChild(el('div', 'day-sep', esc(d))); }
      th.appendChild(F.messageNode(m));
    });
    if (S.conv && S.conv.kind === 'ai' && !S.msgs.length) {
      th.appendChild(el('div', 'empty', S.lang === 'ar' ? 'اسأل FALA أي حاجة: كتابة، ترجمة، تلخيص، أفكار…' : 'Ask FALA anything: writing, translation, summary, ideas…'));
    }
    th.scrollTop = th.scrollHeight;
  };

  F.messageNode = function (m) {
    const mine = m.sender_id === uid();
    const node = el('div', 'msg' + (mine ? ' mine' : '') + (m.is_ai ? ' msg-ai' : '') + (m.deleted_at ? ' deleted' : ''));
    if (m.deleted_at) { node.textContent = t('deletedMsg'); return node; }
    let inner = '';
    if (m.is_ai) inner += '<span class="ai-tag"><svg class="ic"><use href="#i-spark"/></svg>FALA AI</span>';
    if (m.reply_to) {
      const q = S.msgs.find((x) => x.id === m.reply_to);
      if (q) inner += '<div class="reply-quote">' + esc((q.body || '').slice(0, 80)) + '</div>';
    }
    if (m.kind === 'text') inner += '<div>' + esc(m.body || '').replace(/\n/g, '<br>') + '</div>';
    else if (m.kind === 'image') inner += '<div class="media-holder" data-path="' + esc(m.media_path) + '"><div style="width:180px;height:120px;border-radius:10px;background:#1b1b1d"></div></div>' + (m.body ? '<div>' + esc(m.body) + '</div>' : '');
    else if (m.kind === 'video') inner += '<div class="media-holder" data-path="' + esc(m.media_path) + '" data-kind="video"><div style="width:180px;height:120px;border-radius:10px;background:#1b1b1d"></div></div>' + (m.body ? '<div>' + esc(m.body) + '</div>' : '');
    else if (m.kind === 'audio') inner += '<div class="audio-card"><svg class="ic" style="color:var(--gold)"><use href="#i-mic"/></svg><div class="media-holder" data-path="' + esc(m.media_path) + '" data-kind="audio"><span style="color:var(--txt-3);font-size:12px">' + Math.round((m.duration_ms || 0) / 1000) + 's</span></div></div>';
    else if (m.kind === 'file') inner += '<div class="media-holder" data-path="' + esc(m.media_path) + '" data-kind="file" data-name="' + esc(m.media_name || 'file') + '"><span class="file-card"><svg class="ic"><use href="#i-file"/></svg><span><b>' + esc(m.media_name || 'file') + '</b><small>' + (m.media_size ? Math.round(m.media_size / 1024) + ' KB' : '') + '</small></span></span></div>';
    else if (m.kind === 'call') inner += '<div>📞 ' + esc(m.body || '') + '</div>';
    else inner += '<div>' + esc(m.body || '') + '</div>';
    inner += '<div class="meta"><span>' + F.timeShort(m.created_at) + '</span>' + (mine && !m.is_ai ? '<svg class="ic"><use href="#' + (S.peerRead && new Date(S.peerRead) >= new Date(m.created_at) ? 'i-double' : 'i-check') + '"/></svg>' : '') + '</div>';
    node.innerHTML = inner;
    node.addEventListener('contextmenu', (e) => { e.preventDefault(); msgMenu(m); });
    let pressTimer = null;
    node.addEventListener('touchstart', () => { pressTimer = setTimeout(() => msgMenu(m), 500); }, { passive: true });
    node.addEventListener('touchend', () => clearTimeout(pressTimer));
    node.addEventListener('touchmove', () => clearTimeout(pressTimer));
    return node;
  };

  function msgMenu(m) {
    const items = [];
    if (m.sender_id === uid() && !m.is_ai) items.push(F.sheetItem('i-trash', t('deleteMsg'), '', 'danger', () => deleteMessage(m)));
    if (S.conv && S.conv.kind !== 'ai') items.push(F.sheetItem('i-spark', t('askFala'), '', '', () => askFalaAbout(m)));
    if (!items.length) return;
    F.openSheet(S.lang === 'ar' ? 'الرسالة' : 'Message', items);
  }

  async function deleteMessage(m) {
    const { error } = await sb.from('fala_messages').update({ deleted_at: new Date().toISOString(), body: null, media_path: null }).eq('id', m.id);
    if (error) { F.toast(error.message); return; }
    const i = S.msgs.findIndex((x) => x.id === m.id);
    if (i >= 0) { S.msgs[i].deleted_at = new Date().toISOString(); S.msgs[i].body = null; F.renderThread(); }
  }

  F.appendMessage = async function (m, fromRealtime) {
    if (!S.msgs.find((x) => x.id === m.id)) S.msgs.push(m);
    if (m.media_path) await F.prefetchMedia([m.media_path]);
    F.renderThread();
    hydrateMedia($('#thread'));
    if (fromRealtime && S.conv) {
      if (m.sender_id !== uid()) { sb.rpc('fala_mark_read', { conv: S.conv.id }); }
      if (S.convChan) S.convChan.send({ type: 'broadcast', event: 'read', payload: { user: uid() } });
    }
  };
  F.patchMessage = function (m) {
    const i = S.msgs.findIndex((x) => x.id === m.id);
    if (i >= 0) S.msgs[i] = m; else return;
    F.renderThread(); hydrateMedia($('#thread'));
  };

  async function hydrateMedia(root) {
    if (!root) return;
    const holders = Array.prototype.slice.call(root.querySelectorAll('.media-holder[data-path]'));
    for (const h of holders) {
      if (h.dataset.done) continue;
      const path = h.getAttribute('data-path'); if (!path) continue;
      const kind = h.getAttribute('data-kind') || 'image';
      const url = await F.mediaUrl(path);
      if (!url) continue;
      h.dataset.done = '1';
      if (kind === 'image') { h.innerHTML = '<img src="' + url + '" alt="">'; }
      else if (kind === 'video') { h.innerHTML = '<video src="' + url + '" controls playsinline preload="metadata"></video>'; }
      else if (kind === 'audio') { h.innerHTML = '<audio src="' + url + '" controls preload="metadata"></audio>'; }
      else if (kind === 'file') {
        const a = document.createElement('a'); a.className = 'file-card'; a.href = url; a.target = '_blank'; a.rel = 'noopener';
        a.innerHTML = '<svg class="ic"><use href="#i-file"/></svg><span><b>' + esc(h.getAttribute('data-name')) + '</b><small>' + (S.lang === 'ar' ? 'اضغط للتحميل' : 'Tap to download') + '</small></span>';
        h.innerHTML = ''; h.appendChild(a);
      }
    }
  }
  F.hydrateMedia = hydrateMedia;

  /* ================= sending ================= */
  async function insertMessage(payload) {
    const row = Object.assign({ conversation_id: S.conv.id, sender_id: uid(), kind: 'text' }, payload);
    const { data, error } = await sb.from('fala_messages').insert(row).select().single();
    if (error) { F.toast(t('sendFailed') + ': ' + error.message); return null; }
    if (!S.msgs.find((x) => x.id === data.id)) { S.msgs.push(data); F.renderThread(); }
    hydrateMedia($('#thread'));
    return data;
  }
  F.insertMessage = insertMessage;

  async function sendText() {
    const inp = $('#msg-input');
    const body = inp.value.trim();
    if (!body || !S.conv) return;
    inp.value = '';
    if (S.conv.kind === 'ai') { await sendToAi(body); return; }
    await insertMessage({ kind: 'text', body });
  }
  F.sendText = sendText;

  $('#btn-send').addEventListener('click', sendText);
  $('#msg-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendText(); } });
  let typeSent = 0;
  $('#msg-input').addEventListener('input', () => {
    const now = Date.now();
    if (now - typeSent < 1400 || !S.convChan) return;
    typeSent = now;
    S.convChan.send({ type: 'broadcast', event: 'typing', payload: { user: uid() } });
  });

  /* ================= media upload ================= */
  async function uploadFile(file) {
    const name = file.name || 'file';
    const ext = (name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = uid() + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    const { error } = await sb.storage.from('fala-media').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
    if (error) { F.toast(error.message); return null; }
    return path;
  }
  F.uploadFile = uploadFile;

  $('#btn-attach').addEventListener('click', () => {
    const items = [
      F.sheetItem('i-image', S.lang === 'ar' ? 'صورة أو فيديو' : 'Photo or video', '', '', () => pickFile('image/*,video/*')),
      F.sheetItem('i-file', S.lang === 'ar' ? 'ملف' : 'File', '', '', () => pickFile('*/*')),
      F.sheetItem('i-mic', S.lang === 'ar' ? 'رسالة صوتية' : 'Voice message', '', '', () => startRecording())
    ];
    F.openSheet(S.lang === 'ar' ? 'إرفاق' : 'Attach', items);
  });
  function pickFile(accept) {
    const inp = $('#file-pick');
    inp.value = ''; inp.accept = accept;
    inp.onchange = async () => {
      const file = inp.files && inp.files[0];
      if (!file || !S.conv) return;
      F.toast(S.lang === 'ar' ? 'جاري الإرسال…' : 'Sending…');
      const path = await uploadFile(file);
      if (!path) return;
      const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file';
      await insertMessage({ kind, media_path: path, media_mime: file.type, media_name: file.name, media_size: file.size, body: null });
    };
    inp.click();
  }
  F.pickFile = pickFile;

  /* ================= voice notes ================= */
  function pickMime() {
    const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    for (const m of list) if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
    return '';
  }
  async function startRecording() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { F.toast(S.lang === 'ar' ? 'التسجيل مش مدعوم في المتصفح ده' : 'Recording is not supported here'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime();
      S.rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      S.recChunks = [];
      S.rec.on('dataavailable', (e) => { if (e.data && e.data.size) S.recChunks.push(e.data); });
      S.rec.on('stop', async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const ms = Date.now() - S.recStart;
        const blob = new Blob(S.recChunks, { type: S.rec.mimeType || 'audio/webm' });
        $('#recording').hidden = true;
        if (ms < 800) { F.toast(S.lang === 'ar' ? 'تسجيل قصير جدًا' : 'Recording too short'); return; }
        const file = new File([blob], 'voice-' + Date.now() + '.webm', { type: blob.type });
        const path = await uploadFile(file);
        if (!path) return;
        await insertMessage({ kind: 'audio', media_path: path, media_mime: blob.type, media_size: blob.size, duration_ms: ms, media_name: 'voice' });
      });
      S.rec.start();
      S.recStart = Date.now();
      $('#recording').hidden = false;
      $('#rec-time').textContent = '0:00';
      clearInterval(S.recTimer);
      S.recTimer = setInterval(() => {
        const s = Math.floor((Date.now() - S.recStart) / 1000);
        $('#rec-time').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      }, 300);
    } catch (e) { F.toast(S.lang === 'ar' ? 'محتاج إذن الميكروفون' : 'Microphone permission needed'); }
  }
  F.startRecording = startRecording;
  $('#btn-record').addEventListener('click', () => { if (S.rec && S.rec.state === 'recording') return; startRecording(); });
  $('#btn-rec-stop').addEventListener('click', () => { clearInterval(S.recTimer); if (S.rec && S.rec.state === 'recording') S.rec.stop(); });
  $('#btn-rec-cancel').addEventListener('click', () => {
    clearInterval(S.recTimer);
    if (S.rec && S.rec.state === 'recording') { S.recChunks = []; S.rec.onstop = () => { S.rec.stream.getTracks().forEach((t) => t.stop()); }; S.rec.stop(); }
    $('#recording').hidden = true;
  });

  /* ================= chat menu ================= */
  $('#btn-chat-menu').addEventListener('click', () => {
    if (!S.conv) return;
    const c = S.conv;
    const items = [
      F.sheetItem('i-pin', c.pinned ? t('unpin') : t('pin'), '', '', () => setFlag(c, 'pinned', !c.pinned)),
      F.sheetItem('i-archive', c.archived ? t('unarchive') : t('archive'), '', '', () => setFlag(c, 'archived', !c.archived)),
      F.sheetItem('i-bell-off', c.muted ? t('unmuteChat') : t('muteChat'), '', '', () => setFlag(c, 'muted', !c.muted)),
      F.sheetItem('i-spark', t('askFala'), '', '', () => askFalaSheet()),
      F.sheetItem('i-plus', t('inviteCode'), '', '', () => showInvite(c)),
      F.sheetItem('i-trash', t('deleteChat'), '', 'danger', () => deleteChat(c))
    ];
    F.openSheet(c.kind === 'ai' ? 'FALA AI' : (c.other_name || c.title || ''), items);
  });

  async function showInvite(c) {
    const { data } = await sb.from('fala_conversations').select('invite_code').eq('id', c.id).maybeSingle();
    const code = data && data.invite_code;
    const wrap = el('div');
    wrap.innerHTML = '<p style="color:var(--txt-2);font-size:13px">' + esc(t('inviteHint')) + '</p>' +
      '<div class="code-row"><input id="inv-show" readonly value="' + esc(code || '—') + '"><button class="link-btn sm" id="inv-copy">' + esc(t('copy')) + '</button></div>';
    F.openSheet(t('inviteCode'), [wrap]);
    $('#inv-copy').addEventListener('click', () => copyText(code || ''));
  }
  F.showInvite = showInvite;

  async function setFlag(c, key, val) {
    const { error } = await sb.from('fala_participants').update({ [key]: val }).eq('conversation_id', c.id).eq('user_id', uid());
    if (error) { F.toast(error.message); return; }
    c[key] = val;
    await F.loadConversations();
    if (key === 'archived' && val && S.conv) { S.conv = null; F.showScreen('chats'); }
    F.toast(t('saved'));
  }

  async function deleteChat(c) {
    const { error } = await sb.from('fala_participants').update({ hidden: true }).eq('conversation_id', c.id).eq('user_id', uid());
    if (error) { F.toast(error.message); return; }
    S.conv = null; F.showScreen('chats');
    await F.loadConversations();
  }

  /* ================= new chat ================= */
  function onboardCard() {
    const box = el('div', 'onboard');
    const code = (S.profile && S.profile.device_code) || '—';
    box.innerHTML =
      '<div class="onboard-ic"><svg class="ic"><use href="#i-chat"/></svg></div>' +
      '<b>' + (S.lang === 'ar' ? 'ابدأ أول محادثة' : 'Start your first chat') + '</b>' +
      '<p>' + (S.lang === 'ar' ? 'لسه مفيش محادثات على الجهاز ده. كودك انت:' : 'No chats on this device yet. Your code is:') + '</p>' +
      '<div class="code-row"><input id="onb-code" readonly value="' + esc(code) + '"><button class="link-btn sm" id="onb-copy" type="button">' + esc(t('copy')) + '</button></div>' +
      '<p class="hint">' + (S.lang === 'ar'
        ? 'شارك الكود ده مع اللي عايز تكلمه، أو خُد كوده وأضفه من هنا.'
        : 'Share this code with whoever you want to talk to, or add their code here.') + '</p>' +
      '<button class="btn-gold" id="onb-add">' + (S.lang === 'ar' ? 'أضف جهاز بكوده' : 'Add a device by code') + '</button>' +
      '<button class="link-btn" id="onb-join">' + (S.lang === 'ar' ? 'دخول بكود دعوة' : 'Join with an invite code') + '</button>';
    setTimeout(() => {
      const c = box.querySelector('#onb-copy'); if (c) c.addEventListener('click', () => copyText(code));
      const a = box.querySelector('#onb-add'); if (a) a.addEventListener('click', openNewChat);
      const j = box.querySelector('#onb-join'); if (j) j.addEventListener('click', openJoinInvite);
    }, 0);
    return box;
  }

  function openNewChat() {
    const wrap = el('div');
    wrap.innerHTML = '<label class="field"><span>' + esc(t('addByCode')) + '</span><input id="find-code" placeholder="' + esc(t('codeHint')) + '" autocomplete="off" style="text-transform:uppercase"></label>' +
      '<button class="btn-gold" id="find-code-go">' + esc(t('startChat')) + '</button>' +
      '<div class="list-head" style="padding-top:14px">' + (S.lang === 'ar' ? 'أو ابحث باسم المستخدم' : 'or search by username') + '</div>' +
      '<label class="field"><input id="find-user" placeholder="username" autocomplete="off"></label><div id="find-results" class="panel-list"></div>';
    F.openSheet(t('newChat'), [wrap]);
    $('#find-code-go').addEventListener('click', () => startByCode($('#find-code').value));
    $('#find-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') startByCode($('#find-code').value); });
    const inp = $('#find-user');
    let timer = null;
    inp.addEventListener('input', () => {
      clearTimeout(timer);
      const q = inp.value.trim();
      if (q.length < 2) { $('#find-results').innerHTML = ''; return; }
      timer = setTimeout(async () => {
        const { data } = await sb.rpc('fala_search_users', { p_q: q });
        const box = $('#find-results'); box.innerHTML = '';
        if (!data || !data.length) { box.innerHTML = '<div class="empty">' + esc(t('notFound')) + '</div>'; return; }
        data.forEach((p) => {
          const row = el('button', 'conv');
          const av = el('span', 'avatar'); F.paintAvatar(av, p.name, p.avatar_path);
          const m = el('div', 'conv-main', '<div class="conv-top"><span class="conv-name">' + esc(p.name) + '</span></div><div class="conv-bottom"><span class="conv-last">@' + esc(p.username) + '</span></div>');
          row.appendChild(av); row.appendChild(m);
          row.addEventListener('click', async () => {
            const { data: cid, error } = await sb.rpc('fala_start_direct', { other: p.id });
            if (error) { F.toast(error.message); return; }
            F.closeSheet();
            await F.loadConversations();
            const conv = S.convs.find((c) => c.id === cid);
            if (conv) F.openChat(conv);
          });
          box.appendChild(row);
        });
      }, 250);
    });
    setTimeout(() => $('#find-code').focus(), 100);
  }
  F.openNewChat = openNewChat;
  $('#btn-newchat').addEventListener('click', openNewChat);
  var _nt = document.getElementById('btn-newchat-top'); if (_nt) _nt.addEventListener('click', openNewChat);

  async function startByCode(code) {
    const c = String(code || '').trim();
    if (!c) { F.toast(t('codeHint')); return; }
    const { data: cid, error } = await sb.rpc('fala_start_direct_by_code', { p_code: c });
    if (error) { F.toast(t('codeNotFound')); return; }
    F.closeSheet();
    await F.loadConversations();
    let conv = S.convs.find((x) => x.id === cid);
    if (!conv) { await F.loadConversations(); conv = S.convs.find((x) => x.id === cid); }
    if (conv) F.openChat(conv);
  }
  F.startByCode = startByCode;

  function copyText(txt) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
      else { const a = document.createElement('textarea'); a.value = txt; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }
      F.toast(t('copied2'));
    } catch (e) { F.toast(txt); }
  }
  F.copyText = copyText;

  $('#btn-copy-code').addEventListener('click', () => copyText(S.profile.device_code || ''));
  $('#btn-my-code').addEventListener('click', () => copyText(S.profile.device_code || ''));

  function openJoinInvite() {
    const wrap = el('div');
    wrap.innerHTML = '<label class="field"><span>' + esc(t('inviteCode')) + '</span><input id="inv-code" placeholder="XXXXXXXX" autocomplete="off" style="text-transform:uppercase"></label>' +
      '<button class="btn-gold" id="inv-go">' + esc(t('join')) + '</button>';
    F.openSheet(t('joinInvite'), [wrap]);
    $('#inv-go').addEventListener('click', async () => {
      const code = $('#inv-code').value.trim();
      if (!code) return;
      const { data: cid, error } = await sb.rpc('fala_join_invite', { p_code: code });
      if (error) { F.toast(t('inviteNotFound')); return; }
      F.closeSheet();
      await F.loadConversations();
      const conv = S.convs.find((c) => c.id === cid);
      if (conv) F.openChat(conv); else F.toast(t('saved'));
    });
  }
  F.openJoinInvite = openJoinInvite;
  $('#btn-join-invite').addEventListener('click', openJoinInvite);

  $('#btn-old-account').addEventListener('click', () => {
    F.closeSheet();
    $('#shell').hidden = true; $('#auth').hidden = false;
    const b = $('#btn-auth-back'); if (b) b.hidden = false;
  });
  $('#btn-auth-back').addEventListener('click', async () => {
    const { data } = await sb.auth.getSession();
    if (data && data.session) { $('#auth').hidden = true; $('#shell').hidden = false; }
  });

  /* ================= AI inside chats ================= */
  function askFalaSheet() {
    const items = [
      F.sheetItem('i-spark', t('summarize'), '', '', () => runAi('لخّص آخر رسائل هذه المحادثة في نقاط قصيرة.')),
      F.sheetItem('i-spark', t('draft'), '', '', () => runAi('اقترح ردًا قصيرًا مناسبًا على آخر رسائل هذه المحادثة.')),
      F.sheetItem('i-spark', S.lang === 'ar' ? 'سؤال حر' : 'Ask anything', '', '', () => {
        const wrap = el('div');
        wrap.innerHTML = '<label class="field"><span>' + esc(t('askAi')) + '</span><input id="ai-free" placeholder="…"></label>';
        F.openSheet('FALA AI', [wrap]);
        const i = $('#ai-free');
        i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const q = i.value.trim(); if (q) { F.closeSheet(); runAi(q); } } });
        setTimeout(() => i.focus(), 80);
      })
    ];
    F.openSheet(t('askFala'), items);
  }
  F.askFalaSheet = askFalaSheet;

  function askFalaAbout(m) {
    runAi('اشرح لي هذه الرسالة وسياقها: "' + (m.body || '').slice(0, 300) + '"');
  }

  async function runAi(prompt) {
    if (!S.conv) return;
    F.toast(t('aiThinking'));
    try {
      const { data, error } = await sb.functions.invoke(window.FALA_CONFIG.aiFunction, {
        body: { conversation_id: S.conv.id, prompt, lang: S.lang }
      });
      if (error) { F.toast(t('aiError') + ' (' + (error.message || '') + ')'); return; }
      if (!data || !data.reply) { F.toast(t('aiError')); return; }
    } catch (e) { F.toast(t('aiError')); }
  }
  F.runAi = runAi;

  /* ================= AI dedicated chat ================= */
  async function openAiChat() {
    const { data: cid, error } = await sb.rpc('fala_ai_conv');
    if (error) { F.toast(error.message); return; }
    await F.loadConversations();
    let conv = S.convs.find((c) => c.id === cid);
    if (!conv) conv = { id: cid, kind: 'ai', title: 'FALA AI' };
    F.openChat(conv);
  }
  F.openAiChat = openAiChat;

  async function sendToAi(text) {
    await insertMessage({ kind: 'text', body: text });
    F.toast(t('aiThinking'));
    const { data, error } = await sb.functions.invoke(window.FALA_CONFIG.aiFunction, { body: { conversation_id: S.conv.id, prompt: text, lang: S.lang } });
    if (error) F.toast(t('aiError') + ' (' + (error.message || '') + ')');
    else if (!data || !data.reply) F.toast(t('aiError'));
  }

  /* ================= search ================= */
  $('#btn-search').addEventListener('click', () => {
    const w = $('#chats-searchwrap');
    w.hidden = !w.hidden;
    if (!w.hidden) { $('#chats-search').focus(); F.showScreen('chats'); }
    else { $('#chats-search').value = ''; F.renderConversations(); }
  });
  let searchTimer = null;
  $('#chats-search').addEventListener('input', (e) => {
    const q = e.target.value.trim();
    clearTimeout(searchTimer);
    if (!q) { F.renderConversations(); return; }
    searchTimer = setTimeout(async () => {
      const { data } = await sb.rpc('fala_search', { p_term: q });
      const list = $('#conv-list'); list.innerHTML = '';
      if (!data || !data.length) { list.innerHTML = '<div class="empty">' + (S.lang === 'ar' ? 'مفيش نتائج' : 'No results') + '</div>'; return; }
      data.forEach((r) => {
        const row = el('button', 'conv');
        row.innerHTML = '<span class="avatar"><svg class="ic"><use href="#i-search"/></svg></span><div class="conv-main"><div class="conv-top"><span class="conv-name">' + esc(r.other_name || '—') + '</span><span class="conv-time">' + F.timeShort(r.created_at) + '</span></div><div class="conv-bottom"><span class="conv-last">' + esc(r.body || '') + '</span></div></div>';
        row.addEventListener('click', async () => {
          await F.loadConversations();
          const conv = S.convs.find((c) => c.id === r.conversation_id);
          if (conv) { $('#chats-searchwrap').hidden = true; $('#chats-search').value = ''; F.openChat(conv); }
        });
        list.appendChild(row);
      });
    }, 300);
  });

  /* ================= settings card ================= */
  F.renderSettingsCard = function () {
    const card = $('#settings-card');
    if (!card || !S.profile) return;
    card.innerHTML = '';
    const av = el('span', 'avatar xl');
    av.style.width = '62px'; av.style.height = '62px';
    F.paintAvatar(av, S.profile.name, S.profile.avatar_path);
    const txt = el('div', 'pc-txt', '<b>' + esc(S.profile.name) + '</b><span>@' + esc(S.profile.username) + '</span><small>' + esc(S.profile.about || (S.lang === 'ar' ? 'متاح' : 'Available')) + '</small>');
    card.appendChild(av); card.appendChild(txt);
    const mc = $('#my-code-val'); if (mc) mc.textContent = S.profile.device_code || '—';
    card.onclick = () => openProfile();
  };
  F.renderSettingsCard = F.renderSettingsCard;

  function openProfile() {
    $('#prof-name').value = S.profile.name || '';
    $('#prof-username').value = '@' + (S.profile.username || '');
    $('#prof-about').value = S.profile.about || '';
    const pc = $('#prof-code'); if (pc) pc.value = S.profile.device_code || '';
    F.paintAvatar($('#prof-avatar'), S.profile.name, S.profile.avatar_path);
    F.showScreen('profile');
  }
  F.openProfile = openProfile;
  $('#btn-open-profile').addEventListener('click', openProfile);
  $('#btn-open-contacts').addEventListener('click', () => { F.showScreen('contacts'); if (F.loadContacts) F.loadContacts(); });
  $('#btn-lang').addEventListener('click', async () => {
    S.lang = S.lang === 'ar' ? 'en' : 'ar';
    F.applyLang();
    await sb.from('fala_profiles').update({ lang: S.lang }).eq('id', uid());
    F.renderConversations(); F.renderSettingsCard();
    if (S.conv) { $('#chat-title').textContent = S.conv.kind === 'ai' ? 'FALA AI' : (S.conv.other_name || S.conv.title || ''); }
  });
  $('#btn-save-profile').addEventListener('click', async () => {
    const name = $('#prof-name').value.trim() || S.profile.name;
    const about = $('#prof-about').value.trim();
    const { error } = await sb.from('fala_profiles').update({ name, about }).eq('id', uid());
    if (error) { F.toast(error.message); return; }
    S.profile.name = name; S.profile.about = about;
    F.toast(t('saved')); F.renderSettingsCard(); F.showScreen('settings');
  });
  $('#btn-avatar').addEventListener('click', () => {
    const inp = $('#file-pick'); inp.value = ''; inp.accept = 'image/*';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const path = await F.uploadFile(f); if (!path) return;
      const { error } = await sb.from('fala_profiles').update({ avatar_path: path }).eq('id', uid());
      if (error) { F.toast(error.message); return; }
      S.profile.avatar_path = path; S.media.delete(path);
      F.paintAvatar($('#prof-avatar'), S.profile.name, path);
      F.renderSettingsCard(); F.toast(t('saved'));
    };
    inp.click();
  });
  $('#btn-about').addEventListener('click', () => {
    const d = el('div');
    d.innerHTML = '<p style="color:var(--txt-2);font-size:13.5px;line-height:1.7">' +
      (S.lang === 'ar'
        ? 'FALA AI — تطبيق مراسلة فوري. الرسائل تُخزَّن في قاعدة بيانات خاصة بحسابك، والوسائط في تخزين خاص بروابط موقّعة مؤقتة. المحادثات مشفّرة أثناء النقل (TLS) لكنها مش تشفير طرفي.'
        : 'FALA AI — an instant messaging app. Messages are stored in your account database and media in private storage with short-lived signed links. Traffic is TLS-encrypted; this is not end-to-end encryption.') +
      '<br><br>v' + window.FALA_CONFIG.version + '</p>';
    F.openSheet(t('aboutApp'), [d]);
  });
  $('#btn-menu').addEventListener('click', () => {
    F.openSheet('FALA AI', [
      F.sheetItem('i-spark', 'FALA AI', S.lang === 'ar' ? 'افتح المساعد' : 'Open the assistant', '', openAiChat),
      F.sheetItem('i-user', t('profile'), '', '', openProfile),
      F.sheetItem('i-users', t('contacts'), '', '', () => { F.showScreen('contacts'); if (F.loadContacts) F.loadContacts(); }),
      F.sheetItem('i-archive', t('archived'), '', '', () => { S.archived = true; F.showScreen('chats'); F.renderConversations(); }),
      F.sheetItem('i-logout', t('logout'), '', 'danger', () => F.signOut())
    ]);
  });
})();
/* FALA AI — part 3: status, contacts, calls (WebRTC), AI screen. */
(function () {
  'use strict';
  const F = window.FALA, S = F.S, sb = F.sb, t = F.t, esc = F.esc, el = F.el, $ = (s) => document.querySelector(s);
  const uid = () => (S.user ? S.user.id : null);

  /* ================= STATUS ================= */
  F.loadStatuses = async function () {
    S.statusOpen = true;
    const { data, error } = await sb.from('fala_statuses').select('*')
      .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(100);
    const uids = Array.from(new Set((data || []).map((x) => x.user_id)));
    let profs = [];
    if (uids.length) { const pr = await sb.rpc('fala_public_profiles', { p_ids: uids }); profs = pr.data || []; }
    const profMap = new Map(profs.map((x) => [x.id, x]));
    const list = $('#status-list');
    if (!list) return;
    list.innerHTML = '';
    const mine = el('button', 'status-row');
    const ring = el('span', 'ring add'); ring.innerHTML = '<svg class="ic"><use href="#i-plus"/></svg>';
    mine.appendChild(ring);
    mine.appendChild(el('div', 'conv-main', '<div class="conv-top"><span class="conv-name">' + esc(t('myStatus')) + '</span></div><div class="conv-bottom"><span class="conv-last">' + esc(t('addStatus')) + '</span></div>'));
    mine.addEventListener('click', statusComposer);
    list.appendChild(mine);
    if (error) { list.appendChild(el('div', 'empty', esc(error.message))); return; }
    const byUser = new Map();
    (data || []).forEach((s) => {
      if (!byUser.has(s.user_id)) byUser.set(s.user_id, []);
      byUser.get(s.user_id).push(s);
    });
    await F.prefetchMedia((data || []).map((s) => s.media_path).filter(Boolean));
    if (!byUser.size) list.appendChild(el('div', 'empty', esc(t('noStatus'))));
    byUser.forEach((arr, userId) => {
      const p = profMap.get(userId) || { name: '—' };
      const row = el('button', 'status-row');
      const ring = el('span', 'ring' + (userId === uid() ? ' seen' : ''));
      const av = el('span', 'avatar'); F.paintAvatar(av, p.name, p.avatar_path); ring.appendChild(av);
      row.appendChild(ring);
      row.appendChild(el('div', 'conv-main', '<div class="conv-top"><span class="conv-name">' + esc(userId === uid() ? t('myStatus') : p.name) + '</span><span class="conv-time">' + F.timeShort(arr[arr.length - 1].created_at) + '</span></div><div class="conv-bottom"><span class="conv-last">' + arr.length + ' ' + (S.lang === 'ar' ? 'حالة' : 'updates') + '</span></div>'));
      row.addEventListener('click', () => openStatusViewer(arr, p));
      list.appendChild(row);
    });
  };

  function statusComposer() {
    const wrap = el('div');
    wrap.innerHTML =
      '<label class="field"><span>' + esc(t('statusHint')) + '</span><textarea id="st-text" rows="3" maxlength="200"></textarea></label>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap" id="st-bgs"></div>' +
      '<div class="btn-row" style="display:flex;gap:8px;margin-top:8px">' +
      '<button class="btn-gold" id="st-publish" style="flex:1">' + esc(t('publish')) + '</button>' +
      '<button class="link-btn" id="st-photo">' + esc(t('photoStatus')) + '</button>' +
      '<button class="link-btn" id="st-video">' + esc(t('videoStatus')) + '</button></div>';
    F.openSheet(t('addStatus'), [wrap]);
    let bg = '#171310';
    const colors = ['#171310', '#3a1d1d', '#1d2a3a', '#1d3a26', '#2f1d3a', '#3a331d'];
    const box = $('#st-bgs');
    colors.forEach((c) => {
      const b = el('button');
      b.style.cssText = 'width:34px;height:34px;border-radius:50%;border:2px solid ' + (c === bg ? 'var(--gold)' : 'transparent') + ';background:' + c;
      b.onclick = () => { bg = c; Array.from(box.children).forEach((x) => x.style.borderColor = 'transparent'); b.style.borderColor = 'var(--gold)'; };
      box.appendChild(b);
    });
    $('#st-publish').addEventListener('click', async () => {
      const body = $('#st-text').value.trim();
      if (!body) { F.toast(t('statusHint')); return; }
      await publishStatus({ kind: 'text', body, bg });
    });
    $('#st-photo').addEventListener('click', () => pickStatusMedia('image/*', 'image'));
    $('#st-video').addEventListener('click', () => pickStatusMedia('video/*', 'video'));
  }

  function pickStatusMedia(accept, kind) {
    const inp = $('#file-pick'); inp.value = ''; inp.accept = accept;
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const path = await F.uploadFile(f); if (!path) return;
      await publishStatus({ kind, media_path: path, media_mime: f.type, body: $('#st-text') ? $('#st-text').value.trim() : null });
    };
    inp.click();
  }

  async function publishStatus(row) {
    const { error } = await sb.from('fala_statuses').insert(Object.assign({ user_id: uid() }, row));
    if (error) { F.toast(error.message); return; }
    F.closeSheet(); F.toast(t('saved'));
    F.loadStatuses();
  }

  let svState = null;
  async function openStatusViewer(arr, profile) {
    svState = { arr, i: 0, profile };
    $('#status-viewer').hidden = false;
    F.paintAvatar($('#sv-avatar'), profile.name, profile.avatar_path);
    $('#sv-name').textContent = profile.name || '';
    await showStatusAt(0);
  }
  async function showStatusAt(i) {
    if (!svState) return;
    const st = svState.arr[i];
    if (!st) { closeStatusViewer(); return; }
    svState.i = i;
    const bars = $('#sv-bars'); bars.innerHTML = '';
    svState.arr.forEach((_, k) => { const b = el('i'); b.innerHTML = '<b style="width:' + (k < i ? 100 : 0) + '%"></b>'; bars.appendChild(b); });
    $('#sv-time').textContent = F.timeShort(st.created_at);
    const body = $('#sv-body');
    body.style.background = st.bg || '#000';
    body.innerHTML = '';
    if (st.kind === 'text') body.appendChild(el('div', 'sv-text', esc(st.body || '')));
    else {
      const url = await F.mediaUrl(st.media_path);
      if (url && st.kind === 'image') { const img = el('img'); img.src = url; body.appendChild(img); }
      else if (url) { const v = el('video'); v.src = url; v.autoplay = true; v.controls = true; v.playsInline = true; body.appendChild(v); }
      if (st.body) body.appendChild(el('div', 'sv-text', esc(st.body)));
    }
    if (st.user_id !== uid()) sb.from('fala_status_views').upsert({ status_id: st.id, viewer_id: uid() }).then(() => {});
    const bar = $('#sv-bars').children[i];
    if (bar) { const inner = bar.querySelector('b'); inner.style.transition = 'width 5s linear'; requestAnimationFrame(() => { inner.style.width = '100%'; }); }
    clearTimeout(svState.timer);
    svState.timer = setTimeout(() => showStatusAt(i + 1), 5000);
  }
  function closeStatusViewer() {
    if (svState) clearTimeout(svState.timer);
    svState = null; $('#status-viewer').hidden = true;
  }
  $('#sv-close').addEventListener('click', closeStatusViewer);
  $('#sv-prev').addEventListener('click', () => { if (svState && svState.i > 0) showStatusAt(svState.i - 1); });
  $('#sv-next').addEventListener('click', () => { if (svState) showStatusAt(svState.i + 1); });
  $('#btn-new-status').addEventListener('click', statusComposer);

  /* ================= CONTACTS ================= */
  F.loadContacts = async function () {
    const { data, error } = await sb.from('fala_contacts').select('contact_id, nickname').eq('owner_id', uid());
    const cids = (data || []).map((c) => c.contact_id);
    let profs = [];
    if (cids.length) { const pr = await sb.rpc('fala_public_profiles', { p_ids: cids }); profs = pr.data || []; }
    const profMap = new Map(profs.map((x) => [x.id, x]));
    const list = $('#contacts-list');
    if (!list) return;
    list.innerHTML = '';
    if (error) { list.innerHTML = '<div class="empty">' + esc(error.message) + '</div>'; return; }
    S.contacts = (data || []).map((c) => ({ contact_id: c.contact_id, nickname: c.nickname, profile: profMap.get(c.contact_id) || {} }));
    if (!S.contacts.length) { list.appendChild(el('div', 'empty', esc(t('noContacts')))); return; }
    await F.prefetchMedia(S.contacts.map((c) => c.profile && c.profile.avatar_path).filter(Boolean));
    S.contacts.forEach((c) => {
      const p = c.profile || {};
      const row = el('button', 'conv');
      const av = el('span', 'avatar'); F.paintAvatar(av, p.name, p.avatar_path);
      row.appendChild(av);
      row.appendChild(el('div', 'conv-main', '<div class="conv-top"><span class="conv-name">' + esc(c.nickname || p.name || '—') + '</span></div><div class="conv-bottom"><span class="conv-last">@' + esc(p.username || '') + ' · ' + esc(F.lastSeen(p.last_seen)) + '</span></div>'));
      row.addEventListener('click', async () => {
        const { data: cid, error: e2 } = await sb.rpc('fala_start_direct', { other: p.id });
        if (e2) { F.toast(e2.message); return; }
        await F.loadConversations();
        const conv = S.convs.find((x) => x.id === cid);
        if (conv) F.openChat(conv);
      });
      list.appendChild(row);
    });
  };

  $('#btn-add-contact').addEventListener('click', () => {
    const wrap = el('div');
    wrap.innerHTML = '<label class="field"><span>' + esc(t('searchUser')) + '</span><input id="add-user" placeholder="username" autocomplete="off"></label><div id="add-results"></div>';
    F.openSheet(t('addContact'), [wrap]);
    const inp = $('#add-user');
    let timer = null;
    inp.addEventListener('input', () => {
      clearTimeout(timer);
      const q = inp.value.trim();
      if (q.length < 2) { $('#add-results').innerHTML = ''; return; }
      timer = setTimeout(async () => {
        const { data } = await sb.rpc('fala_search_users', { p_q: q });
        const box = $('#add-results'); box.innerHTML = '';
        if (!data || !data.length) { box.innerHTML = '<div class="empty">' + esc(t('notFound')) + '</div>'; return; }
        data.forEach((p) => {
          const b = F.sheetItem('i-plus', p.name, '@' + p.username, '', async () => {
            const { error } = await sb.from('fala_contacts').upsert({ owner_id: uid(), contact_id: p.id });
            if (error) { F.toast(error.message); return; }
            F.toast(t('saved')); F.loadContacts();
          });
          box.appendChild(b);
        });
      }, 250);
    });
    setTimeout(() => inp.focus(), 100);
  });

  /* ================= CALLS (WebRTC, no TURN) ================= */
  const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };

  F.loadCalls = async function () {
    const { data, error } = await sb.from('fala_calls').select('*').or('caller_id.eq.' + uid() + ',callee_id.eq.' + uid()).order('created_at', { ascending: false }).limit(50);
    const list = $('#calls-list');
    if (!list) return;
    list.innerHTML = '';
    if (error) { list.innerHTML = '<div class="empty">' + esc(error.message) + '</div>'; return; }
    if (!data || !data.length) { list.appendChild(el('div', 'empty', esc(t('noCalls')))); return; }
    const ids = Array.from(new Set(data.map((c) => (c.caller_id === uid() ? c.callee_id : c.caller_id)).filter(Boolean)));
    let profs = [];
    if (ids.length) { const r = await sb.rpc('fala_public_profiles', { p_ids: ids }); profs = r.data || []; }
    const byId = new Map(profs.map((p) => [p.id, p]));
    await F.prefetchMedia(profs.map((p) => p.avatar_path).filter(Boolean));
    data.forEach((c) => {
      const outgoing = c.caller_id === uid();
      const peer = byId.get(outgoing ? c.callee_id : c.caller_id) || { name: '—' };
      const row = el('button', 'conv');
      const av = el('span', 'avatar'); F.paintAvatar(av, peer.name, peer.avatar_path);
      row.appendChild(av);
      const statusTxt = c.status === 'ended' ? (c.duration_s ? c.duration_s + 's' : t('callEnded'))
        : c.status === 'missed' ? t('missed') : c.status === 'declined' ? (S.lang === 'ar' ? 'مرفوضة' : 'Declined') : c.status;
      row.appendChild(el('div', 'conv-main',
        '<div class="conv-top"><span class="conv-name">' + esc(peer.name) + '</span><span class="conv-time">' + F.timeShort(c.created_at) + '</span></div>' +
        '<div class="conv-bottom"><span class="conv-last">' + (outgoing ? '↗ ' : '↙ ') + esc(statusTxt) + '</span></div>'));
      row.addEventListener('click', () => {
        const conv = S.convs.find((x) => x.id === c.conversation_id);
        if (conv) { F.openChat(conv); startCall(c.kind); }
      });
      list.appendChild(row);
    });
  };

  let callChannel = null, pc = null, localStream = null, currentCall = null, callTimer = null;

  function callUi(show) { $('#call-overlay').hidden = !show; }

  async function startCall(kind) {
    if (!S.conv || S.conv.kind === 'ai') { F.toast(S.lang === 'ar' ? 'المكالمات للمحادثات الفردية فقط' : 'Calls are for direct chats only'); return; }
    if (!S.conv.other_id) { F.toast(S.lang === 'ar' ? 'محتاج حساب تاني' : 'Needs another account'); return; }
    const { data, error } = await sb.from('fala_calls').insert({
      conversation_id: S.conv.id, caller_id: uid(), callee_id: S.conv.other_id, kind, status: 'ringing'
    }).select().single();
    if (error) { F.toast(error.message); return; }
    currentCall = data;
    await setupCall(data, true);
  }
  F.startCall = startCall;

  async function setupCall(call, isCaller) {
    currentCall = call;
    $('#call-name').textContent = (S.conv && (S.conv.other_name || S.conv.title)) || '';
    F.paintAvatar($('#call-avatar'), (S.conv && S.conv.other_name) || '', S.conv && S.conv.other_avatar);
    $('#call-status').textContent = isCaller ? t('calling') : t('incoming');
    callUi(true);
    $('#call-remote').hidden = true;
    $('#call-local').hidden = true;
    if (callChannel) { sb.removeChannel(callChannel); callChannel = null; }
    callChannel = sb.channel('call:' + call.id, { config: { broadcast: { self: false }, presence: { key: uid() } } });
    callChannel.on('broadcast', { event: 'offer' }, async (p) => {
      if (isCaller) return;
      await ensurePc(false);
      await pc.setRemoteDescription(new RTCSessionDescription(p.payload.sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      callChannel.send({ type: 'broadcast', event: 'answer', payload: { sdp: pc.localDescription } });
      $('#call-status').textContent = t('inCall');
      markAnswered();
    });
    callChannel.on('broadcast', { event: 'answer' }, async (p) => {
      if (!pc || pc.signalingState === 'stable') return;
      await pc.setRemoteDescription(new RTCSessionDescription(p.payload.sdp));
      $('#call-status').textContent = t('inCall');
      markAnswered();
    });
    callChannel.on('broadcast', { event: 'ice' }, async (p) => {
      if (pc && p.payload && p.payload.candidate) { try { await pc.addIceCandidate(new RTCIceCandidate(p.payload.candidate)); } catch (e) {} }
    });
    callChannel.on('broadcast', { event: 'end' }, () => endCall(false));
    callChannel.on('presence', { event: 'sync' }, async () => {
      const st = callChannel.presenceState();
      const users = Object.keys(st).map((k) => (st[k][0] || {}).user_id).filter(Boolean);
      const peerHere = users.some((u) => u !== uid());
      if (peerHere && isCaller && pc && pc.signalingState === 'stable' && !pc.currentRemoteDescription) {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        callChannel.send({ type: 'broadcast', event: 'offer', payload: { sdp: pc.localDescription } });
      }
    });
    callChannel.subscribe(async (status) => { if (status === 'SUBSCRIBED') await callChannel.track({ user_id: uid() }); });
    await ensurePc(isCaller);
  }

  async function ensurePc(isCaller) {
    if (pc) return pc;
    pc = new RTCPeerConnection(ICE);
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: currentCall && currentCall.kind === 'video' });
      localStream.getTracks().forEach((tr) => pc.addTrack(tr, localStream));
      if (currentCall && currentCall.kind === 'video') {
        const lv = $('#call-local'); lv.srcObject = localStream; lv.hidden = false;
      }
    } catch (e) { F.toast(S.lang === 'ar' ? 'محتاج إذن الميكروفون/الكاميرا' : 'Mic/camera permission needed'); }
    pc.onicecandidate = (e) => { if (e.candidate && callChannel) callChannel.send({ type: 'broadcast', event: 'ice', payload: { candidate: e.candidate } }); };
    pc.ontrack = (e) => {
      const rv = $('#call-remote');
      rv.srcObject = e.streams[0]; rv.hidden = false; rv.play().catch(() => {});
    };
    return pc;
  }

  function markAnswered() {
    if (!currentCall) return;
    const started = Date.now();
    clearInterval(callTimer);
    callTimer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      $('#call-status').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }, 500);
    sb.from('fala_calls').update({ status: 'accepted', answered_at: new Date().toISOString() }).eq('id', currentCall.id).then(() => {});
  }

  function endCall(notify) {
    if (notify !== false && callChannel) callChannel.send({ type: 'broadcast', event: 'end', payload: {} });
    clearInterval(callTimer);
    if (pc) { try { pc.close(); } catch (e) {} pc = null; }
    if (localStream) { localStream.getTracks().forEach((tr) => tr.stop()); localStream = null; }
    if (callChannel) { sb.removeChannel(callChannel); callChannel = null; }
    if (currentCall) {
      const dur = currentCall.answered_at ? Math.round((Date.now() - new Date(currentCall.answered_at).getTime()) / 1000) : null;
      sb.from('fala_calls').update({ status: 'ended', ended_at: new Date().toISOString(), duration_s: dur }).eq('id', currentCall.id).then(() => {});
      currentCall = null;
    }
    callUi(false);
    if (S.conv) F.loadConversations();
  }
  F.endCall = endCall;

  $('#btn-call').addEventListener('click', () => startCall('audio'));
  $('#btn-vcall').addEventListener('click', () => startCall('video'));
  $('#call-end').addEventListener('click', () => endCall(true));
  $('#call-mute').addEventListener('click', (e) => {
    if (!localStream) return;
    const tr = localStream.getAudioTracks()[0]; if (!tr) return;
    tr.enabled = !tr.enabled;
    e.currentTarget.classList.toggle('on', !tr.enabled);
  });
  $('#call-speaker').addEventListener('click', (e) => { e.currentTarget.classList.toggle('on'); });

  // Incoming-call safety net: realtime can miss events on some networks, so poll while the app is open.
  F.pollIncomingCalls = function () {
    if (F._callPoll) clearInterval(F._callPoll);
    F._callPoll = setInterval(async () => {
      if (!S.user) return;
      if (currentCall) return;
      if (!$('#call-overlay').hidden) return;
      const { data } = await sb.from('fala_calls').select('*')
        .eq('callee_id', uid()).eq('status', 'ringing')
        .gte('created_at', new Date(Date.now() - 60000).toISOString())
        .order('created_at', { ascending: false }).limit(1);
      if (data && data[0]) F.onCallChange({ eventType: 'INSERT', new: data[0] });
    }, 6000);
  };

  F.onCallChange = function (p) {
    const c = p.new;
    if (!c || !c.id) return;
    if (p.eventType === 'INSERT' && c.callee_id === uid() && c.status === 'ringing' && !currentCall) {
      const conv = S.convs.find((x) => x.id === c.conversation_id);
      if (conv) S.conv = conv;
      currentCall = c;
      $('#call-name').textContent = (conv && (conv.other_name || conv.title)) || '';
      F.paintAvatar($('#call-avatar'), (conv && conv.other_name) || '', conv && conv.other_avatar);
      $('#call-status').textContent = t('incoming');
      $('#call-actions').hidden = true;
      $('#call-incoming').hidden = false;
      callUi(true);
    }
  };

  $('#inc-decline').addEventListener('click', async () => {
    if (currentCall) await sb.from('fala_calls').update({ status: 'declined' }).eq('id', currentCall.id);
    currentCall = null;
    $('#call-incoming').hidden = true; $('#call-actions').hidden = false;
    callUi(false);
  });

  $('#inc-accept').addEventListener('click', async () => {
    if (!currentCall) return;
    const c = currentCall;
    $('#call-incoming').hidden = true; $('#call-actions').hidden = false;
    await setupCall(c, false);
    sb.from('fala_calls').update({ status: 'accepted', answered_at: new Date().toISOString() }).eq('id', c.id).then(() => {});
    $('#call-status').textContent = t('inCall');
  });

  /* AI screen (fallback view) */
  $('#btn-ai-send').addEventListener('click', () => {
    const v = $('#ai-input').value.trim();
    if (!v) return;
    $('#ai-input').value = '';
    F.openAiChat();
  });
  $('#btn-ai-clear').addEventListener('click', () => { if (S.conv) F.openChat(S.conv); });
})();
