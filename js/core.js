// Geometry and progression are independent of the DOM.
export const layouts = [
  ['Первая пирамида', ['666','44','22']],
  ['Мост', ['4664','4224','22']],
  ['Бабочка', ['24642','242','2']],
  ['Храм', ['446644','2442','22']],
  ['Лотос', ['246642','2442','22']],
  ['Крепость', ['66666','44244','22']],
  ['Пагода', ['224466','2244','22','2']],
  ['Веер', ['246886','246','22']],
  ['Остров', ['468864','24642','24']],
  ['Корона', ['646466','4242','22']],
  ['Двойные ворота', ['844448','62426','42','2']],
  ['Ромб', ['24688642','24642','242','2']],
  ['Дракон', ['244688642','244642','2442','2']],
  ['Сад камней', ['6468646','44644','2442']],
  ['Чайный дом', ['46688664','46664','2442','22']],
  ['Облако', ['46888842','46864','2442','2']],
  ['Свиток', ['88666688','66666','4444','22']],
  ['Фонарь', ['46688664','468864','2442','22']],
  ['Лестница', ['2244668888','224466','2244','22']],
  ['Гора', ['2466888864','246886','24642','242']],
  ['Императорский двор', ['88888888','668866','44644','2442']],
  ['Песочные часы', ['88644688','884488','6446','2442','22']],
  ['Павлин', ['468886642','468864','24642','2442','22']],
  ['Нефритовый дворец', ['66888866','688886','46664','2442','22']],
  ['Черепаха', ['46888864','668866','46664','4444','222','22']]
];

export const ranks = [
  ['Новичок',0], ['Ученик',5], ['Знаток',10], ['Мастер',17],
  ['Мудрец',25], ['Грандмастер',34], ['Император Маджонга',44]
];
export const achievements = [
  ['Собери 50 пар','pairs',50,30], ['Собери 300 пар','pairs',300,100],
  ['Пройди 5 уровней','wins',5,50], ['Пройди 20 уровней','wins',20,150],
  ['Серия комбо ×4','combo',4,35], ['Пройди уровень без подсказок','clean',1,40],
  ['Забери 3 бонуса дня','dailyCount',3,40], ['Купи 3 оформления','purchases',3,60],
  ['Пройди 50 уровней','wins',50,300], ['Собери 1 000 пар','pairs',1000,240]
];
export const dailyCoins = [20,30,40,50,65,80,120];
export const initial = () => ({
  coins:100, wins:0, pairs:0, combo:0, clean:0, dailyCount:0, purchases:0,
  dailyDate:null, dailyIndex:0, earned:[], theme:0, tile:0, themes:[0], tiles:[0],
  sound:true, highlight:true, tutorial:false, board:null, victory:null, lastAd:0
});

export function rankAt(wins) {
  const index = ranks.findLastIndex(([,start]) => wins >= start);
  const [name,start] = ranks[index];
  if (index < ranks.length-1) return {name,start,end:ranks[index+1][1],tier:index};
  const cycle = Math.floor((wins-start)/10);
  return {name:cycle ? name + ' · ' + (cycle+1) : name,start:start+cycle*10,end:start+(cycle+1)*10,tier:index+cycle};
}
export function award(s) {
  return achievements.flatMap(([label,key,goal,coins], index) => {
    if (s[key] < goal || s.earned.includes(index)) return [];
    s.earned.push(index);
    s.coins += coins;
    return [label + ' · +' + coins];
  });
}
export function win(s) {
  const previous = rankAt(s.wins).tier;
  const level = ++s.wins;
  const reward = 22 + Math.min(level,30)*2;
  const rank = rankAt(level);
  const chest = previous === rank.tier ? 0 : 50 + rank.tier*15;
  s.coins += reward + chest;
  return {level,reward,chest,doubled:false};
}

const dayNumber = date => Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
export function dailyAt(s,date = new Date()) {
  const day = dayNumber(date);
  const delta = s.dailyDate === null ? Infinity : day-s.dailyDate;
  const index = delta <= 0 ? s.dailyIndex : delta === 1 ? (s.dailyIndex+1)%7 : 0;
  return {day,index,amount:dailyCoins[index],available:delta>0};
}
export function claimDaily(s,multiplier,date = new Date()) {
  const {day,index,amount,available} = dailyAt(s,date);
  if (!available) return 0;
  s.dailyDate = day;
  s.dailyIndex = index;
  s.dailyCount++;
  s.coins += amount*multiplier;
  return amount*multiplier;
}

