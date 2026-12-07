import React, { useState } from 'react'
import { useStore, actions, STORES, FEE, PLACE, PLACE_SHORT, itemOf, batchOf, ordersOf, batchPortions, aggregate, orderMoney, portions } from './store.js'
import { useNav, Top, Thumb, Avatar, Confetti, toast } from './App.jsx'

const STATUS = { open: ['收單中', 'p-sun'], closed: ['已截單', 'p-sky'], buying: ['採買中', 'p-tomato'], arrived: ['已送達', 'p-mint'], done: ['已結算', 'p-gray'] }
const money = (s, b) => ordersOf(s, b.id).reduce((a, o) => a + orderMoney(o, b.storeId, true).sub, 0)

/* ---------------- 幫帶者 01 任務總覽 ---------------- */
export function Tasks() {
  const nav = useNav()
  const s = useStore()
  const me = s.users[s.me]
  const mine = s.batches.filter((b) => b.runnerId === s.me && b.status !== 'done')
  const open = s.batches.filter((b) => !b.runnerId && b.status !== 'done')
  const unread = s.notifs.filter((n) => n.to === s.me && !n.read).length
  const earned = s.batches.filter((b) => b.runnerId === s.me && b.status === 'done').reduce((a, b) => a + batchPortions(s, b.id) * FEE, 0)
  return (
    <div style={{ paddingBottom: 100 }}>
      <div className="hello row between" style={{ paddingTop: 8 }}>
        <div><div className="muted small bold">🏃 幫帶模式</div><h1>{me.name}，順路賺午餐錢</h1></div>
        <button className="iconbtn" onClick={() => nav.go('notifs')}>🔔{unread > 0 && <span className="dot" />}</button>
      </div>
      <div className="pad">
        <div className="row mt12" style={{ gap: 10 }}>
          <div className="stat"><b>{mine.length}</b><small>進行中</small></div>
          <div className="stat"><b>{open.length}</b><small>可接</small></div>
          <div className="stat"><b style={{ color: 'var(--mint)' }}>${earned}</b><small>今天賺到</small></div>
        </div>

        {mine.length > 0 && <div className="sec"><h3>我負責的</h3></div>}
        {mine.map((b) => <TaskCard key={b.id} b={b} mine />)}

        <div className="sec"><h3>可以接的</h3><a onClick={() => nav.go('rules')}>接單規則 ›</a></div>
        {open.length === 0 && <div className="card center muted small">目前沒有待接的團 🎉</div>}
        {open.map((b) => <TaskCard key={b.id} b={b} />)}

        <div className="row mt16" style={{ gap: 10 }}>
          <button className="card grow" style={{ textAlign: 'left' }} onClick={() => nav.go('newRun')}><div style={{ fontSize: 26 }}>🛵</div><b>我要開一團</b><div className="tiny muted">今天順路就開</div></button>
          <button className="card grow" style={{ textAlign: 'left', marginTop: 0 }} onClick={() => nav.reset('wishwall')}><div style={{ fontSize: 26 }}>🌠</div><b>看許願牆</b><div className="tiny muted">{s.wishes.length} 個願望</div></button>
        </div>
      </div>
    </div>
  )
}
function TaskCard({ b, mine }) {
  const nav = useNav()
  const s = useStore()
  const st = STORES[b.storeId]
  const n = batchPortions(s, b.id)
  const [label, cls] = STATUS[b.status]
  return (
    <button className="card" style={{ width: '100%', textAlign: 'left', display: 'block', marginBottom: 12, borderColor: mine ? 'var(--ink)' : 'var(--line)', boxShadow: mine ? '0 4px 0 var(--ink)' : 'none' }} onClick={() => nav.go('taskDetail', { id: b.id })}>
      <div className="run">
        <Thumb storeId={b.storeId} />
        <div className="grow">
          <div className="row between"><b style={{ fontSize: 16 }}>{st.name}</b><span className={'pill ' + cls}>{label}</span></div>
          <div className="small muted" style={{ marginTop: 4 }}>{b.plan === 1 ? `預約團購・${b.dateLabel}` : '臨時團・今天'}・{b.eta} 送{PLACE_SHORT}</div>
        </div>
      </div>
      <div className="row between mt12">
        <span className="small"><b>{n}</b> 份・{st.method}</span>
        <span className="pill p-mint">賺 NT${n * FEE} + {n * 3} 點</span>
      </div>
    </button>
  )
}

