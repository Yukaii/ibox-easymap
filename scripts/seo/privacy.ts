/**
 * /privacy/: the site's privacy policy, Traditional Chinese first and English below (#en).
 *
 * Every statement here was checked against the code when it was written. Any change to analytics
 * events or their parameters (src/utils/analytics.ts), URL parameters (GA records every
 * `replaceState` URL as a page view), storage keys, third-party hosts or the availability proxy
 * must update this page and PRIVACY_UPDATED in the same change, and so does any change to what the
 * MCP Worker (workers/mcp/) receives, logs, caches or passes on. Plain HTML through the static
 * pages' shell: no analytics (headSnippet skips it), no JavaScript besides the theme.
 */
import { EVENTS, type EventName } from '../../src/utils/analytics';
import { escapeHtml, ORIGIN, PRIVACY_PATH, renderDocument, SITE_NAME, type SiteContext } from './template';

export { PRIVACY_PATH };
/** The last change to what this page says (not the build date): its sitemap <lastmod>. */
export const PRIVACY_UPDATED = '2026-12-16';

const REPO = 'https://github.com/Yukaii/ibox-easymap';
/** The MCP server's guide (the MCP section of llms.txt) */
const MCP_GUIDE = `${ORIGIN}/llms.txt`;
/** Privacy questions and deletion requests (already published on the sibling site's policy) */
export const PRIVACY_EMAIL = 'privacy@yukai.dev';

const LINKS = {
  googlePartnerSites: 'https://policies.google.com/technologies/partner-sites',
  gaOptOut: 'https://tools.google.com/dlpage/gaoptout',
  githubPrivacy: 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement',
  cartoPrivacy: 'https://carto.com/privacy',
} as const;

const a = (href: string, text: string) => `<a href="${escapeHtml(href)}">${text}</a>`;
const code = (text: string) => `<code>${escapeHtml(text)}</code>`;

/** What each event means, in both languages. A new event in EVENTS without one is a type error. */
const EVENT_TEXT: Record<EventName, { zh: string; en: string }> = {
  select_box: { zh: '打開一座 i郵箱，以及從哪裡打開', en: 'A locker was opened, and from where' },
  size_filter: { zh: '選了需要的箱格大小（any 為取消）', en: 'A locker size was chosen (any = cleared)' },
  favourite: { zh: '加入或移除常用', en: 'A locker was starred or unstarred' },
  locate: { zh: '按下「定位」的結果', en: 'The outcome of tapping "locate me"' },
  directions: { zh: '點了導航（Google 或 Apple 地圖）', en: 'A directions link was used (Google or Apple Maps)' },
  share: { zh: '分享了一座 i郵箱或本站，以及用系統分享還是複製連結', en: 'A locker or the site was shared, by the share sheet or by copying the link' },
  open_official: { zh: '點了中華郵政官方查詢網站的連結', en: "The link to Chunghwa Post's own locker finder was used" },
  search: {
    zh: '使用了搜尋：符合的 i郵箱數量的大致範圍，以及選了地區建議、某座 i郵箱、全部結果，或沒有結果',
    en: 'A search was used: a range for how many lockers matched, and whether an area suggestion, a locker, all results or nothing was picked',
  },
  language: { zh: '在選單切換語言', en: 'A language was picked in the menu' },
  pwa_install: { zh: '在 Android 上按了「安裝」，以及是否完成', en: 'The Android install prompt was used, and its outcome' },
  pwa_launch: { zh: '從主畫面開啟本站 App', en: 'The app was opened from the home screen' },
  availability_error: { zh: '打開的 i郵箱查不到即時空格（離線或上游錯誤）', en: "An open locker's live availability couldn't be fetched (offline, or an upstream error)" },
};

