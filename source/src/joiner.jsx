import React, { useEffect, useState } from 'react'
import {
  useStore, actions, STORES, FEE, PLACE, PLACE_SHORT, REWARDS, itemOf, batchOf, ordersOf, batchPortions,
  orderMoney, orderStep, portions, myOrders, getState,
} from './store.js'
import { useNav, Top, Thumb, Steps, Avatar, Confetti, toast } from './App.jsx'

/* ---------------- 05 第一次使用引導 ---------------- */
const SLIDES = [
  { e: '🌙', bg: '#FFE3DA', t: '前一晚點，隔天不用排', d: '每天一家合作店，前一晚 23:30 前選好餐、付好錢。店家在 11 點空檔就開始做。' },
  { e: '🏃', bg: '#FFF3C9', t: '順路的同學幫你帶', d: '幫帶者一次幫大家點好、領好。每份只多 NT$5，而且 100% 給幫帶者。' },
  { e: '🎫', bg: '#DDF6EA', t: '到商七報取餐碼就好', d: '12:00 到商學院一樓 7-ELEVEN，出示你的取餐碼，拿了就走。不用下山、不用排隊。' },
]
export function Onboarding() {
  const [i, setI] = useState(0)
  const sl = SLIDES[i]
  return (
    <div className="onb">
      <div className="row between"><b style={{ fontSize: 18 }}>午餐<span style={{ color: 'var(--tomato)' }}>幫帶</span></b><button className="link" onClick={actions.finishOnboarding}>略過</button></div>
      <div className="art"><div className="blob pop" key={i} style={{ background: sl.bg }}>{sl.e}</div></div>
      <h2>{sl.t}</h2>
      <p>{sl.d}</p>
      <div className="dots">{SLIDES.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
      {i < 2
        ? <button className="btn btn-primary" onClick={() => setI(i + 1)}>下一步</button>
        : <><div className="tip tip-sun" style={{ marginBottom: 14 }}><span>🎁</span><span>新朋友首單免服務費。已用政大信箱 <b>@nccu.edu.tw</b> 驗證身分。</span></div>
          <button className="btn btn-primary" onClick={actions.finishOnboarding}>開始點午餐</button></>}
    </div>
  )
}

/* ---------------- 共用：倒數 ---------------- */
function Countdown({ minutes }) {
  const [sec, setSec] = useState(minutes * 60)
  useEffect(() => { const t = setInterval(() => setSec((x) => Math.max(0, x - 1)), 1000); return () => clearInterval(t) }, [])
  const h = String(Math.floor(sec / 3600)).padStart(2, '0'), m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0'), s = String(sec % 60).padStart(2, '0')
  return <span className="cd"><b>{h}</b>:<b>{m}</b>:<b>{s}</b></span>
}

/* ---------------- 01 首頁 ---------------- */
export function Home() {
  const nav = useNav()
  const s = useStore()
  const me = s.users[s.me]
  const wed = batchOf(s, 'b-wed')
  const store = STORES[wed.storeId]
  const unread = s.notifs.filter((n) => n.to === s.me && !n.read).length
  const active = myOrders(s).filter((o) => o.status === 'paid' || (o.status === 'picked' && false))
  const askSwap = myOrders(s).find((o) => o.swap?.state === 'ask')
  const runs = s.batches.filter((b) => b.plan === 2 && b.status === 'open').slice(0, 2)
  const joinedWed = myOrders(s).find((o) => o.batchId === 'b-wed' && o.status !== 'refunded' && o.status !== 'unpaid')

  return (
    <div className="pb" style={{ paddingBottom: 100 }}>
      <div className="hello row between" style={{ paddingTop: 8 }}>
        <div>
          <div className="muted small bold">📍 政大・{PLACE_SHORT}取餐</div>
          <h1>嗨 {me.name}，明天吃什麼？</h1>
        </div>
        <button className="iconbtn" onClick={() => nav.go('notifs')}>🔔{unread > 0 && <span className="dot" />}</button>
      </div>

      {askSwap && (
        <div className="pad mt12"><button className="tip tip-tomato" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav.go('swap', { id: askSwap.id })}>
          <span>⚠️</span><span><b>你的餐點缺貨了</b>，幫帶者在等你回覆要不要換。點這裡處理 ›</span></button></div>
      )}

      {active.map((o) => {
        const b = batchOf(s, o.batchId); const st = STORES[b.storeId]
        const arrived = b.status === 'arrived'
        return (
          <div className="pad mt12" key={o.id}>
            <button className="card row" style={{ width: '100%', textAlign: 'left', borderColor: arrived ? 'var(--mint)' : 'var(--line)', background: arrived ? 'var(--mint-l)' : '#fff' }} onClick={() => nav.go('ticket', { id: o.id })}>
              <div className="thumb" style={{ background: arrived ? 'var(--mint)' : 'var(--tomato)', color: '#fff', fontSize: 20, fontWeight: 900 }}>{o.code}</div>
              <div className="grow">
                <div className="bold">{arrived ? '🎉 已送達商七，快去領！' : `${st.name}・${b.dateLabel} ${b.pickup}`}</div>
                <div className="small muted">{['已付款，等待截單', '已截單，明天幫你帶', '幫帶者正在店裡點餐', '在商七等你', '已領取'][orderStep(s, o)]}</div>
              </div>
              <span className="muted">›</span>
            </button>
          </div>
        )
      })}

      <div className="hero" style={{ background: `linear-gradient(135deg, ${store.color}, var(--tomato))` }}>
        <span className="pill" style={{ background: 'rgba(255,255,255,.25)', color: '#fff' }}>🌙 預約團購・{wed.dateLabel}</span>
        <h2>{store.name}</h2>
        <div style={{ opacity: 0.92, fontSize: 14, fontWeight: 700 }}>{wed.pickup} 送到{PLACE_SHORT}・已有 {batchPortions(s, 'b-wed')} 份</div>
        {wed.status === 'open'
          ? <div className="cd" style={{ fontSize: 13, fontWeight: 800 }}>{s.clock === 'eve' ? <>距離截單 <Countdown minutes={80} /></> : '已截單'}</div>
          : <div className="cd" style={{ fontSize: 13, fontWeight: 800 }}>今晚 23:30 已截單</div>}
        <div className="big-emoji">{store.emoji}</div>
        {joinedWed
          ? <button className="btn" onClick={() => nav.go('ticket', { id: joinedWed.id })}>🎫 看我的取餐碼 {joinedWed.code}</button>
          : wed.status === 'open'
            ? <button className="btn" onClick={() => nav.go('menu', { batchId: 'b-wed' })}>立即預約 →</button>
            : <button className="btn" onClick={() => nav.reset('runs')}>改看臨時團 →</button>}
      </div>

      <div className="pad">
        <div className="sec"><h3>本週合作店</h3><span className="small muted">每天一家・前一晚截單</span></div>
        <div className="week">
          {Object.values(STORES).map((st) => (
            <div key={st.id} className={'day' + (st.id === wed.storeId ? ' on' : '')}>
              <div className="d">{st.day}</div><div className="e">{st.emoji}</div><div className="n">{st.name}</div>
              <div className="tiny muted">{st.tag}</div>
            </div>
          ))}
        </div>

        <div className="sec"><h3>🛵 今天有人順路</h3><a onClick={() => nav.reset('runs')}>全部 ›</a></div>
        {runs.map((b) => <RunCard key={b.id} b={b} />)}

        <button className="card row mt12" style={{ width: '100%', textAlign: 'left', background: 'var(--sun-l)', borderColor: '#F7E3A1' }} onClick={() => nav.go('wish')}>
          <div style={{ fontSize: 30 }}>🌠</div>
          <div className="grow"><div className="bold">想吃的店沒人開團？</div><div className="small muted">許個願，順路的人看得到</div></div><span>›</span>
        </button>

        <div className="tip tip-sky mt16"><span>ℹ️</span><span>統一在 <b>{PLACE}</b> 取餐。每份服務費 NT${FEE}，100% 給幫帶者。</span></div>
      </div>
    </div>
  )
}