/* ---------------- 10 任務方案與接單條件 ---------------- */
export function Rules() {
  return (
    <div style={{ paddingBottom: 30 }}>
      <Top title="接單規則" />
      <div className="pad">
        <div className="card"><div className="row"><span className="pill p-ink">方案一</span><b>預約團購負責人</b></div>
          <ul className="small" style={{ lineHeight: 1.9, paddingLeft: 18, marginBottom: 0 }}><li>每天一家合作店，前一晚 23:30 截單</li><li>截單後清單自動推給你，隔天打電話（喜記現場排）</li><li>11:30 左右出發，12:00 送到商七</li></ul></div>
        <div className="card"><div className="row"><span className="pill p-tomato">方案二</span><b>臨時團</b></div>
          <ul className="small" style={{ lineHeight: 1.9, paddingLeft: 18, marginBottom: 0 }}><li>你本來就要去，順便開一團</li><li>一團最多 5 份，後面排隊的人不會等太久</li><li>電話訂或現場點，由你決定</li></ul></div>
        <div className="card"><b>💰 錢怎麼算</b>
          <ul className="small" style={{ lineHeight: 1.9, paddingLeft: 18, marginBottom: 0 }}><li>大家已先付款給平台，你<b>不用墊錢</b>：出發前平台把餐費轉給你（試營運用 LINE Pay 轉帳）</li><li>每份 NT${FEE} 服務費 100% 給你，另外每份 +3 點</li><li>送達要拍照，核銷完自動結算</li></ul></div>
        <div className="tip tip-sun"><span>✅</span><span>接單條件：政大信箱驗證、評分 4.0 以上、近 30 天沒有放鳥紀錄。</span></div>
      </div>
    </div>
  )
}

/* ---------------- 02 任務詳情 ---------------- */
export function TaskDetail() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const st = STORES[b.storeId]
  const os = ordersOf(s, b.id)
  const n = batchPortions(s, b.id)
  const mine = b.runnerId === s.me
  const runner = b.runnerId ? s.users[b.runnerId] : null
  const [label, cls] = STATUS[b.status]
  return (
    <div style={{ paddingBottom: 150 }}>
      <Top title={b.plan === 1 ? '預約團購任務' : '臨時團任務'} />
      <div className="pad">
        <div className="card" style={{ background: st.tint, borderColor: 'transparent' }}>
          <div className="row"><Thumb storeId={b.storeId} size={64} /><div className="grow"><div style={{ fontSize: 22, fontWeight: 900 }}>{st.name}</div><div className="small muted">{b.dateLabel}・{st.method}</div><span className={'pill mt8 ' + cls} style={{ marginTop: 6 }}>{label}</span></div></div>
          <div className="row mt16" style={{ gap: 8 }}>
            <div className="stat"><b>{n}</b><small>份</small></div>
            <div className="stat"><b>{b.eta}</b><small>送到商七</small></div>
            <div className="stat"><b style={{ color: 'var(--mint)' }}>${n * FEE}</b><small>你賺</small></div>
          </div>
        </div>
        <div className="card mt12">
          <div className="row between"><span className="muted small">截單</span><b>{b.cutoff}</b></div><div className="hr" />
          <div className="row between"><span className="muted small">餐費（平台出發前轉給你）</span><b>NT${money(s, b)}</b></div><div className="hr" />
          <div className="row between"><span className="muted small">交付地點</span><b>{PLACE_SHORT}・商院 1F</b></div>
        </div>
        <div className="sec"><h3>跟團的人（{os.length}）</h3></div>
        <div className="card">{os.map((o) => <div key={o.id} className="row" style={{ marginBottom: 8 }}><Avatar user={s.users[o.userId]} size={30} /><span className="grow">{s.users[o.userId].name}</span><span className="small muted">{portions(o)} 份</span><span className="pill p-gray">{o.code}</span></div>)}</div>
        {runner && !mine && <div className="tip tip-sky mt12"><span>ℹ️</span><span>這團已由 {runner.name} 負責。</span></div>}
      </div>
      <div className="footer">
        {!runner && <button className="btn btn-primary" onClick={() => { actions.claim(b.id); nav.replace('claimDone', { id: b.id }) }}>{b.plan === 1 ? '我來當負責人' : '我順路，我接'}</button>}
        {mine && b.status === 'open' && b.plan === 1 && <button className="btn btn-dark" onClick={() => { actions.jump('cutoff'); toast('⏩ 快轉到 23:35，已截單') }}>⏩ 快轉到 23:30 截單</button>}
        {mine && b.status === 'open' && b.plan === 2 && <button className="btn btn-dark" onClick={() => { actions.setBatch(b.id, { status: 'closed' }); toast('已截單，清單整理好了') }}>提前截單</button>}
        {mine && ['closed', 'buying'].includes(b.status) && <button className="btn btn-primary" onClick={() => nav.go('shopping', { id: b.id })}>📋 看採買清單</button>}
        {mine && b.status === 'arrived' && <button className="btn btn-mint" onClick={() => nav.go('verifyList', { id: b.id })}>🎫 逐筆核銷取餐碼</button>}
      </div>
    </div>
  )
}

