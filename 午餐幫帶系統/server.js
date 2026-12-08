/* 午餐幫帶系統：多人版伺服器（Node 24 內建模組，不用安裝套件）
   啟動：node server.js   →  http://localhost:3000（同 Wi-Fi 的手機用電腦 IP）
   資料存在 data/db.json；所有規則用 shared.js，跟手機網頁共用。 */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const L = require('./shared.js');
const {STORES, TIMES} = L;

const PORT = Number(process.env.PORT || 3000);
const DIR = __dirname, PUB = path.join(DIR, 'public'), DATA = process.env.DATA_DIR || path.join(DIR, 'data'), DBF = path.join(DATA, 'db.json');

/* ===== 示範角色（虛構姓名，不能拿來登入） ===== */
const BOTS = [
  ['阿哲','資管三','林○宇'], ['小妤','企管二','張○妤'], ['凱文','財管三','陳○文'], ['小林','會計二','林○廷'],
  ['小芸','資管二','周○芸','YUN024'], ['大雄','財管三','吳○雄','XIONG3'], ['阿翔','統計三','黃○翔'],
  ['同學 A','資管二'], ['同學 B','資管二'], ['同學 C','企管三'], ['同學 D','財管二'], ['同學 E','會計三'],
  ['同學 F','資管三'], ['同學 G','統計二'], ['同學 H','企管二'], ['同學 I','資管四'],
];
const DEMO_FRIENDS = ['小妤','阿哲','凱文','小林'];        // 新帳號預設的示範好友，用來展示「好友點了什麼」
const BACKUP_RUNNER = '阿翔';                             // 跑者沒在出發前確認時，接手的候補跑者
const freshP = () => ({heiki:0, chicken:0, hainan:0, early:0, runs:0, xp:0, pts:30, ptsLog:[['新手禮',30]], badges:[], inv:[], draws:0, lastWin:null,
  checked:false, medalsSeen:null, title:null, avatar:{hair:0, skin:0, shirt:0, hat:1, cos:null, acc:null, pet:null}, routes:[], push:true, toured:false, ontime:false});

const rid = (n=12) => crypto.randomBytes(n).toString('hex');
function newCode(db){ const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c; do{ c=Array.from({length:6},()=>A[crypto.randomInt(A.length)]).join('') } while(Object.values(db.users).some(u=>u.code===c)); return c }