function eventList(lang: 'zh' | 'en'): string {
  const zh = lang === 'zh';
  const items = (Object.keys(EVENTS) as EventName[]).map((name) => {
    const params = Object.entries(EVENTS[name] as Record<string, readonly string[]>)
      .map(([param, values]) => (zh ? `${code(param)}（${values.join('、')}）` : `${code(param)} (${values.join(', ')})`))
      .join(zh ? '；' : '; ');
    const tail = params ? (zh ? `。參數：${params}` : `. Parameters: ${params}`) : '';
    return `<li>${code(name)}${zh ? '：' : ': '}${EVENT_TEXT[name][lang]}${tail}</li>`;
  });
  return `<ul>${items.join('')}</ul>`;
}

const STORAGE_KEYS = [
  ['ibox.favourites', '常用 i郵箱的編號（最多 50 個）', 'The IDs of your starred lockers (up to 50)'],
  ['ibox.sizeNeed', '上次選的箱格大小', 'The locker size you last chose'],
  ['locale', '你在選單選的語言', 'The language you picked in the menu'],
  ['theme', '你選的外觀（淺色或深色；沒有就跟隨系統）。舊版的 darkMode 會在讀取後刪除', 'The theme you picked (light or dark; none follows the system). An older darkMode key is read once and removed'],
  ['pwa-install-dismissed', '關閉安裝提示的日期（7 天內不再顯示）', 'When you closed the install prompt (it stays away for 7 days)'],
  ['pwa-installed', '已經安裝過 App', 'That you installed the app'],
] as const;

function storageList(lang: 'zh' | 'en'): string {
  const local = STORAGE_KEYS.map(([key, zh, en]) => `<li>${code(key)}${lang === 'zh' ? '：' : ': '}${lang === 'zh' ? zh : en}</li>`).join('');
  const session =
    lang === 'zh'
      ? `<li>${code('ibox.selected')}（sessionStorage，只屬於目前分頁）：目前打開的 i郵箱，讓重新整理後回到同一座；關閉分頁就清除。</li>`
      : `<li>${code('ibox.selected')} (sessionStorage, this tab only): the locker that is open, so a reload returns to it; cleared when the tab closes.</li>`;
  return `<ul>${local}${session}</ul>`;
}

