import {
  initial, layouts, achievements, dailyCoins, dailyAt, claimDaily, rankAt, award, win,
  makeBoard, reshuffle, geometry, isFree, matching, moves
} from './core.js';
import {icon,crest,tileArt,tileName} from './art.js';
import {createSDK} from './sdk.js';
import {createSound} from './sound.js';

const $ = id => document.getElementById(id);
const storageKey = 'mahjong-classic-save-1';
let state = initial();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Number.isSafeInteger(saved.wins) && saved.wins>=0) state = {...state,...saved};
} catch {}
let saveFailed = false;
function save() {
  try { localStorage.setItem(storageKey,JSON.stringify(state)); }
  catch {
    if (!saveFailed) notice('Браузер не смог сохранить прогресс.');
    saveFailed = true;
  }
}

const sound = createSound();
sound.mute(!state.sound);
let scene='menu', panel='', suspended=false, waiting=false, animating=false;
let selected=null, highlighted=[], graph=[], live=new Set(), legal=[], bounds;
let chain=0, lastPair=0, comboTimer, toastTimer;
const sdk = createSDK(window,paused => {
  suspended = paused;
  if (paused) resetCombo();
  sound.pause(paused);
});
const dialog = $('dialog');
const actions = {
  shuffle:['Перемешать','shuffle',25],
  hint:['Подсказка','hint',12],
  undo:['Отмена хода','undo',15]
};
const themes = [
  ['Классическое зелёное сукно',0], ['Бордовый бархат',90], ['Нефритовый сад',135],
  ['Горный туман',180], ['Ночной лотос',230]
];
const styles = [
  ['Слоновая кость с изумрудным торцом',0], ['Нефрит',150], ['Тёмный обсидиан',250]
];
const menuLinks = [
  ['shop','Оформление','decor'], ['achievements','Достижения','trophy'],
  ['daily','Бонус дня','gift'], ['rules','Правила','help']
];
const button = (label,action,primary=false,extra='') =>
  '<button type="button" class="'+(primary?'gold-button':'soft-button')+'" data-action="'+action+'" '+extra+'>'+label+'</button>';

$('brand-icon').innerHTML=crest;
$('home').innerHTML=icon('back');
$('close').innerHTML=icon('close');
$('highlight').innerHTML=icon('eye');
$('game-rules').innerHTML=icon('help');
$('hero-art').innerHTML='<div class="seal">'+crest+'</div><div class="hero-tiles">'+[4,31,9].map(type =>
  '<div class="hero-tile"><div class="tile-face">'+tileArt(type)+'</div></div>').join('')+'</div>';
$('menu-links').innerHTML=menuLinks.map(([key,label,art]) =>
  '<button type="button" data-panel="'+key+'">'+icon(art)+label+'</button>').join('');
$('action-bar').innerHTML=Object.entries(actions).map(([key,[label,art,price]]) =>
  '<button type="button" data-panel="'+key+'">'+icon(art)+'<span>'+label+'</span><small>'+price+' монет / видео</small></button>').join('');

