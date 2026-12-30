# 永續金融法規資料庫｜官網 JSON 維護與發布手冊

## 更新網站三步驟

1. **取得最新的 `data.json`**，確認包含全部要公開的法規，且沒有內部資料。
2. **到 [GitHub 官網法規資料夾](https://github.com/sfdsmart/nccuc_sfc_web/tree/main/src/app/finance_information/regulation_database) 換檔**，上傳同名檔案，建立新分支並提出合併請求（Pull Request，簡稱 PR）。
3. **確認預覽後合併到 `main`**，等 Vercel 自動部署完成，再到[正式法規總覽](https://sfc.nccu.edu.tw/finance_information/regulation_database)核對更新結果。

## 詳細操作｜已有完整 JSON，直接用 GitHub 網頁更新

這條路徑只需要瀏覽器。完成以下三步就可以結束，不必再執行後面的本機指令。

### 第一步　核對檔案

打開[官網目前使用的資料檔](https://github.com/sfdsmart/nccuc_sfc_web/blob/main/src/app/finance_information/regulation_database/data.json)，對照新檔，確認這次要新增、修正或下架哪些法規。

- 檔名應為 `data.json`。最外層的 `items` 要保留整份公開清單。**只有新增的幾筆時，請勿直接覆蓋**，否則其他法規會從官網消失。
- 核對一筆本次異動的法規，記下名稱、欄位及預期結果，方便上線後查驗。
- 上傳前確認只保留官方文件，排除團隊文件、私人分享網址、內部備註及核對標記。提交後的內容會留在 Git 歷史中。

### 第二步　上傳檔案並提出合併請求

1. 登入 GitHub，開啟[官網法規資料夾](https://github.com/sfdsmart/nccuc_sfc_web/tree/main/src/app/finance_information/regulation_database)。確認目前分支是 `main`，資料夾內已經有 `data.json`。
2. 點 **Add file → Upload files**，將新檔拖入上傳區。只上傳 `data.json`，不要拖入整個資料夾。
3. 在提交說明寫下具體變更，例如「更新金融友善服務準則官方文件連結」。
4. 選擇建立新分支並提出 Pull Request，依畫面提示提交。建立 PR 時，確認目標倉庫為 `sfdsmart/nccuc_sfc_web`、目標分支為 `main`，再按 **Create pull request**。

### 第三步　檢查預覽、合併並驗收

1. 在 PR 的 **Files changed** 確認只有原路徑的 `data.json` 被修改。若多出第二份 JSON、其他法規大量消失或出現非預期變更，請先停止合併並核對檔案。
2. 等 Vercel 預覽完成，開啟預覽頁，搜尋第一步記下的法規，核對欄位及文件連結。若檢查失敗，先查明原因。
3. 確認無誤後，按 **Merge pull request** 或 **Squash and merge**，再確認合併。若沒有合併權限，將 PR 連結交給有權限的同學。
4. 等正式部署完成，開啟[正式法規總覽](https://sfc.nccu.edu.tw/finance_information/regulation_database)，按「重設」，核對總筆數，再查一次異動項目。若只換了官方文件網址，總筆數應維持不變，點開「官方文件」應能看到新版文件。

> **如何確認已上線？** PR 預覽只供檢查。合併後，在研究中心正式網址看到預期的變更，才算完成。

---

## 進階操作｜本機更新、欄位說明與問題排查

需要自行匯出、手動修正或在本機測試時，依第 1 至 5 節操作。若已經上線但結果有誤，可直接看第 6 節。

## 1. 找到要更新的檔案

官網的「法規總覽」和「時間軸」共用同一份公開資料檔。

```text
nccuc_sfc_web/
└── src/app/finance_information/regulation_database/
    └── data.json
```

原有「永續財務相關法規」清單獨立維護。只更新法規資料時，通常只需要提交上面這一個檔案。

| 手上有什麼 | 建議做法 |
| --- | --- |
| 同學提供的完整公開版 `data.json` | 先確認來源、涵蓋範圍及更新日期，再依第 2、3A 節替換檔案。 |
| 已更新的資料來源，尚未取得 JSON | 在可以連到指定來源的電腦，依第 2、3B 節執行官網的匯出指令。 |
| 只有一筆勘誤或一份新增文件 | 先確認來源也會同步修正。若必須先手動改官網，可依第 3C 節處理，並記下待回補事項。 |

## 2. 從正式版本建立更新分支

以下指令適用於 Windows PowerShell。先安裝 Git 與 Node.js 22，然後在官網專案根目錄開啟 PowerShell。這個目錄下應該看得到 `package.json` 和 `scripts`。

```powershell
git status --short
git remote -v
```

如果第一行列出其他修改，先保存並確認用途，再繼續。第二行用來辨認 `origin` 指向自己的 Fork 或研究中心倉庫。以下用正式網址取得最新版本，保留原本的遠端設定。

```powershell
git fetch https://github.com/sfdsmart/nccuc_sfc_web.git main
git switch -c "update/regulations-$(Get-Date -Format yyyyMMdd-HHmmss)" FETCH_HEAD
npm ci
$data = 'src/app/finance_information/regulation_database/data.json'
```

各步驟成功後再往下執行。後續指令沿用同一個 PowerShell 視窗。若重新開啟視窗，請重新設定 `$data`。

## 3. 更新 JSON，以下方式擇一

### A. 收到完整公開資料檔

用收到的檔案替換第 1 節的 `data.json`，保留原檔名與位置。確認收到的是完整清單。若只收到新增的幾筆，直接覆蓋會讓其他法規從官網消失。

### B. 用官網工具匯出

若指定的資料服務就在目前電腦的 `http://127.0.0.1:8080`，執行以下指令。

```powershell
npm run regulations:sync
```

若資料服務在另一台電腦，例如老師的電腦，請向負責同學確認服務根網址。在自己的電腦輸入 `localhost` 只會連回自己。使用下列方式指定來源，不必在網址末尾加上 `/api/v1`。

```powershell
$source = Read-Host '請輸入已確認的資料服務根網址'
npm run regulations:sync -- "$source"
```

看到「已匯出 … 筆」後，核對筆數，再進行第 4 節。工具會重新產生整份檔案，之前只在 JSON 做過的手動修改可能被覆蓋。匯出失敗時先查明原因，勿將暫存檔 `data.json.tmp` 當成正式資料。

### C. 手動修正少量內容

例如收到官方文件換址通知，可在編輯器中以法規名稱搜尋，再核對來源、編號及版次。找到該筆 `documents` 中對應的 `url`，只修改該份文件的網址，避免全檔取代。若有多份官方文件，保留其餘有效連結。

以下是單筆法規的文件欄位示意，網址為範例，不能直接上線。

```json
{
  "documents": [
    {
      "kind": "official",
      "label": null,
      "url": "https://example.org/official-document.pdf"
    }
  ]
}
```

以 UTF-8 儲存。JSON 的文字與欄位名稱使用雙引號，最後一個欄位後方不加逗號。記錄修改內容並通知來源維護同學回補，下次匯出時再核對一次。

### 常用欄位速查

| 欄位 | 維護時注意事項 |
| --- | --- |
| `items` | 全部公開法規的陣列，一筆法規或版本對應一個物件。 |
| `source`、`international`、`number` | 來源、是否屬於國際、原始編號。編號保留字串格式，例如 `"2(4)"`。 |
| `name`、`full_name` | 顯示名稱與全稱。全稱與名稱相同時，匯出工具會將全稱設為 `null`。 |
| `series`、`series_order`、`version` | 系列名稱、排序與版本。相同來源及系列名稱的項目會互相連結。 |
| `category`、`regions` | 分類與地區陣列。尚未指定地區時使用 `[]`。 |
| `status`、`symbol` | 法規狀態與卡片圓點。請沿用來源提供的對應值。 |
| `mandatory`、`color` | 強制程度與卡片頂端色條。顏色不代表法規是否生效。 |
| `passed`、`effective` | 通過及生效時點。可填 `"2026"`、`"2026.02"` 或 `"2026.02.26"`。缺少日期用 `null`，不要推測日期。 |
| `timeline` | `main` 為主要版，`copy` 為自訂版。`{"main": null}` 代表主要版可見、由系統排位。缺少該鍵代表不在該版顯示。 |
| `documents` | 僅列可公開的官方文件。無文件時使用 `[]`。 |
| `updated` | 每筆保留來源的 UTC 修改時間，最外層取所有收錄紀錄中的最新值。官網以臺灣日期顯示。不要為了顯示今天而自行改成部署時間。 |

## 4. 發布前核對

先比較資料差異，再執行檢查。若 `git diff` 進入分頁畫面，按 `q` 可退出。

```powershell
git diff --stat
git diff -- $data
$public = Get-Content -LiteralPath $data -Raw -Encoding UTF8 | ConvertFrom-Json -ErrorAction Stop
$public.items.Count
$public.items | Group-Object source | Select-Object Name, Count
npm run regulations:test
npm run lint
npm run build
```

- [ ] 筆數符合本次異動。例如只更換一份官方文件，總筆數應保持不變。不要把初次上線的筆數當成固定上限。
- [ ] 差異只包含預期內容。若整份檔案都變動，先確認來源、排序、縮排及換行格式。
- [ ] 新增或更換的官方文件可在未登入的瀏覽器開啟，內容與法規、版本一致。
- [ ] 沒有內部核對標記 `needs_review`、核對原因、團隊文件、NAS 分享網址、內部備註、操作者或憑證。**提交前就要檢查，Git 歷史也會留存資料。**
- [ ] 測試、程式碼檢查及建置通過。自動檢查無法判斷文件內容是否適合公開。

### 本機預覽

```powershell
npm run dev -- --hostname 127.0.0.1
```

開啟[本機法規總覽](http://127.0.0.1:3000/finance_information/regulation_database)。若終端機顯示其他連接埠，請改用實際連接埠。按「重設」後搜尋本次異動的法規，核對詳情與官方文件。切換時間軸，檢查通過及生效時點。預覽完成後按 Ctrl+C 停止。

## 5. 提交、合併與正式驗收

先確認 Git 使用自己的帳號。以下提交訊息以更換官方文件為例，請改成本次實際異動內容。

```powershell
git add -- $data
git diff --cached --stat
```

確認暫存區只有預期的 `data.json` 後再執行以下指令。`origin` 應指向自己有權推送的 Fork 或正式倉庫。

```powershell
git commit -m "更新永續金融法規資料庫的官方文件連結"
git push -u origin HEAD
```

1. 到 GitHub 建立 Pull Request，目標選 `sfdsmart/nccuc_sfc_web` 的 `main`，來源選剛才推送的分支。
2. 在說明寫下異動法規、筆數變化及驗收方式。確認「Files changed」只有預期的內容。
3. 等 Vercel 預覽完成，開啟預覽頁核對異動項目。依專案流程完成審查與合併。
4. 等 `main` 的正式部署成功，再開啟[研究中心官網法規頁](https://sfc.nccu.edu.tw/finance_information/regulation_database)。清除舊篩選，搜尋異動項目並實際點開官方文件。若是下架，確認原項目已查不到。
5. 在 PR 留下驗收結果，方便下一位同學追查。只看頁首的「法規最近更新」無法判斷這次部署是否成功。

## 6. 常見情況與回復方式

| 情況 | 處理方式 |
| --- | --- |
| 官網仍顯示舊內容 | 確認 PR 已合併到研究中心的 `main`，核對正式部署的提交編號，再用新視窗開啟正式網址。 |
| 總覽查得到，時間軸看不到 | 清除日期區間，檢查所選版面的 `main` 或 `copy` 鍵，再核對所選日期。缺少該日期時，項目會列於「未排入時間軸」。 |
| 卡片出現在軸線另一側 | 預設「上下均排」會自動分配位置。切換「按來源分排」可查看國際在上、臺灣在下的版面。 |
| 下次匯出後修正消失 | 比對上次 PR，確認資料來源已回補手動修改，再重新匯出。 |
| 上線後發現資料有誤 | 若只有少數欄位錯誤，從最新 `main` 建分支修正並重新發布。若整批資料錯誤，可依下方方式回復。 |
| 誤公開私人連結或憑證 | 立即通知負責人撤銷分享或停用憑證，盡速移除並重新部署。另行處理已公開的提交紀錄、預覽及快取。 |

### 回復上一份正確的 JSON

先依第 2 節從最新 `main` 建立新分支，確認沒有未保存的修改。查看檔案歷史，找出最後一份經核對的正確版本。

```powershell
git log -10 --oneline -- $data
$good = Read-Host '請輸入已確認正確的提交編號'
git diff HEAD $good -- $data
```

確認整份回復不會蓋掉其他同學後來的正確更新，才執行下一行。若會影響其他更新，請改為只修正有誤的項目。

```powershell
git restore --source=$good --worktree -- $data
```

這個指令只替換工作區的公開 JSON。重新執行第 4、5 節，完成測試、合併與正式驗收。