function RunCard({ b }) {
  const nav = useNav()
  const s = useStore()
  const st = STORES[b.storeId]
  const n = batchPortions(s, b.id)
  const runner = b.runnerId ? s.users[b.runnerId] : null
  return (
    <button className="card" style={{ width: '100%', textAlign: 'left', display: 'block' }} onClick={() => nav.go('runDetail', { id: b.id })}>
      <div className="run">
        <Thumb storeId={b.storeId} />
        <div className="grow">
          <div className="row between"><b style={{ fontSize: 16 }}>{st.name}</b>
            {runner ? <span className="pill p-mint">✓ {runner.name} 幫帶</span> : <span className="pill p-sun">等人幫帶</span>}</div>
          <div className="small muted mt8" style={{ marginTop: 4 }}>截單 <b style={{ color: 'var(--ink)' }}>{b.cutoff}</b> → 送達 <b style={{ color: 'var(--ink)' }}>{b.eta}</b>・{PLACE_SHORT}</div>
        </div>
      </div>
      <div className="row between tiny muted mt8"><span>{n} / {b.max} 份</span><span>每份 +NT${FEE}</span></div>
      <div className="bar"><i style={{ width: (n / b.max) * 100 + '%', background: runner ? 'var(--mint)' : 'var(--sun)' }} /></div>
    </button>
  )
}

/* ---------------- 06 預約團購選餐（也用於臨時團） ---------------- */
export function Menu() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.batchId)
  const st = STORES[b.storeId]
  const [cart, setCart] = useState(nav.p.cart || {})
  const [notes, setNotes] = useState(nav.p.notes || {})
  const count = Object.values(cart).reduce((a, x) => a + x, 0)
  const sub = Object.entries(cart).reduce((a, [id, q]) => a + itemOf(b.storeId, id).price * q, 0)
  const limit = b.plan === 2 ? b.max - batchPortions(s, b.id) : 99
  const mainCount = Object.entries(cart).filter(([id]) => itemOf(b.storeId, id).price >= 40).reduce((a, [, q]) => a + q, 0)
  const add = (id, d) => setCart((c) => { const q = Math.max(0, (c[id] || 0) + d); if (d > 0 && count >= limit) { toast(`這團只剩 ${limit} 份`); return c } return { ...c, [id]: q } })

  return (
    <div className="pb" style={{ paddingBottom: 130 }}>
      <Top title={b.plan === 1 ? '預約團購・選餐' : '臨時團・選餐'} />
      <div className="pad">
        <div className="card row" style={{ background: st.tint, borderColor: 'transparent' }}>
          <Thumb storeId={b.storeId} size={64} />
          <div className="grow">
            <div style={{ fontSize: 20, fontWeight: 900 }}>{st.name}</div>
            <div className="small muted">{b.dateLabel} {b.pickup} 送到{PLACE_SHORT}・截單 {b.cutoff}</div>
            <div className="row mt8" style={{ gap: 6 }}><span className="pill p-ink">{b.plan === 1 ? '方案一 預約' : '方案二 臨時'}</span><span className="pill p-gray">{st.method}</span></div>
          </div>
        </div>
        <div className="sec"><h3>菜單</h3><span className="tiny muted">示範價格</span></div>
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          {st.menu.map((m) => (
            <div key={m.id} className="menu-item" style={{ display: 'block' }}>
              <div className="row">
                <div className="grow">
                  <div className="bold">{m.name} {m.hot && <span className="pill p-tomato" style={{ marginLeft: 4 }}>🔥 招牌</span>}</div>
                  <div className="small muted">NT${m.price}</div>
                </div>
                <div className="stepper">
                  {cart[m.id] > 0 && <><button onClick={() => add(m.id, -1)}>−</button><b>{cart[m.id]}</b></>}
                  <button className="add" onClick={() => add(m.id, 1)}>＋</button>
                </div>
              </div>
              {cart[m.id] > 0 && <input className="note-in" placeholder="客製化／過敏備註（例：不要香菜、對花生過敏）" value={notes[m.id] || ''} onChange={(e) => setNotes({ ...notes, [m.id]: e.target.value })} />}
            </div>
          ))}
        </div>
        <div className="tip tip-sun mt12"><span>🥜</span><span>有過敏一定要寫在備註，幫帶者點餐時會跟店家確認。</span></div>
      </div>
      <div className="footer">
        <button className="btn btn-primary" disabled={!count} onClick={() => nav.go('confirm', { batchId: b.id, cart, notes })}>
          {count ? `${count} 份・NT$${sub} ・ 下一步` : '先選一份餐點'}
        </button>
      </div>
    </div>
  )
}