export function positions(level) {
  const [,rows] = layouts[(level-1)%layouts.length];
  return rows.flatMap((layer,z) => [...layer].flatMap((width,row) => {
    const count = +width;
    const y = row - (layer.length-1)/2;
    const pattern = (level-1)%layouts.length;
    const split = (pattern===1 && z===0 && (row===0 || row===3)) ||
      (pattern===2 && z<2 && row!==2) ||
      (pattern===5 && z===1 && row===2) ||
      (pattern===10 && z===0 && row>0 && row<5) ||
      (pattern===21 && z===0 && (row===2 || row===5));
    return Array.from({length:count}, (_,i) => ({
      x:i-(count-1)/2 + (split ? i<count/2 ? -1 : 1 : 0),y,z
    }));
  })).map((tile,id) => ({...tile,id}));
}

export function geometry(tiles) {
  return tiles.map(a => {
    const above=[], left=[], right=[];
    for (const b of tiles) {
      if (a.id === b.id || Math.abs(a.y-b.y) >= 1) continue;
      const dx = b.x-a.x;
      if (b.z>a.z && Math.abs(dx)<1) above.push(b.id);
      if (b.z===a.z && Math.abs(dx)<=1) (dx<0 ? left : right).push(b.id);
    }
    return {above,left,right};
  });
}

export function isFree(edges,live) {
  return !edges.above.some(id => live.has(id)) &&
    (!edges.left.some(id => live.has(id)) || !edges.right.some(id => live.has(id)));
}
export function matching(type) {
  return type < 34 ? type : type < 38 ? 34 : 38;
}
export function moves(tiles,g,live) {
  const groups = new Map();
  const pairs = [];
  for (const id of live) {
    if (!isFree(g[id],live)) continue;
    const type = matching(tiles[id].type);
    const group = groups.get(type) ?? [];
    for (const other of group) pairs.push([other,id]);
    group.push(id);
    groups.set(type,group);
  }
  return pairs;
}

export function shuffled(items,random = Math.random) {
  const copy = [...items];
  for (let i=copy.length-1;i>0;i--) {
    const j = Math.floor(random()*(i+1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}

export function removalOrder(tiles,g,ids,random = Math.random) {
  for (let attempt=0;attempt<48;attempt++) {
    const live = new Set(ids);
    const order = [];
    while (live.size) {
      const free = shuffled([...live].filter(id => isFree(g[id],live)),random);
      if (free.length<2) break;
      const [a,b] = free;
      order.push([a,b]);
      live.delete(a);
      live.delete(b);
    }
    if (!live.size) return order;
  }
  // The starting layouts have left/right symmetry and no tiles on the axis.
  const live = new Set(ids);
  const order = [];
  while (live.size) {
    const a = [...live].find(id => isFree(g[id],live));
    if (a === undefined) return null;
    const {x,y,z} = tiles[a];
    const b = [...live].find(id => {
      const p = tiles[id];
      return p.x===-x && p.y===y && p.z===z && isFree(g[id],live);
    });
    if (b===undefined || b===a) return null;
    order.push([a,b]);
    live.delete(a);
    live.delete(b);
  }
  return order;
}

export function makeBoard(level,random = Math.random) {
  const tiles = positions(level);
  const live = tiles.map(t => t.id);
  const order = removalOrder(tiles,geometry(tiles),live,random);
  const pairs = Array.from({length:68},(_,i) => [i%34,i%34]);
  for (const start of [34,38]) {
    const [a,b,c,d] = shuffled([start,start+1,start+2,start+3],random);
    pairs.push([a,b],[c,d]);
  }
  const deck = shuffled(pairs,random);
  if (!order || order.length>deck.length) throw new Error('Invalid layout '+level);
  order.forEach(([a,b],i) => { [tiles[a].type,tiles[b].type] = deck[i]; });
  return {level,tiles,live,history:[],hints:0,solution:order};
}

export function reshuffle(board,random = Math.random) {
  const {tiles,live} = board;
  const groups = new Map();
  for (const id of live) {
    const type = tiles[id].type;
    const group = groups.get(matching(type)) ?? [];
    group.push(type);
    groups.set(matching(type),group);
  }
  const pairs = [];
  for (const group of groups.values()) {
    const mix = shuffled(group,random);
    for(let i=0;i<mix.length;i+=2) pairs.push(mix.slice(i,i+2));
  }
  let order = removalOrder(tiles,geometry(tiles),live,random);
  if (!order) {
    const width = Math.min(10,Math.ceil(Math.sqrt(live.length)));
    live.forEach((id,i) => Object.assign(tiles[id],{x:i%width,y:Math.floor(i/width),z:0}));
    order = removalOrder(tiles,geometry(tiles),live,random);
    board.history = [];
    board.repacked = [...live];
  }
  const deck = shuffled(pairs,random);
  order.forEach(([a,b],i) => { [tiles[a].type,tiles[b].type] = deck[i]; });
  board.solution = order;
}
