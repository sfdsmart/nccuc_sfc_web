import { rename, writeFile } from "node:fs/promises";
import { collect } from "./regulations.mjs";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:8080");
if (!["http:", "https:"].includes(base.protocol)) throw new Error("請提供內網服務網址。");
const data = await collect(async (path) => {
  const response = await fetch(new URL("/api/v1/" + path, base), {
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("讀取法規失敗，HTTP " + response.status);
  return response.json();
});

const output = new URL("../src/app/finance_information/regulation_database/data.json", import.meta.url);
const temp = new URL(output.href + ".tmp");
await writeFile(temp, JSON.stringify(data, null, 2) + "\n");
await rename(temp, output);
console.log("已匯出 " + data.items.length + " 筆。請檢查公開欄位與文件網址後再發佈。");