/* ---------------- 03 負責人確認 ---------------- */
export function ClaimDone() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const st = STORES[b.storeId]
  return (
    <div style={{ paddingBottom: 150 }}>
      <Confetti />
      <div className="result" style={{ paddingTop: 30 }}><div className="badge pop" style={{ background: 'var(--mint-l)' }}>🤝</div><h2>你是{st.name}團的負責人</h2><p className="muted">已通知 {ordersOf(s, b.id).length} 位跟團的同學</p></div>
      <div className="pad mt16"><div className="card">
        <b>接下來這樣做</b>
        {[['📋', b.plan === 1 ? '23:30 截單後收到採買清單' : '截單後收到採買清單'], ['📞', st.method === '電話訂餐' ? '打電話給店家，報清單上的品項' : '到店排隊，照清單點'], ['🛍️', '請店家每份分袋，貼上取餐碼'], ['📍', `${b.eta} 前送到商七，拍照後逐筆核銷`]].map(([e, t], i) => (
          <div key={i} className="row mt12"><span className="pill p-ink" style={{ width: 26, justifyContent: 'center', padding: 4 }}>{i + 1}</span><span style={{ fontSize: 20 }}>{e}</span><span className="small">{t}</span></div>
        ))}
      </div></div>
      <div className="footer"><button className="btn btn-primary" onClick={() => nav.replace('taskDetail', { id: b.id })}>好，看任務</button></div>
    </div>
  )
}

