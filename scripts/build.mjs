import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const assetsDir = path.join(distDir, "assets");

console.log("\n=======================================================");
console.log("  📦 \x1b[1m\x1b[36m開始執行 Sample API 規格建置\x1b[0m");
console.log("=======================================================\n");

// 1. 確保 dist 目錄清空並重建
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(assetsDir, { recursive: true });

// 2. 複製本地 Scalar 獨立引擎 (共用資源)
console.log("⚡ \x1b[33m[步驟 1/3]\x1b[0m 正在複製本地 @scalar/api-reference 獨立引擎...");
const scalarSrcPath = path.join(
  rootDir,
  "node_modules",
  "@scalar",
  "api-reference",
  "dist",
  "browser",
  "standalone.js"
);

if (!fs.existsSync(scalarSrcPath)) {
  console.error("\x1b[31m[錯誤]\x1b[0m 找不到本地 @scalar/api-reference 套件，請先執行 npm install");
  process.exit(1);
}
fs.copyFileSync(scalarSrcPath, path.join(assetsDir, "scalar.js"));

// 3. 模組列表
const modules = [
  {
    key: "sample",
    name: "Sample API 範例模組",
    dir: "src/sample",
    desc: "TypeSpec 語法示範：CRUD、分頁查詢、共用 Models、錯誤回應",
    badge: "Sample",
    color: "#ec4899"
  }
];

const env = {
  ...process.env,
  PATH: `${path.join(rootDir, "node_modules", ".bin")}:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || ""}`,
};

console.log("\n🔨 \x1b[33m[步驟 2/3]\x1b[0m 正在依序編譯各業務模組 TypeSpec 規格...");

for (const mod of modules) {
  console.log(`\n  👉 正在編譯 \x1b[35m${mod.name}\x1b[0m (${mod.dir})...`);
  const modDistDir = path.join(distDir, mod.key);
  fs.mkdirSync(modDistDir, { recursive: true });

  try {
    const tspOutput = execSync(`tsp compile ${mod.dir}`, { cwd: rootDir, env, encoding: "utf-8", stdio: ["pipe","pipe","pipe"] });
    console.log("     " + tspOutput.trim().replace(/\n/g, "\n     "));
  } catch (error) {
    console.error(`\x1b[31m[編譯失敗]\x1b[0m 模組 ${mod.key} 編譯過程發生錯誤：`, error.message);
    if (error.stderr) console.error(error.stderr);
    if (error.stdout) console.error(error.stdout);
    process.exit(1);
  }

  const openapiYamlPath = path.join(rootDir, "tsp-output", "@typespec", "openapi3", "openapi.yaml");
  if (!fs.existsSync(openapiYamlPath)) {
    console.error(`\x1b[31m[錯誤]\x1b[0m 找不到 ${mod.key} 編譯後的 openapi.yaml`);
    process.exit(1);
  }

  const yamlContent = fs.readFileSync(openapiYamlPath, "utf-8");
  const parsedSpec = YAML.parse(yamlContent);
  const jsonContent = JSON.stringify(parsedSpec, null, 2);

  // 產出至 dist/{module}/
  fs.writeFileSync(path.join(modDistDir, "openapi.yaml"), yamlContent, "utf-8");
  fs.writeFileSync(path.join(modDistDir, "openapi.json"), jsonContent, "utf-8");

  // 產出自包含的 dist/{module}/index.html
  const htmlTemplate = `<!doctype html>
<html lang="zh-TW">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${parsedSpec.info?.title || mod.name} - Scalar</title>
    <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⚡</text></svg>">
    <style>
      body { margin: 0; padding: 0; }
      .back-nav {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 99999;
        background: rgba(30, 41, 59, 0.85);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(255, 255, 255, 0.15);
        color: #fff;
        padding: 8px 16px;
        border-radius: 9999px;
        text-decoration: none;
        font-size: 13px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        transition: all 0.2s ease;
      }
      .back-nav:hover {
        background: #6366f1;
        transform: translateY(-2px);
      }
    </style>
  </head>
  <body>
    <a class="back-nav" href="../index.html">← 返回 API 文件入口首頁</a>
    <script
      id="api-reference"
      type="application/json"
      data-configuration='{
        "theme": "purple",
        "darkMode": true,
        "showSidebar": true,
        "searchHotKey": "k",
        "defaultHttpClient": {
          "targetKey": "node",
          "clientKey": "fetch"
        },
        "authentication": {
          "preferredSecurityScheme": "BearerAuth",
          "http": {
            "bearer": {
              "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMDAwMSIsInVzZXJuYW1lIjoiZGVtb19vcHMiLCJleHAiOjE3Mjc0MjQwMDB9.sampleDemoTokenForTesting"
            }
          },
          "apiKey": {
            "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMDAwMSIsInVzZXJuYW1lIjoiZGVtb19vcHMiLCJleHAiOjE3Mjc0MjQwMDB9.sampleDemoTokenForTesting"
          }
        },
        "metaData": {
          "title": "${parsedSpec.info?.title || mod.name}"
        }
      }'
    >${jsonContent}</script>
    <script src="../assets/scalar.js"></script>
  </body>
</html>
`;
  fs.writeFileSync(path.join(modDistDir, "index.html"), htmlTemplate, "utf-8");
}

// 4. 產生多模組導覽首頁 dist/index.html
console.log("\n🌐 \x1b[33m[步驟 3/3]\x1b[0m 正在產生多模組 API 導航門戶 dist/index.html...");

