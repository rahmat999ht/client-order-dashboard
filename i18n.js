// Languages: English (default), Japanese, Indonesian.
// The page is written in Indonesian; each key below is that source text, so Indonesian needs no table.
let LANG = 'en';
try { const s = localStorage.getItem('cod-lang'); if (['en', 'ja', 'id'].includes(s)) LANG = s; } catch (e) {}

const MONS = {
  id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ja: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
};
// One array that app.js reads; its contents are swapped when the language changes.
const MON = [...MONS[LANG]];

// key: [English, Japanese]. {0}, {1}… are values or page elements put back in each language's own word order.
const T = {
  // header
  'Client Order Dashboard 2025–2026': ['Client Order Dashboard 2025–2026', 'クライアント受注ダッシュボード 2025–2026'],
  'Tahun 2026 tercatat {0} unit order, {1} {2} dibanding 2025 ({3} unit). Klien terbesar 2026 adalah {4}, dengan {5} dari seluruh order.':
    ['2026 recorded {0} order units, {1} {2} from 2025 ({3} units). The largest client of 2026 is {4}, with {5} of all orders.',
      '2026年の受注は{0}ユニットで、2025年（{3}ユニット）から{2}{1}しました。2026年の最大クライアントは{4}で、全受注の{5}を占めています。'],
  'naik': ['up', '増加'], 'turun': ['down', '減少'],
  'Sumber: sheet History Order_2025 dan History Order_2026 di file asli, dibaca ulang setiap halaman dibuka. Satuan = kolom "Project Total". Order terakhir di data: {0}.':
    ['Source: the History Order_2025 and History Order_2026 sheets of the original file, re-read each time the page opens. Unit = the "Project Total" column. Latest order in the data: {0}.',
      '出典: 元ファイルの History Order_2025 および History Order_2026 シート（ページを開くたびに再読み込み）。単位 =「Project Total」列。データ上の最新受注日: {0}。'],

  // filters and buttons
  'Tim': ['Team', 'チーム'], 'Jenis proyek': ['Project type', '案件種別'], 'Tipe klien': ['Client type', 'クライアント区分'],
  'Filter tim': ['Team filter', 'チームで絞り込み'], 'Filter grup jenis proyek': ['Project type group filter', '案件種別グループで絞り込み'],
  'Filter tipe klien': ['Client type filter', 'クライアント区分で絞り込み'],
  'Semua tim': ['All teams', 'すべてのチーム'], 'Semua jenis': ['All types', 'すべての種別'],
  'Semua tipe klien': ['All client types', 'すべてのクライアント区分'], 'Semua bulan': ['All months', 'すべての月'],
  'Reset semua filter': ['Reset all filters', 'フィルターをリセット'],
  'Bahasa': ['Language', '言語'], 'Tema terang': ['Light theme', 'ライトテーマ'], 'Tema gelap': ['Dark theme', 'ダークテーマ'],

  // KPI tiles
  'Total order 2026': ['Total orders 2026', '2026年 受注合計'], 'Total order 2025': ['Total orders 2025', '2025年 受注合計'],
  '{0} vs 2025': ['{0} vs 2025', '2025年比 {0}'], 'Jan–Des 2025': ['Jan–Dec 2025', '2025年1月〜12月'],
  'Klien aktif 2026': ['Active clients 2026', '2026年 アクティブクライアント数'], '2025: {0} klien': ['2025: {0} clients', '2025年: {0}社'],
  'Rata-rata per bulan 2026': ['Monthly average 2026', '2026年 月平均'], '2025: {0} per bulan': ['2025: {0} per month', '2025年: 月{0}'],
  'Bulan tertinggi 2026': ['Peak month 2026', '2026年 最多月'], '{0} unit': ['{0} units', '{0}ユニット'],

  // charts
  'Order per bulan: 2025 vs 2026': ['Orders per month: 2025 vs 2026', '月別受注数: 2025年 vs 2026年'],
  'Total unit order setiap bulan. Arahkan kursor ke grafik untuk melihat angka dan perubahannya.':
    ['Total order units each month. Hover over the chart to see the figures and the change.', '各月の受注ユニット合計。グラフにカーソルを合わせると数値と増減が表示されます。'],
  'Grafik garis total order per bulan, 2025 dibandingkan 2026': ['Line chart of total orders per month, 2025 compared with 2026', '月別受注合計の折れ線グラフ（2025年と2026年の比較）'],
  '(s.d. {0})': ['(to {0})', '（{0}まで）'], 'Perubahan': ['Change', '増減'],
  'Jenis proyek: 2025 vs 2026': ['Project types: 2025 vs 2026', '案件種別: 2025年 vs 2026年'],
  'Klik salah satu jenis untuk memfilter seluruh dashboard. Klik lagi untuk membatalkan.':
    ['Click a type to filter the whole dashboard. Click again to clear.', '種別をクリックするとダッシュボード全体が絞り込まれます。もう一度クリックすると解除されます。'],
  'Grafik batang jenis proyek, 2025 dibandingkan 2026': ['Bar chart of project types, 2025 compared with 2026', '案件種別の棒グラフ（2025年と2026年の比較）'],
  'Tidak ada order untuk filter ini.': ['No orders for this filter.', 'このフィルターに該当する受注はありません。'],
  '({0} dari 2026)': ['({0} of 2026)', '（2026年の{0}）'],
  'Rincian jenis proyek': ['Project type breakdown', '案件種別の内訳'],
  'Semua jenis proyek seperti tertulis di sheet History, diurutkan dari order 2026 terbanyak.':
    ['Every project type as written in the History sheets, sorted by most 2026 orders.', 'Historyシートに記載されたすべての案件種別。2026年の受注が多い順。'],
  'Grup': ['Group', 'グループ'],
  'Data gagal dimuat.': ['Could not load the data.', 'データを読み込めませんでした。'], 'Memuat data…': ['Loading data…', 'データを読み込み中…'],

  // project type groups (this dashboard's own grouping)
  'Biaya Tambahan': ['Extra fees', '追加費用'], 'Movie & Animasi': ['Movie & Animation', '動画・アニメーション'],
  'Homestaging': ['Homestaging', 'ホームステージング'], 'Pamflet': ['Pamphlet', 'パンフレット'], 'Foto': ['Photo', '写真撮影'],
  'Solar': ['Solar', 'ソーラー'], 'Ilustrasi & Gambar': ['Illustration & Drawings', 'イラスト・図面'], 'Lainnya': ['Other', 'その他'],
  '(kosong)': ['(empty)', '（空欄）'],

  // client trend card
  'Naik-turun order per klien per bulan': ['Order ups and downs per client per month', 'クライアント別・月別の受注推移'],
  'Warna sel menunjukkan bulan tersibuk klien itu sendiri (makin gelap, makin banyak order). Status membandingkan Okt–Des 2026 dengan Jul–Sep 2026. Klik nama klien untuk melihat detailnya.':
    ['Cell colour shows each client\'s own busiest months (darker means more orders). Status compares Oct–Dec 2026 with Jul–Sep 2026. Click a client name to see its details.',
      'セルの色は、そのクライアント自身の受注が多い月を示します（濃いほど多い）。ステータスは2026年10〜12月と7〜9月を比較しています。クライアント名をクリックすると詳細が表示されます。'],
  'Cari klien': ['Search client', 'クライアント検索'], 'Nama klien…': ['Client name…', 'クライアント名…'],
  'Status': ['Status', 'ステータス'], 'Filter status klien': ['Client status filter', 'ステータスで絞り込み'], 'Semua status': ['All statuses', 'すべてのステータス'],
  'Naik tajam': ['Sharp rise', '急増'], 'Naik': ['Rising', '増加'], 'Stabil': ['Stable', '横ばい'], 'Turun': ['Falling', '減少'],
  'Turun tajam': ['Sharp fall', '急減'], 'Berhenti': ['Stopped', '停止'], 'Baru/kembali': ['New/returning', '新規・再開'], 'Tidak aktif': ['Inactive', '休眠'],
  'Urutkan': ['Sort by', '並べ替え'], 'Urutkan klien': ['Sort clients', 'クライアントの並べ替え'],
  'Total 2 tahun terbanyak': ['Highest 2-year total', '2年間の合計が多い順'],
  'Penurunan terbesar (3 bulan)': ['Biggest drop (3 months)', '減少幅が大きい順（3か月）'], 'Kenaikan terbesar (3 bulan)': ['Biggest rise (3 months)', '増加幅が大きい順（3か月）'],
  'Turun terbesar vs 2025': ['Biggest drop vs 2025', '2025年比の減少が大きい順'], 'Naik terbesar vs 2025': ['Biggest rise vs 2025', '2025年比の増加が大きい順'],
  'Nama A–Z': ['Name A–Z', '名前順（A–Z）'],
  'Tampilkan': ['Show', '表示件数'], 'Jumlah klien yang ditampilkan': ['Number of clients shown', '表示するクライアント数'],
  '20 klien': ['20 clients', '20社'], '50 klien': ['50 clients', '50社'], 'Semua klien': ['All clients', 'すべて'],
  'Menampilkan {0} dari {1} klien.': ['Showing {0} of {1} clients.', '{1}社中{0}社を表示。'],
  'Tidak ada klien yang cocok.': ['No matching clients.', '該当するクライアントはありません。'],
  'Klien': ['Client', 'クライアント'], 'Total 2 th': ['2-yr total', '2年合計'], '3 bln terakhir': ['Last 3 mo.', '直近3か月'], 'vs 2025': ['vs 2025', '2025年比'],

  // selected client
  'Detail klien: {0}': ['Client details: {0}', 'クライアント詳細: {0}'],
  'Pilih klien dengan mengklik namanya di tabel atas.': ['Pick a client by clicking its name in the table above.', '上の表でクライアント名をクリックして選択してください。'],
  'Hapus pilihan klien': ['Clear client selection', 'クライアントの選択を解除'],
  'Tim {0} · 2025: {1} · 2026: {2} ({3}) · Jul–Sep 2026: {4} → Okt–Des 2026: {5} · Status: {6}':
    ['Team {0} · 2025: {1} · 2026: {2} ({3}) · Jul–Sep 2026: {4} → Oct–Dec 2026: {5} · Status: {6}',
      'チーム {0} · 2025年: {1} · 2026年: {2}（{3}） · 2026年7〜9月: {4} → 2026年10〜12月: {5} · ステータス: {6}'],
  'Klien ini tidak punya order dengan filter yang sedang dipakai.': ['This client has no orders under the current filters.', '現在のフィルターでは、このクライアントの受注はありません。'],
  'Grafik batang order per bulan untuk {0}': ['Bar chart of orders per month for {0}', '{0}の月別受注の棒グラフ'],
  'Jenis proyek klien ini': ['This client\'s project types', 'このクライアントの案件種別'],

  // monthly report
  'Laporan bulanan': ['Monthly report', '月次レポート'],
  'Ringkasan tiap bulan selama 24 bulan, dimulai dari bulan terbaru. Mengikuti filter di atas.':
    ['A summary of each of the 24 months, newest first. Follows the filters above.', '24か月分の月別サマリー（新しい月から）。上のフィルターが適用されます。'],
  'Bulan': ['Month', '月'], 'Total unit': ['Total units', '合計ユニット'], 'vs bulan lalu': ['vs previous month', '前月比'], 'vs tahun lalu': ['vs previous year', '前年比'],
  'Klien aktif': ['Active clients', 'アクティブクライアント数'], 'Klien terbesar': ['Top client', '最大クライアント'], 'Unit': ['Units', 'ユニット'], 'Jenis terbanyak': ['Top type', '最多種別'],

  // order details
  'Detail order': ['Order details', '受注明細'],
  'Setiap baris order dari sheet History, terbaru di atas. Mengikuti filter di atas dan klien yang dipilih.':
    ['Every order row from the History sheets, newest first. Follows the filters above and the selected client.', 'Historyシートの受注を1行ずつ、新しい順に表示。上のフィルターと選択中のクライアントが適用されます。'],
  'Filter bulan detail order': ['Order details month filter', '受注明細の月で絞り込み'],
  'Tanggal': ['Date', '日付'], 'Kode proyek': ['Project code', '案件コード'], 'Klien (nama asli)': ['Client (original name)', 'クライアント（原表記）'], 'PIC': ['PIC', '担当者'],
  'klien {0}': ['client {0}', 'クライアント {0}'], '{0} baris, {1}{2}.': ['{0} rows, {1}{2}.', '{0}行、{1}{2}。'],
  ' Ditampilkan {0} terbaru; pilih klien atau bulan untuk mempersempit.':
    [' Showing the latest {0}; pick a client or a month to narrow down.', '最新の{0}件を表示中。クライアントまたは月を選ぶと絞り込めます。'],

  // notes
  'Cara angka dihitung dan asumsi yang dipakai': ['How the figures are calculated and the assumptions used', '数値の算出方法と前提'],
  'Satu baris di sheet History = satu item order. Jumlahnya diambil dari kolom "Project Total", lalu dikelompokkan menurut bulan "Order Date".':
    ['One row in a History sheet = one order item. The quantity comes from the "Project Total" column and is grouped by the month of "Order Date".',
      'Historyシートの1行 = 受注1件。数量は「Project Total」列の値を使い、「Order Date」の月ごとに集計しています。'],
  'Sheet "Not Count Project" tidak dihitung. Satu baris tanpa tanggal order juga dilewati.':
    ['The "Not Count Project" sheet is not counted. One row without an order date is also skipped.', '「Not Count Project」シートは集計対象外です。受注日のない1行も除外しています。'],
  'Angka di sini bisa beda tipis dengan sheet Main dan Report Monthly, karena kedua sheet itu diisi angka tetap, bukan dihitung dari History.':
    ['Figures here can differ slightly from the Main and Report Monthly sheets, because those two sheets hold typed-in numbers rather than being calculated from History.',
      'ここでの数値は、MainシートやReport Monthlyシートとわずかに異なる場合があります。これらのシートはHistoryから計算されたものではなく、固定値が入力されているためです。'],
  'Nama klien yang ejaannya berbeda atau beda divisi (misalnya "Frontia21" dan "Frontia 21", atau Tamura 新築 dan 買取再販) digabung menurut nama latinnya. Nama asli tetap terlihat di tabel detail order.':
    ['Client names with different spellings or divisions (for example "Frontia21" and "Frontia 21", or Tamura 新築 and 買取再販) are merged by their Latin name. The original name still shows in the order details table.',
      '表記ゆれや部署違いのクライアント名（例:「Frontia21」と「Frontia 21」、Tamuraの新築と買取再販）は、ローマ字表記の名前でまとめています。元の名前は受注明細の表で確認できます。'],
  'Grup jenis proyek (CG, Movie & Animasi, Pamflet, Foto, dan seterusnya) adalah pengelompokan dari dashboard ini, bukan dari file asli.':
    ['Project type groups (CG, Movie & Animation, Pamphlet, Photo, and so on) are this dashboard\'s own grouping, not from the original file.',
      '案件種別グループ（CG、動画・アニメーション、パンフレット、写真撮影など）は本ダッシュボード独自の分類で、元ファイルにはありません。'],
  'Status klien membandingkan rata-rata Okt–Des 2026 dengan Jul–Sep 2026, memakai ambang dari sheet Description: turun/naik 30% dan 60%. "Berhenti" berarti tidak ada order sama sekali dalam 3 bulan terakhir.':
    ['Client status compares the Oct–Dec 2026 average with Jul–Sep 2026, using the thresholds from the Description sheet: a fall/rise of 30% and 60%. "Stopped" means no orders at all in the last 3 months.',
      'クライアントのステータスは、2026年10〜12月の平均を7〜9月と比較し、Descriptionシートのしきい値（増減30%・60%）で判定しています。「停止」は直近3か月の受注がまったくないことを意味します。'],
  'Tim klien = tim yang paling banyak menangani order klien tersebut.':
    ['A client\'s team = the team that handled most of that client\'s orders.', 'クライアントのチーム = そのクライアントの受注を最も多く担当したチーム。'],
};