function seed(keepUsers, seq=1, ver=1){
  const db = {ver, t:0, seq, users:{}, groups:[], orders:[], chats:{}, events:[]};
  BOTS.forEach(([name,dept,real,code],i)=>{ db.users['b'+i]={id:'b'+i, name, dept, real:real||'', code:code||('BOT'+i), bot:true, dove:0, friends:[], reqs:[], p:freshP()} });
  const B = n => Object.values(db.users).find(u=>u.name===n).id;
  db.users[B('凱文')].dove = 1;                             // 示範：凱文放鳥過一次
  if(keepUsers) for(const u of Object.values(keepUsers)) if(!u.bot){
    db.users[u.id] = {...u, dove:0, reqs:[], p:freshP(), friends:u.friends.filter(id=>keepUsers[id] && !keepUsers[id].bot)};
    DEMO_FRIENDS.forEach(n=>{ if(!db.users[u.id].friends.includes(B(n))) db.users[u.id].friends.push(B(n)) });
  }
  const G = (g, orders, chat) => { db.groups.push({confirmed:false, step:0, q:4, photo:false, paid:false, releasedFrom:null, medals:[], rLv:0, opener:null, runner:null, max:null, ...g});
    orders.forEach(([n,item,meal,opts=[]])=>addOrder(db, g.id, B(n), {item, meal, opts, note:''}));
    db.chats[g.id] = chat.map(([n,text])=>({uid: n==='系統'?'sys':B(n), text, ts:Date.now()})) };
  G({id:'g1', plan:1, s:'heiki', to:'商七', at:'12:00', runner:B('阿哲'), rLv:2, medals:['跑跑外送王','準時出發']},
    [['小妤','叉燒飯',120,['加辣椒']],['凱文','招牌飯',130,['加油蔥']],['同學 C','脆皮燒肉飯',120],['同學 D','叉燒油雞飯',130,['加油蔥','加辣椒']]],
    [['阿哲','明天 11:30 去喜記排隊，加蔥加辣照大家點餐時選的買'],['小妤','謝謝！我 12:00 下課直接去商七'],['阿哲','好，到了會在這裡說']]);
  G({id:'g2', plan:2, s:'heiki', to:'羅馬廣場', at:'12:10', shop:'11:50', buy:'現場排隊', opener:B('小林'), max:5},
    [['小林','脆皮燒肉飯',120],['同學 A','叉燒飯',120,['加辣椒']],['同學 B','招牌飯',130]],
    [['系統','小林開了這團。11:40 結單前有跑者認領，跑者就會加進這個聊天室'],['小林','有人接嗎～沒人接的話會自動退款對吧？']]);
  G({id:'g3', plan:1, s:'chicken', to:'商七', at:'12:00', runner:B('小妤'), medals:['雞肉本家忠實愛好者']},
    [['小妤','好吃雞肉飯（附配菜）',125,['附配菜']],['同學 E','獅子頭飯（附配菜）',125,['附配菜','加辣椒']]],
    [['小妤','明天 11:00 打電話預訂，12:00 商七見']]);
  G({id:'g4', plan:2, s:'hainan', to:'羅馬廣場', at:'11:55', shop:'11:30', buy:'電話預訂', runner:B('凱文'), max:5},
    [['凱文','海南雞飯（大）',110,['生菜沙拉醬','蔥油醬']],['阿哲','海南雞飯（小）',80,['辣椒醬','蔥油醬']],['同學 F','海南雞飯（小）',80,['生菜沙拉醬','辣椒醬']],['同學 G','海南雞飯（大）',110,['辣椒醬','蔥油醬']]],
    [['凱文','11:30 打電話訂，醬料照大家點餐時選的跟店家說']]);
  G({id:'g6', plan:1, s:'hainan', to:'商七', at:'12:00', runner:B('小芸')},
    [['同學 H','海南雞飯（小）',80,['生菜沙拉醬','辣椒醬']],['同學 I','海南雞飯（大）',110,['生菜沙拉醬','蔥油醬']]], []);
  G({id:'g5', plan:2, s:'oden', to:'商七', at:'12:05', shop:'11:45', buy:'現場排隊', runner:B('小林'), medals:['指南山早鳥'], max:5}, [], []);
  return db;
}
function addOrder(db, gid, uid, o){
  const n = db.orders.filter(x=>x.gid===gid).length;
  const g = db.groups.find(g=>g.id===gid);
  const ord = {id:'o'+(db.seq++), gid, uid, code:'A'+(11+n), picked:false, ts:Date.now(), fee: g.runner===uid ? 0 : L.feeOf(g), ...o};   // 跑者自己那份免外送費
  db.orders.push(ord); return ord;
}

/* ===== 存檔 ===== */
let db;
try{ db = JSON.parse(fs.readFileSync(DBF,'utf8')) }catch(e){ db = seed() }
let saveT;
function changed(){ db.ver++; clearTimeout(saveT); saveT=setTimeout(()=>{ fs.mkdirSync(DATA,{recursive:true}); fs.writeFileSync(DBF+'.tmp', JSON.stringify(db)); fs.renameSync(DBF+'.tmp', DBF) },150); broadcast() }

/* ===== 即時更新：每支手機開一條 Server-Sent Events 連線，資料一變就通知它重新抓 ===== */
const clients = new Set();
function broadcast(){ for(const res of clients) res.write(`data: ${db.ver}\n\n`) }
setInterval(()=>{ for(const res of clients) res.write(': ping\n\n') }, 25000);
changed();