function notice(message) {
  if (dialog.open) {
    let note = $('dialog-body').querySelector('.notice');
    if (!note) {
      note = document.createElement('p');
      note.className='notice';
      note.setAttribute('role','status');
      $('dialog-body').append(note);
    }
    note.textContent=message;
  } else {
    $('toast').textContent=message;
    $('toast').hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(() => { $('toast').hidden=true; },3200);
  }
}
function persist() {
  const rewards = award(state);
  save();
  syncHeader();
  if (rewards.length) notice('Достижение: '+rewards.join(' • '));
}
function rankHtml() {
  const rank = rankAt(state.wins);
  const current = state.wins-rank.start;
  const total = rank.end-rank.start;
  return '<div class="rank-heading"><strong>'+rank.name+'</strong><span>'+current+' / '+total+' до сундука</span></div>'+
    '<progress aria-label="Прогресс ранга" value="'+current+'" max="'+total+'"></progress>';
}
function layoutName(level) {
  return layouts[(level-1)%layouts.length][0];
}
function syncHeader() {
  document.body.dataset.theme=state.theme;
  document.body.dataset.tile=state.tile;
  $('wallet').innerHTML=icon('coin')+'<span aria-label="Монеты">'+state.coins.toLocaleString('ru-RU')+'</span>';
  $('sound').innerHTML=icon(state.sound?'sound':'mute');
  $('sound').setAttribute('aria-pressed',String(state.sound));
  $('highlight').setAttribute('aria-pressed',String(state.highlight));
  $('table').classList.toggle('no-highlight',!state.highlight);
}
function syncGameplay() {
  sdk.gameplay(scene==='game' && !panel && !state.victory && !waiting);
}
function resetCombo() {
  chain=0;
  lastPair=0;
  clearTimeout(comboTimer);
  $('combo').hidden=true;
}
function showScene(next) {
  scene=next;
  const playing=scene==='game';
  document.body.classList.toggle('in-game',playing);
  for (const id of ['home','highlight','game-rules','game-level','game']) $(id).hidden=!playing;
  $('menu').hidden=playing;
  resetCombo();
  syncHeader();
  if (playing) {
    const {level} = state.board;
    $('game-level').innerHTML='Уровень '+level+'<small>'+layoutName(level)+'</small>';
    renderBoard();
  } else {
    $('rank').innerHTML=rankHtml();
    $('play').innerHTML=icon('play')+'Играть: Уровень '+(state.wins+1);
    $('next-layout').textContent=layoutName(state.wins+1);
  }
  syncGameplay();
}
function start() {
  selected=null;
  highlighted=[];
  state.board ??= makeBoard(state.wins+1);
  save();
  showScene('game');
  checkStuck();
}

function renderBoard() {
  const {tiles,repacked} = state.board;
  graph=geometry(tiles);
  live=new Set(state.board.live);
  legal=moves(tiles,graph,live);
  const point = t => ({x:t.x*69-t.z*5,y:t.y*88-t.z*8});
  const visible = tiles.filter(t => live.has(t.id));
  // Preserve the frame as pairs are removed or restored.
  const all = (repacked ? repacked.map(id => tiles[id]) : tiles).map(point);
  const minX=Math.min(...all.map(p => p.x));
  const minY=Math.min(...all.map(p => p.y));
  bounds = {
    width:Math.max(...all.map(p => p.x))-minX+75,
    height:Math.max(...all.map(p => p.y))-minY+98
  };
  const board=$('board');
  board.style.width=bounds.width+'px';
  board.style.height=bounds.height+'px';
  const tutorial=state.board.level===1 && !state.tutorial && legal.length>0;
  $('tutorial').hidden=!tutorial;
  $('tutorial').style.opacity='';
  const guided=tutorial ? legal.find(([a,b]) => tiles[a].type===tiles[b].type) ?? legal[0] : [];
  board.innerHTML=visible.map(t => {
    const pos=point(t);
    const free=isFree(graph[t.id],live);
    const classes=['tile',!free?'blocked':'',selected===t.id?'selected':'',
      highlighted.includes(t.id)?'hinted':'',guided.includes(t.id)?'tutorial-tile':''].filter(Boolean).join(' ');
    return '<button type="button" class="'+classes+'" data-id="'+t.id+'" aria-label="'+tileName(t.type)+
      (!free?', закрыта':'')+'" aria-pressed="'+(selected===t.id)+'" style="left:'+(pos.x-minX)+'px;top:'+
      (pos.y-minY)+'px;z-index:'+(t.z*180+t.id+1)+'"><span class="tile-face">'+tileArt(t.type)+'</span></button>';
  }).join('');
  $('stats').innerHTML='<span>Осталось костяшек: <strong>'+live.size+'</strong></span>'+
    '<span>Доступно ходов: <strong>'+legal.length+'</strong></span>';
  $('action-bar').querySelector('[data-panel="undo"]').disabled=!state.board.history.length;
  $('action-bar').querySelector('[data-panel="hint"]').disabled=!legal.length;
  fitBoard();
}
function fitBoard() {
  if (scene!=='game' || !bounds) return;
  const tutorialSpace=$('tutorial').hidden?0:29;
  const table=$('table');
  const scale=Math.max(.05,Math.min(1.42,(table.clientWidth-17)/bounds.width,(table.clientHeight-17-tutorialSpace)/bounds.height));
  $('board').style.setProperty('--scale',scale);
  $('board').style.translate='0 '+(-tutorialSpace/2)+'px';
}
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fitBoard).observe($('table'));
else window.addEventListener('resize',fitBoard);
$('table').addEventListener('contextmenu',event => event.preventDefault());

