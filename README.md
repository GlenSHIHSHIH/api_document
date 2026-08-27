# Sample TypeSpec API 規格與互動式文件系統

本專案使用微軟 **[TypeSpec](https://typespec.io/)**（現代化 API 規格定義 DSL），搭配 **[Scalar](https://scalar.com/)** 提供現代化、完全本機離線化、零外部 CDN 依賴的互動式 API 文件。

---

## 🌟 核心特色

1. **多模組領域劃分（Domain-Driven）**：
   - 依業務需求建立獨立模組資料夾（如 `src/sample`），各模組具備獨立 Model 與 Router 定義。
2. **標準 OpenAPI 3.1.0 輸出**：
   - 支援原生 YAML 與 JSON 規格輸出。
   - 嚴格強型別檢查、DTO 封裝與通用分頁/錯誤結構定義。
3. **完全本機離線自包含靜態發布包（Standalone Bundle）**：
   - 執行 `npm run build` 自動產出 `dist/`，可直接部署至 Nginx / Docker / S3 / 內網環境。

---

## 📂 專案目錄結構

```text
openapi_github/
├── src/
│   ├── common/                  # 全域共用 Models
│   │   └── models.tsp           # ApiResponse<T>、Page<T>、ErrorResponse、PageQuery
│   │
│   └── sample/                  # 📝 範例模組（可複製作為新模組起點）
│       └── main.tsp             # 服務定義 + Models + Routes
│
├── dist/                        # 🚀 建置產出（git 忽略）
│   ├── index.html               # 門戶首頁
│   ├── sample/                  # Sample 文件、openapi.yaml、openapi.json
│   └── assets/scalar.js         # 本地離線 Scalar 引擎
│
├── scripts/
│   ├── build.mjs                # 完整建置腳本
│   ├── serve.mjs                # 本地開發 + 熱重載伺服器
│   └── preview.mjs              # dist/ 預覽伺服器
│
├── tspconfig.yaml               # TypeSpec 編譯設定 (OpenAPI 3.1.0)
└── package.json
```

---

## 🚀 常用指令

| 指令 | 說明 |
|------|------|
| `npm run build` | 完整建置所有模組，產出 `dist/` |
| `npm run build:all` | 同上（別名） |
| `npm run build:sample` | 單獨編譯 sample 模組 |
| `npm run watch:sample` | Watch 模式，`.tsp` 變更即時重編 |
| `npm run dev` | 開發伺服器（Port 3000）+ 自動 Watch |
| `npm run serve` | 開發伺服器（不 Watch） |
| `npm run preview` | 預覽 `dist/` 靜態包（Port 4173） |

---

## 📖 新增模組教學

### Step 1 — 建立模組資料夾與入口檔

在 `src/` 下建立新資料夾，例如 `src/admin/`，並新增 `main.tsp`：

```tsp
import "@typespec/http";
import "@typespec/rest";
import "../common/models.tsp";    // 引用共用 Models

using TypeSpec.Http;
using TypeSpec.Rest;

@service
@server("https://api.example.com/v1", "Production")
namespace MyApp.Admin;
```

> **命名慣例**：namespace 建議用 `專案.模組` 格式，例如 `Sample.Admin`。

---

### Step 2 — 定義 Model（資料模型）

```tsp
/** 使用者狀態列舉 */
enum UserStatus {
  Active: "active",
  Disabled: "disabled",
}

/** 使用者資料 */
model User {
  @example(1) id: int64;
  @example("alice") username: string;
  @example(UserStatus.Active) status: UserStatus;
}

/** 建立使用者請求 */
model CreateUserRequest {
  @minLength(3) @maxLength(50) @example("alice") username: string;
  @minLength(8) @example("P@ssw0rd") password: string;
}
```

---

### Step 3 — 定義 Routes（API 路由）

```tsp
@route("/users")
@tag("Users")
interface UsersInterface {

  /** 取得使用者列表（分頁） */
  @get
  @summary("取得使用者列表")
  list(...Sample.Common.PageQuery): {
    @statusCode statusCode: 200;
    @body body: Sample.Common.ApiResponse<Sample.Common.Page<User>>;
  } | {
    @statusCode statusCode: 400 | 401 | 500;
    @body body: Sample.Common.ErrorResponse;
  };

  /** 建立使用者 */
  @post
  @summary("建立使用者")
  create(@body body: CreateUserRequest): {
    @statusCode statusCode: 201;
    @body body: Sample.Common.ApiResponse<User>;
  } | {
    @statusCode statusCode: 400 | 422 | 500;
    @body body: Sample.Common.ErrorResponse;
  };

  /** 取得單一使用者 */
  @get @route("/{id}") @summary("取得使用者詳情")
  get(@path id: int64): {
    @statusCode statusCode: 200;
    @body body: Sample.Common.ApiResponse<User>;
  } | {
    @statusCode statusCode: 404 | 500;
    @body body: Sample.Common.ErrorResponse;
  };
}
```

---

### Step 4 — 在 `build.mjs` 註冊新模組

開啟 [`scripts/build.mjs`](scripts/build.mjs)，在 `modules` 陣列新增：

```js
{
  key: "admin",
  name: "Admin API",
  dir: "src/admin",
  desc: "後台管理 API",
  badge: "Admin",
  color: "#6366f1"
}
```

---

### Step 5 — 在 `package.json` 新增指令

開啟 [`package.json`](package.json)，在 `scripts` 新增：

```json
"build:admin":  "tsp compile src/admin",
"watch:admin":  "tsp compile src/admin --watch"
```

---

### Step 6 — 編譯與預覽

```bash
# 單獨編譯新模組驗證語法
npm run build:admin

# 或完整建置所有模組（含門戶首頁）
npm run build

# 啟動本地預覽
npm run preview
# 瀏覽器打開 http://localhost:4173
```

---

## 📐 `src/common/models.tsp` 共用 Models 速查

| Model / Type | 說明 | 使用範例 |
|---|---|---|
| `ApiResponse<T>` | 統一成功回應包裝 | `ApiResponse<User>` |
| `Page<T>` | 分頁資料結構 | `ApiResponse<Page<User>>` |
| `PageQuery` | 分頁請求參數（`pageNum`、`pageSize`） | `...PageQuery` spread |
| `ErrorResponse` | 統一錯誤回應（加上 `@error`） | 用於 4xx/5xx 回應 |
| `StatusResult` | 簡易操作結果（`success` + `message`） | 刪除/操作成功回傳 |
| `AppDeviceHeaders` | App 裝置 Headers | `...AppDeviceHeaders` spread |
| `AdminSecurityHeaders` | 後台安全 Headers | `...AdminSecurityHeaders` spread |

---

## 🔍 參考範例

完整可執行的範例請參考 [`src/sample/main.tsp`](src/sample/main.tsp)，包含：

- ✅ `@service` + `@server` 服務定義
- ✅ `enum` 列舉狀態
- ✅ CRUD 完整路由（GET list / POST / GET by id / PATCH / DELETE）
- ✅ 共用分頁（`Page<T>`、`PageQuery`）
- ✅ 統一錯誤回應（`ErrorResponse`）
- ✅ `@example`、`@minLength`、`@maxLength`、`@minValue`、`@maxValue` 驗證裝飾器