/* ---------------- 02 餐點確認 ---------------- */
export function Confirm() {
  const nav = useNav()
  const s = useStore()
  const { batchId, cart, notes } = nav.p
  const b = batchOf(s, batchId)
  const st = STORES[b.storeId]
  const items = Object.entries(cart).filter(([, q]) => q > 0).map(([itemId, qty]) => ({ itemId, qty, note: notes[itemId] || '' }))
  const free = !!s.users[s.me].firstOrder
  const m = orderMoney({ items }, b.storeId, free)
  const n = items.reduce((a, i) => a + i.qty, 0)
  const runner = b.runnerId ? s.users[b.runnerId] : null
  return (
    <div className="pb" style={{ paddingBottom: 130 }}>
      <Top title="確認餐點" />
      <div className="pad">
        <div className="card">
          <div className="row"><Thumb storeId={b.storeId} size={44} /><div className="grow"><b>{st.name}</b><div className="small muted">{b.dateLabel}・{b.plan === 1 ? '預約團購' : '臨時團'}</div></div></div>
          <div className="dash" />
          {items.map((i) => (
            <div key={i.itemId} style={{ marginBottom: 10 }}>
              <div className="row between"><span className="bold">{itemOf(b.storeId, i.itemId).name} × {i.qty}</span><span>NT${itemOf(b.storeId, i.itemId).price * i.qty}</span></div>
              {i.note && <div className="small" style={{ color: 'var(--tomato-d)' }}>✎ {i.note}</div>}
            </div>
          ))}
          <div className="dash" />
          <div className="row between small muted"><span>餐點</span><span>NT${m.sub}</span></div>
          <div className="row between small muted mt8"><span>服務費 NT${FEE} × {n} 份（給幫帶者）</span><span>{free ? <><s>NT${n * FEE}</s> <b style={{ color: 'var(--mint)' }}>首單免費</b></> : `NT$${m.fee}`}</span></div>
          <div className="row between mt12"><b>合計</b><b style={{ fontSize: 24, color: 'var(--tomato)' }}>NT${m.total}</b></div>
        </div>

        <div className="card">
          <div className="row"><span style={{ fontSize: 22 }}>📍</span><div className="grow"><b>{PLACE}</b><div className="small muted">{b.dateLabel} {b.pickup} 送達・出示取餐碼領取</div></div></div>
          <div className="hr" />
          <div className="row"><span style={{ fontSize: 22 }}>{runner ? '🏃' : '⏳'}</span><div className="grow"><b>{runner ? `${runner.name} 負責幫帶` : b.plan === 1 ? '截單後由負責人幫帶' : '還在等人接這團'}</b>
            <div className="small muted">{runner ? `★ ${runner.rating}・完成 ${runner.done} 次` : '沒人接會在截單時自動全額退款'}</div></div></div>
        </div>
        <div className="tip tip-mint mt12"><span>🔒</span><span>先付款才算跟上。缺貨或沒人接，款項全額退回。</span></div>
      </div>
      <div className="footer">
        <button className="btn btn-primary" onClick={() => { const id = actions.createOrder(batchId, items); nav.go('pay', { id }) }}>前往付款 NT${m.total}</button>
      </div>
    </div>
  )
}

/* ---------------- 03 模擬付款 / 12 付款未完成 ---------------- */
export function Pay() {
  const nav = useNav()
  const s = useStore()
  const o = s.orders.find((x) => x.id === nav.p.id)
  const b = batchOf(s, o.batchId)
  const m = orderMoney(o, b.storeId, o.feeFree)
  const [loading, setLoading] = useState(false)
  const pay = () => { setLoading(true); setTimeout(() => { actions.payOrder(o.id); nav.resetTo([['home'], ['ticket', { id: o.id, fresh: true }]]) }, 900) }
  return (
    <div style={{ height: '100%', background: '#06C755', color: '#fff', display: 'flex', flexDirection: 'column' }}>
      <div className="topbar" style={{ background: 'transparent' }}><button className="iconbtn" onClick={nav.back}>‹</button><h2 style={{ color: '#fff' }}>LINE Pay（模擬）</h2></div>
      <div style={{ flex: 1, padding: '30px 24px', textAlign: 'center' }}>
        <div style={{ fontSize: 14, opacity: 0.9 }}>付款給 午餐幫帶 Lunch Run</div>
        <div style={{ fontSize: 52, fontWeight: 900, margin: '10px 0' }}>NT${m.total}</div>
        <div style={{ background: 'rgba(255,255,255,.15)', borderRadius: 18, padding: 16, textAlign: 'left', fontSize: 14, lineHeight: 1.9 }}>
          <div className="row between"><span>訂單</span><b>{STORES[b.storeId].name}・{b.dateLabel}</b></div>
          <div className="row between"><span>餐點</span><b>NT${m.sub}</b></div>
          <div className="row between"><span>服務費（100% 給幫帶者）</span><b>NT${m.fee}</b></div>
        </div>
        <div style={{ fontSize: 12, opacity: 0.85, marginTop: 14 }}>demo 版不會真的扣款</div>
      </div>
      <div style={{ padding: '0 20px 28px' }}>
        <button className="btn" style={{ background: '#fff', color: '#06C755' }} onClick={pay} disabled={loading}>{loading ? '付款中…' : '確認付款'}</button>
        <button className="btn" style={{ color: '#fff', height: 44, marginTop: 6, fontSize: 14 }} onClick={() => nav.replace('payFail', { id: o.id })}>模擬付款失敗</button>
      </div>
    </div>
  )
}
export function PayFail() {
  const nav = useNav()
  const s = useStore()
  const o = s.orders.find((x) => x.id === nav.p.id)
  const b = batchOf(s, o.batchId)
  return (
    <div className="pb">
      <div className="result">
        <div className="badge pop" style={{ background: 'var(--tomato-l)' }}>😵</div>
        <h2>付款沒有完成</h2>
        <p className="muted">還沒付款就不算跟上這團。<br />{b.status === 'open' ? `在截單（${b.cutoff}）前重新付款都來得及。` : '這團已經截單了。'}</p>
      </div>
      <div className="footer">
        <button className="btn btn-primary" onClick={() => nav.replace('pay', { id: o.id })}>重新付款</button>
        <button className="btn btn-ghost" onClick={() => { actions.cancelOrder(o.id, '未付款'); nav.reset('home') }}>先不要了</button>
      </div>
    </div>
  )
}