/* ===== 規則小工具 ===== */
const U = id => db.users[id], Gr = id => db.groups.find(g=>g.id===id);
const nameOf = id => id==='sys' ? '系統' : (U(id)?.name || '');
const ordersOf = gid => db.orders.filter(o=>o.gid===gid);
const isOpen = g => L.isOpenAt(g, db.t), cancelled = g => L.cancelledAt(g, db.t);
const runBot = g => !!(g.runner && U(g.runner)?.bot);
/* 取餐者可以交接了嗎：示範角色當跑者 → 時間到 12:00；真人跑者 → 他按了「送到、拍照」 */
const ready = g => !cancelled(g) && (runBot(g) ? db.t>=4 : g.photo);
const banned = u => u.dove>=3 ? '累計放鳥 3 次，帳號已永久停用' : u.dove>=1 ? '放鳥 1 次，停權到 12/17（一週）' : null;
function sys(gid, text){ (db.chats[gid]=db.chats[gid]||[]).push({uid:'sys', text, ts:Date.now()}) }
function ev(k, l, text, to=null){ db.events.push({id:db.seq++, ts:Date.now(), k, l, text, to}); db.events=db.events.slice(-60) }
const rn = id => { const u=U(id); return !u ? '' : u.real ? `${u.name}（${u.real}・${u.dept}）` : `${u.name}（${u.dept}）` };
const gName = g => `${STORES[g.s].name} → ${g.to==='都可以'?'商七或羅馬廣場':g.to}`;
const members = g => [...new Set([...ordersOf(g.id).map(o=>o.uid), g.runner, g.opener].filter(Boolean))];
function maybePaid(g){ const os=ordersOf(g.id); if(!g.paid && g.photo && os.length && os.every(o=>o.picked)) payout(g, '全部取餐者都按了領取') }
function payout(g, why){
  g.paid = true; const os=ordersOf(g.id), meal=os.reduce((a,o)=>a+o.meal,0), fee=os.filter(o=>o.uid!==g.runner).length*L.rfeeOf(g), ru=U(g.runner);
  if(!ru.bot){ ru.p.runs=(ru.p.runs||0)+1; ru.p.xp=(ru.p.xp||0)+30; if(!ru.p.badges.includes('day')) ru.p.badges.push('day'); ev('ok','撥款', `${gName(g)} 撥款 $${meal+fee} 到你的帳戶，XP +30`, [g.runner]) }
  sys(g.id, `${why}，平台撥款給跑者 $${meal+fee}（餐費 $${meal}＋跑費 $${fee}）`);
  ev('ok','準時', `${rn(g.runner)} 把${gName(g)}送到了，${os.length} 位同學拿到餐`);
}

/* 示範時鐘往後轉時要發生的事 */
function advance(nt){
  const prev = db.t; if(nt<=prev || nt>=TIMES.length) return; db.t = nt;
  for(const g of db.groups){
    const wasCancel = L.cancelledAt(g, prev), nowCancel = L.cancelledAt(g, nt);
    if(!wasCancel && nowCancel){
      const os = ordersOf(g.id);
      sys(g.id, `結單前沒有跑者認領，這團自動取消，${os.length} 位全額退款`);
      ev('bad','取消', `${gName(g)} ${L.closeAt(g)} 結單前沒人認領，已自動取消，${os.length} 位同學全額退款`, null);
      os.forEach(o=>ev('bad','退款', `${gName(g)} 沒有跑者，已全額退款 $${o.meal+o.fee}`, [o.uid]));
    }
    /* 出發前沒按「我會出發」→ 讓給候補跑者，鴿子 +1 */
    if(prev<3 && nt>=3 && g.runner && !runBot(g) && !g.confirmed && !g.paid){
      const who = g.runner, u = U(who); u.dove++;
      g.releasedFrom = who; g.runner = Object.values(db.users).find(x=>x.name===BACKUP_RUNNER).id;
      ordersOf(g.id).filter(o=>o.uid===who).forEach(o=>o.fee=L.feeOf(g));
      sys(g.id, `${u.name} 沒有在出發前確認，改由候補跑者 ${BACKUP_RUNNER} 接手`);
      ev('bad','轉單', `${rn(who)} 沒在出發前確認，${gName(g)} 轉給候補跑者 ${rn(g.runner)}`);
      ev('bad','鴿子', `你沒有在出發前確認，${gName(g)} 已讓給候補跑者。鴿子 +1，${banned(u)}`, [who]);
    }
    if(prev<4 && nt>=4 && ready(g)) ordersOf(g.id).filter(o=>!o.picked).forEach(o=>ev('ok','送達', `${gName(g)} 送到了，去拿餐吧`, [o.uid]));
  }
}

