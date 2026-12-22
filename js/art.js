const icons = {
 coin:'<circle cx="12" cy="12" r="8.5"/><path d="m12 7 5 5-5 5-5-5z"/>',
 play:'<path d="m9 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
 decor:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m3 16 5-5 5 5 4-6 4 5"/><circle cx="9" cy="7" r="1"/>',
 trophy:'<path d="M7 3h10v7a5 5 0 0 1-10 0zm0 3H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 3v5m-4 1h8"/>',
 gift:'<path d="M4 11v9h16v-9M3 7h18v4H3zm9 0v13m0-13c-6 0-7-2-5-4 2-2 5 1 5 4zm0 0c6 0 7-2 5-4-2-2-5 1-5 4z"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01"/>',
 back:'<path d="m13 5-7 7 7 7M6 12h14"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0a5 5 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0 5 6m0-6-5 6"/>',
 eye:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>',
 shuffle:'<path d="M3 6h3c4 0 8 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 4-3 5-5m2-3c2-3 3-4 5-4h3m-3-3 3 3-3 3"/>',
 hint:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
 undo:'<path d="m9 4-5 5 5 5M4 9h10a6 6 0 0 1 0 12h-3"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 share:'<path d="M12 15V3m-4 4 4-4 4 4M6 11H4v10h16V11h-2"/>',
 tiles:'<rect x="3" y="3" width="8" height="12" rx="2"/><rect x="13" y="8" width="8" height="12" rx="2"/>'
};
export const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';

const red='#aa2738', blue='#193d6c', green='#116447', gold='#b7772c';
const pointPatterns = [
 [[30,39]],[[30,23],[30,55]],[[17,18],[30,39],[43,60]],
 [[17,23],[43,23],[17,55],[43,55]],[[17,18],[43,18],[30,39],[17,60],[43,60]],
 [[17,17],[43,17],[17,39],[43,39],[17,61],[43,61]],
 [[13,13],[30,23],[47,33],[17,48],[43,48],[17,66],[43,66]],
 [[18,13],[42,13],[18,30],[42,30],[18,47],[42,47],[18,64],[42,64]],
 [[13,16],[30,16],[47,16],[13,39],[30,39],[47,39],[13,62],[30,62],[47,62]]
];
function disc(x,y,r,color) {
  const petals = Array.from({length:8},(_,i) => '<ellipse cy="'+(-r*.45)+'" rx="'+r*.12+'" ry="'+r*.27+'" fill="#f5e8bb" transform="rotate('+i*45+')"/>').join('');
  return '<g transform="translate('+x+' '+y+')"><circle r="'+r+'" fill="'+color+'"/><circle r="'+r*.82+'" fill="none" stroke="#f5e8bb" stroke-width=".65"/>'+petals+'<circle r="'+r*.22+'" fill="#f5e8bb"/><circle r="'+r*.11+'" fill="'+color+'"/></g>';
}

function bamboo(x,y,color,height) {
  return '<g transform="translate('+x+' '+y+') scale(1 '+height+')"><path d="M-4 12-3 3-5 0-3-3-4-12Q0-16 4-12L3-3 5 0 3 3 4 12Q0 15-4 12Z" fill="'+color+'"/><path d="M-2-10V-3m0 6v8M-4 0h8" fill="none" stroke="#e4dab0" stroke-width="1"/><path d="M1-3q3-6 7-6Q7-5 1-3" fill="'+color+'"/></g>';
}
function peacock() {
  const tail = Array.from({length:7},(_,i) => '<g transform="rotate('+(i*20-60)+' 30 47)"><path d="M30 49Q19 24 30 9Q44 24 30 49" fill="'+(i%2?blue:green)+'" stroke="#efcd82" stroke-width="1"/><ellipse cx="30" cy="21" rx="3.5" ry="6" fill="#c58f39"/><circle cx="30" cy="21" r="2" fill="'+blue+'"/></g>').join('');
  return tail+'<path d="M17 49q7-8 16-4l3-14q1-5 7-5 5 1 5 6l-5 4q0 15-10 23-10 8-16-10" fill="'+green+'" stroke="#ead99a" stroke-width="1.5"/><path d="m47 30 7 3-7 2M39 25l1-7m3 7 4-6M28 59l-2 8-6 2m13-10 1 7 5 2" fill="none" stroke="'+red+'" stroke-width="2"/><circle cx="44" cy="30" r="1.5" fill="#fff4cd"/>';
}
const numbers = ['M10 39Q32 36 50 38','M15 27l29-2M8 51l44-2','M15 21l30-3M15 37l29-1M9 55l43-3',
 'M9 19h42v36H10zm15 1q0 20-10 23m21-22v17q0 6 10 4','M14 20h35M28 20l-8 33m-4-17h29l-3 18M9 55h43',
 'm27 16 7 9M10 31l41-2M23 38q-5 10-15 16m30-15 13 13',
 'M9 35l42-9M26 16v32q0 8 9 8h11q5 0 6-7','M24 23q-3 19-15 29m26-29q5 20 17 28',
 'M12 29l34-2-5 21q-1 9 8 7l4-7M29 17q0 28-17 40'];