function setSelected(id) {
  const old=$('board').querySelector('.selected');
  old?.classList.remove('selected');
  old?.setAttribute('aria-pressed','false');
  selected=id;
  const next=$('board').querySelector('[data-id="'+id+'"]');
  next?.classList.add('selected');
  next?.setAttribute('aria-pressed','true');
}
function checkStuck() {
  if (scene==='game' && !state.victory && live.size && !legal.length) openPanel('stuck');
}
function select(tile) {
  if (suspended || waiting || animating || panel) return;
  const id=Number(tile.dataset.id);
  if (!live.has(id)) return;
  sound.play('tap');
  if (!isFree(graph[id],live)) {
    tile.classList.remove('shake');
    void tile.offsetWidth;
    tile.classList.add('shake');
    return;
  }
  if (id===selected) { setSelected(null); return; }
  const first=selected;
  if (first===null || matching(state.board.tiles[first].type)!==matching(state.board.tiles[id].type)) {
    setSelected(id);
    return;
  }
  matchPair(first,id);
}
function matchPair(a,b) {
  const board=state.board;
  const now=performance.now();
  chain=now-lastPair<4000 ? Math.min(chain+1,4) : 1;
  lastPair=now;
  if (chain>1) {
    $('combo').textContent='Комбо ×'+chain;
    $('combo').hidden=false;
    clearTimeout(comboTimer);
    comboTimer=setTimeout(() => { $('combo').hidden=true; },900);
  }
  sound.play('pair',chain);
  state.combo=Math.max(state.combo,chain);
  state.pairs++;
  state.tutorial=true;
  $('tutorial').style.opacity='0';
  board.live=board.live.filter(id => id!==a && id!==b);
  board.history.push([a,b]);
  if (!board.live.length) {
    if (!board.hints) state.clean++;
    state.victory=win(state);
    state.board=null;
  }
  persist();
  const first=$('board').querySelector('[data-id="'+a+'"]');
  const second=$('board').querySelector('[data-id="'+b+'"]');
  first.style.setProperty('--dx',(second.offsetLeft-first.offsetLeft)/2+'px');
  second.style.setProperty('--dx',(first.offsetLeft-second.offsetLeft)/2+'px');
  first.style.setProperty('--dy',(second.offsetTop-first.offsetTop)/2+'px');
  second.style.setProperty('--dy',(first.offsetTop-second.offsetTop)/2+'px');
  first.classList.add('matched');
  second.classList.add('matched');
  selected=null;
  highlighted=[];
  animating=true;
  syncGameplay();
  setTimeout(() => {
    animating=false;
    if (state.victory) {
      $('board').replaceChildren();
      $('stats').replaceChildren();
      sound.play('win');
      openPanel('victory');
    } else {
      renderBoard();
      checkStuck();
    }
  },window.matchMedia('(prefers-reduced-motion: reduce)').matches?25:285);
}