const zh = () => `
<article id="zh" class="policy" lang="zh-Hant-TW">
<h1>隱私權政策</h1>
<p class="muted">最後更新：<time datetime="${PRIVACY_UPDATED}">2026 年 12 月 16 日</time> · <a href="#en" lang="en">English</a></p>
<p>${SITE_NAME}（ibox.yukai.dev）是個人維護的${a(REPO, '開源專案')}，與中華郵政無關。這一頁說明使用本站時有哪些資料被收集、誰會收到、用來做什麼，以及你可以怎麼拒絕或刪除。</p>

<section class="summary" aria-labelledby="zh-summary">
<h2 id="zh-summary">重點</h2>
<ul>
<li>不用註冊，也沒有帳號。本站沒有自己的資料庫，不在伺服器上保存任何訪客資料。</li>
<li>常用的 i郵箱、語言、外觀等設定只存在你的瀏覽器裡。</li>
<li>本站用 Google Analytics 統計使用情形（Google 處理，會使用 Cookie）。沒有廣告。</li>
<li>你的所在位置、搜尋文字和打開的 i郵箱，不會放進網址，也不會傳給 Google Analytics。</li>
</ul>
</section>

<section aria-labelledby="zh-ga">
<h2 id="zh-ga">Google Analytics（使用統計）</h2>
<p>用來了解有多少人使用、從哪裡找到本站、哪些功能有用，以改善網站。互動地圖和各縣市、鄉鎮市區、i郵箱說明頁會載入 Google Analytics；這一頁不會。</p>
<p>Google Analytics 會設定 Cookie（例如 ${code('_ga')}），並收到：</p>
<ul>
<li>你開啟的網頁網址和標題（從活動連結進來時，包含網址上的 ${code('utm_*')} 活動標記，記錄後就從網址移除）、從哪個網頁連過來、裝置、瀏覽器、螢幕大小與語言，以及 Google 依網路連線推估的大致地區。i郵箱說明頁的網址（${code('/box/<編號>/')}）就是那座 i郵箱的公開頁面。</li>
<li>網頁類型（互動地圖、縣市、鄉鎮市區或 i郵箱說明頁），以及瀏覽、捲動、停留時間和一般外部連結等自動記錄的事件。</li>
<li>下列功能事件。每個參數只能是括號裡列出的值，不會有其他內容：</li>
</ul>
${eventList('zh')}
<p><strong>不會傳送的資料：</strong>你的位置或任何座標、搜尋時輸入的文字、地址、i郵箱的名稱或編號（互動地圖裡打開的那座）、常用清單。導航連結的網址含有 i郵箱的座標和名稱，所以不會被 Google Analytics 的外部連結紀錄看到，只記錄上面的 ${code('directions')} 事件。</p>
<p>分享的連結（${code('?box=')}，你在選單選過語言時加上 ${code('?lang=')}）打開時，本站會先把它們從網址移除，再載入 Google 的程式，之後也不會再寫進網址。</p>
<p>本站的設定為：未開啟 Google 信號（跨裝置的使用者辨識）、不使用廣告個人化，逐筆的事件資料保留 2 個月（彙總後的統計報表不受此限）。Google Analytics 4 不記錄也不保存 IP 位址。Google 如何使用這些資料，請見${a(LINKS.googlePartnerSites, '「Google 如何使用合作夥伴網站或應用程式的資訊」')}。</p>
</section>

<section aria-labelledby="zh-others">
<h2 id="zh-others">其他會收到你連線的服務</h2>
<p>瀏覽器向下列服務下載內容時，對方會收到你的 IP 位址和瀏覽器資訊，這是網路運作的一般方式。本站不會另外把你的資料傳給它們。</p>
<ul>
<li><strong>GitHub Pages</strong>：託管本站的網頁和資料檔。GitHub 表示會為了安全記錄造訪者的 IP 位址（${a(LINKS.githubPrivacy, 'GitHub 隱私權聲明')}）。</li>
<li><strong>CARTO</strong>：提供底圖、地圖樣式和字型（basemaps.cartocdn.com）。和任何網路地圖一樣，瀏覽器會向它下載畫面上那一區的地圖圖塊（${a(LINKS.cartoPrivacy, 'CARTO 隱私權政策')}）。</li>
<li><strong>即時空格查詢（ibox-api.yukai.dev，架設在 Cloudflare Workers）</strong>：打開一座 i郵箱，或選了箱格大小時，瀏覽器向它詢問那些 i郵箱的即時空格；它再轉問中華郵政（ezpost.post.gov.tw）。請求只包含 i郵箱的編號，或它們所在的縣市和鄉鎮市區，不含你的位置。轉給中華郵政的只有這些內容，不含你的 IP 位址或瀏覽器資訊；本站程式也不保存這些請求。</li>
<li><strong>Google 地圖、Apple 地圖</strong>：只在你點「導航」時開啟，連結裡是 i郵箱的位置和名稱，不是你的位置。</li>
<li><strong>你分享的連結</strong>：分享 i郵箱時，連結裡有它的編號，收到連結的人和你用來傳送的 App 都看得到。</li>
</ul>
</section>

<section aria-labelledby="zh-mcp">
<h2 id="zh-mcp">給 AI 助理用的 MCP 伺服器（mcp.ibox.yukai.dev）</h2>
<p>本站另有一個唯讀的 ${a(MCP_GUIDE, 'MCP 伺服器')}（架設在 Cloudflare Workers），讓 AI 助理幫你找附近的 i郵箱和查即時空格。只有在你使用的 AI 助理連上它時才會用到，瀏覽本站不會。</p>
<ul>
<li><strong>它收到的內容：</strong>AI 助理呼叫工具時傳來的參數，例如一組座標、一段地址或地名、搜尋文字、i郵箱編號和箱格大小，以及網路連線一定會帶的 IP 位址和連線資訊。這些參數由 AI 助理決定，可能來自你的對話。</li>
<li><strong>不記錄、不保存：</strong>程式不寫任何紀錄，Cloudflare 的 Workers 紀錄功能也已關閉；不保存查詢內容，也沒有使用統計或 Cookie。為了限制每個連線的請求次數，會用 IP 位址算出一段截短的雜湊值交給 Cloudflare 的限流計數器，IP 位址本身不會被保存或傳出。</li>
<li><strong>快取與轉問中華郵政：</strong>i郵箱資料從本站下載，在 Cloudflare 暫存 1 小時。查即時空格時，它只把 i郵箱的編號，或它們所在的縣市和鄉鎮市區，轉給中華郵政（ezpost.post.gov.tw），不含座標、地址、搜尋文字或你的 IP 位址；答案在 Cloudflare 暫存 60 秒，不分使用者共用。</li>
<li>它回傳的本站連結帶有 ${code('utm_source=mcp')}，點開後 Google Analytics 會依上面的說明記錄這次造訪來自 AI 助理。</li>
</ul>
</section>

<section aria-labelledby="zh-local">
<h2 id="zh-local">只存在你裝置上的資料</h2>
<p>下列資料存在瀏覽器的儲存空間（localStorage），不會傳到任何伺服器：</p>
${storageList('zh')}
<ul>
<li><strong>定位：</strong>只有你允許時才讀取，只在瀏覽器裡用來移動地圖、標出你的位置和計算距離，本站不會把座標傳到任何地方。</li>
<li><strong>離線快取：</strong>網站程式和 i郵箱資料存在瀏覽器的快取裡，讓沒有網路時也能查詢。即時空格只暫存在記憶體裡 60 秒。</li>
</ul>
</section>

<section aria-labelledby="zh-choices">
<h2 id="zh-choices">如何拒絕或刪除</h2>
<ul>
<li><strong>刪除本機資料：</strong>在瀏覽器設定裡清除 ibox.yukai.dev 的 Cookie 和網站資料。這也會刪除你的常用清單。若已加到主畫面，移除這個 App 即可。</li>
<li><strong>停止定位：</strong>拒絕定位權限，或之後在瀏覽器設定裡撤銷。</li>
<li><strong>不讓 Google Analytics 收集：</strong>安裝 ${a(LINKS.gaOptOut, 'Google Analytics 停用外掛程式')}，或使用會封鎖追蹤的瀏覽器或外掛。封鎖後本站仍可正常使用。</li>
</ul>
</section>

<section aria-labelledby="zh-changes">
<h2 id="zh-changes">變更與聯絡方式</h2>
<p>內容有變更時會更新上方的日期，每次修改都可以在 ${a(`${REPO}/commits/main/scripts/seo/privacy.ts`, 'GitHub 的修改紀錄')}查看。</p>
<p>隱私權相關問題，請寄信到 ${a(`mailto:${PRIVACY_EMAIL}`, PRIVACY_EMAIL)}。一般問題也可以到 ${a(`${REPO}/issues`, 'GitHub Issues')} 留言（公開，請不要留下個人資料）。</p>
</section>
</article>`;

