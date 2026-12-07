// 資料層：demo 版存在瀏覽器 localStorage。
// 之後要接後端（Supabase / Firebase），只要把這個檔案的 load / save / actions 換成 API 呼叫即可，畫面不用改。
import { useSyncExternalStore } from 'react'

export const FEE = 5
export const PLACE = '商七（商學院一樓 7-ELEVEN）'
export const PLACE_SHORT = '商七'
export const MAX_PER_RUN = 5

export const STORES = {
  chicken: {
    id: 'chicken', name: '雞肉本家', day: '週二', letter: 'A', emoji: '🍗', color: '#FF8A3D', tint: '#FFF0E3',
    method: '電話訂餐', tag: '招牌雞腿飯',
    menu: [
      { id: 'c1', name: '招牌雞腿飯', price: 110, hot: true },
      { id: 'c2', name: '香煎雞胸飯', price: 95 },
      { id: 'c3', name: '雞肉飯（小）', price: 45 },
      { id: 'c4', name: '滷蛋', price: 15 },
    ],
  },
  hainan: {
    id: 'hainan', name: '海南雞飯', day: '週三', letter: 'B', emoji: '🍚', color: '#F2B705', tint: '#FFF7D6',
    method: '電話訂餐', tag: '海南雞腿飯',
    menu: [
      { id: 'h1', name: '海南雞腿飯', price: 120, hot: true },
      { id: 'h2', name: '油雞飯', price: 110 },
      { id: 'h3', name: '無骨海南雞飯', price: 110 },
      { id: 'h4', name: '例湯', price: 20 },
    ],
  },
  heiji: {
    id: 'heiji', name: '喜記', day: '週四', letter: 'C', emoji: '🥢', color: '#E8432E', tint: '#FFE8E3',
    method: '幫帶者現場排隊', tag: '招牌燒臘飯',
    menu: [
      { id: 'x1', name: '招牌燒臘飯', price: 110, hot: true },
      { id: 'x2', name: '叉燒飯', price: 100 },
      { id: 'x3', name: '雙拼飯', price: 125 },
      { id: 'x4', name: '燒鴨飯', price: 115 },
    ],
  },
}
export const itemOf = (storeId, itemId) => STORES[storeId].menu.find((m) => m.id === itemId)

export const REWARDS = [
  { id: 'r1', name: '喜記・滷蛋一顆', cost: 20, emoji: '🥚' },
  { id: 'r2', name: '海南雞飯・例湯一碗', cost: 30, emoji: '🍲' },
  { id: 'r3', name: '下一單服務費全免', cost: 15, emoji: '🎟️' },
  { id: 'r4', name: '雞肉本家・折抵 NT$10', cost: 50, emoji: '💰' },
]

// 展示用時間點：一鍵把故事推到某個時刻
export const CLOCKS = [
  { key: 'eve', label: '週二 22:10', hint: '前一晚，可以預約明天的海南雞飯' },
  { key: 'cutoff', label: '週二 23:35', hint: '已截單，清單推給幫帶者' },
  { key: 'buying', label: '週三 11:25', hint: '幫帶者出發採買' },
  { key: 'arrived', label: '週三 12:02', hint: '已送達商七，等大家來領' },
  { key: 'late', label: '週三 12:25', hint: '還有人沒領，系統提醒' },
]

const KEY = 'lunchrun-demo-v1'

