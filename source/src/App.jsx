import React, { createContext, useContext, useEffect, useState } from 'react'
import { useStore, actions, CLOCKS, clockLabel, STORES } from './store.js'
import * as J from './joiner.jsx'
import * as R from './runner.jsx'

const NavCtx = createContext(null)
export const useNav = () => useContext(NavCtx)

const JOINER_TABS = [
  { key: 'home', label: '首頁', ic: '🏠' },
  { key: 'runs', label: '臨時團', ic: '🛵' },
  { key: 'orders', label: '訂單', ic: '🧾' },
  { key: 'me', label: '我的', ic: '🙂' },
]
const RUNNER_TABS = [
  { key: 'tasks', label: '任務', ic: '🏃' },
  { key: 'wishwall', label: '許願牆', ic: '🌠' },
  { key: 'me', label: '我的', ic: '🙂' },
]

const SCREENS = {
  // 跟團者
  home: J.Home, runs: J.RunList, orders: J.Orders, me: J.Me,
  menu: J.Menu, confirm: J.Confirm, pay: J.Pay, payFail: J.PayFail, ticket: J.Ticket, picked: J.Picked,
  runDetail: J.RunDetail, newRun: J.NewRun, wish: J.Wish, wishDone: J.WishDone,
  notifs: J.Notifs, swap: J.Swap, swapCancelled: J.SwapCancelled, redeem: J.Redeem, redeemDone: J.RedeemDone,
  unmatched: J.Unmatched,
  // 幫帶者
  tasks: R.Tasks, rules: R.Rules, taskDetail: R.TaskDetail, claimDone: R.ClaimDone, shopping: R.Shopping,
  issue: R.Issue, eta: R.Eta, arrive: R.Arrive, verifyList: R.VerifyList, codeInput: R.CodeInput,
  verifyOk: R.VerifyOk, verifyFail: R.VerifyFail, settle: R.Settle, wishwall: R.WishWall,
}

export function Toast() {
  const [msg, setMsg] = useState(null)
  useEffect(() => {
    const h = (e) => { setMsg(e.detail); clearTimeout(window.__tt); window.__tt = setTimeout(() => setMsg(null), 2600) }
    window.addEventListener('lr-toast', h); return () => window.removeEventListener('lr-toast', h)
  }, [])
  return msg ? <div className="toast">{msg}</div> : null
}
export const toast = (m) => window.dispatchEvent(new CustomEvent('lr-toast', { detail: m }))

function DemoConsole({ onClose, nav }) {
  const s = useStore()
  const wed = s.batches.find((b) => b.id === 'b-wed')
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h3>🎬 展示控制台</h3><button className="link" onClick={onClose}>關閉</button></div>
        <div className="muted small">上台 demo 用：切換身分、快轉時間。正式版不會有這個。</div>

        <label className="lb">現在用誰的手機看？</label>
        <div className="tabs">
          <button className={s.role === 'joiner' ? 'on' : ''} onClick={() => { actions.setRole('joiner'); nav.reset('home'); onClose() }}>🙋 小林（跟團者）</button>
          <button className={s.role === 'runner' ? 'on' : ''} onClick={() => { actions.setRole('runner'); nav.reset('tasks'); onClose() }}>🏃 阿凱（幫帶者）</button>
        </div>

        <label className="lb">快轉到某個時間點（週三海南雞飯團）</label>
        {CLOCKS.map((c) => (
          <button key={c.key} className={'clock-btn' + (s.clock === c.key ? ' on' : '')} onClick={() => { actions.jump(c.key); toast('⏩ ' + c.label + '：' + c.hint) }}>
            <b>{c.label}</b><span className="small muted">{c.hint}</span>
          </button>
        ))}

        <label className="lb">其他同學</label>
        <div className="row">
          <button className="btn btn-ghost btn-sm grow" disabled={wed.status !== 'open'} onClick={() => { actions.simulateJoin('b-wed'); toast('有一位同學跟了海南雞飯團') }}>＋ 模擬有人跟團</button>
          <button className="btn btn-ghost btn-sm grow" onClick={() => { if (confirm('清除所有 demo 資料，回到初始狀態？')) { actions.reset(); nav.reset('home'); onClose() } }}>↺ 重設資料</button>
        </div>
        <div className="tip tip-sky mt16"><span>💡</span><span>建議走法：小林下單 → 快轉「23:35」→ 切成阿凱看採買清單 → 開始採買 → 送達商七 → 核銷小林的取餐碼 → 切回小林看領餐完成。</span></div>
      </div>
    </div>
  )
}

