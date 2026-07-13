/* Extreme High School Namayumba — PWA chat app
   Client-side demo data store (localStorage). Designed by Joshua Kevins. */

const DB_KEY = 'ehs_db_v1';
const SESSION_KEY = 'ehs_session_v1';

const WALLPAPERS = [
  {id:'none', css:'none'},
  {id:'cream', css:'linear-gradient(160deg,#FBF4E4,#F3E3C6)'},
  {id:'maroon', css:'linear-gradient(160deg,#7A1932,#3A0C18)'},
  {id:'gold', css:'linear-gradient(160deg,#F6D06B,#F2B705)'},
];

function seedDB(){
  return {
    users: {}, // username -> {name, password, role, avatarColor}
    chats: {
      'headteacher': {name:'Headteacher\u2019s Office', kind:'contact', last:'Welcome to the new term!', messages:[
        {from:'them', text:'Welcome to the new term! Prepared to Excel 🎓', time: Date.now()-86400000}
      ]},
      'bursar': {name:'Bursar\u2019s Office', kind:'contact', last:'School fees reminder', messages:[
        {from:'them', text:'Kindly clear school fees balances before mid-term.', time: Date.now()-43200000}
      ]},
      'classteacher': {name:'Class Teacher', kind:'contact', last:'Homework has been posted', messages:[
        {from:'them', text:'Homework has been posted on the notice board.', time: Date.now()-3600000}
      ]},
    },
    groups: {
      's6sciences': {name:'S6 Sciences 2026', kind:'group', last:'Physics practical moved to Friday', messages:[
        {from:'them', name:'Class Teacher', text:'Physics practical moved to Friday.', time: Date.now()-7200000}
      ]},
      'debateclub': {name:'Debate Club', kind:'group', last:'Meeting this Thursday, 4pm', messages:[
        {from:'them', name:'Patron', text:'Meeting this Thursday, 4pm in Room 12.', time: Date.now()-9000000}
      ]},
    },
    calls: [
      {name:'Class Teacher', type:'incoming', time: Date.now()-5000000},
      {name:'Bursar\u2019s Office', type:'outgoing', time: Date.now()-9000000},
    ]
  };
}

function loadDB(){
  let raw = localStorage.getItem(DB_KEY);
  if(!raw){ const db = seedDB(); localStorage.setItem(DB_KEY, JSON.stringify(db)); return db; }
  return JSON.parse(raw);
}
function saveDB(db){ localStorage.setItem(DB_KEY, JSON.stringify(db)); }

let db = loadDB();
let session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
let currentTab = 'chats';
let currentChatId = null;
let currentChatKind = null;
let deferredPrompt = null;

/* ---------- boot ---------- */
window.addEventListener('load', () => {
  setTimeout(boot, 700);
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('service-worker.js').catch(()=>{});
  }
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if(session) document.getElementById('installBanner').classList.remove('hidden');
});

function boot(){
  document.getElementById('splash').style.display = 'none';
  applyTheme(localStorage.getItem('ehs_theme') || 'light');
  if(session){ showMain(); } else { showAuth(); }
}

/* ---------- auth screens ---------- */
function showAuth(){
  document.getElementById('authScreen').classList.remove('hidden');
  document.getElementById('main').classList.add('hidden');
}
function switchAuth(which){
  document.getElementById('tabLogin').classList.toggle('active', which==='login');
  document.getElementById('tabSignup').classList.toggle('active', which==='signup');
  document.getElementById('loginForm').classList.toggle('hidden', which!=='login');
  document.getElementById('signupForm').classList.toggle('hidden', which!=='signup');
}

function doSignup(e){
  e.preventDefault();
  const name = document.getElementById('su_name').value.trim();
  const user = document.getElementById('su_user').value.trim().toLowerCase();
  const role = document.getElementById('su_role').value;
  const pass = document.getElementById('su_pass').value;
  const err = document.getElementById('su_err');
  if(!name || !user || !pass){ err.textContent='Please fill in all fields.'; return false; }
  if(db.users[user]){ err.textContent='That username is already taken.'; return false; }
  db.users[user] = {name, password: pass, role, avatarColor: randColor()};
  saveDB(db);
  session = {user};
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  err.textContent='';
  showMain();
  return false;
}

function doLogin(e){
  e.preventDefault();
  const user = document.getElementById('li_user').value.trim().toLowerCase();
  const pass = document.getElementById('li_pass').value;
  const err = document.getElementById('li_err');
  const u = db.users[user];
  if(!u || u.password !== pass){ err.textContent='Incorrect username or password.'; return false; }
  session = {user};
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  err.textContent='';
  showMain();
  return false;
}

function logout(){
  session = null;
  localStorage.removeItem(SESSION_KEY);
  closeModal('settingsModal');
  document.getElementById('main').classList.add('hidden');
  showAuth();
}

