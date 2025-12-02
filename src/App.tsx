import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APITester } from "./APITester";
import { useEffect, useState } from 'react';
import Map from './Map';
import type { IPostBox } from './types';
import { Search, Moon, Sun, Info } from 'lucide-react';

export function App() {
  const [boxes, setBoxes] = useState<IPostBox[]>([]);
  const [filteredBoxes, setFilteredBoxes] = useState<IPostBox[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    if (saved !== null) return saved === 'true';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    localStorage.setItem('darkMode', darkMode.toString());
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/ipost-boxes.json');
        if (!response.ok) throw new Error('Failed to load data');
        const data: IPostBox[] = await response.json();
        setBoxes(data);
        setFilteredBoxes(data);
        setLoading(false);
      } catch (err) {
        setError('無法載入ｉ郵箱資料，請稍後再試');
        console.error(err);
        setLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      const filtered = boxes.filter((box) =>
        box.ADMName.toLowerCase().includes(search) ||
        box.country.toLowerCase().includes(search) ||
        box.city.toLowerCase().includes(search) ||
        box.address.toLowerCase().includes(search) ||
        box.AllAddress.toLowerCase().includes(search)
      );
      setFilteredBoxes(filtered);
    } else {
      setFilteredBoxes(boxes);
    }
  }, [searchTerm, boxes]);

  return (
    <div className="flex flex-col h-screen w-full bg-white dark:bg-black">
      {/* Navbar */}
      <nav className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 dark:border-neutral-800 dark:bg-black">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-black dark:text-white">
            台灣ｉ郵箱地圖
          </h1>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {filteredBoxes.length} / {boxes.length} 個箱櫃
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowInfo(!showInfo)}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-neutral-300 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
            aria-label="資訊"
          >
            <Info className="h-5 w-5" />
          </button>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-neutral-300 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
            aria-label="切換深色模式"
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Search Bar */}
      <div className="border-b border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="搜尋郵箱名稱、地址..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 bg-white py-2 pl-10 pr-4 text-sm text-black placeholder-neutral-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-700 dark:bg-black dark:text-white dark:placeholder-neutral-500"
          />
        </div>
      </div>

      {/* Info Panel */}
      {showInfo && (
        <div className="border-b border-neutral-200 bg-blue-50 px-4 py-4 dark:border-neutral-800 dark:bg-blue-950/30">
          <div className="space-y-2 text-sm">
            <p className="text-neutral-700 dark:text-neutral-300">
              <strong>資料來源:</strong> 中華郵政ｉ郵箱位置查詢系統
            </p>
            <p className="text-neutral-700 dark:text-neutral-300">
              <strong>更新時間:</strong> {new Date().toLocaleDateString('zh-TW')}
            </p>
            <p className="text-neutral-700 dark:text-neutral-300">
              <strong>說明:</strong> 點擊地圖上的郵箱圖示可查看詳細資訊與導航。顏色表示可用箱格數量。
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              注意：可用箱格數量為抓取時的快照，實際數量請以現場為準。
            </p>
          </div>
        </div>
      )}

      {/* Map */}
      <main className="relative flex-1 overflow-hidden">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white dark:bg-black z-50">
            <div className="w-12 h-12 border-4 border-neutral-200 dark:border-neutral-800 border-t-blue-600 dark:border-t-blue-400 rounded-full animate-spin" />
            <p className="mt-4 text-neutral-600 dark:text-neutral-400">載入中...</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white dark:bg-black z-50">
            <p className="text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}
        {!loading && !error && (
          <Map boxes={filteredBoxes} darkMode={darkMode} />
        )}
      </main>
    </div>
  );
}

export default App;
