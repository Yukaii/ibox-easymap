import { useEffect, useMemo, useState } from 'react';
import Map from './Map';
import type { IBoxBoxLocation } from './types';
import { fetchBoxAvailability } from './api';
import { Search, Moon, Sun, Info, X, MapPin, Package, ChevronDown, ArrowUpRight, Navigation, RotateCcw, Filter } from 'lucide-react';
import './index.css';

export function App() {
  const [boxes, setBoxes] = useState<IBoxBoxLocation[]>([]);
  const [filteredBoxes, setFilteredBoxes] = useState<IBoxBoxLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    if (saved !== null) return saved === 'true';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [showInfo, setShowInfo] = useState(false);
  const [selectedCounty, setSelectedCounty] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [counties, setCounties] = useState<string[]>([]);
  const [skipNextFit, setSkipNextFit] = useState(false);
  const [fitSignal, setFitSignal] = useState(0);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const regions = useMemo(() => {
    if (selectedCounty === 'all') return [];
    return [...new Set(
      boxes
        .filter((box) => box.country === selectedCounty)
        .map((box) => box.city)
    )].sort();
  }, [boxes, selectedCounty]);

  const clearFilters = () => {
    setSkipNextFit(true);
    setSelectedCounty('all');
    setSelectedRegion('all');
    setSearchTerm('');
  };


  useEffect(() => {
    localStorage.setItem('darkMode', darkMode.toString());
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/ibox-boxes.json');
        if (!response.ok) throw new Error('Failed to load data');
        const data: IBoxBoxLocation[] = await response.json();
        setBoxes(data);
        setFilteredBoxes(data);
        
        // Extract unique counties
        const uniqueCounties = [...new Set(data.map(box => box.country))].sort();
        setCounties(uniqueCounties);
        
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
    setSelectedRegion('all');
  }, [selectedCounty]);

  useEffect(() => {
    let filtered = boxes;
    
    // Filter by county
    if (selectedCounty !== 'all') {
      filtered = filtered.filter(box => box.country === selectedCounty);
    }

    // Filter by region (town/city)
    if (selectedRegion !== 'all') {
      filtered = filtered.filter(box => box.city === selectedRegion);
    }
    
    // Filter by search term
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter((box) =>
        box.ADMName.toLowerCase().includes(search) ||
        box.country.toLowerCase().includes(search) ||
        box.city.toLowerCase().includes(search) ||
        box.address.toLowerCase().includes(search) ||
        box.AllAddress.toLowerCase().includes(search)
      );
    }
    
    setFilteredBoxes(filtered);

    if (skipNextFit) {
      setSkipNextFit(false);
    } else {
      setFitSignal((signal) => signal + 1);
    }
  }, [searchTerm, boxes, selectedCounty, selectedRegion, skipNextFit]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setShowInfo(false);
      }
    }

    if (showInfo) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showInfo]);

  return (
    <div className="flex flex-col h-screen w-full bg-white dark:bg-black">
      {/* Navbar */}
      <nav className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 dark:border-neutral-800 dark:bg-black" style={{ paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            <h1 className="text-base font-bold text-black dark:text-white sm:text-lg">
              ｉ郵箱地圖
            </h1>
          </div>
          <span className="hidden text-xs text-neutral-500 dark:text-neutral-400 sm:inline">
            {filteredBoxes.length.toLocaleString()} / {boxes.length.toLocaleString()} 個據點
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors sm:hidden ${
              isMobileFiltersOpen
                ? 'border-teal-500 bg-teal-50 text-teal-600 dark:border-teal-400 dark:bg-teal-950 dark:text-teal-400'
                : 'border-neutral-300 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-800'
            }`}
            aria-label="篩選與搜尋"
            aria-pressed={isMobileFiltersOpen}
          >
            <Filter className="h-4 w-4" />
          </button>
          <button
            onClick={() => setShowInfo(!showInfo)}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              showInfo 
                ? 'border-teal-500 bg-teal-50 text-teal-600 dark:border-teal-400 dark:bg-teal-950 dark:text-teal-400' 
                : 'border-neutral-300 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-800'
            }`}
            aria-label="資訊"
            aria-haspopup="dialog"
            aria-pressed={showInfo}
          >
            <Info className="h-4 w-4" />
          </button>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-300 text-neutral-600 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-800"
            aria-label="切換深色模式"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Filter Bar */}
      <div 
        className={`border-b border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950 sm:static sm:block sm:shadow-none sm:z-auto ${
          isMobileFiltersOpen ? 'absolute left-0 right-0 top-[61px] z-20 shadow-lg' : 'hidden'
        }`}
        style={{ paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3">
              {/* County Filter */}
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-neutral-400 hidden sm:block" />
                <div className="relative w-full sm:w-auto">
                  <select
                    value={selectedCounty}
                    onChange={(e) => setSelectedCounty(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-neutral-300 bg-white px-3 pr-10 py-2.5 text-sm text-black transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-neutral-700 dark:bg-black dark:text-white sm:w-auto"
                  >
                    <option value="all">全部縣市</option>
                    {counties.map(county => (
                      <option key={county} value={county}>{county}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 dark:text-neutral-500" />
                </div>
              </div>

              {/* Region Filter */}
              <div className="flex items-center gap-2">
                <Navigation className="h-4 w-4 text-neutral-400 hidden sm:block" />
                <div className="relative w-full sm:w-auto">
                  <select
                    value={selectedRegion}
                    onChange={(e) => setSelectedRegion(e.target.value)}
                    disabled={regions.length === 0}
                    className={`w-full appearance-none rounded-lg border border-neutral-300 bg-white px-3 pr-10 py-2.5 text-sm text-black transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-neutral-700 dark:bg-black dark:text-white sm:w-auto ${
                      regions.length === 0 ? 'cursor-not-allowed opacity-70 text-neutral-400 dark:text-neutral-500' : ''
                    }`}
                  >
                    <option value="all">{selectedCounty === 'all' ? '先選縣市' : '全部鄉鎮市區'}</option>
                    {regions.map(region => (
                      <option key={region} value={region}>{region}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 dark:text-neutral-500" />
                </div>
              </div>
            </div>

            {/* Mobile count */}
            <span className="text-xs text-neutral-500 dark:text-neutral-400 sm:hidden">
              顯示 {filteredBoxes.length.toLocaleString()} / {boxes.length.toLocaleString()} 個據點
            </span>
          </div>

          {/* Search Input (right on desktop) */}
          <div className="relative flex w-full sm:max-w-md items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="搜尋郵箱名稱、地址..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-white py-2.5 pl-10 pr-4 text-sm text-black placeholder-neutral-400 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-neutral-700 dark:bg-black dark:text-white dark:placeholder-neutral-500 dark:focus:border-teal-400"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:border-teal-300 hover:bg-teal-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-teal-500/70 dark:hover:bg-neutral-800"
            >
              <RotateCcw className="h-4 w-4" />
              清除篩選
            </button>
          </div>
        </div>
      </div>

      {/* Info Modal */}
      {showInfo && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm"
          onClick={() => setShowInfo(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-950"
            role="dialog"
            aria-modal="true"
            aria-label="關於本服務"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowInfo(false)}
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
              aria-label="關閉資訊"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300">
                <Info className="h-5 w-5" />
              </div>
              <div className="space-y-2">
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">ｉ郵箱地圖</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-300">
                  地圖資料取自中華郵政ｉ郵箱位置查詢系統。點擊地圖圖示可查看詳細資訊與當前可用箱格。
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  位置資料每月更新一次，箱格可用數量為點擊時即時查詢。
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">延伸</p>
                <div className="mt-3 space-y-2">
                  <a
                    href="https://github.com/Yukaii/ibox-easymap/"
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between rounded-lg border border-transparent bg-white px-4 py-3 text-sm font-medium text-neutral-800 transition hover:border-teal-300 hover:bg-teal-50 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:border-teal-600/60 dark:hover:bg-teal-900/40"
                  >
                    <span>GitHub 原始碼</span>
                    <ArrowUpRight className="h-4 w-4 text-neutral-400 transition group-hover:text-teal-600 dark:group-hover:text-teal-300" />
                  </a>
                  <a
                    href="https://garbage.yukai.dev/"
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between rounded-lg border border-transparent bg-white px-4 py-3 text-sm font-medium text-neutral-800 transition hover:border-teal-300 hover:bg-teal-50 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:border-teal-600/60 dark:hover:bg-teal-900/40"
                  >
                    <span>垃圾車地圖（另一個小工具）</span>
                    <ArrowUpRight className="h-4 w-4 text-neutral-400 transition group-hover:text-teal-600 dark:group-hover:text-teal-300" />
                  </a>
                </div>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">按 Esc 或點背景即可關閉此視窗。</p>
            </div>
          </div>
        </div>
      )}

      {/* Map */}
      <main className="relative flex-1 overflow-hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white dark:bg-black z-50">
            <div className="w-12 h-12 border-4 border-neutral-200 dark:border-neutral-800 border-t-teal-600 dark:border-t-teal-400 rounded-full animate-spin" />
            <p className="mt-4 text-neutral-600 dark:text-neutral-400">載入中...</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white dark:bg-black z-50">
            <p className="text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}
        {!loading && !error && (
          <Map 
            boxes={filteredBoxes} 
            darkMode={darkMode}
            onFetchAvailability={fetchBoxAvailability}
            fitSignal={fitSignal}
          />
        )}
      </main>
    </div>
  );
}

export default App;