function shopList(items,kind) {
  const theme=kind==='theme';
  const owned=theme?state.themes:state.tiles;
  return items.map(([label,price],i) => {
    const active=state[kind]===i;
    const sample=theme ?
      '<span class="swatch" data-theme="'+i+'" style="background:var(--light)" aria-hidden="true"></span>' :
      '<span class="swatch" data-tile="'+i+'" aria-hidden="true"><span class="tile-face">'+tileArt(4)+'</span></span>';
    return '<div class="shop-item">'+sample+'<span>'+label+'</span>'+
      button(active?'Выбрано':owned.includes(i)?'Применить':price+' монет','buy-'+kind+'-'+i,false,active?'disabled':'')+'</div>';
  }).join('');
}
function openPanel(name, message='') {
  if (scene==='game') resetCombo();
  panel=name;
  let title, html;
  if (name==='rules') {
    title='Правила';
    html='<ol><li>Нажмите на две одинаковые свободные костяшки, чтобы убрать пару.</li>'+
      '<li>Костяшка свободна, если сверху ничего нет и открыт хотя бы один бок — слева или справа.</li>'+
      '<li>Любые два цветка образуют пару. То же правило действует для времён года.</li>'+
      '<li>Уберите все костяшки. Быстрые совпадения подряд дают комбо до ×4.</li></ol>';
    if (sdk.platform==='vk' || sdk.platform==='ok') html+='<div class="dialog-actions">'+button(icon('share')+'Поделиться','share')+
      (sdk.canFavorite?button('В избранное','favorite'):'')+'</div>';
  } else if (name==='shop') {
    title='Оформление';
    html=button(icon('play')+'+50 монет за рекламу','ad-coins',true)+'<h3>Фоны стола</h3>'+shopList(themes,'theme')+
      '<h3>Костяшки</h3>'+shopList(styles,'tile');
  } else if (name==='achievements') {
    title='Достижения';
    html=achievements.map(([label,key,goal,coins],i) =>
      '<div class="entry"><div class="entry-top"><span>'+label+'</span><strong>'+
      (state.earned.includes(i)?'Получено':'+'+coins+' монет')+'</strong></div>'+
      '<progress aria-label="'+label+'" value="'+Math.min(goal,state[key])+'" max="'+goal+'"></progress><small>'+
      Math.min(goal,state[key])+' / '+goal+'</small></div>').join('');
  } else if (name==='daily') {
    title='Бонус дня';
    const day=dailyAt(state);
    html='<p>Заходите каждый день, чтобы увеличить награду.</p><div class="calendar">'+
      dailyCoins.map((coins,i) => '<span class="'+(i===day.index?'today':'')+'">День '+(i+1)+'<b>'+coins+'</b></span>').join('')+
      '</div>'+(day.available?'<div class="dialog-actions">'+button('Забрать '+day.amount,'daily')+
      button(icon('play')+'Забрать ×2','daily-double',true)+'</div>':'<p>Сегодняшняя награда получена.</p>');
  } else if (name==='victory') {
    const v=state.victory;
    title='Уровень '+v.level+' пройден';
    html='<p>Награда за расклад: <strong>+'+v.reward+' монет</strong>.</p>'+
      (v.chest?'<p>Новый титул! В сундуке <strong>+'+v.chest+' монет</strong>.</p>':'')+
      '<div class="rank">'+rankHtml()+'</div>'+
      (v.doubled?'<p>Двойная награда получена.</p>':button(icon('play')+'Забрать ×2 (+'+v.reward+' монет) за рекламу','double-win',true))+
      '<div class="dialog-actions">'+button('В меню','victory-menu')+button('Следующий уровень','next-level',true)+'</div>';
  } else {
    const tool=name==='stuck'?'shuffle':name;
    const [label,,cost]=actions[tool];
    title=name==='stuck'?'Ходы закончились!':label;
    const detail={shuffle:'Перемешать костяшки за видео или монеты?',hint:'Подсветить одну доступную пару.',undo:'Вернуть последнюю убранную пару.'};
    html='<p>'+detail[tool]+'</p><div class="dialog-actions">'+
      button(icon('coin')+cost+' монет','pay-'+tool,false,state.coins<cost?'disabled':'')+
      button(icon('play')+'За видео','video-'+tool,true)+'</div>';
    if (name==='stuck' && state.board.history.length) html+=button('Отменить ход','open-undo');
  }
  $('dialog-title').textContent=title;
  $('dialog-body').innerHTML=html;
  if (!dialog.open) dialog.showModal();
  syncGameplay();
  if (message) notice(message);
}