/* ---------------- 04 採買清單 ---------------- */
export function Shopping() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const st = STORES[b.storeId]
  const [tab, setTab] = useState('sum')
  const agg = aggregate(s, b.id)
  const os = ordersOf(s, b.id)
  const n = batchPortions(s, b.id)
  return (
    <div style={{ paddingBottom: 200 }}>
      <Top title="採買清單" right={<span className={'pill ' + STATUS[b.status][1]}>{STATUS[b.status][0]}</span>} />
      <div className="pad">
        <div className="tabs"><button className={tab === 'sum' ? 'on' : ''} onClick={() => setTab('sum')}>彙整（到店唸這個）</button><button className={tab === 'each' ? 'on' : ''} onClick={() => setTab('each')}>每人明細</button></div>
        {tab === 'sum' ? <>
          <div className="shop-big mt16">
            <div className="row between small" style={{ opacity: 0.7, marginBottom: 6 }}><span>{st.emoji} {st.name}・共 {n} 份</span><span>每份分袋＋貼碼</span></div>
            {agg.map((a) => (
              <div key={a.item.id}>
                <div className="line"><span>{a.item.name}</span><span>× {a.qty}</span></div>
                {a.notes.map((x, i) => <div key={i} className="note">⚠️ 其中 1 份：{x.note}（{x.who}）</div>)}
              </div>
            ))}
            <div className="dash" style={{ borderColor: 'rgba(255,255,255,.2)' }} />
            <div className="row between"><span style={{ opacity: 0.7 }}>預估餐費</span><b style={{ fontSize: 22 }}>NT${money(s, b)}</b></div>
          </div>
          <div className="row mt12" style={{ gap: 10 }}>
            <button className="btn btn-ghost grow" style={{ height: 46 }} onClick={() => toast(st.method === '電話訂餐' ? `📞 撥打 ${st.name}（示範）` : '喜記不接電話，請到店排隊')}>📞 {st.method === '電話訂餐' ? '打給店家' : '到店排隊'}</button>
            <button className="btn btn-ghost grow" style={{ height: 46 }} onClick={() => { navigator.clipboard?.writeText(agg.map((a) => `${a.item.name} x${a.qty}`).join('\n')); toast('清單已複製') }}>📋 複製清單</button>
          </div>
        </> : (
          <div className="card mt16">
            {os.map((o) => (
              <div key={o.id} className="verify-row" style={{ alignItems: 'flex-start' }}>
                <div className="vcode">{o.code}</div>
                <div className="grow">
                  <b>{s.users[o.userId].name}</b>
                  {o.items.map((i) => <div key={i.itemId} className="small">{itemOf(b.storeId, i.itemId).name} × {i.qty}{i.note && <span style={{ color: 'var(--tomato-d)' }}>　✎ {i.note}</span>}</div>)}
                  {o.swap?.state === 'ask' && <span className="pill p-sun mt8">等回覆換餐</span>}
                  {o.swap?.state === 'yes' && <span className="pill p-mint mt8">已同意換餐</span>}
                </div>
                <span className="pill p-mint">已付款</span>
              </div>
            ))}
          </div>
        )}
        {b.issue && <div className="tip tip-tomato mt12"><span>⚠️</span><span>已回報：{itemOf(b.storeId, b.issue.itemId).name}缺貨，建議換{itemOf(b.storeId, b.issue.replaceId).name}，等同學回覆中。</span></div>}
        <div className="tip tip-sun mt12"><span>🛍️</span><span>請店家每份分開裝袋，貼上取餐碼（{os.map((o) => o.code).join('、')}）。袋子上不寫名字。</span></div>
      </div>
      <div className="footer">
        {b.status === 'closed' && <button className="btn btn-primary" onClick={() => { actions.startBuying(b.id); toast('已通知大家：開始點餐了') }}>🏃 我出發了，開始點餐</button>}
        {b.status === 'buying' && <>
          <div className="row" style={{ gap: 10, marginBottom: 10 }}>
            <button className="btn btn-ghost grow" style={{ height: 46, fontSize: 14 }} onClick={() => nav.go('issue', { id: b.id })}>⚠️ 回報缺餐</button>
            <button className="btn btn-ghost grow" style={{ height: 46, fontSize: 14 }} onClick={() => nav.go('eta', { id: b.id })}>⏱ 更新送達時間</button>
          </div>
          <button className="btn btn-primary" onClick={() => nav.go('arrive', { id: b.id })}>🛍️ 買好了，送到商七</button>
        </>}
      </div>
    </div>
  )
}