/* ---------------- 04 訂單取餐碼 ---------------- */
export function Ticket() {
  const nav = useNav()
  const s = useStore()
  const o = s.orders.find((x) => x.id === nav.p.id)
  if (!o) return null
  const b = batchOf(s, o.batchId)
  const st = STORES[b.storeId]
  const step = orderStep(s, o)
  const runner = b.runnerId ? s.users[b.runnerId] : null
  const m = orderMoney(o, b.storeId, o.feeFree)
  const refunded = o.status === 'refunded'
  useEffect(() => { if (o.status === 'picked' && !nav.p.fresh) {} }, [])
  return (
    <div className="pb" style={{ paddingBottom: b.status === 'arrived' && o.status === 'paid' ? 140 : 40 }}>
      {nav.p.fresh && <Confetti />}
      <Top title={nav.p.fresh ? '跟團成功！' : '我的取餐碼'} />
      <div className={'ticket' + (o.status === 'picked' ? ' done' : refunded ? ' gray' : '')}>
        <div className="top">
          <div className="row between"><span className="pill" style={{ background: 'rgba(255,255,255,.22)', color: '#fff' }}>{st.emoji} {st.name}・{b.dateLabel}</span>
            <span className="small bold">{o.status === 'picked' ? '已領取 ✓' : refunded ? '已退款' : b.status === 'arrived' ? '可以領了！' : '取餐碼'}</span></div>
          <div className="code">{o.code}</div>
          <div className="small" style={{ opacity: 0.9 }}>{refunded ? o.refundReason || '訂單已取消' : '到商七報這組號碼，一份一碼，不要轉傳'}</div>
        </div>
        <div className="cut" />
        <div className="bot">
          <div><small>取餐時間</small><b>{b.dateLabel} {b.eta}</b></div>
          <div><small>地點</small><b>{PLACE_SHORT}・商院 1F</b></div>
        </div>
      </div>

      <div className="pad">
        {!refunded && <div className="card mt16"><Steps step={step} />
          <div className="tip tip-sun mt12" style={{ marginTop: 14 }}><span>{['💳', '📋', '🏃', '📍', '😋'][step]}</span><span>{[
            `已付款！${b.cutoff} 截單後會通知你誰負責幫帶。`,
            `已截單，${runner ? runner.name : '幫帶者'} 會在 ${b.dateLabel} ${b.eta} 送到商七。`,
            `${runner?.name || '幫帶者'} 正在店裡幫你點餐，預計 ${b.eta} 送達。`,
            `已送達商七！請在 20 分鐘內領取。`,
            '已領取，祝用餐愉快！',
          ][step]}</span></div></div>}

        {o.swap?.state === 'ask' && <button className="tip tip-tomato mt12" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav.go('swap', { id: o.id })}><span>⚠️</span><span><b>{itemOf(b.storeId, o.swap.from).name}賣完了</b>，點這裡選擇要不要換 ›</span></button>}

        {b.photo && !refunded && <div className="card mt12"><div className="bold" style={{ marginBottom: 8 }}>📸 送達照片</div><div className="photo has">🛍️ {runner?.name} 已放在商七門口取餐區・{b.eta}</div></div>}

        <div className="card mt12">
          <div className="bold">我的餐點</div>
          {o.items.map((i) => <div key={i.itemId} className="row between mt8"><span>{itemOf(b.storeId, i.itemId).name} × {i.qty}{i.note && <span className="small" style={{ color: 'var(--tomato-d)' }}>　✎ {i.note}</span>}</span><span className="muted">NT${itemOf(b.storeId, i.itemId).price * i.qty}</span></div>)}
          <div className="hr" />
          <div className="row between"><span className="muted small">已付（含服務費 NT${m.fee}）</span><b>NT${m.total}</b></div>
        </div>

        <div className="card mt12 row">
          {runner ? <><Avatar user={runner} /><div className="grow"><b>{runner.name}・{runner.dept}</b><div className="small muted">★ {runner.rating}・幫帶 {runner.done} 次</div></div><span className="pill p-mint">幫帶者</span></>
            : <><div style={{ fontSize: 28 }}>⏳</div><div className="grow"><b>截單後指派幫帶者</b><div className="small muted">沒人接會全額退款</div></div></>}
        </div>
      </div>

      {b.status === 'arrived' && o.status === 'paid' && (
        <div className="footer">
          <button className="btn btn-mint" onClick={() => { const r = actions.verify(b.id, o.code); if (r.ok) nav.replace('picked', { id: o.id }) }}>✋ 我拿到了</button>
        </div>
      )}
    </div>
  )
}

