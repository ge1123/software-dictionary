# Software Dictionary

[開啟軟體工程詞典](https://ge1123.github.io/software-dictionary/)

以繁體中文查英文工程名詞。可依分類或關鍵字搜尋，點詞條閱讀定義、實際情境、程式範例與雙向參照。

## 補充內容

| 工作 | 入口 |
| --- | --- |
| 查看各方案的 ER 圖與修正紀錄 | [ER 圖盤點](docs/er-diagram-audit.md) |
| 查付款逾時後的原交易 | [Kill Bill 付款逾時案例](https://ge1123.github.io/software-dictionary/guides/payment-timeout/) |
| 重現 COMMIT 後遺失 ACK | [RabbitMQ 重送案例](https://ge1123.github.io/software-dictionary/guides/rabbitmq-redelivery/) · [可執行實驗](labs/rabbitmq-redelivery/) |
| 編輯現有 SQL 詞條 | [SQL 詞庫](src/domains/sql.json) |
| 確認用詞、版面、範例及關係的寫法 | [詞條維護規範](AGENTS.md) |
| 新增領域 | 複製 [領域樣板](templates/domain.json) 到 src/domains，再加入 [領域清單](src/terms.js) |

首頁以主題索引卡進入 SQL、後端、.NET 後端、Redis、MQ、電商業務、資料結構與演算法、Infra 基礎設施及 Security 資訊安全詞庫。Security 收錄 52 個詞條入口，分為身分驗證、憑證與權杖、授權與存取控制、密碼學與請求驗證、機密管理、攻擊手法與安全風險、應用程式與供應鏈安全；Authentication 與 Authorization 沿用 Backend 既有定義。FAE、Frontend、Browser 列在規劃區；領域加入 domains 後，自動顯示可開啟的索引卡及實際詞條數。

## 開發與部署

使用 Node.js 22.12 或以上版本。

```sh
npm ci
npm run dev
```

`npm run check` 驗證詞條、範例欄位與雙向參照，`npm run build` 產生靜態站。推送以 `v` 開頭的版本 tag 會觸發 CI/CD。建置與測試通過後，GitHub Actions 會將該 tag 指向的版本部署至 GitHub Pages。

在要發布的 commit 上建立 tag，再推送到 GitHub。以下以 `v1.2.0` 為例：

```sh
git tag -a v1.2.0 -m "發布詞典 v1.2.0"
git push origin v1.2.0
```

部署成功後，[`pages-live`](https://github.com/ge1123/software-dictionary/commits/pages-live/) 指向本次上線的 commit。每次部署另保留 `pages-<run_id>-<run_attempt>` tag，方便從 Actions 執行紀錄查回該版本。