const t = (s) => { const r = T[s]; return LANG === 'id' || !r ? s : r[LANG === 'ja' ? 1 : 0]; };
const tf = (s, ...a) => t(s).replace(/\{(\d)\}/g, (m, i) => a[i]);

// ---------- text written in the page itself ----------
const orig = new WeakMap(); // the Indonesian source of each node, kept so a language can be applied twice
// A status option carries an icon before its name ("▲▲ Naik tajam"): translate the name, keep the icon.
const tText = (s) => T[s] ? t(s) : s.replace(/^(\S+ )(.+)$/, (m, icon, name) => T[name] ? icon + t(name) : m);
const themeBtn = document.getElementById('theme-toggle');
const paintTheme = () => { themeBtn.textContent = t(document.documentElement.dataset.theme === 'dark' ? 'Tema terang' : 'Tema gelap'); };

function applyLang() {
  document.documentElement.lang = LANG;
  document.title = t('Client Order Dashboard 2025–2026');
  const root = document.querySelector('.cod');
  // Sentences with live figures inside: the figures' elements are moved into the translated sentence.
  root.querySelectorAll('[data-tpl]').forEach((el) => {
    if (!orig.has(el)) {
      const kids = [...el.children];
      orig.set(el, {kids, key: [...el.childNodes].map((n) => n.nodeType === 3 ? n.data : `{${kids.indexOf(n)}}`).join('')});
    }
    const {kids, key} = orig.get(el);
    el.replaceChildren(...t(key).split(/(\{\d\})/).filter(Boolean).map((p) => /^\{\d\}$/.test(p) ? kids[+p[1]] : p));
  });
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    if (n.parentElement.closest('[data-draw], [data-tpl], #theme-toggle')) continue; // drawn by script
    if (!orig.has(n)) orig.set(n, n.data);
    const src = orig.get(n), key = src.trim();
    if (key) n.data = src.replace(key, () => tText(key));
  }
  for (const attr of ['placeholder', 'aria-label']) {
    root.querySelectorAll(`[${attr}]:not([data-draw] *)`).forEach((el) => {
      if (!orig.has(el)) orig.set(el, {});
      const o = orig.get(el);
      if (!(attr in o)) o[attr] = el.getAttribute(attr);
      el.setAttribute(attr, t(o[attr]));
    });
  }
  paintTheme();
}

// ---------- the two switches ----------
const langSelect = document.getElementById('lang-select');
langSelect.value = LANG;
langSelect.addEventListener('change', () => {
  LANG = langSelect.value;
  try { localStorage.setItem('cod-lang', LANG); } catch (e) {}
  MON.splice(0, 12, ...MONS[LANG]);
  applyLang();
  if (typeof dash !== 'undefined') dash.setParams({}); // month names live in the calculated rows: recalculate and redraw
});
// Only a click is remembered, so the default can still change for people who never chose.
themeBtn.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  try { localStorage.setItem('cod-theme', dark ? 'dark' : 'light'); } catch (e) {}
  paintTheme();
});
applyLang();