/* ===== 每個人看到的資料（好友點了什麼只給好友看；訂單明細只給跑者、開團的人看） ===== */
function view(me){
  const fr = new Set(me.friends);
  const groups = db.groups.map(g=>{
    const os = ordersOf(g.id), isMine = g.runner===me.id || g.opener===me.id;
    return {id:g.id, plan:g.plan, s:g.s, to:g.to, at:g.at, shop:g.shop||null, buy:g.buy||null, max:g.max,
      opener:g.opener?nameOf(g.opener):null, runner:g.runner?nameOf(g.runner):null, rLv:g.rLv, rDove:g.runner?U(g.runner).dove:0, medals:g.medals,
      runBot:runBot(g), confirmed:g.confirmed, step:g.step, q:g.q, photo:g.photo, paid:g.paid, releasedFrom:g.releasedFrom?nameOf(g.releasedFrom):null,
      n:os.length, picked:os.filter(o=>o.picked).length,
      fr: os.filter(o=>fr.has(o.uid)).map(o=>[nameOf(o.uid), o.item]),
      orders: isMine ? os.map(o=>[nameOf(o.uid), o.item, o.meal, o.code, o.picked, o.note||'', (o.opts||[]).filter(x=>!['附配菜','無配菜'].includes(x))]) : null};
  });
  /* 我的所有訂單（可以同時跟不同團，同一團一人一份） */
  const mine = db.orders.filter(o=>o.uid===me.id).map(o=>({id:o.id, gid:o.gid, item:o.item, opts:o.opts, meal:o.meal, fee:o.fee, code:o.code, picked:o.picked, note:o.note,
    refunded: cancelled(Gr(o.gid)), ready: ready(Gr(o.gid)), self: Gr(o.gid).runner===me.id}));
  const chats = {};
  for(const g of db.groups) if(members(g).includes(me.id)) chats[g.id] = (db.chats[g.id]||[]).map(m=>[nameOf(m.uid), m.text, m.uid===me.id]);
  const users = {}; for(const u of Object.values(db.users)) users[u.name] = [u.real||u.name, u.dept, !!u.bot];
  const sameGroup = new Set(db.orders.filter(o=>db.orders.some(x=>x.uid===me.id && x.gid===o.gid)).map(o=>o.uid));
  const suggest = [];
  for(const u of Object.values(db.users)){
    if(u.id===me.id || fr.has(u.id) || u.name.startsWith('同學') || (u.bot && !['小芸','大雄'].includes(u.name))) continue;
    const why = u.name==='小芸' ? '同班同學' : u.name==='大雄' ? '上週一起跟過海南雞飯團' : sameGroup.has(u.id) ? '一起跟過團' : u.dept===me.dept ? '同系級' : null;
    if(why) suggest.push([u.name, why]);
  }
  return {ver:db.ver, t:db.t, groups, mine, chats, users, suggest: suggest.slice(0,6),
    me:{id:me.id, name:me.name, dept:me.dept, code:me.code, dove:me.dove, banned:banned(me), p:me.p},
    friends: me.friends.map(nameOf), reqIn: me.reqs.map(nameOf),
    reqOut: Object.values(db.users).filter(u=>u.reqs.includes(me.id)).map(u=>u.name),
    events: db.events.filter(e=>!e.to || e.to.includes(me.id)).slice(-30)};
}