/* ---------------- 05 異常回報 ---------------- */
export function Issue() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const st = STORES[b.storeId]
  const ordered = aggregate(s, b.id).map((a) => a.item.id)
  const [from, setFrom] = useState(ordered[0])
  const [to, setTo] = useState(st.menu.find((m) => m.id !== ordered[0] && m.price > 40)?.id)
  return (
    <div style={{ paddingBottom: 130 }}>
      <Top title="回報缺餐" />
      <div className="pad">
        <label className="lb" style={{ marginTop: 0 }}>哪一個賣完了？</label>
        <div className="chips">{ordered.map((id) => <button key={id} className={'chip' + (from === id ? ' on' : '')} onClick={() => setFrom(id)}>{itemOf(b.storeId, id).name}</button>)}</div>
        <label className="lb">建議換成</label>
        <div className="chips">{st.menu.filter((m) => m.id !== from && m.price > 40).map((m) => <button key={m.id} className={'chip' + (to === m.id ? ' on' : '')} onClick={() => setTo(m.id)}>{m.name} ${m.price}</button>)}</div>
        <div className="card mt16"><b className="small">會通知這些人</b>
          {ordersOf(s, b.id).filter((o) => o.items.some((i) => i.itemId === from)).map((o) => <div key={o.id} className="row mt8"><Avatar user={s.users[o.userId]} size={28} /><span className="small">{s.users[o.userId].name}・{o.code}</span></div>)}
        </div>
        <div className="tip tip-sun mt12"><span>⏱</span><span>同學有 5 分鐘回覆；不換的話系統自動取消那份並全額退款，你不用處理錢。</span></div>
      </div>
      <div className="footer"><button className="btn btn-primary" disabled={!to} onClick={() => { actions.reportIssue(b.id, from, to); toast('已通知相關同學'); nav.back() }}>送出回報</button></div>
    </div>
  )
}

/* ---------------- 09 更新送達時間 ---------------- */
export function Eta() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const [eta, setEta] = useState(b.eta)
  const opts = ['12:00', '12:05', '12:10', '12:15', '12:20', '12:30']
  return (
    <div style={{ paddingBottom: 130 }}>
      <Top title="更新送達時間" />
      <div className="pad">
        <div className="card center"><div className="muted small">原本預計</div><div style={{ fontSize: 34, fontWeight: 900 }}>{b.eta}</div></div>
        <label className="lb">新的送達時間</label>
        <div className="chips">{opts.map((t) => <button key={t} className={'chip' + (eta === t ? ' on' : '')} onClick={() => setEta(t)}>{t}</button>)}</div>
        <label className="lb">原因</label>
        <div className="chips">{['店家出餐慢', '排隊人多', '路上耽擱'].map((t) => <button key={t} className="chip">{t}</button>)}</div>
        <div className="tip tip-sky mt16"><span>📣</span><span>會推播通知所有跟團的人。延後超過 20 分鐘，同學可以選擇取消退款。</span></div>
      </div>
      <div className="footer"><button className="btn btn-primary" onClick={() => { actions.updateEta(b.id, eta); toast('已通知大家：' + eta + ' 送達'); nav.back() }}>通知大家</button></div>
    </div>
  )
}

/* ---------------- 06 送達商七 ---------------- */
export function Arrive() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const [photo, setPhoto] = useState(false)
  return (
    <div style={{ paddingBottom: 130 }}>
      <Top title="送達商七" />
      <div className="pad">
        <div className="card"><div className="row"><span style={{ fontSize: 30 }}>📍</span><div><b>{PLACE}</b><div className="small muted">放在門口取餐區，或在現場直接交給同學</div></div></div></div>
        <label className="lb">拍一張送達照片</label>
        <button className={'photo' + (photo ? ' has' : '')} style={{ width: '100%' }} onClick={() => setPhoto(true)}>{photo ? '🛍️ 照片已上傳（示範）' : '📷 點這裡拍照'}</button>
        <div className="tip tip-sun mt12"><span>⏰</span><span>送達後同學會收到推播。超過 20 分鐘沒領，系統會再提醒一次。</span></div>
      </div>
      <div className="footer"><button className="btn btn-mint" disabled={!photo} onClick={() => { actions.arrive(b.id); toast('已通知 ' + ordersOf(s, b.id).length + ' 位同學來領餐'); nav.replace('verifyList', { id: b.id }) }}>✓ 確認送達，通知大家</button></div>
    </div>
  )
}