function seed() {
  const users = {
    u1: { id: 'u1', name: '小林', dept: '資管三', rating: 4.9, done: 0, points: 12, firstOrder: true, phone: '0912-***-581' },
    u2: { id: 'u2', name: '阿凱', dept: '企管二', rating: 4.9, done: 38, points: 86, firstOrder: false },
    u3: { id: 'u3', name: '小陳', dept: '資管二', rating: 4.8, done: 9, points: 20 },
    u4: { id: 'u4', name: '雅婷', dept: '會計三', rating: 5.0, done: 14, points: 31 },
    u5: { id: 'u5', name: '柏宇', dept: '財管一', rating: 4.7, done: 3, points: 8 },
    u6: { id: 'u6', name: '品妤', dept: '統計二', rating: 4.9, done: 21, points: 44 },
    u7: { id: 'u7', name: '怡安', dept: '國貿四', rating: 4.6, done: 5, points: 10 },
  }
  const batches = [
    { id: 'b-wed', plan: 1, storeId: 'hainan', dayLabel: '週三', dateLabel: '明天（週三）', cutoff: '今晚 23:30', pickup: '12:00', eta: '12:00', runnerId: null, status: 'open', photo: false, issue: null },
    { id: 'b-thu', plan: 1, storeId: 'heiji', dayLabel: '週四', dateLabel: '週四', cutoff: '週三 23:30', pickup: '12:00', eta: '12:00', runnerId: null, status: 'open', photo: false, issue: null },
    { id: 'r-1', plan: 2, storeId: 'chicken', creatorId: 'u6', runnerId: 'u6', dateLabel: '今天', cutoff: '11:40', pickup: '12:15', eta: '12:15', max: MAX_PER_RUN, note: '下課順路去，電話先訂', status: 'open', photo: false, issue: null },
    { id: 'r-2', plan: 2, storeId: 'heiji', creatorId: 'u7', runnerId: null, dateLabel: '今天', cutoff: '11:50', pickup: '12:30', eta: '12:30', max: MAX_PER_RUN, note: '想吃燒臘，誰順路幫帶？', status: 'open', photo: false, issue: null },
  ]
  const orders = [
    { id: 'o1', batchId: 'b-wed', userId: 'u3', items: [{ itemId: 'h1', qty: 1, note: '' }], code: 'B07', status: 'paid' },
    { id: 'o2', batchId: 'b-wed', userId: 'u4', items: [{ itemId: 'h1', qty: 1, note: '不要香菜' }], code: 'B15', status: 'paid' },
    { id: 'o3', batchId: 'b-wed', userId: 'u5', items: [{ itemId: 'h2', qty: 1, note: '' }, { itemId: 'h4', qty: 1, note: '' }], code: 'B21', status: 'paid' },
    { id: 'o4', batchId: 'b-wed', userId: 'u7', items: [{ itemId: 'h3', qty: 1, note: '醬多' }], code: 'B26', status: 'paid' },
    { id: 'o5', batchId: 'r-1', userId: 'u4', items: [{ itemId: 'c1', qty: 1, note: '' }], code: 'A03', status: 'paid' },
    { id: 'o6', batchId: 'b-thu', userId: 'u3', items: [{ itemId: 'x1', qty: 1, note: '' }], code: 'C04', status: 'paid' },
  ]
  const wishes = [
    { id: 'w1', userId: 'u5', store: '政大關東煮', text: '想吃關東煮，12:30 前送到商七', time: '10:42', plus: ['u3', 'u7'] },
    { id: 'w2', userId: 'u3', store: 'One 碗', text: '有人去 One 碗嗎？想加一碗牛肉麵', time: '10:58', plus: ['u4'] },
  ]
  return {
    me: 'u1', role: 'joiner', onboarded: false, clock: 'eve',
    users, batches, orders, wishes,
    notifs: [
      { id: 'n0', to: 'u1', text: '歡迎加入午餐幫帶！首單免服務費 🎉', time: '22:00', read: false, kind: 'info' },
      { id: 'n0b', to: 'u2', text: '週三海南雞飯團今晚 23:30 截單，可以先報名當負責人', time: '21:30', read: false, kind: 'info' },
    ],
    redeemed: [],
    nextId: 100,
  }
}

let state
try { state = JSON.parse(localStorage.getItem(KEY)) || seed() } catch { state = seed() }
const listeners = new Set()
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {} }
const set = (fn) => { state = { ...state, ...fn(state) }; save(); listeners.forEach((l) => l()) }
export const getState = () => state
export function useStore(sel = (s) => s) {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => sel(state))
}