/* ===== 動作 ===== */
const err = m => { const e=new Error(m); e.user=true; throw e };
function makeOrder(me, g, b){
  const s = STORES[g.s]; if(s.pending) err('這家的菜單還沒確認，先不開放下單');
  const it = s.items[b.i]; if(!it) err('找不到這個餐點');
  if(it.p2 && !['附配菜','無配菜'].includes(b.side)) err('請選配菜');
  const sauces = (b.sauces||[]).filter(x=>(s.sauces||[]).includes(x)), free = (b.free||[]).filter(x=>(s.free||[]).includes(x));
  if(s.sauces && sauces.length!==2) err('海南雞飯的醬料要剛好選兩種喔');
  const side = it.p2 ? b.side : null;
  return {item: it.n + (side?`（${side}）`:''), meal: side==='無配菜'?it.p2:it.p, opts:[side,...sauces,...free].filter(Boolean), note:String(b.note||'').replace(/[<>&"'`]/g,'').slice(0,20)};
}
function canOrder(me, g){
  if(banned(me)) err(banned(me));
  if(ordersOf(g.id).some(o=>o.uid===me.id)) err('你已經跟了這團（同一團一人一份）');
  if(!isOpen(g)) err('這團已經結單了');
  const cap = L.capOf(g); if(cap!==null && ordersOf(g.id).length>=cap) err(`這團 ${cap} 份已額滿`);
}
const ACT = {
  saveMe(me, b){ if(b.p && typeof b.p==='object'){ me.p = {...me.p, ...b.p}; return {quiet:true} } },
  join(me, b){ const g=Gr(b.gid); if(!g) err('找不到這團'); canOrder(me, g); const o=addOrder(db, g.id, me.id, makeOrder(me, g, b));
    sys(g.id, `${me.name} 跟了這團`); [g.runner, g.opener].filter(x=>x && x!==me.id).forEach(x=>ev('go','跟團', `${me.name} 跟了你的${gName(g)}（${o.item}）`, [x]));
    return {order:o.id} },
  openOrder(me, b){ const s=STORES[b.s]; if(!s || s.pending) err('這家還不能開團'); if(!/^\d{1,2}:\d{2}$/.test(b.at||'')) err('請填取貨時間');
    const self = !!b.self;
    if(!(self ? L.DROPS : ['商七','羅馬廣場','都可以']).includes(b.to)) err(self ? '自己去買的話，交貨點選商七或羅馬廣場' : '請選取貨地點');
    if(db.t>2) err('示範時間已過中午，不能再開團');
    if(self && db.groups.some(x=>x.runner===me.id && !x.paid && !cancelled(x))) err('你已經有一團在跑了，先跑完再開一團自己去買');
    const g={id:'u'+(db.seq++), plan:2, s:b.s, to:b.to, at:b.at, shop:L.minusM(b.at,20), buy:s.phone?'電話預訂':'現場排隊', max: self ? Math.min(5,Math.max(1,+b.max||5)) : L.PLAN2_MAX, opener:me.id, runner: self ? me.id : null,
      confirmed:false, step:0, q:4, photo:false, paid:false, releasedFrom:null, medals:[], rLv:0};
    if(!isOpen(g)) err(`${b.at} 的團要在 ${L.closeAt(g)} 結單，已經過了，取貨時間選晚一點`);
    canOrder(me, g); const o=makeOrder(me, g, b);
    db.groups.push(g); db.chats[g.id]=[];
    sys(g.id, self ? `${me.name} 開了這團，自己去買、順便帶大家（跑者）。跟團的人會加進這個聊天室。` : `${me.name} 開了這團。跟團的人和認領的跑者都會加進這個聊天室。`);
    addOrder(db, g.id, me.id, o);
    ev('go','開團', self ? `${rn(me.id)} 要去${s.name}，順便開團帶到${g.to}，最多 ${g.max} 份，${L.closeAt(g)} 結單` : `${rn(me.id)} 開了${gName(g)}，${g.at} 送到，${L.closeAt(g)} 結單，等順路跑者`);
    return {gid:g.id} },
  claim(me, b){ const g=Gr(b.gid); if(!g) err('找不到這團'); if(banned(me)) err(banned(me));
    if(g.runner) err(`${nameOf(g.runner)} 已經認領了`); if(!isOpen(g)) err('已經結單了');
    if(db.groups.some(x=>x.runner===me.id && !x.paid && !cancelled(x))) err('你已經有一團在跑了，先跑完再接');
    let pick = '';
    if(g.to==='都可以'){ if(!L.DROPS.includes(b.to)) err('請選交貨點'); g.to=b.to; pick=`交貨點定在${b.to}。` }
    g.runner = me.id; g.confirmed=false; g.step=0; g.q=4; g.photo=false;
    ordersOf(g.id).filter(o=>o.uid===me.id && o.fee).forEach(o=>{ ev('ok','退費', `你當了${gName(g)}的跑者，自己那份免外送費，退回 $${o.fee}`, [me.id]); o.fee=0 });
    sys(g.id, `${me.name} 認領了這團，成為跑者。${pick}`);
    members(g).filter(x=>x!==me.id).forEach(x=>ev('go','認領', `${me.name} 接下了${gName(g)}${pick?'，'+pick:''}`, [x]));
    ev('go','接單', `${rn(me.id)} 接下${gName(g)} ${ordersOf(g.id).length} 份，${g.at} 送到`);
    return {} },
  unclaim(me, b){ const g=Gr(b.gid); if(g?.runner!==me.id) err('你不是這團的跑者'); if(!isOpen(g)) err('已經結單，不能取消認領了');
    if(g.opener===me.id) err('這團是你自己開的，沒辦法取消認領');
    g.runner=null; ordersOf(g.id).filter(o=>o.uid===me.id).forEach(o=>o.fee=L.feeOf(g)); sys(g.id, `${me.name} 取消認領，這團又在等跑者了`); return {} },
  confirm(me, b){ const g=Gr(b.gid); if(g?.runner!==me.id) err('你不是這團的跑者'); if(db.t!==2) err('早上 11:00 才能確認出發');
    g.confirmed=true; me.p.ontime=true; sys(g.id, `跑者 ${me.name} 確認會出發，${L.minusM(g.shop||g.at,30)} 出發`); return {} },
  step(me, b){ const g=Gr(b.gid); if(g?.runner!==me.id) err('你不是這團的跑者'); if(db.t<3) err('結單後才能去店裡');
    if(g.step===0){ g.step=1; sys(g.id, `跑者到${STORES[g.s].name}排隊了`) }
    else if(g.step===1){ if(g.q>0) err(`前面還有 ${g.q} 人`); g.step=2; sys(g.id, '跑者取到餐了，正在送過去') }
    return {} },
  qStep(me, b){ const g=Gr(b.gid); if(g?.runner!==me.id) err('你不是這團的跑者'); if(g.step===1 && g.q>0) g.q--; return {quiet:true} },
  photo(me, b){ const g=Gr(b.gid); if(g?.runner!==me.id) err('你不是這團的跑者'); if(db.t<4) err('12:00 才送到'); if(g.step<2) err('還沒取到餐');
    g.photo=true; sys(g.id, `跑者送到${g.to}了，交接照片已上傳。到了就按「我已領取」`);
    ordersOf(g.id).filter(o=>o.uid===me.id).forEach(o=>o.picked=true);
    ordersOf(g.id).filter(o=>!o.picked).forEach(o=>ev('ok','送達', `${gName(g)} 送到了，去拿餐吧（取餐碼 ${o.code}）`, [o.uid]));
    ev('ok','送達', `${rn(me.id)} ${TIMES[db.t].h} 送達${g.to}，交接照片已上傳`);
    maybePaid(g); return {} },
  settle(me, b){ const g=Gr(b.gid); if(g?.runner!==me.id) err('你不是這團的跑者'); if(db.t<5 || !g.photo) err('12:30 後才由組員確認');
    if(!g.paid) payout(g, '組員用交接照片確認完成'); return {} },
  pickup(me, b){ const o=db.orders.find(x=>x.id===b.oid && x.uid===me.id); if(!o) err('找不到訂單'); const g=Gr(o.gid);
    if(!ready(g)) err('還沒送到喔'); o.picked=true; sys(g.id, `${me.name} 領到餐了`);
    if(g.runner && !runBot(g)) ev('ok','領取', `${me.name} 領到${STORES[g.s].name}了`, [g.runner]);
    maybePaid(g); return {} },
  chat(me, b){ const g=Gr(b.gid); if(!g || !members(g).includes(me.id)) err('你不在這團'); const text=String(b.text||'').trim().slice(0,60); if(!text) err('沒有內容');
    (db.chats[g.id]=db.chats[g.id]||[]).push({uid:me.id, text, ts:Date.now()});
    members(g).filter(x=>x!==me.id).forEach(x=>ev('chat','訊息', `${me.name}：${text}`, [x]));
    return {} },
  findCode(me, b){ const c=String(b.code||'').trim().toUpperCase(); const u=Object.values(db.users).find(x=>x.code===c && !x.name.startsWith('同學'));
    return {quiet:true, name: u ? u.name : null, dept: u?.dept, friend: u ? me.friends.includes(u.id) : false, self: u?.id===me.id} },
  fAdd(me, b){ const u=Object.values(db.users).find(x=>x.name===b.name); if(!u || u.id===me.id) err('找不到這個人');
    if(me.friends.includes(u.id)) return {};
    if(u.bot || me.reqs.includes(u.id)){                   // 示範角色自動接受；對方也邀請過我 → 直接成為好友
      me.reqs=me.reqs.filter(x=>x!==u.id); me.friends.push(u.id); if(!u.friends.includes(me.id)) u.friends.push(me.id);
      ev('ok','好友', `${u.name} 和你成為好友了`, [me.id]); return {now:true} }
    if(!u.reqs.includes(me.id)) u.reqs.push(me.id); ev('go','好友', `${me.name}（${me.dept}）想加你好友，到「我的 → 好友」接受`, [u.id]); return {} },
  fAccept(me, b){ const u=Object.values(db.users).find(x=>x.name===b.name); if(!u || !me.reqs.includes(u.id)) err('沒有這個邀請');
    me.reqs=me.reqs.filter(x=>x!==u.id); if(!me.friends.includes(u.id)) me.friends.push(u.id); if(!u.friends.includes(me.id)) u.friends.push(me.id);
    ev('ok','好友', `${me.name} 接受了你的好友邀請`, [u.id]); return {} },
  fDecline(me, b){ const u=Object.values(db.users).find(x=>x.name===b.name); if(u) me.reqs=me.reqs.filter(x=>x!==u.id); return {} },
  setT(me, b){ const nt=+b.t; if(!(nt>db.t)) err('示範時間只能往後轉'); advance(nt); ev('id','時間', `${me.name} 把示範時間轉到 ${TIMES[db.t].d} ${TIMES[db.t].h}`); return {} },
  reset(me){ db = seed(db.users, db.seq+1, db.ver+1); ev('id','重設', `${me.name} 重設了示範資料`); return {reset:true} },
};

/* ===== HTTP ===== */
const TYPES = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.css':'text/css'};
function body(req){ return new Promise((ok,no)=>{ let s=''; req.on('data',c=>{ s+=c; if(s.length>1e5) req.destroy() }); req.on('end',()=>{ try{ ok(s?JSON.parse(s):{}) }catch(e){ no(e) } }) }) }
const json = (res, code, o) => res.writeHead(code, {'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store'}).end(JSON.stringify(o));
const auth = (req, url) => { const t=(req.headers.authorization||'').replace('Bearer ','') || url.searchParams.get('token'); return t && Object.values(db.users).find(u=>u.token===t) };

http.createServer(async (req, res)=>{
  const url = new URL(req.url, 'http://x');
  try{
    if(url.pathname==='/api/login' && req.method==='POST'){
      const b = await body(req), name=String(b.name||'').trim().slice(0,10), dept=String(b.dept||'').trim().slice(0,10);
      if(name.length<1 || dept.length<2) return json(res, 400, {error:'請填名字和系級'});
      if(/[<>&"'`]/.test(name+dept)) return json(res, 400, {error:'名字和系級不能有符號'});
      let u = Object.values(db.users).find(x=>x.name===name);
      if(u?.bot) return json(res, 400, {error:`「${name}」是示範角色的名字，換一個吧`});
      if(u && u.dept!==dept) return json(res, 400, {error:'這個名字已經有人用了，換一個（例如加上姓）'});
      if(!u){ const id='u'+(db.seq++); u = db.users[id] = {id, name, dept, real:'', code:newCode(db), token:rid(), bot:false, dove:0, friends:[], reqs:[], p:freshP()};
        DEMO_FRIENDS.forEach(n=>u.friends.push(Object.values(db.users).find(x=>x.name===n).id)); changed() }
      return json(res, 200, {token:u.token});
    }
    if(url.pathname.startsWith('/api/')){
      const me = auth(req, url); if(!me) return json(res, 401, {error:'請重新登入'});
      if(url.pathname==='/api/state') return json(res, 200, view(me));
      if(url.pathname==='/api/events'){
        res.writeHead(200, {'Content-Type':'text/event-stream', 'Cache-Control':'no-store', 'Connection':'keep-alive'}); res.write(`data: ${db.ver}\n\n`);
        clients.add(res); req.on('close', ()=>clients.delete(res)); return;
      }
      if(url.pathname==='/api/act' && req.method==='POST'){
        const b = await body(req), f = ACT[b.type]; if(!f) return json(res, 400, {error:'不認得的動作'});
        let out; try{ out = f(me, b) || {} }catch(e){ if(e.user) return json(res, 400, {error:e.message}); throw e }
        const quiet = out.quiet; delete out.quiet;
        if(quiet){ clearTimeout(saveT); saveT=setTimeout(()=>{ fs.mkdirSync(DATA,{recursive:true}); fs.writeFileSync(DBF+'.tmp', JSON.stringify(db)); fs.renameSync(DBF+'.tmp', DBF) },150); if(b.type==='qStep') changed() }
        else changed();
        return json(res, 200, out);
      }
      return json(res, 404, {error:'not found'});
    }
    /* 靜態檔案 */
    let p = decodeURIComponent(url.pathname); if(p==='/') p='/index.html';
    const f = p==='/shared.js' ? path.join(DIR,'shared.js') : path.join(PUB, p);
    if(!f.startsWith(DIR)) return res.writeHead(403).end();
    fs.readFile(f, (e, buf)=>{ if(e) return res.writeHead(404).end('not found');
      res.writeHead(200, {'Content-Type': TYPES[path.extname(f)]||'application/octet-stream', 'Cache-Control':'no-cache'}).end(buf) });
  }catch(e){ console.error(e); json(res, 500, {error:'伺服器出錯了'}) }
}).listen(PORT, ()=>{
  const ips = Object.values(os.networkInterfaces()).flat().filter(x=>x && x.family==='IPv4' && !x.internal).map(x=>x.address);
  console.log(`午餐幫帶系統已啟動\n  這台電腦：http://localhost:${PORT}\n${ips.map(ip=>`  同 Wi-Fi 的手機：http://${ip}:${PORT}`).join('\n')}`);
});