const wan='M9 15h43M20 8v13M41 8v13M14 23h33v23H14zm1 11h31m-16-12v39m-18 6V49h40v16l-7-3m-27 1 22-4m-4-5 6 7';
const honors = [
 'M9 15h43M16 23h30v24H16zm0 12h30m-16-28v61m0-23Q20 58 6 63m24-18q13 14 25 17',
 'M23 10v57M8 29h15M8 55l15-9M36 10v46q0 9 7 9h6q5 0 5-10M36 39q10-4 15-13',
 'M9 17h43m-38 13h34v32H14zm13-12q0 25-12 29m22-29v22q0 5 8 5h5M15 59h33',
 'M8 17h44M30 8v18M14 30h36v32l-8-1M14 30v34m8-27 4 8m13-8-4 8M21 45h22m-21 9h21M31 45v16',
 'M12 20h36v33H12zm18-12v61',
 'M10 14h18Q26 31 6 37m6-21 8 6m17-9q4 13 17 21M43 17l7-6m-4 14 7-6M19 29h22m-25 8h28v13H16zm5 16q-4 8-15 13m28-15v9q0 6 8 6h7l4-5'
];
function glyph(d,color,transform='') {
  return '<path d="'+d+'" transform="'+transform+'" stroke="'+color+'" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
}

function botanical(i) {
  const color = [red,'#b56482',gold,blue,red,green,gold,blue][i];
  const centers = [[[23,22],[42,27],[32,12]],[[29,27]],[[31,23],[43,38]],[[22,20],[39,30]],[[21,23],[39,22]],[[30,22]],[[20,22],[36,31],[42,15]],[[22,24],[38,17]]][i];
  return '<path d="M33 67Q35 43 24 24m9 42q-4-19 10-41m-10 42Q23 54 14 53m20 14q8-17 17-17" fill="none" stroke="'+green+'" stroke-width="2"/><path d="M30 58Q13 58 9 44q16 1 21 14m6-1q5-16 20-15-4 12-20 15M31 49Q15 44 17 34q11 4 14 15" fill="'+green+'"/>'+
    centers.map(([x,y]) => '<g transform="translate('+x+' '+y+')">'+
      Array.from({length:[5,7,9,4,5,7,5,6][i]},(_,j) => '<ellipse cy="-5" rx="3.8" ry="6.1" transform="rotate('+j*360/[5,7,9,4,5,7,5,6][i]+')" fill="'+color+'" stroke="#f4ddab" stroke-width=".7"/>').join('')+
      '<circle r="3.3" fill="#e9b95e"/><circle r="1.1" fill="'+color+'"/></g>').join('');
}

const winds = ['Восточный ветер','Западный ветер','Северный ветер','Южный ветер'];
const dragons = ['Красный дракон','Зелёный дракон','Белый дракон'];
export function tileName(i) {
  if (i<27) return ['Круги','Бамбук','Символы'][Math.floor(i/9)]+' · '+(i%9+1);
  return [...winds,...dragons,'Слива','Орхидея','Хризантема','Бамбук в цвету','Весна','Лето','Осень','Зима'][i-27];
}
export function tileArt(i) {
  let body;
  if (i<9) {
    body = pointPatterns[i].map(([x,y],j) => disc(x,y,[20,11,9.8,9.3,8.5,8,7,7,6.7][i],
      [blue,green,red][(j+Math.floor(j/3)+i)%3])).join('');
  } else if (i===9) body = peacock();
  else if (i<18) {
    const count = i-8;
    const patterns = count===2 ? [[30,22],[30,56]] :
      count===3 ? [[30,19],[18,54],[42,54]] : pointPatterns[count-1];
    body = patterns.map(([x,y],j) => bamboo(x,y,j===Math.floor(count/2) && count%2 ? red : j%3===0 ? blue : green,count>6 ? .53 : .72)).join('');
  } else if (i<27) body = glyph(numbers[i-18],blue,'translate(5 0) scale(.83 .56)')+glyph(wan,red,'translate(5 31) scale(.83 .6)');
  else if (i<33) {
    const map = [0,2,1,3,4,5];
    body = glyph(honors[map[i-27]],i===31 ? red : i===32 ? green : blue,'translate(1 1) scale(.97 1.05)');
  } else if (i===33) {
    body = '<rect x="11" y="13" width="38" height="50" rx="4" fill="none" stroke="'+blue+'" stroke-width="3"/><rect x="15" y="17" width="30" height="42" rx="2" fill="none" stroke="'+blue+'" stroke-width="1"/><path d="M30 14l3 3-3 3-3-3zm0 42 3 3-3 3-3-3z" fill="'+blue+'"/>';
  } else body = botanical(i-34);
  return '<svg viewBox="0 0 60 76" aria-hidden="true">'+body+'</svg>';
}

export const crest = '<svg viewBox="0 0 96 96" fill="none" aria-hidden="true"><path d="m48 4 10 10 14-1 5 14 14 7-3 14 3 14-14 7-5 14-14-1-10 10-10-10-14 1-5-14-14-7 3-14-3-14 14-7 5-14 14 1z" stroke="currentColor" opacity=".45"/><circle cx="48" cy="48" r="34" stroke="currentColor"/><path d="M19 61q15 1 29 12 14-11 29-12M19 55q11-3 18 3M77 55q-11-3-18 3M48 24q-24 25 0 44 24-19 0-44ZM26 38q1 19 22 30 21-11 22-30-13 0-22 24-9-24-22-24Z" stroke="currentColor" stroke-width="1.4"/><path d="m48 17 2 3-2 3-2-3z" fill="currentColor"/></svg>';