const portalHtml = `<!doctype html>
<html lang="zh-TW">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Sample API 規格與文件門戶</title>
    <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⚡</text></svg>">
    <style>
      :root {
        --bg-color: #0b0f19;
        --card-bg: #131b2e;
        --border-color: rgba(255, 255, 255, 0.08);
        --text-primary: #f8fafc;
        --text-secondary: #94a3b8;
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        background-color: var(--bg-color);
        color: var(--text-primary);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
      }
      .container {
        max-width: 1080px;
        margin: 0 auto;
        padding: 60px 24px;
        flex: 1;
      }
      header {
        text-align: center;
        margin-bottom: 50px;
      }
      .logo-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: rgba(99, 102, 241, 0.15);
        color: #818cf8;
        padding: 6px 14px;
        border-radius: 9999px;
        font-size: 13px;
        font-weight: 600;
        margin-bottom: 16px;
        border: 1px solid rgba(99, 102, 241, 0.3);
      }
      h1 {
        font-size: 38px;
        font-weight: 800;
        letter-spacing: -0.02em;
        margin-bottom: 12px;
        background: linear-gradient(135deg, #ffffff 30%, #94a3b8 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      p.subtitle {
        color: var(--text-secondary);
        font-size: 16px;
        max-width: 600px;
        margin: 0 auto;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
        gap: 24px;
        margin-top: 40px;
      }
      .card {
        background: var(--card-bg);
        border: 1px solid var(--border-color);
        border-radius: 16px;
        padding: 28px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        text-decoration: none;
        color: inherit;
        position: relative;
        overflow: hidden;
      }
      .card:hover {
        transform: translateY(-4px);
        border-color: rgba(99, 102, 241, 0.4);
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
      }
      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;
      }
      .badge {
        font-size: 12px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 6px;
        text-transform: uppercase;
      }
      h2 {
        font-size: 20px;
        font-weight: 700;
        margin-bottom: 10px;
      }
      p.desc {
        color: var(--text-secondary);
        font-size: 14px;
        line-height: 1.6;
        margin-bottom: 24px;
        flex: 1;
      }
      .links {
        display: flex;
        gap: 12px;
        border-top: 1px solid var(--border-color);
        padding-top: 16px;
      }
      .btn {
        flex: 1;
        text-align: center;
        padding: 10px 14px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        text-decoration: none;
        transition: background 0.15s ease;
      }
      .btn-primary {
        background: #4f46e5;
        color: #ffffff;
      }
      .btn-primary:hover {
        background: #4338ca;
      }
      .btn-secondary {
        background: rgba(255, 255, 255, 0.05);
        color: var(--text-secondary);
        border: 1px solid var(--border-color);
      }
      .btn-secondary:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #fff;
      }
      footer {
        text-align: center;
        padding: 30px;
        color: #475569;
        font-size: 13px;
        border-top: 1px solid var(--border-color);
      }
    </style>
  </head>
  <body>
    <div class="container">
      <header>
        <div class="logo-badge">⚡ TypeSpec + Scalar</div>
        <h1>Sample API 規範與文件中心</h1>
        <p class="subtitle">完全本機離線化、強型別現代化 API 規格定義與互動式文件系統</p>
      </header>

      <div class="grid">
        ${modules
          .map(
            (m) => `
        <div class="card">
          <div>
            <div class="card-header">
              <span class="badge" style="background: ${m.color}22; color: ${m.color}; border: 1px solid ${m.color}44;">${m.badge}</span>
              <span style="font-size: 13px; color: #64748b;">v1.0.0</span>
            </div>
            <h2>${m.name}</h2>
            <p class="desc">${m.desc}</p>
          </div>
          <div class="links">
            <a href="./${m.key}/index.html" class="btn btn-primary">📖 開啟互動文件</a>
            <a href="./${m.key}/openapi.yaml" class="btn btn-secondary" target="_blank">YAML</a>
            <a href="./${m.key}/openapi.json" class="btn btn-secondary" target="_blank">JSON</a>
          </div>
        </div>`
          )
          .join("")}
      </div>
    </div>
    <footer>
      Sample API Documentation System &copy; 2026. All rights reserved.
    </footer>
  </body>
</html>
`;

fs.writeFileSync(path.join(distDir, "index.html"), portalHtml, "utf-8");

console.log("\n=======================================================");
console.log("  🎉 \x1b[1m\x1b[32m建置完成！輸出目錄：dist/\x1b[0m");
console.log("=======================================================");
console.log("  📁 dist/");
console.log("   ├── \x1b[36mindex.html\x1b[0m        (多模組 API 導航門戶首頁)");
console.log("   ├── \x1b[36madmin/\x1b[0m            (總後台 API 文件、openapi.yaml、openapi.json)");
console.log("   ├── \x1b[36mapp/\x1b[0m              (App 客戶端與運維 API 文件、openapi.yaml、openapi.json)");
console.log("   ├── \x1b[36mmerchant/\x1b[0m         (商戶開放 API 與控制台文件、openapi.yaml、openapi.json)");
console.log("   ├── \x1b[36msample/\x1b[0m           (Sample 示範 API 文件、openapi.yaml、openapi.json)");
console.log("   └── \x1b[36massets/scalar.js\x1b[0m  (本機離線化 Scalar 獨立渲染引擎)");
console.log("=======================================================");
console.log("  💡 您可使用 \x1b[33mnpm run preview\x1b[0m 預覽此 dist/ 靜態站點，");
console.log("     或直接將 dist/ 資料夾部署至 Nginx / Docker / S3 / 內網伺服器。\n");
