import { pageMetadata } from "@/lib/seo";
import data from "./data.json";
import RegulationBrowser from "./RegulationBrowser";

export const metadata = pageMetadata({
  title: "永續金融法規資料庫",
  description: "查詢國際與臺灣永續金融法規、政策與準則，依生效或通過時點瀏覽時間軸與相關文件。",
  path: "/finance_information/regulation_database",
});

export default function RegulationsPage() {
  const updated = new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(data.updated));
  return <RegulationBrowser items={data.items} updated={updated} />;
}