function randColor(){
  const c = ['#7A1932','#9C2A44','#B3261E','#0F6B4D','#1A5276','#8E5A0F'];
  return c[Math.floor(Math.random()*c.length)];
}

/* ---------- main shell ---------- */
function showMain(){
  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('main').classList.remove('hidden');
  const u = db.users[session.user] || {name:'User'};
  document.getElementById('myName').textContent = u.name;
  renderList();
  if(deferredPrompt) document.getElementById('installBanner').classList.remove('hidden');
}

function switchTab(tab){
  currentTab = tab;
  document.querySelectorAll('.tabbar button').forEach(b=>b.classList.toggle('active', b.dataset.tab===tab));
  document.getElementById('fabBtn').textContent = tab==='calls' ? '📞' : (tab==='groups' ? '👥' : '+');
  renderList();
}

function fabAction(){
  if(currentTab==='groups') openNewGroup();
  else if(currentTab==='calls') showToast('Pick a contact from Chats to start a call.');
  else showToast('Start a chat with your teachers, offices or classmates.');
}

function renderList(){
  const list = document.getElementById('listArea');
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  list.innerHTML = '';

  if(currentTab==='calls'){
    const calls = db.calls.filter(c => c.name.toLowerCase().includes(q));
    if(!calls.length){ list.innerHTML = emptyHTML('No calls yet.'); return; }
    calls.slice().reverse().forEach(c=>{
      const row = document.createElement('div');
      row.className='row';
      row.innerHTML = `<div class="ph">${initials(c.name)}</div>
        <div class="body"><div class="top"><b>${esc(c.name)}</b><span>${fmtTime(c.time)}</span></div>
        <div class="sub">${c.type==='incoming'?'⬇ Incoming':'⬆ Outgoing'}</div></div>`;
      list.appendChild(row);
    });
    return;
  }

  const source = currentTab==='groups' ? db.groups : db.chats;
  const keys = Object.keys(source).filter(k => source[k].name.toLowerCase().includes(q));
  if(!keys.length){ list.innerHTML = emptyHTML(currentTab==='groups' ? 'No groups yet. Tap + to create one.' : 'No chats yet.'); return; }
  keys.forEach(k=>{
    const c = source[k];
    const last = c.messages[c.messages.length-1];
    const row = document.createElement('div');
    row.className='row';
    row.onclick = ()=>openChat(k, currentTab==='groups'?'group':'chat');
    row.innerHTML = `<div class="ph">${initials(c.name)}</div>
      <div class="body"><div class="top"><b>${esc(c.name)}</b><span>${last?fmtTime(last.time):''}</span></div>
      <div class="sub">${last ? esc(last.text) : 'No messages yet'}</div></div>`;
    list.appendChild(row);
  });
}

function emptyHTML(msg){ return `<div class="empty">${msg}</div>`; }
function initials(name){ return name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase(); }
function esc(s){ const d=document.createElement('div'); d.textContent=s; return d.innerHTML; }
function fmtTime(ts){
  const d = new Date(ts);
  const now = new Date();
  if(d.toDateString()===now.toDateString()) return d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  return d.toLocaleDateString([], {day:'2-digit', month:'short'});
}

/* ---------- chat window ---------- */
function openChat(id, kind){
  currentChatId = id; currentChatKind = kind;
  const src = kind==='group' ? db.groups : db.chats;
  const c = src[id];
  document.getElementById('cw_name').textContent = c.name;
  document.getElementById('cw_status').textContent = kind==='group' ? c && Object.keys(c).length + ' members' : 'online';
  document.getElementById('cw_avatar').textContent = initials(c.name);
  const wp = localStorage.getItem('ehs_wallpaper') || 'none';
  document.getElementById('messagesArea').style.background = WALLPAPERS.find(w=>w.id===wp).css;
  renderMessages();
  document.getElementById('chatWindow').classList.remove('hidden');
  document.getElementById('main').classList.add('hidden');
}
function closeChat(){
  document.getElementById('chatWindow').classList.add('hidden');
  document.getElementById('main').classList.remove('hidden');
  renderList();
}
function renderMessages(){
  const src = currentChatKind==='group' ? db.groups : db.chats;
  const c = src[currentChatId];
  const area = document.getElementById('messagesArea');
  area.innerHTML = '';
  let lastDay = '';
  c.messages.forEach(m=>{
    const day = new Date(m.time).toDateString();
    if(day !== lastDay){
      const sep = document.createElement('div'); sep.className='day-sep';
      sep.innerHTML = `<span>${day===new Date().toDateString()?'Today':day}</span>`;
      area.appendChild(sep); lastDay = day;
    }
    const b = document.createElement('div');
    b.className = 'bubble ' + (m.from==='me' ? 'out' : 'in');
    const senderTag = (currentChatKind==='group' && m.from!=='me') ? `<b style="display:block;font-size:11px;color:var(--maroon);margin-bottom:2px;">${esc(m.name||'Member')}</b>` : '';
    b.innerHTML = senderTag + esc(m.text) + `<time>${new Date(m.time).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</time>`;
    area.appendChild(b);
  });
  area.scrollTop = area.scrollHeight;
}