// ---------- 查詢 ----------
export const clockLabel = (s) => CLOCKS.find((c) => c.key === s.clock)?.label
export const ordersOf = (s, batchId) => s.orders.filter((o) => o.batchId === batchId && o.status !== 'unpaid' && o.status !== 'refunded')
export const portions = (o) => o.items.reduce((n, i) => n + i.qty, 0)
export const batchPortions = (s, batchId) => ordersOf(s, batchId).reduce((n, o) => n + portions(o), 0)
export function orderMoney(o, storeId, feeFree) {
  const sub = o.items.reduce((n, i) => n + itemOf(storeId, i.itemId).price * i.qty, 0)
  const fee = feeFree ? 0 : portions(o) * FEE
  return { sub, fee, total: sub + fee }
}
export const batchOf = (s, id) => s.batches.find((b) => b.id === id)
export const myOrders = (s) => s.orders.filter((o) => o.userId === s.me)
export function aggregate(s, batchId) {
  const b = batchOf(s, batchId)
  const map = {}
  ordersOf(s, batchId).forEach((o) => o.items.forEach((i) => {
    map[i.itemId] = map[i.itemId] || { item: itemOf(b.storeId, i.itemId), qty: 0, notes: [] }
    map[i.itemId].qty += i.qty
    if (i.note) map[i.itemId].notes.push({ who: s.users[o.userId].name, note: i.note })
  }))
  return Object.values(map)
}
export const STEPS = ['已付款', '已截單', '採買中', '已送達', '已領取']
export function orderStep(s, o) {
  const b = batchOf(s, o.batchId)
  if (o.status === 'picked') return 4
  if (b.status === 'arrived' || b.status === 'done') return 3
  if (b.status === 'buying') return 2
  if (b.status === 'closed') return 1
  return 0
}

// ---------- 動作 ----------
const nid = (p) => { const id = p + state.nextId; state = { ...state, nextId: state.nextId + 1 }; return id }
const notify = (to, text, kind = 'info') => ({ id: nid('n'), to, text, time: clockLabel(state).split(' ')[1], read: false, kind })
const upd = (arr, id, patch) => arr.map((x) => (x.id === id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x))

