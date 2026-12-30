This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## 永續金融法規資料庫

從「永續財務資訊 → 永續金融法規資料庫」進入 `/finance_information/regulation_database`，原有的「永續財務相關法規」清單仍可使用。訪客可搜尋、篩選、切換列表與時間軸、開啟法規詳情與官方文件。網頁只載入已匯出的資料，不需要資料庫連線、管理服務連線或帳號。

查詢支援名稱、全稱、編號、來源、分類、國際地區、系列、狀態與強制性複選、年度或日期區間。日期可切換生效或通過，依資料庫規則以當年或當月首日比對不完整日期，畫面維持原精度。列表可按日期、名稱、編號或更新時間排序，支援每頁 20、50、100 筆和直接跳頁。查詢條件與頁碼保留在網址中，詳情可切換同系列法規。

### 本機預覽

使用 Node.js 22，在網站目錄執行 `npm ci` 與 `npm run dev -- --hostname 127.0.0.1`，再開啟 [法規資料庫](http://127.0.0.1:3000/finance_information/regulation_database)。已附上公開資料檔，預覽時不必執行同步。

### 更新公開資料

已有完整的公開版 `data.json` 時，可直接依照[官網 JSON 維護與發布手冊](docs/regulations-json-guide.md)的三步驟，在 GitHub 網頁上換檔、預覽及發布。需要從內部系統重新匯出時，請依下列步驟操作。

1. 在內網管理系統完成資料維護。請先確認待公開的名稱、全稱、分類及所連結的文件可供公眾查閱。
2. 於能存取該管理系統的電腦，在網站目錄執行 `npm run regulations:sync`。預設讀取 `http://127.0.0.1:8080`，若管理服務在其他內網位址，使用 `npm run regulations:sync -- http://內網主機:8080`。
3. 檢查 `src/app/finance_information/regulation_database/data.json` 的差異，尤其是新增的文件網址。執行 `npm run regulations:test`、`npm run lint` 與 `npm run build`。
4. 確認內容後依網站既有流程發佈。內網資料變更或移入回收站後，須再次同步及發佈，公開網站才會更新。不要將管理 API 反向代理到公開網域。

同步工具以 GET 讀取選單與法規，納入所有未刪除的法規。內部核對標記與原因不公開。僅公開官方文件，排除其他相關連結、QuickConnect 網址、團隊網址、內部備註、操作者、修訂紀錄與內部 ID。頁面日期是已收錄法規最近一次修改的臺灣日期。時間軸可切換主要與自訂版本，沿用各版的顯示設定。卡片依日期定位，預設上下均排。切換「按來源分排」可讓國際在上、臺灣在下，並優先沿用已儲存的位置。卡片頂端色條表示強制程度，圓點表示法規狀態。拖曳空白處可以平移，Ctrl＋滾輪或加減按鈕可以縮放，卡片位置不可拖曳。點「官」可開啟文件，同類別有多個連結時可從詳情選取。缺少所選日期的項目列於畫布下方。原有的靜態法規清單獨立維護。