function dismiss() {
  if (waiting) return;
  if (panel==='victory') showScene('menu');
  panel='';
  if (dialog.open) dialog.close();
  syncGameplay();
}
function spend(tool,cost) {
  const board=state.board;
  if (!board || state.coins<cost) return false;
  if (tool==='hint' && !legal.length || tool==='undo' && !board.history.length) return false;
  if (tool==='shuffle') reshuffle(board);
  if (tool==='hint') { highlighted=legal[0]; board.hints++; }
  if (tool==='undo') {
    board.live.push(...board.history.pop());
    highlighted=[];
  }
  if (tool==='shuffle') highlighted=[];
  state.coins-=cost;
  selected=null;
  persist();
  dismiss();
  renderBoard();
  checkStuck();
  return true;
}
async function ad(type) {
  waiting=true;
  for (const control of dialog.querySelectorAll('button:enabled')) {
    control.dataset.adLock='';
    control.disabled=true;
  }
  syncGameplay();
  try { return await sdk[type](); }
  finally {
    waiting=false;
    for (const control of dialog.querySelectorAll('[data-ad-lock]')) {
      delete control.dataset.adLock;
      control.disabled=false;
    }
    syncGameplay();
  }
}

async function handleAction(key) {
  if (waiting || suspended) return;
  if (key==='open-undo') { openPanel('undo'); return; }
  if (key==='share' || key==='favorite') {
    const done=await sdk[key]();
    notice(done?'Готово.':'Действие сейчас недоступно.');
    return;
  }
  if (key.startsWith('buy-')) {
    const [,kind,stringId]=key.split('-');
    const id=Number(stringId);
    const theme=kind==='theme';
    const owned=theme?state.themes:state.tiles;
    const [label,price]=(theme?themes:styles)[id];
    if (!owned.includes(id)) {
      if (state.coins<price) { notice('Не хватает монет.'); return; }
      state.coins-=price;
      state.purchases++;
      owned.push(id);
    }
    state[kind]=id;
    openPanel('shop','Выбрано: '+label);
    persist();
    return;
  }
  if (key==='victory-menu') { dismiss(); return; }
  if (key==='next-level') {
    const level=state.victory?.level;
    if (!level) return;
    if (level>1 && level-state.lastAd>=2 && sdk.platform!=='local') {
      state.lastAd=level;
      save();
      await ad('interstitial');
    }
    state.victory=null;
    dismiss();
    start();
    return;
  }
  const date=new Date();
  const needsAd=key.startsWith('video-') || ['daily-double','ad-coins','double-win'].includes(key);
  if (needsAd && !await ad('rewarded')) {
    notice('Видео недоступно или закрыто до получения награды.');
    return;
  }
  if (key.startsWith('video-') || key.startsWith('pay-')) {
    const [method,tool]=key.split('-');
    if (!spend(tool,method==='pay'?actions[tool][2]:0)) notice('Действие сейчас недоступно.');
  } else if (key==='daily' || key==='daily-double') {
    const coins=claimDaily(state,key==='daily-double'?2:1,date);
    openPanel('daily',coins?'Получено '+coins+' монет.':'Сегодняшняя награда уже получена.');
    persist();
  } else if (key==='ad-coins') {
    state.coins+=50;
    openPanel('shop','Получено 50 монет.');
    persist();
  } else if (key==='double-win' && state.victory && !state.victory.doubled) {
    state.victory.doubled=true;
    state.coins+=state.victory.reward;
    openPanel('victory');
    persist();
  }
}
document.addEventListener('click',event => {
  const control=event.target.closest('button');
  if (!control || waiting || suspended) return;
  sound.unlock();
  if (control.dataset.id!==undefined) select(control);
  else if (control.dataset.panel && !animating) openPanel(control.dataset.panel);
  else if (control.dataset.action) void handleAction(control.dataset.action);
  else if (control.id==='close') dismiss();
  else if (control.id==='sound') { state.sound=!state.sound; sound.mute(!state.sound); sound.unlock(); persist(); }
  else if (control.id==='highlight') { state.highlight=!state.highlight; persist(); }
  else if (control.id==='play') {
    if (state.victory) openPanel('victory');
    else start();
  } else if (control.id==='home' && !animating) showScene('menu');
});
dialog.addEventListener('cancel',event => { event.preventDefault(); if (!suspended) dismiss(); });
window.addEventListener('pagehide',() => { if (scene==='game') sdk.gameplay(false); });
window.addEventListener('pageshow',syncGameplay);
showScene('menu');

requestAnimationFrame(() => requestAnimationFrame(() => sdk.ready()));