export const actions = {
  reset() { state = seed(); save(); listeners.forEach((l) => l()) },
  setRole(role) { set(() => ({ role, me: role === 'joiner' ? 'u1' : 'u2' })) },
  finishOnboarding() { set(() => ({ onboarded: true })) },
  readAll() { set((s) => ({ notifs: s.notifs.map((n) => (n.to === s.me ? { ...n, read: true } : n)) })) },

  // 建立訂單（尚未付款）
  createOrder(batchId, items) {
    const s = state
    const b = batchOf(s, batchId)
    const used = s.orders.filter((o) => o.batchId === batchId).map((o) => +o.code.slice(1))
    let n = 10 + Math.floor(Math.random() * 80); while (used.includes(n)) n++
    const id = nid('o')
    const order = { id, batchId, userId: s.me, items, code: STORES[b.storeId].letter + String(n).padStart(2, '0'), status: 'unpaid', feeFree: !!s.users[s.me].firstOrder }
    set((s) => ({ orders: [...s.orders, order] }))
    return id
  },
  payOrder(orderId, ok = true) {
    if (!ok) return
    const o = state.orders.find((x) => x.id === orderId)
    const b = batchOf(state, o.batchId)
    const plan1 = b.plan === 1
    set((s) => ({
      orders: upd(s.orders, orderId, { status: 'paid' }),
      users: { ...s.users, [s.me]: { ...s.users[s.me], firstOrder: false, points: s.users[s.me].points + (plan1 ? 2 : 0) } },
      notifs: [notify(s.me, `付款成功！你的取餐碼是 ${o.code}，${b.dateLabel} ${b.pickup} 到${PLACE_SHORT}領取`, 'ok'), ...s.notifs],
    }))
  },
  cancelOrder(orderId, reason = '已退款') {
    const o = state.orders.find((x) => x.id === orderId)
    set((s) => ({ orders: upd(s.orders, orderId, { status: 'refunded', refundReason: reason }), notifs: [notify(o.userId, `訂單 ${o.code} 已取消，款項全額退回 LINE Pay`, 'warn'), ...s.notifs] }))
  },

  // 臨時開團（方案二）
  createRun({ storeId, cutoff, eta, max, note, selfRun }) {
    const id = nid('r')
    set((s) => ({ batches: [{ id, plan: 2, storeId, creatorId: s.me, runnerId: selfRun ? s.me : null, dateLabel: '今天', cutoff, pickup: eta, eta, max, note, status: 'open', photo: false, issue: null }, ...s.batches] }))
    return id
  },
  addWish(store, text) {
    set((s) => ({ wishes: [{ id: nid('w'), userId: s.me, store, text, time: clockLabel(s).split(' ')[1], plus: [] }, ...s.wishes] }))
  },
  plusWish(id) { set((s) => ({ wishes: upd(s.wishes, id, (w) => ({ plus: w.plus.includes(s.me) ? w.plus.filter((u) => u !== s.me) : [...w.plus, s.me] })) })) },
  wishToRun(wishId) {
    const w = state.wishes.find((x) => x.id === wishId)
    set((s) => ({ wishes: s.wishes.filter((x) => x.id !== wishId), notifs: [notify(w.userId, `${s.users[s.me].name} 回應了你的許願「${w.store}」，可以去跟團了！`, 'ok'), ...s.notifs] }))
  },

  // 幫帶者
  claim(batchId) {
    set((s) => {
      const b = batchOf(s, batchId)
      const toNotify = ordersOf(s, batchId).map((o) => notify(o.userId, `${s.users[s.me].name} 接下了${STORES[b.storeId].name}團，${b.eta} 送到${PLACE_SHORT}`, 'ok'))
      return { batches: upd(s.batches, batchId, { runnerId: s.me }), notifs: [...toNotify, ...s.notifs] }
    })
  },
  setBatch(batchId, patch) { set((s) => ({ batches: upd(s.batches, batchId, patch) })) },
  startBuying(batchId) {
    set((s) => ({ batches: upd(s.batches, batchId, { status: 'buying' }), notifs: [...ordersOf(s, batchId).map((o) => notify(o.userId, '幫帶者已到店，正在幫你點餐 🏃', 'info')), ...s.notifs] }))
  },
  reportIssue(batchId, itemId, replaceId) {
    const b = batchOf(state, batchId)
    const affected = ordersOf(state, batchId).filter((o) => o.items.some((i) => i.itemId === itemId))
    set((s) => ({
      batches: upd(s.batches, batchId, { issue: { itemId, replaceId } }),
      orders: s.orders.map((o) => (affected.find((a) => a.id === o.id) ? { ...o, swap: { from: itemId, to: replaceId, state: 'ask' } } : o)),
      notifs: [...affected.map((o) => notify(o.userId, `${itemOf(b.storeId, itemId).name}賣完了，要換成${itemOf(b.storeId, replaceId).name}嗎？請在 5 分鐘內回覆`, 'warn')), ...s.notifs],
    }))
  },
  answerSwap(orderId, accept) {
    const o = state.orders.find((x) => x.id === orderId)
    if (accept) {
      set((s) => ({ orders: upd(s.orders, orderId, { swap: { ...o.swap, state: 'yes' }, items: o.items.map((i) => (i.itemId === o.swap.from ? { ...i, itemId: o.swap.to } : i)) }) }))
    } else {
      set((s) => ({ orders: upd(s.orders, orderId, { swap: { ...o.swap, state: 'no' } }) }))
      actions.cancelOrder(orderId, '缺餐未接受替換')
    }
  },
  updateEta(batchId, eta) {
    set((s) => ({ batches: upd(s.batches, batchId, { eta }), notifs: [...ordersOf(s, batchId).map((o) => notify(o.userId, `送達時間更新為 ${eta}`, 'warn')), ...s.notifs] }))
  },
  arrive(batchId) {
    set((s) => ({ clock: s.clock === 'eve' || s.clock === 'cutoff' || s.clock === 'buying' ? 'arrived' : s.clock, batches: upd(s.batches, batchId, { status: 'arrived', photo: true }), notifs: [...ordersOf(s, batchId).filter((o) => o.status === 'paid').map((o) => notify(o.userId, `餐點已送達${PLACE_SHORT}！出示取餐碼 ${o.code} 領取`, 'ok')), ...s.notifs] }))
  },
  verify(batchId, code) {
    const o = ordersOf(state, batchId).find((x) => x.code.toUpperCase() === code.toUpperCase().trim())
    if (!o) return { ok: false, reason: '查無此取餐碼，請確認是不是這一團的訂單' }
    if (o.status === 'picked') return { ok: false, reason: `${o.code} 已經領過了（${state.users[o.userId].name}）` }
    set((s) => ({
      orders: upd(s.orders, o.id, { status: 'picked' }),
      users: { ...s.users, [o.userId]: { ...s.users[o.userId], points: s.users[o.userId].points + 1 } },
      notifs: [notify(o.userId, `已領取 ${o.code}，祝用餐愉快！+1 點準時領餐`, 'ok'), ...s.notifs],
    }))
    return { ok: true, order: o }
  },
  settle(batchId) {
    const n = batchPortions(state, batchId)
    set((s) => ({ batches: upd(s.batches, batchId, { status: 'done' }), users: { ...s.users, [s.me]: { ...s.users[s.me], points: s.users[s.me].points + n * 3, done: s.users[s.me].done + 1 } } }))
  },
  redeem(rewardId) {
    const r = REWARDS.find((x) => x.id === rewardId)
    if (state.users[state.me].points < r.cost) return false
    set((s) => ({ users: { ...s.users, [s.me]: { ...s.users[s.me], points: s.users[s.me].points - r.cost } }, redeemed: [{ id: nid('rd'), rewardId, userId: s.me, code: 'LR-' + Math.random().toString(36).slice(2, 6).toUpperCase() }, ...s.redeemed] }))
    return true
  },

  // 展示控制台：快轉時間
  jump(key) {
    set((s) => {
      let batches = s.batches
      const w = (patch) => (batches = upd(batches, 'b-wed', patch))
      if (key === 'eve') w({ status: 'open', runnerId: null, photo: false, issue: null })
      if (key === 'cutoff') w((b) => ({ status: 'closed', runnerId: b.runnerId || 'u2' }))
      if (key === 'buying') w((b) => ({ status: 'buying', runnerId: b.runnerId || 'u2' }))
      if (key === 'arrived' || key === 'late') w((b) => ({ status: 'arrived', runnerId: b.runnerId || 'u2', photo: true }))
      let notifs = s.notifs
      const wed = s.orders.filter((o) => o.batchId === 'b-wed' && o.status === 'paid')
      if (key === 'cutoff') notifs = [{ id: 'nc' + Date.now(), to: 'u2', text: '海南雞飯團已截單：共 ' + wed.length + ' 筆，清單已推送', time: '23:35', read: false, kind: 'info' }, ...notifs]
      if (key === 'arrived') notifs = [...wed.map((o, i) => ({ id: 'na' + Date.now() + i, to: o.userId, text: `餐點已送達${PLACE_SHORT}！出示取餐碼 ${o.code} 領取`, time: '12:02', read: false, kind: 'ok' })), ...notifs]
      if (key === 'late') notifs = [...wed.map((o, i) => ({ id: 'nl' + Date.now() + i, to: o.userId, text: `你的餐點已在${PLACE_SHORT}放 20 分鐘了，記得來領 ⏰`, time: '12:22', read: false, kind: 'warn' })), ...notifs]
      return { clock: key, batches, notifs }
    })
  },
  simulateJoin(batchId) {
    const b = batchOf(state, batchId)
    const store = STORES[b.storeId]
    const taken = state.orders.filter((o) => o.batchId === batchId).map((o) => o.userId)
    const who = ['u3', 'u4', 'u5', 'u6', 'u7'].find((u) => !taken.includes(u) && u !== b.runnerId) || 'u5'
    const item = store.menu[Math.floor(Math.random() * 3)]
    const n = 30 + Math.floor(Math.random() * 60)
    set((s) => ({ orders: [...s.orders, { id: nid('o'), batchId, userId: who, items: [{ itemId: item.id, qty: 1, note: '' }], code: store.letter + n, status: 'paid' }] }))
  },
}