/* ---------------- 07 逐筆取餐核銷 ---------------- */
export function VerifyList() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const os = ordersOf(s, b.id)
  const done = os.filter((o) => o.status === 'picked').length
  return (
    <div style={{ paddingBottom: 150 }}>
      <Top title="逐筆核銷" right={<span className="pill p-mint">{done}/{os.length}</span>} />
      <div className="pad">
        <div className="bar" style={{ height: 12 }}><i style={{ width: (done / os.length) * 100 + '%', background: 'var(--mint)' }} /></div>
        <div className="card mt16">
          {os.map((o) => (
            <div key={o.id} className="verify-row" style={{ opacity: o.status === 'picked' ? 0.5 : 1 }}>
              <div className="vcode">{o.code}</div>
              <div className="grow"><b>{s.users[o.userId].name}</b><div className="small muted">{o.items.map((i) => itemOf(b.storeId, i.itemId).name + '×' + i.qty).join('、')}</div></div>
              {o.status === 'picked' ? <span className="pill p-mint">✓ 已領</span> : <button className="btn btn-primary btn-sm" style={{ boxShadow: 'none' }} onClick={() => nav.go('codeInput', { id: b.id, hint: o.code })}>核銷</button>}
            </div>
          ))}
        </div>
        <div className="tip tip-sky mt12"><span>🔐</span><span>請同學報取餐碼，對得上才交餐。同學也可以自己按「我拿到了」。</span></div>
      </div>
      <div className="footer">
        <button className="btn btn-dark" onClick={() => nav.go('codeInput', { id: b.id })}>⌨️ 輸入取餐碼</button>
        <button className="btn btn-primary" disabled={done < os.length && s.clock !== 'late'} onClick={() => nav.go('settle', { id: b.id })}>{done < os.length ? (s.clock === 'late' ? '有人沒來領，先結算' : `還有 ${os.length - done} 份沒領`) : '全部領完，結算 →'}</button>
      </div>
    </div>
  )
}

/* ---------------- 14 輸入取餐碼 / 12 核銷成功 / 13 核銷失敗 ---------------- */
export function CodeInput() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const letter = STORES[b.storeId].letter
  const [code, setCode] = useState(letter)
  const press = (k) => { if (k === '⌫') setCode((c) => (c.length > 1 ? c.slice(0, -1) : c)); else if (code.length < 3) setCode(code + k) }
  const submit = () => { const r = actions.verify(b.id, code); nav.replace(r.ok ? 'verifyOk' : 'verifyFail', { id: b.id, code, reason: r.reason, oid: r.order?.id }) }
  return (
    <div style={{ paddingBottom: 30 }}>
      <Top title="輸入取餐碼" />
      <div className="pad">
        <div className="center muted small">請同學報出取餐碼{nav.p.hint && <>（提示：{nav.p.hint}）</>}</div>
        <div className="codebox">{[0, 1, 2].map((i) => <span key={i} className={code[i] ? 'f' : ''}>{code[i] || ''}</span>)}</div>
        <div className="codepad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'ABC'.includes(letter) ? letter : 'A', '0', '⌫'].map((k, i) => <button key={i} className={i === 9 || i === 11 ? 'k' : ''} onClick={() => (i === 9 ? setCode(letter) : press(k))}>{k}</button>)}
        </div>
        <button className="btn btn-mint mt16" disabled={code.length < 3} onClick={submit}>核銷</button>
      </div>
    </div>
  )
}
export function VerifyOk() {
  const nav = useNav()
  const s = useStore()
  const o = s.orders.find((x) => x.id === nav.p.oid)
  return (
    <div>
      <div className="result"><div className="badge pop" style={{ background: 'var(--mint)', color: '#fff', fontSize: 40, fontWeight: 900 }}>{nav.p.code}</div><h2>✓ 核銷成功</h2><p className="muted">交給 <b>{s.users[o.userId].name}</b>：{o.items.map((i) => itemOf(batchOf(s, o.batchId).storeId, i.itemId).name + ' × ' + i.qty).join('、')}</p></div>
      <div className="footer"><button className="btn btn-primary" onClick={() => nav.replace('codeInput', { id: nav.p.id })}>下一位</button><button className="btn btn-ghost" onClick={nav.back}>回核銷列表</button></div>
    </div>
  )
}
export function VerifyFail() {
  const nav = useNav()
  return (
    <div>
      <div className="result"><div className="badge pop" style={{ background: 'var(--tomato-l)', fontSize: 40, fontWeight: 900, color: 'var(--tomato-d)' }}>{nav.p.code}</div><h2>✕ 核銷失敗</h2><p className="muted">{nav.p.reason}</p></div>
      <div className="pad mt16"><div className="tip tip-sun"><span>💡</span><span>請同學打開 LINE 裡的取餐碼頁面確認；不要直接交餐，避免被拿錯。</span></div></div>
      <div className="footer"><button className="btn btn-primary" onClick={() => nav.replace('codeInput', { id: nav.p.id })}>重新輸入</button><button className="btn btn-ghost" onClick={nav.back}>回核銷列表</button></div>
    </div>
  )
}

