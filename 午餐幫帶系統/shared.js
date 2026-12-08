/* 伺服器和手機網頁共用的規則：菜單、費用、示範時間、結單判斷。
   改規則只改這一個檔案，兩邊就會一致。 */
(function(root){
/* ===== 真實菜單（組員 2026-12-08 提供） ===== */
const FREE = ['加油蔥','加辣椒'];
const STORES = {
  heiki:{name:'喜記', m:'m-heiki', mname:'叉燒仔', phone:false, items:[
    ['脆皮燒肉飯',120],['叉燒飯',120],['叉燒油雞飯',130],['油雞腿飯',130],['烤雞腿飯',130],['招牌飯',130],['燒肉叉燒飯',130],['燒肉油雞飯',130]].map(([n,p])=>({n,p})),
    free:FREE, lines:['叉燒仔今天也油亮亮✨','外面排到都有班味了，交給跑者吧','我再 ven 一次：預訂今晚 23:30 結單喔','叉燒油雞飯，雙倍快樂']},
  chicken:{name:'雞肉本家', m:'m-chicken', mname:'本雞', phone:true, items:[
    ['獅子頭雞肉飯',165,145],['雙倍雞肉飯',200,180],['好吃雞肉飯',125,105],['獅子頭飯',125,105],['咖哩雞肉飯',145,125],['咖哩獅子頭飯',145,125]].map(([n,p,p2])=>({n,p,p2})),
    free:FREE, lines:['咕咕！本雞今天超有活人感','雙倍雞肉，雙倍精神','不要配菜可以省 20 元喔','咕～精神離職沒關係，午餐不能離職']},
  hainan:{name:'海南雞飯', m:'m-hainan', mname:'海南雞', phone:true, items:[{n:'海南雞飯（小）',p:80},{n:'海南雞飯（大）',p:110}],
    sauces:['生菜沙拉醬','辣椒醬','蔥油醬'], lines:['醬料三選二，選擇障礙也沒關係','戴墨鏡是因為今天太耀眼','小份 80、大份 110，童叟無欺','留友看：分享這團給朋友']},
  oden:{name:'政大關東煮', m:'m-oden', mname:'串串三兄弟', phone:false, pending:true, items:[],
    lines:['我們三兄弟還在等組員來抄菜單','湯水多，跑者要走穩喔','菜單確認前先不開放下單']},
};
const FEE = 10, PLAT = 3, RFEE = 7, PLAN2_MAX = 5;   // 臨時開團：外送費每份 $10＝平台手續費 $3＋跑者 $7，已含在標價裡
const FEE1 = 5, RFEE1 = 5, PLAT1 = 0;                // 前一天預訂：每份只加 $5，全給跑者、平台不抽（12/8 確認）
const CLOSE_MIN = 30;                                 // 臨時開團：送達前 30 分鐘結單；前一天預訂：前一晚 23:30 結單、固定 12:00 商七
const DROPS = ['商七','羅馬廣場'];

/* ===== 示範時間：所有人共用同一個時鐘，伺服器記住現在在哪一格 ===== */
const TIMES = [
  {k:'eve',   d:'12/9（三）', h:'21:40', note:'晚上逛團、下單'},
  {k:'close', d:'12/9（三）', h:'23:31', note:'前一天預訂結單了'},
  {k:'conf',  d:'12/10（四）',h:'11:00', note:'跑者出發前確認'},
  {k:'queue', d:'12/10（四）',h:'11:50', note:'跑者排隊中'},
  {k:'arr',   d:'12/10（四）',h:'12:00', note:'送到交貨點'},
  {k:'after', d:'12/10（四）',h:'12:31', note:'交接結束'},
];

const toMin = s => { const [h,m]=s.split(':').map(Number); return h*60+m };
function minusM(hm,d){ const v=toMin(hm)-d; return `${Math.floor(v/60)}:${String(v%60).padStart(2,'0')}` }
const feeOf = g => g.plan===1 ? FEE1 : FEE, rfeeOf = g => g.plan===1 ? RFEE1 : RFEE, platOf = g => g.plan===1 ? PLAT1 : PLAT;
function storeClose(g){ return g.plan===1 ? '23:30' : null }
function closeAt(g){ return storeClose(g) || minusM(g.at,CLOSE_MIN) }
/* 還能不能下單：預訂到前一晚 23:30（第 0 格）；臨時團到送達前 30 分鐘 */
function isOpenAt(g,t){ if(g.plan===1) return t<1; return t<2 || toMin(TIMES[t].h) < toMin(closeAt(g)) }
/* 結單時沒有跑者 → 自動取消、全額退款 */
function cancelledAt(g,t){ return !isOpenAt(g,t) && !g.runner }
const capOf = g => g.plan===2 ? (g.max||PLAN2_MAX) : null;

const api = {FREE, STORES, FEE, PLAT, RFEE, PLAN2_MAX, FEE1, RFEE1, PLAT1, CLOSE_MIN, DROPS, TIMES,
  toMin, minusM, feeOf, rfeeOf, platOf, storeClose, closeAt, isOpenAt, cancelledAt, capOf};
if(typeof module!=='undefined' && module.exports) module.exports = api; else root.LR = api;
})(typeof window!=='undefined' ? window : globalThis);