function sendMessage(){
  const input = document.getElementById('msgInput');
  const text = input.value.trim();
  if(!text) return;
  const src = currentChatKind==='group' ? db.groups : db.chats;
  const c = src[currentChatId];
  c.messages.push({from:'me', text, time: Date.now()});
  c.last = text;
  input.value='';
  saveDB(db);
  renderMessages();
  document.getElementById('emojiRow').style.display='none';
}
function insertEmoji(e){
  const input = document.getElementById('msgInput');
  input.value += e;
  input.focus();
}
function toggleEmoji(){
  const row = document.getElementById('emojiRow');
  row.style.display = row.style.display==='flex' ? 'none' : 'flex';
}
function fakeCall(){
  const src = currentChatKind==='group' ? db.groups : db.chats;
  const name = src[currentChatId].name;
  db.calls.push({name, type:'outgoing', time: Date.now()});
  saveDB(db);
  showToast('Calling ' + name + '\u2026');
}

/* ---------- new group ---------- */
function openNewGroup(){ openModal('groupModal'); document.getElementById('grp_name').value=''; }
function createGroup(){
  const name = document.getElementById('grp_name').value.trim();
  if(!name){ return; }
  const id = 'g_' + Date.now();
  db.groups[id] = {name, kind:'group', last:'Group created', messages:[
    {from:'them', name:'System', text:'Group "'+name+'" was created.', time: Date.now()}
  ]};
  saveDB(db);
  closeModal('groupModal');
  currentTab = 'groups';
  switchTab('groups');
  showToast('Group created');
}

/* ---------- settings ---------- */
function openSettings(){
  const u = db.users[session.user];
  document.getElementById('set_name').value = u.name;
  document.getElementById('inviteLinkInput').value = location.href.split('#')[0] + '#invite=' + session.user;
  renderWallpaperSwatches();
  const t = localStorage.getItem('ehs_theme') || 'light';
  document.getElementById('themeLightBtn').classList.toggle('active', t==='light');
  document.getElementById('themeDarkBtn').classList.toggle('active', t==='dark');
  openModal('settingsModal');
}
function renderWallpaperSwatches(){
  const wrap = document.getElementById('wallpaperSwatches');
  wrap.innerHTML='';
  const current = localStorage.getItem('ehs_wallpaper') || 'none';
  WALLPAPERS.forEach(w=>{
    const el = document.createElement('div');
    el.className = 'swatch' + (w.id===current ? ' active' : '');
    el.style.background = w.css==='none' ? '#eee' : w.css;
    el.onclick = ()=>{ localStorage.setItem('ehs_wallpaper', w.id); renderWallpaperSwatches(); };
    wrap.appendChild(el);
  });
}
function saveName(){
  const name = document.getElementById('set_name').value.trim();
  if(!name) return;
  db.users[session.user].name = name;
  saveDB(db);
  document.getElementById('myName').textContent = name;
  showToast('Name saved');
}
function setTheme(t){
  applyTheme(t);
  localStorage.setItem('ehs_theme', t);
  document.getElementById('themeLightBtn').classList.toggle('active', t==='light');
  document.getElementById('themeDarkBtn').classList.toggle('active', t==='dark');
}
function applyTheme(t){
  document.documentElement.setAttribute('data-theme', t==='dark' ? 'dark' : '');
}
function shareInvite(){
  const link = document.getElementById('inviteLinkInput').value;
  if(navigator.share){ navigator.share({title:'Extreme High School Namayumba', text:'Join me on the school app!', url: link}); }
  else { navigator.clipboard.writeText(link); showToast('Invite link copied'); }
}

/* ---------- modal helpers ---------- */
function openModal(id){ document.getElementById(id).classList.remove('hidden'); }
function closeModal(id){ document.getElementById(id).classList.add('hidden'); }

/* ---------- install ---------- */
function installApp(){
  if(deferredPrompt){
    deferredPrompt.prompt();
    deferredPrompt.userChoice.finally(()=>{ deferredPrompt=null; dismissInstall(); });
  } else {
    showToast('Use your browser menu → "Add to Home screen" to install.');
  }
}
function dismissInstall(){ document.getElementById('installBanner').classList.add('hidden'); }

/* ---------- toast ---------- */
let toastTimer;
function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove('show'), 2200);
}