/* ---------------- 08 任務結算 ---------------- */
export function Settle() {
  const nav = useNav()
  const s = useStore()
  const b = batchOf(s, nav.p.id)
  const os = ordersOf(s, b.id)
  const n = batchPortions(s, b.id)
  const noshow = os.filter((o) => o.status !== 'picked')
  const done = b.status === 'done'
  return (
    <div style={{ paddingBottom: 130 }}>
      {done && <Confetti />}
      <Top title="任務結算" />
      <div className="pad">
        <div className="card center" style={{ background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }}>
          <div className="small" style={{ opacity: 0.7 }}>這趟你賺到</div>
          <div style={{ fontSize: 54, fontWeight: 900, color: 'var(--sun)' }}>NT${n * FEE}</div>
          <div className="small">{n} 份 × NT${FEE}・另外 <b style={{ color: 'var(--sun)' }}>+{n * 3} 點</b></div>
        </div>
        <div className="card mt12">
          <div className="row between"><span className="muted small">已領取</span><b>{os.length - noshow.length} / {os.length}</b></div><div className="hr" />
          <div className="row between"><span className="muted small">送達時間</span><b>{b.eta}</b></div><div className="hr" />
          <div className="row between"><span className="muted small">送達照片</span><b>{b.photo ? '✓ 已上傳' : '—'}</b></div>
        </div>
        {noshow.length > 0 && <div className="tip tip-tomato mt12"><span>⚠️</span><span>{noshow.map((o) => s.users[o.userId].name + '（' + o.code + '）').join('、')} 沒來領：對方記 −5 點，你的服務費照樣入帳。</span></div>}
        <div className="tip tip-mint mt12"><span>💸</span><span>服務費會在今天晚上轉進你的 LINE Pay。</span></div>
      </div>
      <div className="footer">
        {done ? <button className="btn btn-primary" onClick={() => nav.reset('tasks')}>回任務總覽</button>
          : <button className="btn btn-mint" onClick={() => { actions.settle(b.id); toast('🎉 結算完成！') }}>完成任務</button>}
      </div>
    </div>
  )
}

/* ---------------- 11 許願牆 ---------------- */
export function WishWall() {
  const nav = useNav()
  const s = useStore()
  return (
    <div style={{ paddingBottom: 100 }}>
      <Top title="許願牆" noBack />
      <div className="pad">
        <div className="tip tip-sun"><span>🌠</span><span>大家想吃但還沒人開團的店。你剛好順路？回應就能開團。</span></div>
        {s.wishes.length === 0 && <div className="card center muted mt16">目前沒有願望</div>}
        {s.wishes.map((w) => (
          <div key={w.id} className="card mt12">
            <div className="row"><Avatar user={s.users[w.userId]} size={36} /><div className="grow"><b>{w.store}</b><div className="tiny muted">{s.users[w.userId].name}・{w.time}</div></div><span className="pill p-tomato">🔥 {w.plus.length + 1} 人想吃</span></div>
            <div className="small mt8">「{w.text}」</div>
            <button className="btn btn-dark btn-sm mt12" style={{ width: '100%' }} onClick={() => { actions.wishToRun(w.id); toast('已通知許願的同學'); nav.go('newRun') }}>我順路，開這團</button>
          </div>
        ))}
        <div className="tip tip-sky mt16"><span>ℹ️</span><span>試營運只開放 3 家合作店開團；其他店家的願望先用來收集需求。</span></div>
      </div>
    </div>
  )
}