export default function App() {
  const s = useStore()
  const first = s.role === 'joiner' ? 'home' : 'tasks'
  const [stack, setStack] = useState([{ name: first, p: {} }])
  const [demo, setDemo] = useState(false)
  const cur = stack[stack.length - 1]
  const tabs = s.role === 'joiner' ? JOINER_TABS : RUNNER_TABS
  const isTab = tabs.some((t) => t.key === cur.name) && stack.length === 1

  const nav = {
    go: (name, p = {}) => setStack((st) => [...st, { name, p }]),
    replace: (name, p = {}) => setStack((st) => [...st.slice(0, -1), { name, p }]),
    back: () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st)),
    reset: (name, p = {}) => setStack([{ name, p }]),
    resetTo: (list) => setStack(list.map(([name, p]) => ({ name, p: p || {} }))),
    p: cur.p,
  }
  useEffect(() => { document.querySelector('.screen')?.scrollTo(0, 0) }, [stack.length, cur.name])

  const Screen = SCREENS[cur.name] || J.Home
  const showOnb = s.role === 'joiner' && !s.onboarded
  const time = clockLabel(s).split(' ')[1]

  return (
    <NavCtx.Provider value={nav}>
      <div className="stage">
        <div className="side">
          <h1>午餐<span>幫帶</span></h1>
          <p>Lunch Run｜政大午餐互助平台 demo</p>
          <p>右上角 <b style={{ color: '#fff' }}>🎬 Demo</b> 可以切換「小林（跟團者）」和「阿凱（幫帶者）」，也能快轉時間。</p>
          <p>資料存在這個瀏覽器裡；要重來請在控制台按「重設資料」。</p>
          <p style={{ fontSize: 12, color: '#8E7B6E' }}>店家與價格為示範資料。</p>
        </div>
        <div className="phone">
          <div className="statusbar"><span className="sb-time">{time}</span>
            {!showOnb && <button className="demo-fab" onClick={() => setDemo(true)}>🎬 Demo・{s.role === 'joiner' ? '小林 跟團' : '阿凱 幫帶'} ▾</button>}
            <span className="sb-icons">📶 🔋</span></div>
          <div className="screen">{showOnb ? <J.Onboarding /> : <Screen key={stack.length + cur.name} />}</div>
          {!showOnb && isTab && (
            <div className="nav">
              {tabs.map((t) => (
                <button key={t.key} className={cur.name === t.key ? 'on' : ''} onClick={() => nav.reset(t.key)}>
                  <span className="ic">{t.ic}</span>{t.label}
                </button>
              ))}
            </div>
          )}
          {demo && <DemoConsole onClose={() => setDemo(false)} nav={nav} />}
          <Toast />
        </div>
      </div>
    </NavCtx.Provider>
  )
}

// ---------- 共用元件 ----------
export function Top({ title, right, noBack }) {
  const nav = useNav()
  return (
    <div className="topbar">
      {!noBack && <button className="iconbtn" onClick={nav.back}>‹</button>}
      <h2>{title}</h2>
      {right}
    </div>
  )
}
export function Thumb({ storeId, size = 56 }) {
  const st = STORES[storeId]
  return <div className="thumb" style={{ background: st.tint, width: size, height: size, fontSize: size * 0.54 }}>{st.emoji}</div>
}
export function Steps({ step }) {
  const names = ['已付款', '已截單', '採買中', '已送達', '已領取']
  return (
    <div className="steps">
      {names.map((n, i) => (
        <div key={n} className={'step ' + (i < step ? 'done' : i === step ? 'now' : '')}>
          <i>{i < step ? '✓' : i + 1}</i>{n}
        </div>
      ))}
    </div>
  )
}
const AV_COLORS = ['#FF5A36', '#F2B705', '#1FAF74', '#3B82F6', '#A855F7', '#EC4899', '#14B8A6']
export function Avatar({ user, size = 40 }) {
  const c = AV_COLORS[(+user.id.slice(1)) % AV_COLORS.length]
  return <div className="avatar" style={{ background: c, width: size, height: size, fontSize: size * 0.42 }}>{user.name[0]}</div>
}
export function Confetti() {
  const cs = ['#FF5A36', '#FFC83D', '#1FAF74', '#3B82F6', '#EC4899']
  return <div className="confetti">{Array.from({ length: 40 }, (_, i) => <i key={i} style={{ left: Math.random() * 100 + '%', background: cs[i % 5], animationDelay: Math.random() * 0.6 + 's' }} />)}</div>
}