/* ---------------- 15 領餐完成 ---------------- */
export function Picked() {
  const nav = useNav()
  const s = useStore()
  const o = s.orders.find((x) => x.id === nav.p.id)
  const b = batchOf(s, o.batchId)
  const runner = b.runnerId ? s.users[b.runnerId] : null
  const [star, setStar] = useState(0)
  return (
    <div className="pb">
      <Confetti />
      <div className="result">
        <div className="badge pop" style={{ background: 'var(--mint-l)' }}>😋</div>
        <h2>領到了，開動！</h2>
        <p className="muted">準時領餐 <b style={{ color: 'var(--mint)' }}>+1 點</b>，目前共 {s.users[o.userId].points} 點</p>
      </div>
      {runner && <div className="pad mt24"><div className="card center">
        <div className="row" style={{ justifyContent: 'center' }}><Avatar user={runner} /><b>{runner.name} 幫你帶的</b></div>
        <div className="muted small mt8">給個評分吧</div>
        <div style={{ fontSize: 34, marginTop: 6, letterSpacing: 4 }}>{[1, 2, 3, 4, 5].map((k) => <span key={k} style={{ cursor: 'pointer', filter: k <= star ? 'none' : 'grayscale(1)', opacity: k <= star ? 1 : 0.35 }} onClick={() => setStar(k)}>⭐</span>)}</div>
      </div></div>}
      <div className="footer"><button className="btn btn-primary" onClick={() => { if (star) toast('謝謝評分！'); nav.reset('home') }}>回首頁</button></div>
    </div>
  )
}

/* ---------------- 13 我的訂單 / 20 我發起的臨時團 / 21 歷史 ---------------- */
export function Orders() {
  const nav = useNav()
  const s = useStore()
  const [tab, setTab] = useState('now')
  const mine = myOrders(s).filter((o) => o.status !== 'unpaid')
  const now = mine.filter((o) => o.status === 'paid')
  const hist = mine.filter((o) => o.status === 'picked' || o.status === 'refunded')
  const created = s.batches.filter((b) => b.creatorId === s.me)
  const list = tab === 'now' ? now : hist
  return (
    <div style={{ paddingBottom: 100 }}>
      <Top title="我的訂單" noBack />
      <div className="pad">
        <div className="tabs"><button className={tab === 'now' ? 'on' : ''} onClick={() => setTab('now')}>進行中 {now.length || ''}</button><button className={tab === 'hist' ? 'on' : ''} onClick={() => setTab('hist')}>歷史</button><button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>我發起的</button></div>
        <div className="mt16">
          {tab !== 'mine' && list.length === 0 && <Empty e={tab === 'now' ? '🍽️' : '📜'} t={tab === 'now' ? '還沒有進行中的訂單' : '還沒有歷史紀錄'} cta={tab === 'now' ? ['去預約明天的午餐', () => nav.reset('home')] : null} />}
          {tab !== 'mine' && list.map((o) => {
            const b = batchOf(s, o.batchId); const st = STORES[b.storeId]
            return (
              <button key={o.id} className="card row" style={{ width: '100%', textAlign: 'left', marginBottom: 12 }} onClick={() => nav.go('ticket', { id: o.id })}>
                <Thumb storeId={b.storeId} size={48} />
                <div className="grow"><b>{st.name}</b><div className="small muted">{b.dateLabel}・{o.items.map((i) => itemOf(b.storeId, i.itemId).name + '×' + i.qty).join('、')}</div></div>
                <div className="center"><div style={{ fontWeight: 900, fontSize: 18 }}>{o.code}</div>
                  <span className={'pill ' + (o.status === 'picked' ? 'p-mint' : o.status === 'refunded' ? 'p-gray' : 'p-tomato')}>{o.status === 'picked' ? '已領取' : o.status === 'refunded' ? '已退款' : ['已付款', '已截單', '採買中', '已送達'][orderStep(s, o)]}</span></div>
              </button>
            )
          })}
          {tab === 'mine' && (created.length === 0
            ? <Empty e="🛵" t="你還沒開過臨時團" cta={['開一團', () => nav.go('newRun')]} />
            : created.map((b) => <div key={b.id} style={{ marginBottom: 12 }}><RunCard b={b} /></div>))}
        </div>
      </div>
    </div>
  )
}
function Empty({ e, t, cta }) {
  return <div className="center" style={{ padding: '50px 0' }}><div style={{ fontSize: 54 }}>{e}</div><div className="bold mt8">{t}</div>{cta && <button className="btn btn-ghost btn-sm mt16" style={{ margin: '16px auto 0' }} onClick={cta[1]}>{cta[0]}</button>}</div>
}