const en = () => `
<article id="en" class="policy" lang="en">
<h1>Privacy policy</h1>
<p class="muted">Last updated: <time datetime="${PRIVACY_UPDATED}">16 December 2026</time> · <a href="#zh" lang="zh-Hant-TW">中文版</a></p>
<p>iBox Map Taiwan (ibox.yukai.dev) is an ${a(REPO, 'open-source project')} run by one person, not affiliated with Chunghwa Post. This page explains what data is collected when you use it, who receives it and why, and how to refuse or delete it. If the two versions differ, the Chinese version above applies.</p>

<section class="summary" aria-labelledby="en-summary">
<h2 id="en-summary">In short</h2>
<ul>
<li>No sign-up and no accounts. The site has no database of its own and keeps nothing about visitors on a server.</li>
<li>Starred lockers and settings such as language and theme stay in your browser.</li>
<li>The site uses Google Analytics to count usage (run by Google, uses cookies). There are no ads.</li>
<li>Your location, what you search for and the locker you open are not put in the page address and are not sent to Google Analytics.</li>
</ul>
</section>

<section aria-labelledby="en-ga">
<h2 id="en-ga">Google Analytics (usage statistics)</h2>
<p>Used to learn how many people use the site, how they found it and which features help, so it can be improved. The interactive map and the county, district and locker pages load Google Analytics; this page doesn't.</p>
<p>Google Analytics sets cookies (such as ${code('_ga')}) and receives:</p>
<ul>
<li>The address and title of the page you open (including ${code('utm_*')} campaign tags if you arrived from a campaign link; they are removed from the address once recorded), the page that linked to it, your device, browser, screen size and language, and an approximate region Google infers from your connection. A locker page's address (${code('/box/<ID>/')}) is that locker's public page.</li>
<li>The kind of page (the map, or a county, district or locker page), and automatic page view, scroll, engagement and general outbound-link events.</li>
<li>These feature events. Each parameter can only take the values listed in brackets, nothing else:</li>
</ul>
${eventList('en')}
<p><strong>Never sent:</strong> your location or any coordinates, the text you type into search, addresses, the name or ID of the locker you open in the map, or your starred list. Directions links hold the locker's coordinates and name, so they are kept from Google Analytics' outbound-link tracking; only the ${code('directions')} event above is recorded.</p>
<p>When a shared link (${code('?box=')}, plus ${code('?lang=')} if the sharer picked a language) opens, the site removes them from the address before Google's code loads, and never writes them back.</p>
<p>This site's Google Analytics has Google signals (cross-device identification) and ad personalisation turned off, and keeps event-level data for 2 months (aggregated reports are not affected). Google Analytics 4 does not log or store IP addresses. For how Google uses this data, see ${a(LINKS.googlePartnerSites, 'How Google uses information from sites or apps that use our services')}.</p>
</section>

<section aria-labelledby="en-others">
<h2 id="en-others">Other services your browser connects to</h2>
<p>When your browser downloads something from these services, they receive your IP address and browser details, as with any website. The site sends them nothing else about you.</p>
<ul>
<li><strong>GitHub Pages</strong> hosts the site's pages and data files. GitHub says it logs visitors' IP addresses for security purposes (${a(LINKS.githubPrivacy, 'GitHub Privacy Statement')}).</li>
<li><strong>CARTO</strong> provides the base map, its style and fonts (basemaps.cartocdn.com). As with any web map, your browser requests the tiles for the area on screen (${a(LINKS.cartoPrivacy, 'CARTO privacy policy')}).</li>
<li><strong>Live availability (ibox-api.yukai.dev, on Cloudflare Workers):</strong> when you open a locker or choose a size, your browser asks it for those lockers' free compartments, and it asks Chunghwa Post (ezpost.post.gov.tw) in turn. The request holds only the lockers' IDs, or the county and district they are in, never your location. Only that is passed on to Chunghwa Post, without your IP address or browser details, and the site's code doesn't store these requests.</li>
<li><strong>Google Maps and Apple Maps</strong> open only when you tap directions. The link holds the locker's location and name, not yours.</li>
<li><strong>Links you share:</strong> a shared locker link contains its ID, which the recipient and the app you send it with can see.</li>
</ul>
</section>

<section aria-labelledby="en-mcp">
<h2 id="en-mcp">The MCP server for AI assistants (mcp.ibox.yukai.dev)</h2>
<p>The site also runs a read-only ${a(MCP_GUIDE, 'MCP server')} (on Cloudflare Workers) that AI assistants can use to find nearby lockers and check live availability. It is used only when an AI assistant you use connects to it, never when you browse the site.</p>
<ul>
<li><strong>What it receives:</strong> the arguments of each tool call, such as a pair of coordinates, an address or place name, search text, locker IDs and a size, plus the IP address and connection details every request carries. The assistant chooses the arguments, and they may come from your conversation.</li>
<li><strong>Nothing logged or stored:</strong> the code writes no logs and Cloudflare's Workers logging is turned off; queries are not stored, and there are no analytics or cookies. To limit how often each connection can call it, a truncated hash of the IP address is passed to Cloudflare's rate-limit counters; the IP address itself is not stored or passed on.</li>
<li><strong>Cache and Chunghwa Post:</strong> the locker data is downloaded from this site and kept for an hour at Cloudflare. For live availability it passes only locker IDs, or the county and district they are in, to Chunghwa Post (ezpost.post.gov.tw), never coordinates, addresses, search text or your IP address; answers are kept for 60 seconds at Cloudflare and shared by everyone.</li>
<li>Links to this site in its answers carry ${code('utm_source=mcp')}, so if you open one, Google Analytics records (as described above) that the visit came from an AI assistant.</li>
</ul>
</section>

<section aria-labelledby="en-local">
<h2 id="en-local">What stays on your device</h2>
<p>These are kept in your browser's storage (localStorage) and are never sent to a server:</p>
${storageList('en')}
<ul>
<li><strong>Your location</strong> is read only if you allow it, and used only in your browser, to move the map, show where you are and measure distances. The site doesn't send the coordinates anywhere.</li>
<li><strong>The offline cache</strong> holds the app and the locker data, so you can look things up without a connection. Live availability is kept in memory for 60 seconds only.</li>
</ul>
</section>

<section aria-labelledby="en-choices">
<h2 id="en-choices">How to refuse or delete</h2>
<ul>
<li><strong>Delete local data:</strong> clear cookies and site data for ibox.yukai.dev in your browser settings. This also deletes your starred lockers. If you added the site to your home screen, remove the app.</li>
<li><strong>Stop location access:</strong> deny the permission, or revoke it later in your browser settings.</li>
<li><strong>Stop Google Analytics:</strong> install the ${a(LINKS.gaOptOut, 'Google Analytics opt-out browser add-on')}, or use a browser or extension that blocks trackers. The site still works when it is blocked.</li>
</ul>
</section>

<section aria-labelledby="en-changes">
<h2 id="en-changes">Changes and contact</h2>
<p>When this policy changes, the date above is updated. Every change can be seen in ${a(`${REPO}/commits/main/scripts/seo/privacy.ts`, 'the history on GitHub')}.</p>
<p>For privacy questions, email ${a(`mailto:${PRIVACY_EMAIL}`, PRIVACY_EMAIL)}. General questions can also go to ${a(`${REPO}/issues`, 'GitHub Issues')} (public: please don't include personal details).</p>
</section>
</article>`;

export function privacyPage(site: SiteContext): { path: string; html: string } {
  const title = `隱私權政策 · Privacy policy｜${SITE_NAME}`;
  const description = 'ｉ郵箱地圖收集哪些資料、誰會收到、只存在你裝置上的資料，以及如何拒絕或刪除。What iBox Map Taiwan collects, who receives it, and how to opt out.';
  const crumbs = [
    { name: SITE_NAME, path: '/' },
    { name: '隱私權政策', path: PRIVACY_PATH },
  ];
  const webPage = {
    '@type': 'WebPage',
    name: title,
    url: ORIGIN + PRIVACY_PATH,
    inLanguage: ['zh-TW', 'en'],
    dateModified: PRIVACY_UPDATED,
    isPartOf: { '@id': `${ORIGIN}/#website` },
  };
  return {
    path: PRIVACY_PATH,
    html: renderDocument({ kind: 'privacy', path: PRIVACY_PATH, title, description, crumbs, jsonLd: [webPage] }, site, zh() + en()),
  };
}
