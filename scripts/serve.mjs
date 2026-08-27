import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { exec } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");

const isWatchMode = process.argv.includes("--watch");
let PORT = parseInt(process.env.PORT || "3000", 10);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".yaml": "text/yaml; charset=utf-8",
  ".yml": "text/yaml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".map": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
};

// 執行完整建置 (編譯所有模組並更新 dist/)
function buildAll() {
  return new Promise((resolve, reject) => {
    console.log("\x1b[36m[TypeSpec]\x1b[0m 正在執行多模組編譯與打包 (node scripts/build.mjs)...");
    const env = {
      ...process.env,
      PATH: `${path.join(rootDir, "node_modules", ".bin")}:${process.env.PATH || ""}`,
    };
    exec("node scripts/build.mjs", { cwd: rootDir, env }, (error, stdout, stderr) => {
      if (error) {
        console.error("\x1b[31m[編譯錯誤]\x1b[0m", stderr || stdout || error.message);
        reject(error);
      } else {
        console.log("\x1b[32m[編譯成功]\x1b[0m 所有 API 規格編譯與靜態包更新完成！");
        resolve(stdout);
      }
    });
  });
}

// 建立靜態伺服器 (服務 dist/)
const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  let reqPath = decodeURI(req.url.split("?")[0]);
  if (reqPath === "/") reqPath = "/index.html";

  const filePath = path.join(distDir, reqPath);

  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`404 Not Found: ${reqPath}`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || "application/octet-stream";

    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-cache, no-store, must-revalidate",
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  });
});

async function start() {
  try {
    await buildAll();
  } catch {
    console.log("\x1b[33m[提示]\x1b[0m 初始建置遇到問題，請確認 node_modules 依賴已安裝。");
  }

  server.listen(PORT, () => {
    console.log("\n=======================================================");
    console.log("  🚀 \x1b[1m\x1b[35mSample API 文件伺服器已啟動 (Local Dev)\x1b[0m");
    console.log("=======================================================");
    console.log(`  🌐 \x1b[32m門戶首頁\x1b[0m    : \x1b[4mhttp://localhost:${PORT}\x1b[0m`);
    console.log(`  📝 \x1b[36mSample API\x1b[0m  : \x1b[4mhttp://localhost:${PORT}/sample/index.html\x1b[0m`);
    console.log("=======================================================\n");

    if (isWatchMode) {
      console.log("\x1b[33m[Watch 模式]\x1b[0m 正在監聽 src/ 下所有 .tsp 檔案變更...");
      const srcDir = path.join(rootDir, "src");
      let debounceTimer = null;
      fs.watch(srcDir, { recursive: true }, (eventType, filename) => {
        if (filename && filename.endsWith(".tsp")) {
          clearTimeout(debounceTimer);
          debounceTimer = setTimeout(async () => {
            console.log(`\n\x1b[33m[變更偵測]\x1b[0m 偵測到 ${filename} 變更，重新編譯全模組中...`);
            try {
              await buildAll();
            } catch {}
          }, 300);
        }
      });
    }
  });

  server.on("error", (e) => {
    if (e.code === "EADDRINUSE") {
      PORT++;
      server.listen(PORT);
    } else {
      console.error(e);
    }
  });
}

start();