/* ---------------- 07 臨時開團列表 ---------------- */
export function RunList() {
  const nav = useNav()
  const s = useStore()
  const runs = s.batches.filter((b) => b.plan === 2 && b.status !== 'done')
  return (
    <div style={{ paddingBottom: 100 }}>
      <Top title="今天的臨時團" noBack right={<button className="btn btn-primary btn-sm" style={{ boxShadow: '0 4px 0 var(--tomato-d)' }} onClick={() => nav.go('newRun')}>＋ 開團</button>} />
      <div className="pad">
        <div className="tip tip-sun"><span>🛵</span><span>方案二：今天有人順路去買，就開一團讓大家跟。一團最多 {5} 份，避免後面排隊的人等太久。</span></div>
        <div className="mt16">{runs.map((b) => <div key={b.id} style={{ marginBottom: 12 }}><RunCard b={b} /></div>)}</div>
        <div className="sec"><h3>🌠 大家的許願</h3><a onClick={() => nav.go('wish')}>我也要許願 ›</a></div>
        {s.wishes.map((w) => (
          <div key={w.id} className="card row" style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 26 }}>🌠</div>
            <div className="grow"><b>{w.store}</b><div className="small muted">{w.text}</div></div>
            <button className={'pill ' + (w.plus.includes(s.me) ? 'p-tomato' : 'p-gray')} style={{ border: 0 }} onClick={() => actions.plusWish(w.id)}>+1 我也想 {w.plus.length + 1}</button>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- 16 臨時團詳情與加入 ---------------- */
export function RunDetail() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const st = STORES[b.storeId]
  const os = ordersOf(s, b.id)
  const n = batchPortions(s, b.id)
  const runner = b.runnerId ? s.users[b.runnerId] : null
  const creator = s.users[b.creatorId]
  const mine = os.find((o) => o.userId === s.me)
  const full = n >= b.max
  return (
    <div style={{ paddingBottom: 140 }}>
      <Top title="臨時團" />
      <div className="pad">
        <div className="card" style={{ background: st.tint, borderColor: 'transparent' }}>
          <div className="row"><Thumb storeId={b.storeId} size={64} /><div className="grow"><div style={{ fontSize: 22, fontWeight: 900 }}>{st.name}</div><div className="small muted">由 {creator.name} 發起・「{b.note}」</div></div></div>
          <div className="row mt16" style={{ gap: 8 }}>
            <div className="stat"><b>{b.cutoff}</b><small>截單</small></div>
            <div className="stat"><b>{b.eta}</b><small>送到商七</small></div>
            <div className="stat"><b>{n}/{b.max}</b><small>份數</small></div>
          </div>
        </div>
        <div className="card mt12 row">
          {runner ? <><Avatar user={runner} /><div className="grow"><b>{runner.name} 負責幫帶</b><div className="small muted">★ {runner.rating}・幫帶 {runner.done} 次・{st.method}</div></div><span className="pill p-mint">已接單</span></>
            : <><div style={{ fontSize: 28 }}>⏳</div><div className="grow"><b>還在等人幫帶</b><div className="small muted">{b.cutoff} 前沒人接，已付款項全額退回</div></div><span className="pill p-sun">待媒合</span></>}
        </div>
        <div className="sec"><h3>已跟團（{os.length}）</h3></div>
        <div className="card">
          {os.length === 0 && <div className="muted small">還沒有人，當第一個吧！</div>}
          {os.map((o) => <div key={o.id} className="row mt8" style={{ marginBottom: 6 }}><Avatar user={s.users[o.userId]} size={32} /><span className="grow bold">{s.users[o.userId].name}{o.userId === s.me && '（我）'}</span><span className="small muted">{portions(o)} 份・已付款</span></div>)}
        </div>
        {!runner && <button className="link mt16" style={{ display: 'block' }} onClick={() => nav.go('unmatched', { id: b.id })}>沒人接會怎樣？看退款流程 ›</button>}
      </div>
      <div className="footer">
        {mine ? <button className="btn btn-dark" onClick={() => nav.go('ticket', { id: mine.id })}>🎫 看我的取餐碼 {mine.code}</button>
          : <button className="btn btn-primary" disabled={full} onClick={() => nav.go('menu', { batchId: b.id })}>{full ? '這團滿了' : '加入這團・選餐'}</button>}
      </div>
    </div>
  )
}

/* ---------------- 臨時開團：建立團單（開團者） ---------------- */
export function NewRun() {
  const nav = useNav()
  const [storeId, setStore] = useState('chicken')
  const [selfRun, setSelf] = useState(true)
  const [cutoff, setCutoff] = useState('11:40')
  const [eta, setEta] = useState('12:15')
  const [max, setMax] = useState(4)
  const [note, setNote] = useState('')
  return (
    <div style={{ paddingBottom: 130 }}>
      <Top title="開一團" />
      <div className="pad">
        <label className="lb" style={{ marginTop: 0 }}>誰去買？</label>
        <div className="tabs"><button className={selfRun ? 'on' : ''} onClick={() => setSelf(true)}>🏃 我順路，我去</button><button className={!selfRun ? 'on' : ''} onClick={() => setSelf(false)}>🙏 找人幫帶</button></div>
        <label className="lb">店家（試營運 3 家）</label>
        <div className="row" style={{ gap: 8 }}>{Object.values(STORES).map((st) => (
          <button key={st.id} className={'day' + (storeId === st.id ? ' on' : '')} onClick={() => setStore(st.id)}><div className="e">{st.emoji}</div><div className="n">{st.name}</div><div className="tiny muted">{st.method}</div></button>
        ))}</div>
        <label className="lb">截單時間</label>
        <div className="chips">{['11:20', '11:40', '12:00', '12:20'].map((t) => <button key={t} className={'chip' + (cutoff === t ? ' on' : '')} onClick={() => setCutoff(t)}>{t}</button>)}</div>
        <label className="lb">預計送到商七</label>
        <div className="chips">{['12:00', '12:15', '12:30', '12:50'].map((t) => <button key={t} className={'chip' + (eta === t ? ' on' : '')} onClick={() => setEta(t)}>{t}</button>)}</div>
        <label className="lb">最多幾份（上限 5）</label>
        <div className="chips">{[1, 2, 3, 4, 5].map((k) => <button key={k} className={'chip' + (max === k ? ' on' : '')} onClick={() => setMax(k)}>{k} 份</button>)}</div>
        <label className="lb">一句話說明</label>
        <input className="field" placeholder={selfRun ? '例：下課順路去，電話先訂' : '例：想吃燒臘，誰順路？'} value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="tip tip-sky mt16"><span>ℹ️</span><span>{selfRun ? `每份服務費 NT$${FEE} 會給你。` : `截單前沒人接，系統自動取消並全額退款。`}</span></div>
      </div>
      <div className="footer">
        <button className="btn btn-primary" onClick={() => { const id = actions.createRun({ storeId, cutoff, eta, max, note: note || (selfRun ? '順路幫帶' : '找人幫帶'), selfRun }); toast('開團成功！'); if (getState().role === 'runner') nav.resetTo([['tasks'], ['taskDetail', { id }]]); else nav.resetTo([['runs'], ['runDetail', { id }]]) }}>發布這團</button>
      </div>
    </div>
  )
}

/* ---------------- 08 許願 / 18 許願送出完成 ---------------- */
export function Wish() {
  const nav = useNav()
  const [store, setStore] = useState('政大關東煮')
  const [text, setText] = useState('')
  return (
    <div style={{ paddingBottom: 130 }}>
      <Top title="許個願" />
      <div className="pad">
        <div className="card center" style={{ background: 'var(--sun-l)', borderColor: 'transparent' }}><div style={{ fontSize: 50 }}>🌠</div><b>沒人開團？讓大家看到你想吃什麼</b><div className="small muted mt8">順路的人可以直接回應你的願望開團</div></div>
        <label className="lb">想吃哪家？</label>
        <div className="chips">{['政大關東煮', 'One 碗', '麥當勞', '雞肉本家', '喜記'].map((t) => <button key={t} className={'chip' + (store === t ? ' on' : '')} onClick={() => setStore(t)}>{t}</button>)}</div>
        <label className="lb">想說的話</label>
        <textarea className="field" rows={3} placeholder="例：12:30 前送到商七，想吃白蘿蔔+米血" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <div className="footer"><button className="btn btn-primary" onClick={() => { actions.addWish(store, text || '有人順路嗎？'); nav.replace('wishDone', { store }) }}>送出願望</button></div>
    </div>
  )
}
export function WishDone() {
  const nav = useNav()
  return (
    <div>
      <div className="result"><div className="badge pop" style={{ background: 'var(--sun-l)' }}>🌠</div><h2>願望送出了！</h2><p className="muted">「{nav.p.store}」已經放上許願牆。<br />有人回應開團時會通知你。</p></div>
      <div className="footer"><button className="btn btn-primary" onClick={() => nav.reset('runs')}>看許願牆</button><button className="btn btn-ghost" onClick={() => nav.reset('home')}>回首頁</button></div>
    </div>
  )
}

/* ---------------- 10 通知與例外 ---------------- */
export function Notifs() {
  const s = useStore()
  const [list] = useState(() => s.notifs.filter((n) => n.to === s.me))
  useEffect(() => { actions.readAll() }, [])
  const ic = { ok: ['✅', 'var(--mint-l)'], warn: ['⚠️', 'var(--tomato-l)'], info: ['🔔', 'var(--sky-l)'] }
  return (
    <div>
      <Top title="通知" />
      <div className="pad">
        <div className="tip tip-mint" style={{ marginBottom: 6 }}><span>💬</span><span>正式版這些通知會由 LINE 官方帳號推播到聊天室。</span></div>
        {list.length === 0 && <Empty e="🔕" t="目前沒有通知" />}
        {list.map((n) => (
          <div key={n.id} className={'notif' + (n.read ? '' : ' unread')}>
            <div className="ni" style={{ background: ic[n.kind][1] }}>{ic[n.kind][0]}</div>
            <div className="grow"><b style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.5 }}>{n.text}</b><div className="tiny muted mt8" style={{ marginTop: 2 }}>{n.time}</div></div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- 09 缺餐替換確認 / 17 替換未接受・取消退款 ---------------- */
export function Swap() {
  const nav = useNav()
  const s = useStore()
  const o = s.orders.find((x) => x.id === nav.p.id)
  const b = batchOf(s, o.batchId)
  const from = itemOf(b.storeId, o.swap.from), to = itemOf(b.storeId, o.swap.to)
  const runner = s.users[b.runnerId]
  const diff = to.price - from.price
  return (
    <div style={{ paddingBottom: 150 }}>
      <Top title="缺餐替換" />
      <div className="pad">
        <div className="card row"><Avatar user={runner} /><div className="grow"><b>{runner.name}</b><div className="small muted">在 {STORES[b.storeId].name} 現場回報</div></div><span className="pill p-tomato">等你回覆 4:52</span></div>
        <div className="card mt12">
          <div className="row" style={{ gap: 14 }}>
            <div className="grow center" style={{ opacity: 0.5 }}><div style={{ fontSize: 40 }}>🚫</div><s className="bold">{from.name}</s><div className="small">賣完了</div></div>
            <div style={{ fontSize: 24 }}>→</div>
            <div className="grow center"><div style={{ fontSize: 40 }}>{STORES[b.storeId].emoji}</div><b>{to.name}</b><div className="small muted">NT${to.price}</div></div>
          </div>
          <div className="tip tip-sun mt16"><span>💰</span><span>{diff === 0 ? '價格一樣，不用補差額。' : diff < 0 ? `便宜 NT$${-diff}，差額會退給你。` : `貴 NT$${diff}，由幫帶者先墊，領餐時補。`}</span></div>
        </div>
      </div>
      <div className="footer">
        <button className="btn btn-primary" onClick={() => { actions.answerSwap(o.id, true); toast('已換成' + to.name); nav.replace('ticket', { id: o.id }) }}>好，換成{to.name}</button>
        <button className="btn btn-ghost" onClick={() => { actions.answerSwap(o.id, false); nav.replace('swapCancelled', { id: o.id }) }}>不換了，取消並退款</button>
      </div>
    </div>
  )
}
export function SwapCancelled() {
  const nav = useNav()
  const s = useStore()
  const o = s.orders.find((x) => x.id === nav.p.id)
  const b = batchOf(s, o.batchId)
  const m = orderMoney(o, b.storeId, o.feeFree)
  return (
    <div>
      <div className="result"><div className="badge pop" style={{ background: 'var(--sky-l)' }}>💸</div><h2>已取消，全額退款</h2><p className="muted">NT${m.total} 會在 1–3 個工作天退回你的 LINE Pay。<br />這次取消不會被記點。</p></div>
      <div className="footer"><button className="btn btn-primary" onClick={() => nav.reset('runs')}>看看其他團</button><button className="btn btn-ghost" onClick={() => nav.reset('home')}>回首頁</button></div>
    </div>
  )
}

/* ---------------- 系統例外：未媒合取消與退款 ---------------- */
export function Unmatched() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const mine = ordersOf(s, b.id).find((o) => o.userId === s.me)
  return (
    <div style={{ paddingBottom: 150 }}>
      <Top title="沒人接單時" />
      <div className="pad">
        <div className="card center"><div style={{ fontSize: 50 }}>⏰</div><b style={{ fontSize: 18 }}>{STORES[b.storeId].name}團 {b.cutoff} 截單前沒人幫帶</b></div>
        <div className="card mt12">
          {[['🛑', '系統自動取消這團', '不會有人去買，你也不用等'], ['💸', '全額退款', '餐費 + 服務費，1–3 個工作天退回 LINE Pay'], ['🌠', '自動幫你許願', '下次有人去這家店，會優先通知你']].map(([e, t, d]) => (
            <div key={t} className="row" style={{ marginBottom: 14, alignItems: 'flex-start' }}><span style={{ fontSize: 22 }}>{e}</span><div><b>{t}</b><div className="small muted">{d}</div></div></div>
          ))}
        </div>
      </div>
      <div className="footer">
        {mine ? <button className="btn btn-dark" onClick={() => { actions.cancelOrder(mine.id, '未媒合，自動退款'); nav.replace('swapCancelled', { id: mine.id }) }}>模擬：時間到，取消並退款</button> : <button className="btn btn-ghost" onClick={nav.back}>知道了</button>}
      </div>
    </div>
  )
}

/* ---------------- 11 點數與個人 / 14 兌換 / 19 兌換完成 ---------------- */
export function Me() {
  const nav = useNav()
  const s = useStore()
  const me = s.users[s.me]
  const isRunner = s.role === 'runner'
  return (
    <div style={{ paddingBottom: 100 }}>
      <Top title="我的" noBack />
      <div className="pad">
        <div className="card row"><Avatar user={me} size={60} /><div className="grow"><div style={{ fontSize: 20, fontWeight: 900 }}>{me.name}</div><div className="small muted">{me.dept}・✓ 政大信箱已驗證</div></div></div>
        <div className="row mt12" style={{ gap: 10 }}>
          <div className="stat"><b style={{ color: 'var(--tomato)' }}>{me.points}</b><small>點數</small></div>
          <div className="stat"><b>★ {me.rating}</b><small>評分</small></div>
          <div className="stat"><b>{isRunner ? me.done : myOrders(s).filter((o) => o.status === 'picked').length}</b><small>{isRunner ? '幫帶次數' : '領餐次數'}</small></div>
        </div>
        <button className="card row mt12" style={{ width: '100%', textAlign: 'left', background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }} onClick={() => nav.go('redeem')}>
          <span style={{ fontSize: 28 }}>🎁</span><div className="grow"><b>點數換好料</b><div className="small" style={{ opacity: 0.7 }}>滷蛋、例湯、服務費折抵</div></div><span>›</span></button>
        <div className="sec"><h3>怎麼賺點數</h3></div>
        <div className="card">
          {[['+2', '預約團購（方案一）', '店家能提早備料'], ['+3', '每幫帶 1 份', '讓系統有人跑'], ['+1', '準時領餐', '餐點不放太久'], ['−5', '沒來領（放鳥）', '會限制跟團']].map(([p, t, d]) => (
            <div key={t} className="row" style={{ marginBottom: 10 }}><span className={'pill ' + (p[0] === '+' ? 'p-mint' : 'p-tomato')} style={{ width: 44, justifyContent: 'center' }}>{p}</span><div className="grow"><b className="small">{t}</b><div className="tiny muted">{d}</div></div></div>
          ))}
        </div>
        <div className="sec"><h3>設定</h3></div>
        <div className="card">
          <div className="row between"><span>💳 付款方式</span><span className="muted small">LINE Pay</span></div><div className="hr" />
          <div className="row between"><span>📱 聯絡電話</span><span className="muted small">{me.phone || '0911-***-208'}</span></div><div className="hr" />
          <div className="row between"><span>🔒 隱私</span><span className="muted small">袋子上只有取餐碼，不寫名字</span></div>
        </div>
        <div className="tip tip-sky mt12"><span>🔁</span><span>想順路幫大家帶？右上角 Demo 切換成幫帶者（正式版是 LINE 圖文選單的「幫忙帶」）。</span></div>
      </div>
    </div>
  )
}
export function Redeem() {
  const nav = useNav()
  const s = useStore()
  const me = s.users[s.me]
  return (
    <div>
      <Top title="點數兌換" right={<span className="pill p-tomato" style={{ fontSize: 14 }}>{me.points} 點</span>} />
      <div className="pad">
        {REWARDS.map((r) => (
          <div key={r.id} className="card row">
            <div className="thumb" style={{ background: 'var(--sun-l)' }}>{r.emoji}</div>
            <div className="grow"><b>{r.name}</b><div className="small muted">{r.cost} 點</div></div>
            <button className="btn btn-primary btn-sm" style={{ boxShadow: 'none' }} disabled={me.points < r.cost} onClick={() => { if (actions.redeem(r.id)) nav.replace('redeemDone', { id: r.id }) }}>兌換</button>
          </div>
        ))}
        <div className="tip tip-sun mt12"><span>ℹ️</span><span>點數只能換優惠，不能換現金；NT$5 服務費永遠 100% 給幫帶者。</span></div>
      </div>
    </div>
  )
}
export function RedeemDone() {
  const nav = useNav()
  const s = useStore()
  const r = REWARDS.find((x) => x.id === nav.p.id)
  const rd = s.redeemed[0]
  return (
    <div>
      <Confetti />
      <div className="result"><div className="badge pop" style={{ background: 'var(--sun-l)' }}>{r.emoji}</div><h2>兌換成功！</h2><p className="muted">{r.name}<br />下次跟團結帳時出示兌換碼</p>
        <div className="card mt16" style={{ fontSize: 30, fontWeight: 900, letterSpacing: 3 }}>{rd?.code}</div></div>
      <div className="footer"><button className="btn btn-primary" onClick={() => nav.reset('me')}>好</button></div>
    </div>
  )
}
