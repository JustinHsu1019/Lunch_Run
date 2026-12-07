# 午餐幫帶 Lunch Run — demo

## 直接打開
雙擊 `index.html`，用 Chrome 或 Edge 開就能用（不用安裝任何東西）。
手機測試：把 `index.html` 傳到手機用瀏覽器開，或用下面的 `npm run dev` 讓同一個 Wi-Fi 的手機連進來。

## 怎麼 demo
- 手機畫面上方的 **🎬 Demo** 可以切換「小林（跟團者）」和「阿凱（幫帶者）」，也可以快轉時間。
- 建議走法：小林預約明天海南雞飯 → 快轉「週二 23:35」→ 切成阿凱看採買清單 → 開始點餐 →（可選）回報缺餐、切回小林同意換餐 → 阿凱送達商七 → 核銷取餐碼 → 切回小林看「領到了」。
- 資料存在瀏覽器（localStorage）。要重來：控制台的「重設資料」。

## 改程式
需要 Node.js 18 以上：
```
cd source
npm install
npm run dev      # 開發模式，改了存檔會自動更新
npm run build    # 輸出單一檔案 dist/index.html
```

檔案說明：
- `src/store.js`：所有資料與動作（下單、付款、接單、核銷、結算）。之後接後端只要換這個檔案。
- `src/joiner.jsx`：跟團者畫面（對應 Figma「跟團者 01–21」）
- `src/runner.jsx`：幫帶者畫面（對應 Figma「幫帶者 01–14」）
- `src/App.jsx`：導覽、底部分頁、展示控制台、共用元件
- `src/styles.css`：視覺樣式（主色在最上面的 `:root`）

## 接後端時建議（Supabase 免費方案即可）
資料表：users、stores、batches（團）、orders、wishes、notifications。
把 `store.js` 的 `actions` 改成呼叫 Supabase，並訂閱 realtime，兩支手機就能同步看到同一筆訂單的狀態。
