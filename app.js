const API_BASE = window.location.protocol === "file:" ? "http://127.0.0.1:5050" : "";

const CORE_MONITORING = [
  { name: "CASE NEW", label: "Case New", ref: "C7" },
  { name: "TTD", label: "TTD", ref: "G7" },
  { name: "FBB", label: "FBB", ref: "J7" },
  { name: "PENDING PROSES", label: "Pending Proses", ref: "M7" },
  { name: "WIP COMP", label: "WIP Comp", ref: "P11" },
  { name: "FBB NR", label: "Retur (FBB NR)", ref: "G15" },
  { name: "KL >2", label: "KL > 1 Hari", ref: "P15", alert: true },
  { name: "TELAT", label: "Terlambat", ref: "G19", alert: true },
];

const MORE_MONITORING = [
  { name: "CREATE SCL", label: "Create SCL", ref: "P7" },
  { name: "BELUM INVOICED", label: "Belum Invoiced", ref: "S7" },
  { name: "WIP ACC PANEL", label: "Panel Pecah", ref: "V7" },
  { name: "PRINTED", label: "Printed", ref: "D11" },
  { name: "WIP", label: "WIP", ref: "G11" },
  { name: "WIP TECH", label: "WIP Tech", ref: "J11" },
  { name: "HANDED OVER", label: "Handed Over", ref: "M11" },
  { name: "WIP TRADE IN", label: "Trade In", ref: "S11" },
  { name: "SAVED", label: "Saved", ref: "V11" },
  { name: "WIP NR", label: "WIP NR", ref: "D15" },
  { name: "KL HARI INI", label: "KL Hari Ini", ref: "M15" },
  { name: "TUNGGU JADWAL", label: "Tunggu Jadwal", ref: "D19" },
  { name: "BELUM DI JADWALKAN", label: "Unconfirmed", ref: "J19" },
  { name: "FBB TOKO", label: "FBB Toko", ref: "D23" },
  { name: "FBB KL", label: "FBB Konsumen", ref: "G23" },
  { name: "FBB CALL", label: "FBB Kunjungan", ref: "J23" },
  { name: "FBB LK", label: "FBB Luar Kota", ref: "M23" },
  { name: "KIRIM HARI INI", label: "Kirim Hari Ini", ref: "D27" },
  { name: "KIRIM BESOK", label: "Kirim Besok", ref: "G27" },
  { name: "KIRIM LUSA", label: "Kirim Lusa", ref: "J27" },
  { name: "NEXT DAY", label: "Next Day", ref: "M27" },
  { name: ">3 HARI", label: "Toko > 3 Hari", ref: "P27", alert: true },
];

const MASTER_TABLES = [
  { name: "MASTER ASR10", label: "Master ASR10" },
  { name: "MASTER", label: "Master" },
  { name: "PENDINGNEW", label: "PendingNew" },
];

const SURAT_FORMS = [
  { name: "TRADE IN", label: "Form Penukaran Unit (Trade In)" },
  { name: "SURAT JALAN TRADE IN", label: "Surat Jalan Trade In" },
  { name: "ACC PANEL", label: "Form ACC Panel" },
  { name: "FORM SJ ACC PANEL", label: "Surat Jalan ACC Panel" },
  { name: "SURAT ACC MOB", label: "Surat ACC MOB" },
  { name: "FORM TSN", label: "Surat Jalan TSN" },
  { name: "FORM NR", label: "Surat Jalan RTR (NR)" },
  { name: "FORM TSP", label: "Form TSP" },
  { name: "FORM CABO", label: "Form CABO" },
  { name: "NOTA", label: "Nota / Kwitansi Cetak" },
];

const state = {
  data: null,
  activeView: "DASHBOARD",
  activeTable: "DASHBOARD",
  page: 1,
  pageSize: 50,
  sortCol: null,
  sortDir: "asc",
  colFilters: {},
  tableMeta: null,
  openMenuCol: null,
  menuAbsenSheet: "M ABSEN",
  daftarItems: [],
  outputTeknisiRows: [],
  moreOpen: false,
  masterOpen: false,
  waPreviewMessages: [],
  sla: {
    month: "",
    mode: "workdays",
    layanan: "ALL",
    status: "ALL",
    teknisi: "ALL",
    q: "",
    page: 1,
    pageSize: 5000,
    totalRows: 0,
    lastData: null,
    breakData: null,
    breakTab: "ALL",
  },
};

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 3500);
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toggleSidebar() {
  document.getElementById("appLayout").classList.toggle("sidebar-collapsed");
}

function openModal(id) {
  document.getElementById(id).classList.add("open");
  if (id === "modalOutput") switchOutputTab("wa", document.querySelector("#modalOutput .tab-btn"));
}
function closeModal(id) { document.getElementById(id).classList.remove("open"); }

async function apiGet(url) {
  const r = await fetch(API_BASE + url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
async function apiPost(url, body = {}) {
  const r = await fetch(API_BASE + url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return r.json();
}

function dashVal(dash, ref, fallback = "0") {
  return dash && dash[ref] ? dash[ref].display : fallback;
}

async function refreshAppState(force = false) {
  if (state.stateFetching) {
    if (!force) return;
    while (state.stateFetching) {
      await new Promise((r) => setTimeout(r, 80));
    }
  }
  state.stateFetching = true;
  let d;
  try {
    d = await apiGet("/api/state");
  } catch (err) {
    return;
  } finally {
    state.stateFetching = false;
  }
  if (d.busy) {
    if (!state.jobRunning && d.progress && d.progress.active) {
      openModal("modalProgress");
      document.getElementById("progMsg").textContent = "Mohon Tunggu...";
      document.getElementById("progFill").style.width = d.progress.pct + "%";
      document.getElementById("progPct").textContent = d.progress.pct + "%";
    }
    return;
  }
  state.data = d;

  const m = d.monitoring;
  const dotCls = m.color === "green" ? "green" : m.color === "yellow" ? "yellow" : "red";
  document.getElementById("lampDot").className = "dot " + dotCls;
  document.getElementById("lampLabel").textContent = m.label;

  const ledMon = document.getElementById("lampDotLED");
  if (ledMon) ledMon.className = "led " + dotCls;
  const ledSd = document.getElementById("shutdownDotLED");
  if (ledSd) ledSd.className = "led " + (m.shutdown_on ? "green" : "red");

  const sdLbl = document.getElementById("shutdownLabel");
  if (sdLbl) sdLbl.textContent = m.shutdown_on ? `ON (${m.shutdown_target || "19:00"})` : "OFF";

  document.getElementById("chkWaDryRun").checked = !!d.wa_dry_run;
  document.getElementById("waModeBadge").textContent = d.wa_dry_run ? "Preview (Aman)" : "Live Kirim WA";
  document.getElementById("waModeBadge").style.color = d.wa_dry_run ? "#d97706" : "#16a34a";

  if (!state.jobRunning) {
    if (d.progress && d.progress.active) {
      openModal("modalProgress");
      document.getElementById("progMsg").textContent = "Mohon Tunggu...";
      document.getElementById("progFill").style.width = d.progress.pct + "%";
      document.getElementById("progPct").textContent = d.progress.pct + "%";
    } else {
      closeModal("modalProgress");
    }
  }

  renderDashboard(d.dashboard, d.charts || {});
  renderSidebar();
}

function renderSidebar() {
  const nav = document.getElementById("sidebarNav");
  const dash = state.data?.dashboard || {};

  const renderItem = (it) => {
    const active = state.activeView === "TABLE" && state.activeTable === it.name;
    const val = it.ref ? dashVal(dash, it.ref, "0") : "";
    const num = Number(val) || 0;
    const cntCls = it.alert && num > 0 ? "nav-count alert" : num > 0 ? "nav-count has-val" : "nav-count";
    const badge = it.ref ? `<span class="${cntCls}">${escapeHtml(val)}</span>` : "";
    return `<button class="nav-item ${active ? "active" : ""}" onclick="openTable('${it.name.replace(/'/g, "\\'")}')"><span>${escapeHtml(it.label)}</span>${badge}</button>`;
  };

  nav.innerHTML = `
    <div>
      <div class="nav-list">
        <button class="nav-item ${state.activeView === "DASHBOARD" ? "active" : ""}" onclick="switchToDashboard()">
          <span>Dashboard</span>
        </button>
        <button class="nav-item ${state.activeView === "SLA" ? "active" : ""}" onclick="openSlaView()">
          <span>⏱ Monitoring SLA</span>
        </button>
        <button class="nav-item" onclick="openLiburnasModal()">
          <span>📅 Tanggal Merah (Libur SLA)</span>
        </button>
      </div>
    </div>

    <div>
      <div class="nav-section-label"><span>Monitoring Utama</span></div>
      <div class="nav-list">${CORE_MONITORING.map(renderItem).join("")}</div>
    </div>

    <div>
      <button class="nav-section-toggle" onclick="state.moreOpen=!state.moreOpen; renderSidebar()">
        <span>Status Lainnya</span><span>${state.moreOpen ? "▾" : "▸"}</span>
      </button>
      <div class="nav-list ${state.moreOpen ? "" : "collapsed"}">${MORE_MONITORING.map(renderItem).join("")}</div>
    </div>

    <div>
      <div class="nav-section-label"><span>Surat &amp; Berita Acara</span></div>
      <div class="nav-list">
        ${SURAT_FORMS.map((sf) => `<button class="nav-item ${state.activeView === "SURAT" && state.activeTable === sf.name ? "active" : ""}" onclick="openSuratSheet('${sf.name.replace(/'/g, "\\'")}')"><span>${escapeHtml(sf.label)}</span></button>`).join("")}
      </div>
    </div>
  `;
}

function dashNum(dash, ref) {
  const raw = dash && dash[ref] ? dash[ref].raw : 0;
  return Number(raw) || 0;
}

function renderMiniBars(elId, items, palette) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (!items || !items.length) { el.innerHTML = ""; return; }
  const maxV = Math.max(1, ...items.map((x) => x.value || 0));
  el.innerHTML = items.map((it, idx) => {
    const hPct = Math.max(6, Math.round(((it.value || 0) / maxV) * 100));
    const col = palette[idx % palette.length];
    return `<div class="mv-col" title="${escapeHtml(it.label)}: ${it.value}">
      <div class="mv-num">${it.value}</div>
      <div class="mv-bar" style="height:${hPct}%;background:linear-gradient(180deg,${col},${col}99);"></div>
      <div class="mv-lbl">${escapeHtml(it.label)}</div>
    </div>`;
  }).join("");
}

function renderDailyChart(daily) {
  const el = document.getElementById("chartDaily");
  if (!el) return;
  if (!daily || !daily.length) { el.innerHTML = ""; return; }
  const maxV = Math.max(1, ...daily.flatMap((d) => [d.masuk || 0, d.completed || 0]));
  const barsHtml = daily.map((d) => {
    const h1 = Math.max(2, Math.round(((d.masuk || 0) / maxV) * 100));
    const h2 = Math.max(2, Math.round(((d.completed || 0) / maxV) * 100));
    return `<div class="d-grp" title="Tgl ${escapeHtml(d.day)} | Masuk: ${d.masuk}, Completed: ${d.completed}">
      <div class="d-b1" style="height:${h1}%"></div>
      <div class="d-b2" style="height:${h2}%"></div>
    </div>`;
  }).join("");
  const hdrCells = daily.map((d) => `<th>${escapeHtml(d.day)}</th>`).join("");
  const inCells = daily.map((d) => `<td>${d.masuk}</td>`).join("");
  const doneCells = daily.map((d) => `<td>${d.completed}</td>`).join("");
  el.innerHTML = `
    <div class="daily-bars">${barsHtml}</div>
    <table class="daily-tbl">
      <thead><tr><th class="row-name"></th>${hdrCells}</tr></thead>
      <tbody>
        <tr><th class="row-name"><span class="sq in"></span>MASUK</th>${inCells}</tr>
        <tr><th class="row-name"><span class="sq done"></span>COMPLETED</th>${doneCells}</tr>
      </tbody>
    </table>
  `;
}

function renderTeknisiChart(teknisi) {
  const el = document.getElementById("chartTeknisi");
  if (!el) return;
  if (!teknisi || !teknisi.length) { el.innerHTML = ""; return; }
  const maxV = Math.max(1, ...teknisi.flatMap((t) => [t.ac || 0, t.in_ || 0, t.out || 0, t.ev || 0]));
  const barHtml = (val, cls, lbl) => {
    if (!val) return `<div class="t-bar-wrap"><div class="t-bar ${cls}" style="height:0"></div></div>`;
    const h = Math.max(6, Math.round((val / maxV) * 100));
    return `<div class="t-bar-wrap" title="${lbl}: ${val}"><div class="t-val">${val}</div><div class="t-bar ${cls}" style="height:${h}%"></div></div>`;
  };
  el.innerHTML = `
    <div class="tech-bars-area">
      ${teknisi.map((t) => `<div class="tech-grp"><div class="tech-cols">
        ${barHtml(t.ac, "ac", "AC")}${barHtml(t.in_, "in", "IN")}${barHtml(t.out, "out", "OUT")}${barHtml(t.ev, "ev", "EV")}
      </div></div>`).join("")}
    </div>
    <div class="tech-names-row">
      ${teknisi.map((t) => `<div class="tech-name">${escapeHtml(t.name)}</div>`).join("")}
    </div>
    <div class="tech-legend">
      <span><i class="lg-dot" style="background:#fbbf24"></i>AC</span>
      <span><i class="lg-dot" style="background:#34d399"></i>IN</span>
      <span><i class="lg-dot" style="background:#fb7185"></i>OUT</span>
      <span><i class="lg-dot" style="background:#cbd5e1"></i>EV</span>
    </div>
  `;
}

function renderDashboard(dash, charts = {}) {
  const sel = document.getElementById("dashBulanSelect");
  const curBulan = String(dashVal(dash, "D3", "ALL") || "ALL").trim().toUpperCase();
  const dataMonths = ((state.data && state.data.month_options) || []).map((x) => String(x.month || "").trim().toUpperCase()).filter(Boolean);
  const months = ["ALL"];
  if (dataMonths.length) {
    for (const m of dataMonths) {
      if (!months.includes(m)) months.push(m);
    }
  } else {
    const now = new Date();
    const mNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    for (let i = -3; i <= 2; i++) {
      const dt = new Date(now.getFullYear(), now.getMonth() + i, 1);
      months.push(`${mNames[dt.getMonth()]} ${String(dt.getFullYear()).slice(-2)}`);
    }
  }
  if (!months.includes(curBulan)) months.push(curBulan);
  sel.innerHTML = months.map((m) => `<option value="${escapeHtml(m)}" ${m === curBulan ? "selected" : ""}>${escapeHtml(m)}</option>`).join("");
  sel.value = curBulan;

  document.getElementById("dashG3").textContent = dashVal(dash, "G3", "0");
  document.getElementById("dashG4").textContent = dashVal(dash, "G4", "");
  document.getElementById("dashW2").textContent = dashVal(dash, "W2", "0");
  const w3Raw = dashNum(dash, "W3");
  const w3El = document.getElementById("dashW3");
  w3El.textContent = dashVal(dash, "W3", "0%").replace(".", ",");
  w3El.className = "target-pct" + (w3Raw <= 0.02 ? " ok" : "");
  document.getElementById("dashW4").textContent = dashVal(dash, "W4", "");
  document.getElementById("dashD4").textContent = dashVal(dash, "D4", "-");

  const cardRefs = [
    "C7","G7","J7","M7","P7","S7","V7",
    "D11","G11","J11","M11","P11","S11","V11",
    "D15","G15","M15","P15",
    "D19","G19","J19",
    "D23","G23","J23","M23",
    "D27","G27","J27","M27","P27"
  ];
  for (const r of cardRefs) {
    const el = document.getElementById("card_" + r);
    if (el) el.textContent = dashVal(dash, r, "0");
  }

  // Main 7 3D tiles styling matching workbook screenshot & CF rules
  const applyMain3D = (ref, activePink, activeRed) => {
    const box = document.getElementById("box_" + ref);
    const tile = document.getElementById("tile_" + ref);
    if (!box || !tile) return;
    box.className = "main-stat-col" + (activeRed ? " bg-red" : activePink ? " bg-pink" : "");
    tile.className = "bevel-3d" + (activeRed ? " bevel-red" : activePink ? " bevel-pink" : "");
  };
  applyMain3D("C7", dashNum(dash, "C7") > 0, false);
  applyMain3D("G7", dashNum(dash, "G7") > 0, false);
  applyMain3D("J7", false, false);
  applyMain3D("M7", false, false);
  applyMain3D("P7", false, dashNum(dash, "P7") > 0);
  applyMain3D("S7", false, dashNum(dash, "S7") > 0);
  applyMain3D("V7", false, dashNum(dash, "V7") > 0);

  // Exact Excel Conditional Formatting thresholds on sub-status strips
  const cfAlerts = {
    D11: dashNum(dash, "D11") > 5,
    G11: dashNum(dash, "G11") > 1,
    J11: dashNum(dash, "J11") > 1,
    M11: dashNum(dash, "M11") > 0,
    P11: dashNum(dash, "P11") > 10,
    S11: dashNum(dash, "S11") > 0,
    V11: dashNum(dash, "V11") > 0,
    G19: dashNum(dash, "G19") > 0,
    J19: dashNum(dash, "J19") > 0,
    P27: dashNum(dash, "P27") > 0,
  };
  for (const [ref, isAlert] of Object.entries(cfAlerts)) {
    const lbl = document.getElementById("lbl_" + ref);
    if (lbl) lbl.className = "pill-lbl" + (isAlert ? " is-alert" : "");
  }

  renderMiniBars("chartKategori", charts.kategori, ["#facc15", "#fb923c", "#f87171", "#a78bfa", "#38bdf8", "#2dd4bf"]);
  renderMiniBars("chartLayanan", charts.layanan, ["#818cf8", "#34d399", "#38bdf8", "#fbbf24"]);
  renderDailyChart(charts.daily);
  renderTeknisiChart(charts.teknisi);
}

async function changeBulanFilter(val) {
  const targetVal = String(val || "ALL").trim().toUpperCase();
  const sel = document.getElementById("dashBulanSelect");
  if (sel) sel.value = targetVal;
  showToast(`Memfilter dashboard ke ${targetVal}...`);
  const res = await apiPost("/api/cell", { sheet: "REKAP FINISH HARIAN", row: 3, col: 7, value: targetVal });
  if (res && res.ok === false) {
    showToast(`Gagal mengubah filter: ${res.error || "kesalahan server"}`);
    return;
  }
  await refreshAppState(true);
  showToast(`Data dashboard mengikuti bulan ${targetVal}`);
}

function openDashMonthFilterModal() {
  const dash = (state.data && state.data.dashboard) || {};
  const curBulan = String(dashVal(dash, "D3", "ALL") || "ALL").trim().toUpperCase();
  const opts = (state.data && state.data.month_options) || [];
  const totalCases = opts.reduce((acc, x) => acc + (Number(x.cases) || 0), 0);
  const cards = [
    `<button class="dash-mon-card ${curBulan === "ALL" ? "active" : ""}" onclick="selectDashMonthFromModal('ALL')">
      <span class="dash-mon-name">ALL (Semua Bulan)</span>
      <span class="dash-mon-meta">${totalCases} case tercatat</span>
    </button>`,
    ...opts.map((o) => {
      const m = String(o.month || "").trim().toUpperCase();
      return `<button class="dash-mon-card ${curBulan === m ? "active" : ""}" onclick="selectDashMonthFromModal('${escapeHtml(m)}')">
        <span class="dash-mon-name">${escapeHtml(m)}</span>
        <span class="dash-mon-meta">${o.cases || 0} case • ${o.pending_rows || 0} pending</span>
      </button>`;
    }),
  ];
  document.getElementById("dashMonthFilterCards").innerHTML = cards.join("");
  document.getElementById("dashMonthActiveLbl").textContent = curBulan;
  openModalWithBack("modalDashMonthFilter");
}

async function selectDashMonthFromModal(val) {
  closeModalWithBack("modalDashMonthFilter");
  await changeBulanFilter(val);
}

function _pushHistory(viewState, pushHist) {
  if (!pushHist) return;
  const cur = { view: state.activeView, table: state.activeTable };
  if (cur.view !== viewState.view || cur.table !== viewState.table) {
    state.navHistory = state.navHistory || [];
    state.navHistory.push(cur);
  }
  try {
    if (window.location.protocol !== "file:") {
      history.pushState(viewState, "", viewState.view === "DASHBOARD" ? "#dashboard" : `#${encodeURIComponent(viewState.view + ":" + viewState.table)}`);
    }
  } catch {}
}

function switchToDashboard(pushHist = true) {
  if (pushHist) _pushHistory({ view: "DASHBOARD", table: "DASHBOARD" }, true);
  state.activeView = "DASHBOARD";
  state.activeTable = "DASHBOARD";
  document.body.dataset.view = "DASHBOARD";
  document.getElementById("pageTitle").textContent = "Dashboard";
  document.getElementById("pageSub").textContent = "Ringkasan status pending TSM";
  document.getElementById("dashboardView").style.display = "";
  document.getElementById("tableView").style.display = "none";
  document.getElementById("suratView").style.display = "none";
  const slaV = document.getElementById("slaView");
  if (slaV) slaV.style.display = "none";
  renderSidebar();
}

async function openTable(tableName, pushHist = true) {
  if (pushHist) _pushHistory({ view: "TABLE", table: tableName }, true);
  state.activeView = "TABLE";
  state.activeTable = tableName;
  document.body.dataset.view = "TABLE";
  state.page = 1;
  state.sortCol = null;
  state.sortDir = "asc";
  state.colFilters = {};
  document.getElementById("tableSearch").value = "";
  document.getElementById("dashboardView").style.display = "none";
  document.getElementById("tableView").style.display = "flex";
  document.getElementById("suratView").style.display = "none";
  const slaV = document.getElementById("slaView");
  if (slaV) slaV.style.display = "none";
  renderSidebar();
  await loadTableData();
}

async function openSuratSheet(sheetName, pushHist = true) {
  if (pushHist) _pushHistory({ view: "SURAT", table: sheetName }, true);
  state.activeView = "SURAT";
  state.activeTable = sheetName;
  document.body.dataset.view = "SURAT";
  document.getElementById("dashboardView").style.display = "none";
  document.getElementById("tableView").style.display = "none";
  document.getElementById("suratView").style.display = "flex";
  const slaV = document.getElementById("slaView");
  if (slaV) slaV.style.display = "none";
  renderSidebar();
  await loadSuratData();
}

async function openSlaView(pushHist = true) {
  if (pushHist) _pushHistory({ view: "SLA", table: "SLA" }, true);
  state.activeView = "SLA";
  state.activeTable = "SLA";
  document.body.dataset.view = "SLA";
  document.getElementById("pageTitle").textContent = "Menu SLA Layanan TSM";
  document.getElementById("pageSub").textContent = "KL ≤ 1 Hari • Kunjungan ≤ 1 Hari • Toko ≤ 3 Hari • Luar Kota ≤ 6 Hari";
  document.getElementById("dashboardView").style.display = "none";
  document.getElementById("tableView").style.display = "none";
  document.getElementById("suratView").style.display = "none";
  document.getElementById("slaView").style.display = "flex";
  renderSidebar();
  await loadSlaData();
}

const _POPUP_BACK_IDS = ["modalSlaBreakdown", "modalSlaDetail", "modalLiburnas", "modalDashMonthFilter"];

function _syncPopupsWithHistoryState(st) {
  const modalId = st && st.modal ? st.modal : null;
  for (const id of _POPUP_BACK_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const keepOpen = (id === modalId) || (id === "modalSlaBreakdown" && modalId === "modalSlaDetail" && el.classList.contains("open"));
    el.classList.toggle("open", keepOpen);
  }
}

function openModalWithBack(id) {
  openModal(id);
  try {
    if (window.location.protocol !== "file:") {
      const hash = state.activeView === "DASHBOARD" ? "#dashboard" : `#${encodeURIComponent(state.activeView + ":" + state.activeTable)}`;
      history.pushState({ view: state.activeView, table: state.activeTable, modal: id }, "", `${hash}:${id}`);
    }
  } catch {}
}

function closeModalWithBack(id) {
  const el = document.getElementById(id);
  if (window.location.protocol !== "file:" && history.state && history.state.modal === id) {
    window.history.back();
    return;
  }
  if (el) el.classList.remove("open");
}

function goBack() {
  for (const id of [..._POPUP_BACK_IDS].reverse()) {
    const el = document.getElementById(id);
    if (el && el.classList.contains("open")) {
      closeModalWithBack(id);
      return;
    }
  }
  if (state.navHistory && state.navHistory.length) {
    const prev = state.navHistory.pop();
    if (prev.view === "TABLE") { openTable(prev.table, false); return; }
    if (prev.view === "SURAT") { openSuratSheet(prev.table, false); return; }
    if (prev.view === "SLA") { openSlaView(false); return; }
    switchToDashboard(false);
    return;
  }
  if (window.history.length > 1 && window.location.protocol !== "file:") {
    window.history.back();
  } else {
    switchToDashboard(false);
  }
}

window.addEventListener("popstate", (ev) => {
  const st = ev.state;
  _syncPopupsWithHistoryState(st);
  if (st && st.view === state.activeView && st.table === state.activeTable) {
    return;
  }
  if (!st || st.view === "DASHBOARD") { switchToDashboard(false); return; }
  if (st.view === "TABLE" && st.table) { openTable(st.table, false); return; }
  if (st.view === "SURAT" && st.table) { openSuratSheet(st.table, false); return; }
  if (st.view === "SLA") { openSlaView(false); return; }
  switchToDashboard(false);
});

document.addEventListener("keydown", (ev) => {
  if (ev.key !== "Escape") return;
  for (const id of [..._POPUP_BACK_IDS].reverse()) {
    const el = document.getElementById(id);
    if (el && el.classList.contains("open")) {
      closeModalWithBack(id);
      return;
    }
  }
});

try {
  if (window.location.protocol !== "file:") {
    history.replaceState({ view: "DASHBOARD", table: "DASHBOARD" }, "", "#dashboard");
  }
} catch {}

let _searchTimer = null;
function onTableSearch() {
  clearTimeout(_searchTimer);
  _searchTimer = setTimeout(() => { state.page = 1; loadTableData(); }, 250);
}
function onColFilterInput(col, val) {
  const v = val.trim();
  if (v) state.colFilters[String(col)] = v;
  else delete state.colFilters[String(col)];
  clearTimeout(_searchTimer);
  _searchTimer = setTimeout(() => { state.page = 1; loadTableData(); }, 280);
}
function resetAllTableFilters() {
  state.colFilters = {};
  state.sortCol = null;
  state.sortDir = "asc";
  state.page = 1;
  closeColMenu();
  document.getElementById("tableSearch").value = "";
  loadTableData();
}
function changePageSize(sz) { state.pageSize = Number(sz) || 50; state.page = 1; loadTableData({ resetScroll: true }); }
function prevTablePage() { if (state.page > 1) { state.page--; loadTableData({ resetScroll: true }); } }
function nextTablePage() { if (state.page < (state.totalPages || 1)) { state.page++; loadTableData({ resetScroll: true }); } }

function closeColMenu() {
  state.openMenuCol = null;
  const pop = document.getElementById("colMenuPopover");
  if (pop) pop.style.display = "none";
}

function openColMenu(col, ev) {
  ev.stopPropagation();
  const pop = document.getElementById("colMenuPopover");
  if (state.openMenuCol === col && pop.style.display === "block") {
    closeColMenu();
    return;
  }
  state.openMenuCol = col;
  const meta = state.tableMeta;
  const colObj = (meta?.columns || []).find((c) => c.col === col) || { col, label: `Kolom ${col}` };
  const opts = (meta?.col_options && meta.col_options[String(col)]) || [];
  const curFilter = state.colFilters[String(col)];
  const isArr = Array.isArray(curFilter);
  const selectedSet = isArr ? new Set(curFilter.map((v) => v.toLowerCase())) : null;
  const curText = typeof curFilter === "string" ? curFilter : "";
  const isAsc = state.sortCol === col && state.sortDir === "asc";
  const isDesc = state.sortCol === col && state.sortDir === "desc";

  const listHtml = opts.length
    ? opts.map((o) => {
        const checked = !selectedSet || selectedSet.has(String(o).trim().toLowerCase());
        return `<label class="col-pop-item" data-opt-val="${escapeHtml(String(o).toLowerCase())}"><input type="checkbox" class="col-pop-chk" value="${escapeHtml(o)}" ${checked ? "checked" : ""} /><span>${escapeHtml(o)}</span></label>`;
      }).join("")
    : `<div style="font-size:11.5px;color:var(--muted);padding:6px;">Tidak ada pilihan</div>`;

  pop.innerHTML = `
    <div class="col-pop-hdr">
      <span>${escapeHtml(colObj.label)}</span>
      <button class="icon-btn" style="color:#fff;width:22px;height:22px;font-size:13px;" onclick="closeColMenu()">✕</button>
    </div>
    <div class="col-pop-section">
      <button class="col-pop-sort-btn ${isAsc ? "active" : ""}" onclick="applyColSort(${col}, 'asc')">↑ Urutkan A → Z / Terkecil</button>
      <button class="col-pop-sort-btn ${isDesc ? "active" : ""}" onclick="applyColSort(${col}, 'desc')">↓ Urutkan Z → A / Terbesar</button>
      ${state.sortCol === col ? `<button class="col-pop-sort-btn" onclick="applyColSort(${col}, null)">↺ Hapus Urutan</button>` : ""}
    </div>
    <div class="col-pop-section">
      <input id="colPopSearch" class="col-pop-search" type="text" value="${escapeHtml(curText)}" placeholder="Cari atau ketik filter..." oninput="filterColMenuList(this.value)" />
      <div class="col-pop-links">
        <button class="col-pop-link" onclick="toggleColMenuAll(true)">Pilih Semua</button>
        <button class="col-pop-link" onclick="toggleColMenuAll(false)">Kosongkan</button>
      </div>
      <div id="colPopList" class="col-pop-list">${listHtml}</div>
    </div>
    <div class="col-pop-foot">
      <button class="btn btn-sm" onclick="resetColMenuFilter(${col})">Reset Kolom</button>
      <button class="btn btn-sm btn-primary" onclick="applyColMenuFilter(${col})">Terapkan</button>
    </div>
  `;

  pop.style.display = "block";
  const thRect = ev.currentTarget.getBoundingClientRect();
  const popW = 252;
  const left = Math.max(10, Math.min(thRect.left, window.innerWidth - popW - 12));
  const top = Math.min(thRect.bottom + 4, window.innerHeight - 360);
  pop.style.left = left + "px";
  pop.style.top = Math.max(10, top) + "px";
}

function filterColMenuList(q) {
  const ql = q.trim().toLowerCase();
  document.querySelectorAll("#colPopList .col-pop-item").forEach((el) => {
    const txt = el.dataset.optVal || "";
    el.style.display = !ql || txt.includes(ql) ? "flex" : "none";
  });
}

function toggleColMenuAll(checked) {
  document.querySelectorAll("#colPopList .col-pop-item").forEach((el) => {
    if (el.style.display !== "none") {
      const chk = el.querySelector(".col-pop-chk");
      if (chk) chk.checked = checked;
    }
  });
}

function applyColSort(col, dir) {
  if (!dir) {
    state.sortCol = null;
    state.sortDir = "asc";
  } else {
    state.sortCol = col;
    state.sortDir = dir;
  }
  state.page = 1;
  closeColMenu();
  loadTableData();
}

function applyColMenuFilter(col) {
  const qVal = (document.getElementById("colPopSearch")?.value || "").trim();
  const allChks = Array.from(document.querySelectorAll("#colPopList .col-pop-chk"));
  const checkedVals = allChks.filter((c) => c.checked).map((c) => c.value);
  if (allChks.length && checkedVals.length < allChks.length) {
    state.colFilters[String(col)] = checkedVals.length ? checkedVals : ["__NO_MATCH__"];
  } else if (qVal) {
    state.colFilters[String(col)] = qVal;
  } else {
    delete state.colFilters[String(col)];
  }
  state.page = 1;
  closeColMenu();
  loadTableData();
}

function resetColMenuFilter(col) {
  delete state.colFilters[String(col)];
  if (state.sortCol === col) {
    state.sortCol = null;
    state.sortDir = "asc";
  }
  state.page = 1;
  closeColMenu();
  loadTableData();
}

document.addEventListener("click", () => closeColMenu());

function formatBadge(val) {
  const s = String(val || "").trim();
  const up = s.toUpperCase();
  if (!s) return "";
  if (["COMPLETED", "INVOICED", "CONFIRMED", "BERES", "OK", "KLOP"].includes(up)) return `<span class="badge ok">${escapeHtml(s)}</span>`;
  if (["TELAT", "CANCELED", "TERLAMBAT", "BELUM ADA KEPUTUSAN"].includes(up)) return `<span class="badge bad">${escapeHtml(s)}</span>`;
  if (["PRINTED", "WIP", "WIP COMP", "WIP TECH", "PROSES", "SAVED", "TUNGGU JADWAL"].includes(up)) return `<span class="badge info">${escapeHtml(s)}</span>`;
  if (up.startsWith("FIN ") || up.startsWith("PR ")) return `<span class="badge warn">${escapeHtml(s)}</span>`;
  return escapeHtml(s);
}

async function loadTableData(opts = {}) {
  const q = encodeURIComponent(document.getElementById("tableSearch").value.trim());
  const sortPart = state.sortCol ? `&sort_col=${state.sortCol}&sort_dir=${state.sortDir}` : "";
  const hasColFilters = Object.keys(state.colFilters).length > 0;
  const cfPart = hasColFilters ? `&col_filters=${encodeURIComponent(JSON.stringify(state.colFilters))}` : "";
  const d = await apiGet(`/api/table/${encodeURIComponent(state.activeTable)}?page=${state.page}&page_size=${state.pageSize}&q=${q}${sortPart}${cfPart}`);
  state.tableMeta = d;

  document.getElementById("pageTitle").textContent = d.name;
  document.getElementById("pageSub").textContent = `${d.total.toLocaleString("id-ID")} data aktif`;

  const totalPages = Math.max(1, Math.ceil(d.total / d.page_size));
  state.totalPages = totalPages;
  state.page = Math.min(Math.max(1, Number(d.page) || 1), totalPages);
  const startNo = (state.page - 1) * d.page_size;
  document.getElementById("tableSummary").textContent = d.total ? `${startNo + 1}–${Math.min(startNo + d.rows.length, d.total)} dari ${d.total.toLocaleString("id-ID")} data` : "Tidak ada data";
  document.getElementById("tablePageInfo").textContent = `${state.page} / ${totalPages}`;
  const btnPrev = document.getElementById("btnPrevPage");
  const btnNext = document.getElementById("btnNextPage");
  if (btnPrev) btnPrev.disabled = state.page <= 1;
  if (btnNext) btnNext.disabled = state.page >= totalPages;

  const actBox = document.getElementById("tableActionBtns");
  const extraSuratBtns = {
    "WIP TRADE IN": [
      { label: "Form Penukaran Unit (TRADE IN)", fn: "openSuratSheet('TRADE IN')" },
      { label: "Trade In Siap Kirim GBJ", fn: "openTable('WIP TRADE IN KIRIM')" },
      { label: "Surat Jalan Trade In", fn: "openSuratSheet('SURAT JALAN TRADE IN')" },
    ],
    "WIP TRADE IN KIRIM": [
      { label: "← WIP Trade In", fn: "openTable('WIP TRADE IN')" },
      { label: "Surat Jalan Trade In", fn: "openSuratSheet('SURAT JALAN TRADE IN')" },
      { label: "Form Trade In", fn: "openSuratSheet('TRADE IN')" },
    ],
    "WIP ACC PANEL": [
      { label: "Form ACC Panel", fn: "openSuratSheet('ACC PANEL')" },
      { label: "Surat Jalan ACC Panel", fn: "openSuratSheet('FORM SJ ACC PANEL')" },
      { label: "Surat ACC MOB", fn: "openSuratSheet('SURAT ACC MOB')" },
    ],
    "FBB NR": [
      { label: "Surat Jalan TSN", fn: "openSuratSheet('FORM TSN')" },
      { label: "Surat Jalan RTR", fn: "openSuratSheet('FORM NR')" },
      { label: "Form TSP", fn: "openSuratSheet('FORM TSP')" },
      { label: "Form CABO", fn: "openSuratSheet('FORM CABO')" },
    ],
    "PRINTED CABO": [
      { label: "Form CABO", fn: "openSuratSheet('FORM CABO')" },
    ],
  };
  let actHtml = (extraSuratBtns[d.name] || [])
    .map((b) => `<button class="btn btn-sm btn-primary" onclick="${b.fn}">${escapeHtml(b.label)}</button>`)
    .join("");
  const btns = (d.shapes || []).filter((s) => s.macro && !s.macro.startsWith("TUTUP") && s.macro !== "KEMBALI" && s.text).slice(0, 5);
  actHtml += btns
    .map((b) => `<button class="btn btn-sm" onclick="handleShapeMacro('${b.macro.replace(/'/g, "\\'")}')">${escapeHtml(b.text)}</button>`)
    .join("");
  if (hasColFilters || state.sortCol || document.getElementById("tableSearch").value.trim()) {
    actHtml += `<button class="btn btn-sm" onclick="resetAllTableFilters()">Reset Filter</button>`;
  }
  actBox.innerHTML = actHtml;

  const tbl = document.getElementById("dataTable");
  let html = "<thead><tr class='hdr-titles'><th style='width:52px;text-align:center;cursor:default;'>No</th>";
  for (const col of d.columns) {
    const isSorted = state.sortCol === col.col;
    const isFiltered = !!state.colFilters[String(col.col)];
    const cls = [isSorted ? "sorted" : "", isFiltered ? "filtered" : ""].filter(Boolean).join(" ");
    const sortSym = isSorted ? (state.sortDir === "asc" ? " ▲" : " ▼") : "";
    const filtSym = isFiltered ? " ⏷" : "";
    const dropSym = (!sortSym && !filtSym) ? " ▾" : "";
    html += `<th class="${cls}" onclick="openColMenu(${col.col}, event)" title="Klik untuk Urutkan &amp; Filter">${escapeHtml(col.label)}<span style="opacity:${(sortSym || filtSym) ? 1 : 0.65};font-size:11px;">${sortSym}${filtSym}${dropSym}</span></th>`;
  }
  html += "</tr></thead><tbody>";

  if (!d.rows.length) {
    html += `<tr><td colspan="${d.columns.length + 1}" style="text-align:center;padding:32px;color:var(--muted);">Belum ada data yang cocok</td></tr>`;
  } else {
    d.rows.forEach((rObj, idx) => {
      html += `<tr><td class="col-no">${startNo + idx + 1}</td>`;
      for (const col of d.columns) {
        const cell = rObj.cells[String(col.col)] || { raw: "", display: "", formula: "" };
        const disp = cell.display || "";
        const colLbl = col.label.toUpperCase();
        const useBadge = colLbl.includes("STATUS") || colLbl.includes("KET") || colLbl.includes("STOK");
        const content = useBadge ? formatBadge(disp) : escapeHtml(disp);
        if (cell.checkbox) {
          const cb = cell.checkbox;
          const lbl = cb.checked ? "YA" : "";
          html += `<td style="text-align:center;"><label class="tbl-chk-label"><input type="checkbox" ${cb.checked ? "checked" : ""} onchange="toggleTableCheckbox('${d.name.replace(/'/g, "\\'")}',${cb.row},${cb.col},${Boolean(cb.val_on)},${Boolean(cb.val_off)},this)" /><span>${lbl}</span></label></td>`;
        } else if (cell.formula) {
          html += `<td title="${escapeHtml(disp)}">${content}</td>`;
        } else {
          const rawEnc = encodeURIComponent(JSON.stringify({ raw: cell.raw ?? "", display: disp }));
          html += `<td title="${escapeHtml(disp)}" ondblclick="editTableCell('${d.name.replace(/'/g, "\\'")}',${rObj.row},${col.col},'${rawEnc}')">${content}</td>`;
        }
      }
      html += "</tr>";
    });
  }
  html += "</tbody>";
  tbl.innerHTML = html;
  if (opts && opts.resetScroll) {
    const sc = document.querySelector("#tableView .table-scroll");
    if (sc) sc.scrollTop = 0;
  }
}

async function toggleTableCheckbox(sheet, row, col, valOn, valOff, inpEl) {
  const nextVal = inpEl.checked ? valOn : valOff;
  const span = inpEl.parentElement?.querySelector("span");
  if (span) span.textContent = inpEl.checked ? "YA" : "";
  inpEl.disabled = true;
  try {
    const res = await apiPost("/api/cell", { sheet, row, col, value: nextVal });
    if (res.ok) {
      showToast(`${sheet} baris ${row} → ${inpEl.checked ? "YA" : "TIDAK"}`);
    } else {
      inpEl.checked = !inpEl.checked;
      if (span) span.textContent = inpEl.checked ? "YA" : "";
    }
  } catch (err) {
    inpEl.checked = !inpEl.checked;
    if (span) span.textContent = inpEl.checked ? "YA" : "";
    showToast("Gagal memperbarui ceklis");
  } finally {
    inpEl.disabled = false;
  }
}

async function editTableCell(sheet, row, col, rawEnc) {
  const cell = JSON.parse(decodeURIComponent(rawEnc));
  const cur = cell.raw !== "" && cell.raw !== null && cell.raw !== undefined ? cell.raw : (cell.display || "");
  const nextVal = prompt(`Edit data (baris ${row}):`, cur);
  if (nextVal === null) return;
  const res = await apiPost("/api/cell", { sheet, row, col, value: nextVal });
  if (res.ok) {
    showToast("Data diperbarui");
    await refreshAppState();
    await loadTableData();
  }
}

async function runAction(name, opts = {}) {
  const heavyActions = new Set(["JABOTO", "JAB", "ASR10DRIVEU", "ASR10_OTOMATIS", "ASA1_OTOMATIS", "RefreshAll"]);
  if (heavyActions.has(name)) {
    state.jobRunning = true;
    openModal("modalProgress");
    document.getElementById("progMsg").textContent = "Mohon Tunggu...";
    document.getElementById("progFill").style.width = "5%";
    document.getElementById("progPct").textContent = "5%";
    try {
      const startRes = await apiPost(`/api/action/${encodeURIComponent(name)}?async=1`);
      if (startRes.async) {
        let lastMsg = "";
        let maxPct = 5;
        while (true) {
          await new Promise((r) => setTimeout(r, 350));
          let p;
          try { p = await apiGet("/api/progress"); } catch { continue; }
          const prog = p.progress || {};
          const rawPct = Number(prog.pct) || 0;
          const showPct = prog.active ? Math.max(maxPct, rawPct) : 100;
          maxPct = showPct;
          document.getElementById("progMsg").textContent = "Mohon Tunggu...";
          document.getElementById("progFill").style.width = showPct + "%";
          document.getElementById("progPct").textContent = showPct + "%";
          lastMsg = prog.message || "";
          if (!prog.active) break;
        }
        closeModal("modalProgress");
        await refreshAppState(true);
        if (state.activeView === "TABLE") await loadTableData();
        else if (state.activeView === "SURAT") await loadSuratData();
        else if (state.activeView === "SLA") await loadSlaData();
        if (!opts.auto || (lastMsg && !lastMsg.startsWith("Gagal"))) {
          showToast(lastMsg || "Selesai");
        }
        return;
      }
    } finally {
      state.jobRunning = false;
    }
  }
  const res = await apiPost(`/api/action/${encodeURIComponent(name)}`);
  closeModal("modalProgress");
  await refreshAppState(true);
  if (state.activeView === "TABLE") await loadTableData();
  else if (state.activeView === "SURAT") await loadSuratData();
  showToast(res.ok ? "Selesai" : `Info: ${res.error || "Cek log sistem"}`);
}

function handleShapeMacro(macro) {
  if (macro === "JalankanOtomasiArtemis") { runAction("TSN"); return; }
  if (macro === "BUATKOG") { runAction("KOG"); return; }
  if (macro === "PRINTR" || macro.startsWith("cetak") || macro.startsWith("CETAK")) { window.print(); return; }
  runAction(macro);
}

async function refreshPQ(queryName) {
  showToast(`Mengambil ${queryName}...`);
  const res = await apiPost("/api/action/RefreshQuery", { query: queryName });
  await refreshAppState();
  showToast(res.ok ? `${queryName} diperbarui (${res.rows} baris)` : `Gagal: ${res.error}`);
}

async function uploadManualFile() {
  const target = document.getElementById("uploadTarget").value;
  const fInput = document.getElementById("uploadFile");
  if (!fInput.files.length) { showToast("Pilih file terlebih dahulu"); return; }
  const fd = new FormData();
  fd.append("file", fInput.files[0]);
  const r = await fetch(`${API_BASE}/api/upload/${target}`, { method: "POST", body: fd });
  const res = await r.json();
  await refreshAppState();
  if (state.activeView === "TABLE") await loadTableData();
  showToast(res.ok ? `Berhasil diproses (${res.rows} baris)` : `Gagal: ${res.error}`);
}

function triggerAsa1Upload() {
  state.pendingAsa1File = null;
  const inp1 = document.getElementById("fileAsa1Input");
  const inp11 = document.getElementById("fileAsa11Input");
  const panel = document.getElementById("asa1PairPanel");
  if (panel) panel.style.display = "none";
  if (inp1) inp1.value = "";
  if (inp11) inp11.value = "";
  showToast("Langkah 1/2: Pilih file ASA1 (.xls/.xlsx)...");
  if (inp1) inp1.click();
}

function cancelAsa1Pair() {
  state.pendingAsa1File = null;
  const panel = document.getElementById("asa1PairPanel");
  if (panel) panel.style.display = "none";
  const inp1 = document.getElementById("fileAsa1Input");
  const inp11 = document.getElementById("fileAsa11Input");
  if (inp1) inp1.value = "";
  if (inp11) inp11.value = "";
}

function onAsa1FilePicked(inp) {
  if (!inp || !inp.files.length) return;
  state.pendingAsa1File = inp.files[0];
  const inp11 = document.getElementById("fileAsa11Input");
  if (!inp11) return;
  inp11.value = "";
  showToast(`File ASA1 dipilih (${state.pendingAsa1File.name}). Pilih file ASA11...`);

  // Langsung buka dialog pilih file ASA11 otomatis tanpa popup klik lagi
  let pickerOpened = false;
  try {
    if (typeof inp11.showPicker === "function") {
      inp11.showPicker();
      pickerOpened = true;
    } else {
      inp11.click();
      pickerOpened = true;
    }
  } catch (err) {
    pickerOpened = false;
  }

  if (!pickerOpened) {
    const panel = document.getElementById("asa1PairPanel");
    const lbl = document.getElementById("asa1SelectedName");
    if (lbl) lbl.textContent = `File ASA1 dipilih: ${state.pendingAsa1File.name} — Langkah 2/2: Pilih file ASA11`;
    if (panel) panel.style.display = "block";
  }
}

async function onAsa11FilePicked(inp) {
  if (!inp || !inp.files.length) return;
  if (!state.pendingAsa1File) {
    alert("Pilih file ASA1 terlebih dahulu!");
    triggerAsa1Upload();
    return;
  }
  const f1 = state.pendingAsa1File;
  const f2 = inp.files[0];
  const fd = new FormData();
  fd.append("asa1", f1);
  fd.append("asa11", f2);

  state.jobRunning = true;
  closeModal("modalInput");
  openModal("modalProgress");
  document.getElementById("progMsg").textContent = "Mohon Tunggu...";
  document.getElementById("progFill").style.width = "35%";
  document.getElementById("progPct").textContent = "35%";

  try {
    const r = await fetch(`${API_BASE}/api/input/asa1`, { method: "POST", body: fd });
    const res = await r.json();
    if (!res.ok) {
      closeModal("modalProgress");
      alert(res.error || "Gagal memproses ASA1 & ASA11");
      return;
    }
    cancelAsa1Pair();
    document.getElementById("progFill").style.width = "100%";
    document.getElementById("progPct").textContent = "100%";
    await refreshAppState(true);
    if (state.activeView === "TABLE") await loadTableData();
    else if (state.activeView === "SURAT") await loadSuratData();
    showToast(`INPUT DATA ASA1 & ASA11 selesai (${res.rows} baris)`);
  } finally {
    state.jobRunning = false;
    closeModal("modalProgress");
  }
}

function toggleAsr10Picker(force) {
  const el = document.getElementById("asr10PickerPanel");
  const show = typeof force === "boolean" ? force : el.style.display === "none";
  el.style.display = show ? "block" : "none";
}

async function uploadAsr10Files() {
  const fBeres = document.getElementById("asr10BeresFile").files[0];
  const fPending = document.getElementById("asr10PendingFile").files[0];
  if (!fBeres || !fPending) {
    alert("Pilih kedua file CSV: ASR10 BERES dan ASR10 PENDING!");
    return;
  }
  const fd = new FormData();
  fd.append("beres", fBeres);
  fd.append("pending", fPending);
  state.jobRunning = true;
  toggleAsr10Picker(false);
  closeModal("modalInput");
  openModal("modalProgress");
  document.getElementById("progMsg").textContent = "Mohon Tunggu...";
  document.getElementById("progFill").style.width = "35%";
  document.getElementById("progPct").textContent = "35%";
  try {
    const r = await fetch(`${API_BASE}/api/input/asr10`, { method: "POST", body: fd });
    const res = await r.json();
    if (!res.ok) {
      alert(res.error || "Gagal memproses ASR10");
      return;
    }
    await refreshAppState(true);
    if (state.activeView === "TABLE") await loadTableData();
    else if (state.activeView === "SURAT") await loadSuratData();
    showToast(`INPUT DATA ASR10 selesai (${res.rows} baris)`);
  } finally {
    state.jobRunning = false;
    closeModal("modalProgress");
  }
}

async function toggleWaDryRun(checked) {
  await apiPost("/api/config", { wa_dry_run: checked });
  await refreshAppState();
}

async function previewWA() {
  const rep = document.getElementById("waReportSelect").value;
  const res = await apiPost("/api/wa/preview", { report: rep });
  const box = document.getElementById("waPreviewBox");
  if (!res.ok) {
    state.waPreviewMessages = [];
    box.textContent = res.error || "Data kosong";
    return;
  }
  state.waPreviewMessages = res.messages;
  box.textContent = res.messages.map((m, i) => `[#${i + 1} -> ${m.target}]\n${m.message}`).join("\n\n" + "-".repeat(36) + "\n\n");
}

async function sendPreviewedWA() {
  if (!state.waPreviewMessages.length) await previewWA();
  if (!state.waPreviewMessages.length) return;
  const res = await apiPost("/api/wa/send", { messages: state.waPreviewMessages });
  await refreshAppState();
  showToast(`Diproses: ${res.results[0]?.status || "OK"}`);
}

async function sendGAS(endpoint) {
  const res = await apiPost("/api/gas/send", { endpoint });
  showToast(res.ok ? `Sync ${endpoint} berhasil` : `Gagal: ${res.error}`);
}

state.selectedKwRow = null;
state.selectedDaftarRow = null;
state.selectedKar = null; // { kategori, row }
state.selectedAbsen = {}; // { sheet: row }

async function openKwitansiModal() {
  openModal("modalKwitansi");
  state.selectedKwRow = null;
  renderKwitansi(await apiGet("/api/forms/kwitansi"));
}
function renderKwitansi(res) {
  document.getElementById("kwInvoice").value = res.invoice || "";
  document.getElementById("kwNama").value = res.nama || "";
  document.querySelector("#tblKwitansi tbody").innerHTML = (res.items || [])
    .map((it) => {
      const selCls = state.selectedKwRow === it.row ? "selected" : "";
      const enc = encodeURIComponent(JSON.stringify(it));
      return `<tr class="uf-sel-row ${selCls}" onclick="kwSelectRow('${enc}')"><td>${it.row}</td><td>${escapeHtml(it.jenis)}</td><td>${escapeHtml(it.uraian)}</td><td style="text-align:right;">${Number(it.biaya || 0).toLocaleString("id-ID")}</td></tr>`;
    })
    .join("");
}
function kwSelectRow(enc) {
  const it = JSON.parse(decodeURIComponent(enc));
  state.selectedKwRow = it.row;
  document.getElementById("kwJenis").value = it.jenis || "PART";
  document.getElementById("kwUraian").value = it.uraian || "";
  document.getElementById("kwBiaya").value = it.biaya || "";
  document.querySelectorAll("#tblKwitansi tbody tr").forEach((tr) => {
    tr.classList.toggle("selected", Number(tr.cells[0]?.textContent) === it.row);
  });
}
async function kwSubmitNew() {
  await apiPost("/api/forms/kwitansi", {
    op: "set_header",
    invoice: document.getElementById("kwInvoice").value,
    nama: document.getElementById("kwNama").value,
  });
  const uraian = document.getElementById("kwUraian").value.trim();
  const biaya = document.getElementById("kwBiaya").value;
  let res;
  if (uraian || biaya) {
    res = await apiPost("/api/forms/kwitansi", {
      op: "add",
      jenis: document.getElementById("kwJenis").value,
      uraian,
      biaya,
    });
    document.getElementById("kwUraian").value = "";
    document.getElementById("kwBiaya").value = "";
  } else {
    res = await apiGet("/api/forms/kwitansi");
  }
  state.selectedKwRow = null;
  renderKwitansi(res);
  showToast("Data Nota Djarum disimpan");
}
async function kwEditSelected() {
  if (!state.selectedKwRow) {
    showToast("Pilih baris di tabel kanan dulu untuk Edit");
    return;
  }
  await apiPost("/api/forms/kwitansi", {
    op: "set_header",
    invoice: document.getElementById("kwInvoice").value,
    nama: document.getElementById("kwNama").value,
  });
  const res = await apiPost("/api/forms/kwitansi", {
    op: "edit",
    row: state.selectedKwRow,
    jenis: document.getElementById("kwJenis").value,
    uraian: document.getElementById("kwUraian").value,
    biaya: document.getElementById("kwBiaya").value,
  });
  showToast(`Baris ${state.selectedKwRow} diperbarui`);
  renderKwitansi(res);
}
async function kwDelSelected() {
  if (!state.selectedKwRow) {
    showToast("Pilih baris di tabel kanan dulu untuk Hapus");
    return;
  }
  const res = await apiPost("/api/forms/kwitansi", { op: "delete", row: state.selectedKwRow });
  state.selectedKwRow = null;
  renderKwitansi(res);
  showToast("Baris Nota dihapus");
}
async function kwOpenPrint() {
  await apiPost("/api/forms/kwitansi", {
    op: "set_header",
    invoice: document.getElementById("kwInvoice").value,
    nama: document.getElementById("kwNama").value,
  });
  closeModal("modalKwitansi");
  await openSuratSheet("NOTA");
}

async function switchOutputTab(tab, btn) {
  document.querySelectorAll("#modalOutput .tab-btn").forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  document.getElementById("outTabWa").style.display = tab === "wa" ? "block" : "none";
  document.getElementById("outTabTeknisi").style.display = tab === "teknisi" ? "block" : "none";
  if (tab === "teknisi") await loadOutputTeknisi(false);
}

async function loadOutputTeknisi(doRefresh) {
  if (doRefresh) {
    await runAction("RefreshAll");
  }
  const res = await apiGet("/api/forms/output_teknisi");
  state.outputTeknisiRows = res.rows || [];
  document.getElementById("tblOutputTeknisi").innerHTML = state.outputTeknisiRows
    .map((r, i) => `<tr>${r.map((c) => i === 0 ? `<th>${escapeHtml(c)}</th>` : `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
    .join("");

  // Ringkasan per teknisi (Frame1 ListBox2)
  const hdr = state.outputTeknisiRows[0] || [];
  const counts = hdr.map((name, idx) => {
    if (idx === 0) return null;
    const filled = state.outputTeknisiRows.slice(1).filter((rw) => String(rw[idx] || "").trim() !== "").length;
    return { name, filled };
  }).filter((x) => x && x.name);
  document.getElementById("tblOutputSummary").innerHTML =
    "<tr><th>Teknisi</th><th>Total Hari Terisi</th></tr>" +
    counts.map((c) => `<tr><td>${escapeHtml(c.name)}</td><td><b>${c.filled}</b></td></tr>`).join("");
}

function copyOutputTeknisi(mode = "all") {
  const txt = (state.outputTeknisiRows || []).map((r) => r.join("\t")).join("\n");
  if (!txt) return;
  navigator.clipboard?.writeText(txt);
  const label = mode === "fin" ? "Data FIN" : (mode === "link" ? "Link & Tabel FIN" : "Data Output Teknisi");
  showToast(`${label} disalin ke clipboard`);
}

async function openDaftarModal() {
  openModal("modalDaftar");
  state.selectedDaftarRow = null;
  await loadDaftar();
}
async function loadDaftar() {
  const res = await apiGet("/api/forms/daftar");
  state.daftarItems = res.items || [];
  renderDaftarRows();
}
function renderDaftarRows() {
  const q = (document.getElementById("dafSearch")?.value || "").trim().toLowerCase();
  const list = (state.daftarItems || []).filter((it) => !q || `${it.nama} ${it.keterangan} ${it.kategori}`.toLowerCase().includes(q));
  document.querySelector("#tblDaftar tbody").innerHTML = list
    .map((it) => {
      const sel = state.selectedDaftarRow === it.row ? "selected" : "";
      const enc = encodeURIComponent(JSON.stringify(it));
      return `<tr class="uf-sel-row ${sel}" onclick="selectDaftarRow('${enc}',this)"><td>${escapeHtml(it.nama)}</td><td>${escapeHtml(it.keterangan)}</td><td>${escapeHtml(it.kategori)}</td></tr>`;
    })
    .join("");
}
function selectDaftarRow(enc, tr) {
  const it = JSON.parse(decodeURIComponent(enc));
  state.selectedDaftarRow = it.row;
  document.getElementById("dafNama").value = it.nama || "";
  document.getElementById("dafKet").value = it.keterangan || "";
  document.getElementById("dafKat").value = it.kategori || "";
  document.querySelectorAll("#tblDaftar tbody tr").forEach((r) => r.classList.remove("selected"));
  tr.classList.add("selected");
}
async function addDaftar() {
  await apiPost("/api/forms/daftar", {
    op: "add",
    nama: document.getElementById("dafNama").value,
    keterangan: document.getElementById("dafKet").value,
    kategori: document.getElementById("dafKat").value,
  });
  document.getElementById("dafNama").value = "";
  document.getElementById("dafKet").value = "";
  document.getElementById("dafKat").value = "";
  state.selectedDaftarRow = null;
  await loadDaftar();
  showToast("Data service ditambahkan");
}
async function editSelectedDaftar() {
  if (!state.selectedDaftarRow) {
    showToast("Pilih baris di daftar kanan dulu untuk Edit");
    return;
  }
  await apiPost("/api/forms/daftar", {
    op: "edit",
    row: state.selectedDaftarRow,
    nama: document.getElementById("dafNama").value,
    keterangan: document.getElementById("dafKet").value,
    kategori: document.getElementById("dafKat").value,
  });
  await loadDaftar();
  showToast("Data service diperbarui");
}
async function delSelectedDaftar() {
  if (!state.selectedDaftarRow) {
    showToast("Pilih baris di daftar kanan dulu untuk Hapus");
    return;
  }
  await apiPost("/api/forms/daftar", { op: "delete", row: state.selectedDaftarRow });
  state.selectedDaftarRow = null;
  await loadDaftar();
  showToast("Data service dihapus");
}

async function openAuditModal() {
  openModal("modalAudit");
  const d = await apiGet("/api/audit");
  document.getElementById("healthSummaryText").textContent = `${d.calc_errors.length} error · ${d.repair_log.length} rumus disempurnakan`;
  document.querySelector("#tblLogs tbody").innerHTML = d.logs
    .slice(0, 40)
    .map((l) => `<tr><td>${escapeHtml(l.time)}</td><td>${escapeHtml(l.source)}</td><td>${escapeHtml(l.message)}</td></tr>`)
    .join("");
  document.getElementById("cfgPathsGrid").innerHTML = Object.entries(d.config.paths || {})
    .map(([k, v]) => `<div class="form-field"><label>${k}</label><input data-cfg-key="${k}" type="text" value="${escapeHtml(v)}" /></div>`)
    .join("");
  renderAllSheetsList();
}

function renderAllSheetsList() {
  if (!state.data) return;
  const q = (document.getElementById("allSheetsFilter").value || "").trim().toLowerCase();
  const list = state.data.sheets.filter((s) => !q || s.name.toLowerCase().includes(q));
  document.getElementById("totalSheetCount").textContent = state.data.sheets.length;
  document.getElementById("allSheetsList").innerHTML = list
    .map((s) => `<button class="btn btn-sm" onclick="closeModal('modalAudit'); openTable('${s.name.replace(/'/g, "\\'")}')">${escapeHtml(s.name)}</button>`)
    .join("");
}

async function savePathsConfig() {
  const paths = {};
  document.querySelectorAll("[data-cfg-key]").forEach((inp) => { paths[inp.dataset.cfgKey] = inp.value; });
  await apiPost("/api/config", { paths });
  showToast("Pengaturan path disimpan");
}

function _colLettersToIdx(letStr) {
  let n = 0;
  for (const ch of letStr.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

function _parseRef(refStr) {
  const m = /^([A-Z]+)(\d+)$/i.exec(refStr.trim());
  if (!m) return null;
  return { c: _colLettersToIdx(m[1]), r: parseInt(m[2], 10) };
}

async function loadSuratData() {
  const sh = state.activeTable;
  const maxRows = sh === "NOTA" ? 48 : ((sh === "TRADE IN" || sh === "ACC PANEL") ? 110 : 72);
  const maxCols = sh === "NOTA" ? 16 : 26;
  const fetches = [apiGet(`/api/sheet/${encodeURIComponent(sh)}?r1=1&r2=${maxRows}&c1=1&c2=${maxCols}`)];
  if (sh === "TRADE IN") {
    fetches.push(apiGet("/api/form_pics/TRADE_IN").catch(() => ({ pics: {} })));
  } else if (sh === "ACC PANEL") {
    fetches.push(apiGet("/api/form_pics/ACC_PANEL").catch(() => ({ pics: {} })));
    fetches.push(apiGet("/api/forms/wip_acc_panel").catch(() => ({ items: [] })));
  }
  const results = await Promise.all(fetches);
  const d = results[0];
  const srvPics = (results[1] && results[1].pics) ? results[1].pics : {};
  const picKey = sh === "ACC PANEL" ? "ACC_PANEL" : "TRADE_IN";
  const localPics = _getLocalPics(picKey);
  const picMap = { ...srvPics, ...localPics };
  const wipAccItems = (results[2] && results[2].items) ? results[2].items : [];

  document.getElementById("pageTitle").textContent = d.name;
  document.getElementById("pageSub").textContent = "Formulir & Dokumen Cetak — klik kolom atau panel kanan untuk ubah isi/foto, lalu Cetak PDF";

  const actBox = document.getElementById("suratActionBtns");
  if (sh === "TRADE IN") {
    actBox.innerHTML = `<button class="btn btn-sm btn-primary" onclick="openSuratSheet('SURAT JALAN TRADE IN')">Buka Surat Jalan Trade In</button>`;
  } else if (sh === "SURAT JALAN TRADE IN") {
    actBox.innerHTML = `<button class="btn btn-sm" onclick="openSuratSheet('TRADE IN')">← Form Penukaran Unit</button>`;
  } else if (sh === "ACC PANEL" || sh === "FORM SJ ACC PANEL" || sh === "SURAT ACC MOB") {
    actBox.innerHTML = `
      <button class="btn btn-sm ${sh === "ACC PANEL" ? "btn-primary" : ""}" onclick="openSuratSheet('ACC PANEL')">Form ACC Panel</button>
      <button class="btn btn-sm ${sh === "FORM SJ ACC PANEL" ? "btn-primary" : ""}" onclick="openSuratSheet('FORM SJ ACC PANEL')">Surat Jalan ACC Panel</button>
      <button class="btn btn-sm ${sh === "SURAT ACC MOB" ? "btn-primary" : ""}" onclick="openSuratSheet('SURAT ACC MOB')">Surat ACC MOB</button>
    `;
  } else if (sh === "FORM TSN" || sh === "FORM NR") {
    actBox.innerHTML = `
      <button class="btn btn-sm ${sh === "FORM TSN" ? "btn-primary" : ""}" onclick="openSuratSheet('FORM TSN')">Surat Jalan TSN</button>
      <button class="btn btn-sm ${sh === "FORM NR" ? "btn-primary" : ""}" onclick="openSuratSheet('FORM NR')">Surat Jalan RTR (NR)</button>
      <button class="btn btn-sm" onclick="openTable('FBB NR')">← Tabel FBB NR</button>
    `;
  } else if (sh === "NOTA") {
    actBox.innerHTML = `<button class="btn btn-sm btn-primary" onclick="openKwitansiModal()">Edit di Form Nota Djarum</button>`;
  } else {
    actBox.innerHTML = "";
  }

  const rowMap = new Map((d.rows || []).map((ro) => [ro.row, ro.cells || {}]));
  const cellAt = (r, c) => (rowMap.get(r) || {})[String(c)] || { raw: "", display: "", formula: "" };
  const valAt = (r, c) => {
    const v = cellAt(r, c).display;
    return v === undefined || v === null ? "" : String(v);
  };

  setPrintOrientation(sh === "ACC PANEL");

  let html = "";
  if (sh === "TRADE IN") {
    html = renderTradeInDoc(sh, valAt, cellAt, picMap);
  } else if (["SURAT JALAN TRADE IN", "FORM SJ ACC PANEL", "FORM TSN", "FORM NR", "FORM TSP"].includes(sh)) {
    html = renderSkmForm(sh, valAt, cellAt);
  } else if (sh === "ACC PANEL") {
    html = renderAccPanelDoc(sh, valAt, cellAt, picMap, wipAccItems);
  } else if (sh === "SURAT ACC MOB") {
    html = renderAccMobDoc(sh, valAt, cellAt);
  } else if (sh === "FORM CABO") {
    html = renderCaboDoc(sh, valAt, cellAt);
  } else if (sh === "NOTA") {
    html = renderNotaDoc(sh, valAt, cellAt);
  } else {
    html = renderCleanFallbackDoc(sh, rowMap, maxRows, maxCols, valAt, cellAt);
  }
  document.getElementById("suratPaper").innerHTML = html;
}

function docInlineInput(sh, r, c, cell, placeholder = "", cls = "doc-inline-input") {
  const val = cell.display || "";
  if (cell.formula) {
    return escapeHtml(val);
  }
  const qSh = sh.replace(/'/g, "\\'");
  return `<input class="${cls}" value="${escapeHtml(val)}" placeholder="${escapeHtml(placeholder)}" onchange="saveFormCell('${qSh}',${r},${c},this.value)" />`;
}

function docSideInput(sh, label, r, c, cell, placeholder = "") {
  const qSh = sh.replace(/'/g, "\\'");
  const val = cell.display || "";
  return `
    <div class="doc-side-group">
      <label class="doc-side-label">${escapeHtml(label)}</label>
      <input class="doc-side-input" value="${escapeHtml(val)}" placeholder="${escapeHtml(placeholder)}" onchange="saveFormCell('${qSh}',${r},${c},this.value)" />
    </div>
  `;
}

function docSideSelect(sh, label, r, c, cell, options) {
  const qSh = sh.replace(/'/g, "\\'");
  const cur = String(cell.display || "").trim();
  const hasCur = options.some((o) => o === cur);
  const allOpts = hasCur ? options : [cur, ...options];
  return `
    <div class="doc-side-group">
      <label class="doc-side-label">${escapeHtml(label)}</label>
      <select class="doc-side-input" onchange="saveFormCell('${qSh}',${r},${c},this.value)">
        ${allOpts.map((o) => `<option value="${escapeHtml(o)}" ${o === cur ? "selected" : ""}>${escapeHtml(o || "(kosong)")}</option>`).join("")}
      </select>
    </div>
  `;
}

function _getLocalPics(formKey) {
  try {
    return JSON.parse(localStorage.getItem(`form_pics_local_${formKey}`) || "{}");
  } catch (_) {
    return {};
  }
}

function _setLocalPics(formKey, map) {
  localStorage.setItem(`form_pics_local_${formKey}`, JSON.stringify(map));
}

function _picSrcUrl(src) {
  if (!src) return "";
  if (src.startsWith("data:") || src.startsWith("http")) return src;
  return `${API_BASE}${src}`;
}

function _compressImageToDataUrl(file, maxDim = 1000, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result || ""));
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const r = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * r);
          h = Math.round(h * r);
        }
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function triggerPicUpload(formKey, slot) {
  const inp = document.getElementById(`picInput_${formKey}_${slot}`);
  if (inp) inp.click();
}

async function uploadFormPic(formKey, slot, inp) {
  const file = inp.files && inp.files[0];
  if (!file) return;
  try {
    const dataUrl = await _compressImageToDataUrl(file);
    const localMap = _getLocalPics(formKey);
    localMap[String(slot)] = dataUrl;
    _setLocalPics(formKey, localMap);
    showToast(`Foto #${slot} disimpan di lokal browser`);
    // Sync opsional ke server di background (tidak memblokir lokal)
    try {
      const fd = new FormData();
      fd.append("file", file);
      fetch(`${API_BASE}/api/form_pics/${formKey}/${slot}`, { method: "POST", body: fd }).catch(() => {});
    } catch (_) {}
    await loadSuratData();
  } catch (err) {
    showToast("Gagal membaca file foto lokal");
  } finally {
    inp.value = "";
  }
}

async function clearFormPics(formKey) {
  const maxSlots = formKey === "ACC_PANEL" ? 4 : 8;
  const cleared = {};
  for (let i = 1; i <= maxSlots; i++) cleared[String(i)] = "";
  _setLocalPics(formKey, cleared);
  try {
    await apiPost(`/api/form_pics/${formKey}/clear`, {});
  } catch (_) {}
  showToast("Semua foto lampiran dihapus");
  await loadSuratData();
}

async function generateNoSurat(sheetName) {
  const res = await apiPost("/api/action/BUAT_NO_SURAT", { sheet: sheetName });
  if (res.ok) {
    showToast(`No. Surat baru: ${res.value}`);
    await loadSuratData();
  } else {
    showToast(res.error || "Gagal membuat No. Surat");
  }
}

async function toggleWipAccRow(row) {
  const res = await apiPost("/api/forms/wip_acc_panel", { row });
  if (res.ok) {
    showToast(`WIP ACC PANEL baris ${row} diperbarui`);
    await loadSuratData();
  }
}

async function saveFormCell(sheet, row, col, value) {
  const res = await apiPost("/api/cell", { sheet, row, col, value });
  if (res.ok) {
    showToast("Formulir diperbarui");
    await loadSuratData();
  }
}

function _flagBtnClass(v) {
  const u = String(v || "").toUpperCase();
  if (u === "YA" || u === "BAIK" || u === "SUDAH") return "is-yes";
  if (u === "BELUM" || u === "TIDAK") return "is-no";
  return "is-warn";
}

function renderTradeInDoc(sh, valAt, cellAt, picMap = {}) {
  const sclRows = [
    { r: 12, action: "SCL" },
    { r: 13, action: "TRDSCL2" },
    { r: 14, action: "TRDSCL3" },
    { r: 15, action: "TRDSCL4" },
    { r: 16, action: "TRDSCL5" },
  ];
  const flags = [
    { label: "SUDAH KONFIRMASI RND", val: valAt(7, 23), action: "RND" },
    { label: "KONDISI FISIK", val: valAt(8, 23), action: "FISIK" },
    { label: "KONDISI FUNGSI", val: valAt(9, 23), action: "FUNGSI" },
    { label: "KWITANSI", val: valAt(10, 23), action: "KW" },
  ];
  const completenessOverrides = [
    { label: "Remot", r: 36, c: 14 },
    { label: "Stand/Kaki", r: 38, c: 14 },
    { label: "Kartu Garansi", r: 39, c: 14 },
    { label: "Buku Petunjuk", r: 40, c: 14 },
    { label: "Speaker", r: 41, c: 14 },
    { label: "Packing / Dus", r: 42, c: 14 },
  ];

  const renderSlot = (slot) => {
    const src = picMap[String(slot)];
    return `
      <div class="doc-photo-slot" onclick="triggerPicUpload('TRADE_IN',${slot})" title="Klik untuk INSERT PIC ${slot}">
        <span class="doc-photo-badge no-print">PIC ${slot}</span>
        ${src
          ? `<img src="${_picSrcUrl(src)}" alt="Lampiran ${slot}" />`
          : `<div class="doc-photo-empty">Foto #${slot} (klik untuk upload)</div>`}
      </div>
    `;
  };

  return `
    <div class="doc-layout">
      <div class="doc-pages-stack">
        <!-- HALAMAN 1 (PORTRAIT): HANYA SURAT TRADE IN -->
        <div class="doc-sheet doc-portrait">
          <div class="doc-page-label no-print">Halaman 1 — Form Trade In (A4 Portrait)</div>
          <div class="doc-brand-row">
            <img class="doc-brand-skm" src="assets/forms/image25.png" alt="PT. SARANA KENCANA MULYA" />
            <img class="doc-brand-poly" src="assets/forms/image26.png" alt="POLYTRON" />
          </div>
          <img class="doc-addr-img" style="max-height:58px;margin-bottom:6px;" src="assets/forms/image8.png" alt="Tasikmalaya Office & Head Office" />

          <div class="doc-banner" style="margin-bottom:8px;">${escapeHtml(valAt(6, 3) || "FORM PENUKARAN UNIT KONSUMEN")}</div>

          <div class="doc-grid-2">
            <table class="doc-kv">
              <tr><td class="k">No. Ordersheet</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(8, 5))}</b></td></tr>
              <tr><td class="k">Tgl. Ordersheet</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(9, 5))}</td></tr>
              <tr><td class="k">Nama Customer</td><td class="sep">:</td><td class="v">${docInlineInput(sh, 10, 5, cellAt(10, 5), "Nama customer")}</td></tr>
              <tr><td class="k">No. KTP / NPWP</td><td class="sep">:</td><td class="v">${docInlineInput(sh, 11, 5, cellAt(11, 5), "No. KTP / NPWP")}</td></tr>
              <tr><td class="k">Alamat KTP / NPWP</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(12, 5))}</td></tr>
              <tr><td class="k">Type Unit Rusak</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(13, 5))}</b></td></tr>
              <tr><td class="k">Tanggal Beli</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(14, 5))}</td></tr>
              <tr><td class="k">Status Garansi</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(15, 5))}</td></tr>
              <tr><td class="k">Masa Pakai Garansi</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(16, 5))}</td></tr>
            </table>

            <div>
              <table class="doc-kv">
                <tr>
                  <td class="k">Tanggal Pengajuan</td><td class="sep">:</td>
                  <td class="v">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                      <span>${escapeHtml(valAt(8, 8))}</span>
                      <div style="text-align:center;line-height:1.15;">
                        <div style="font-size:10px;color:#475569;">Di ajukan Oleh</div>
                        <img class="doc-sig-img" style="height:26px;" src="assets/forms/image6.jpeg" alt="TTD" />
                        <b>${escapeHtml(valAt(10, 9).trim() || "Baut Adhi W.")}</b>
                        <div style="font-size:10px;">${escapeHtml(valAt(11, 9).trim() || "(HoDS)")}</div>
                      </div>
                    </div>
                  </td>
                </tr>
                <tr><td class="k">Nama KTP/NPWP</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(10, 8))}</td></tr>
                <tr><td class="k">No.Seri Unit Rusak</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(13, 8))}</b></td></tr>
                <tr><td class="k">Kerusakan</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(14, 8))}</td></tr>
                <tr><td class="k">Kendala</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(15, 8))}</td></tr>
              </table>
              <div style="margin-top:5px;border:1px solid #cbd5e1;border-radius:4px;padding:4px 6px;">
                <div style="text-align:center;font-weight:700;font-size:10px;margin-bottom:2px;">Mengetahui</div>
                <div class="doc-sig-grid cols-2" style="margin-top:2px;">
                  <div><div class="doc-sig-space" style="height:22px;"></div><div class="doc-sig-name">Harestu Mendra Papa</div><div class="doc-sig-role">(Head Of Raw Material)</div></div>
                  <div><div class="doc-sig-space" style="height:22px;"></div><div class="doc-sig-name">Poedjianto Rahardjo</div><div class="doc-sig-role">(Head Of RND)</div></div>
                </div>
              </div>
            </div>
          </div>

          <div class="doc-note-box" style="margin:6px 0;">${escapeHtml(valAt(20, 3) || "NOTE : Garansi meneruskan dari Tanggal pembelian")}</div>

          <div class="doc-grid-2" style="align-items:start;">
            <table class="doc-kv">
              <tr><td class="k">Type Unit Pengganti</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(25, 5))}</b></td></tr>
              <tr><td class="k">Tambah Harga</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(25, 8))}</b></td></tr>
              <tr><td class="k">Keterangan</td><td class="sep">:</td><td class="v">${docInlineInput(sh, 26, 5, cellAt(26, 5), "*khusus Beda type")}</td></tr>
            </table>
            <div style="text-align:center;border:1px solid #e2e8f0;border-radius:4px;padding:5px;">
              <div style="font-weight:600;">Menyetujui,</div>
              <div class="doc-sig-space" style="height:24px;"></div>
              <div class="doc-sig-name">Bambang ALS Ahtung</div>
              <div class="doc-sig-role">(Head Of Group Product)</div>
            </div>
          </div>

          <div class="doc-grid-2" style="margin-top:8px;align-items:start;">
            <table class="doc-kv">
              <tr><td class="k">No. TAD</td><td class="sep">:</td><td class="v">${docInlineInput(sh, 31, 5, cellAt(31, 5), "Isi No. TAD")}</td></tr>
              <tr><td class="k">No. Nota Retur</td><td class="sep">:</td><td class="v">${docInlineInput(sh, 32, 5, cellAt(32, 5), "Isi No. Nota Retur")}</td></tr>
              <tr><td class="k">No. Seri Pengganti</td><td class="sep">:</td><td class="v">${docInlineInput(sh, 33, 5, cellAt(33, 5), "Isi No. Seri Pengganti")}</td></tr>
              <tr><td class="k">No. LSO</td><td class="sep">:</td><td class="v">${docInlineInput(sh, 34, 5, cellAt(34, 5), "Isi No. LSO")}</td></tr>
            </table>
            <div style="text-align:center;">
              <div style="font-weight:600;margin-bottom:2px;">Mengetahui</div>
              <div class="doc-sig-grid cols-2" style="margin-top:2px;">
                <div><div class="doc-sig-space" style="height:26px;"></div><div class="doc-sig-name">Suyono</div><div class="doc-sig-role">(HoDS Area)</div></div>
                <div><div class="doc-sig-space" style="height:26px;"></div><div class="doc-sig-name">Ferry Ediyanto</div><div class="doc-sig-role">(Head Of District Sales)</div></div>
              </div>
            </div>
          </div>

          <div class="doc-band" style="margin:8px 0 6px;">${escapeHtml(valAt(38, 3) || "SERAH TERIMA KE GBJ Perwakilan")}</div>

          <div class="doc-grid-2">
            <table class="doc-kv">
              <tr><td class="k">Kondisi Fisik</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(39, 5))}</td></tr>
              <tr><td class="k">Kondisi Fungsi</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(40, 5))}</td></tr>
              <tr><td class="k">Packing</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(41, 5))}</td></tr>
              <tr><td class="k">Kartu Garansi</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(42, 5))}</td></tr>
              <tr><td class="k">Disposisi</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(43, 5))}</td></tr>
              <tr><td class="k">Dasar Retur Pabrik / WO</td><td class="sep">:</td><td class="v">${docInlineInput(sh, 44, 5, cellAt(44, 5), "No. dasar retur / WO")}</td></tr>
            </table>
            <div>
              <table class="doc-kv">
                <tr><td class="k">Remot</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(39, 8))}</td></tr>
                <tr><td class="k">Stand/Kaki</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(40, 8))}</td></tr>
                <tr><td class="k">Speaker</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(41, 8))}</td></tr>
                <tr><td class="k">Kwitansi</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(42, 8))}</td></tr>
                <tr><td class="k">Buku Petunjuk</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(43, 8))}</td></tr>
              </table>
              <div style="margin-top:8px;text-align:center;">
                <div>Diterima GBJ Perwakilan &nbsp;&nbsp; …………, ………… 202…</div>
                <div style="height:26px;"></div>
                <div>(…………………………………………)</div>
              </div>
            </div>
          </div>

          <div class="doc-footnote" style="display:flex;justify-content:space-between;gap:12px;border-top:1px solid #cbd5e1;padding-top:5px;">
            <div>
              <div>${escapeHtml(valAt(52, 3) || "*Form ini wajib melekat pada unit rusak baik untuk BS / Bazzar / Retur Pabrik / WO")}</div>
              <div>${escapeHtml(valAt(53, 3) || "*untuk Arsip Service, bisa menggunakan foto/digital arsip.")}</div>
            </div>
            <div style="white-space:nowrap;font-weight:700;">${escapeHtml(valAt(53, 8))}</div>
          </div>
        </div>

        <!-- HALAMAN 2 (PORTRAIT): LAMPIRAN FOTO UNIT -->
        <div class="doc-sheet doc-portrait doc-page-break">
          <div class="doc-page-label no-print">Halaman 2 — Lampiran Gambar Trade In (A4 Portrait)</div>
          <div class="doc-brand-row">
            <img class="doc-brand-skm" src="assets/forms/image25.png" alt="PT. SARANA KENCANA MULYA" />
            <img class="doc-brand-poly" src="assets/forms/image26.png" alt="POLYTRON" />
          </div>
          <div class="doc-grid-2" style="align-items:center;margin-bottom:6px;">
            <img class="doc-addr-img" style="margin:0;max-height:54px;" src="assets/forms/image8.png" alt="Tasikmalaya Office & Head Office" />
            <div class="doc-statement-box" style="padding:6px 10px;font-size:10.5px;">
              Servis sudah melakukan cek dan memastikan kerusakan unit bukan karena faktor eksternal, sehingga kerusakan unit masuk kategori masih bergaransi
            </div>
          </div>

          <div class="doc-photo-grid-8">
            ${[1, 2, 3, 4, 5, 6, 7, 8].map((slot) => renderSlot(slot)).join("")}
          </div>

          <div style="text-align:right;font-size:10px;font-weight:700;margin-top:6px;">
            ${escapeHtml(valAt(108, 8) || valAt(53, 8))}
          </div>
        </div>
      </div>

      <aside class="doc-side-panel no-print">
        <div class="doc-side-title">Panel Input &amp; Kontrol Trade In</div>
        <div class="uf-act-pair" style="margin-bottom:10px;">
          <button class="btn btn-sm" onclick="goBack()">BACK</button>
          <button class="btn btn-sm btn-primary" onclick="printSuratSheet()">PRINT PDF</button>
        </div>

        <div class="doc-side-group">
          <div style="font-size:10px;font-weight:700;color:#b91c1c;margin-bottom:4px;">*KHUSUS SIZE INI, KOLOM TYPE &amp; BIAYA HARUS KOSONG</div>
          <img class="doc-matrix-img" src="assets/forms/image27.png" alt="Tabel Umur LED TV" onclick="window.open(this.src,'_blank')" title="Klik untuk perbesar tabel Umur LED TV" />
        </div>

        ${docSideInput(sh, "Tanggal beli : (DD/MM/YYYY)", 8, 17, cellAt(8, 17), "16/08/2023")}

        <div class="doc-side-group">
          <div class="doc-side-label">SCL TRADE IN — PROSES ?</div>
          ${sclRows.map((it) => {
            const noScl = valAt(it.r, 16);
            const flag = valAt(it.r, 17) || "TIDAK";
            return `
              <div class="doc-toggle-row">
                <input style="width:40px;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;font-size:11px;text-align:center;"
                       value="${escapeHtml(valAt(it.r, 14))}" placeholder="Row"
                       onchange="saveFormCell('TRADE IN',${it.r},14,this.value)" />
                <span style="flex:1;font-size:11px;font-weight:600;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(noScl || "(kosong)")}</span>
                <button class="doc-toggle-btn ${_flagBtnClass(flag)}" onclick="toggleTradeInFlag('${it.action}')">${escapeHtml(flag)}</button>
              </div>
            `;
          }).join("")}
        </div>

        <div class="doc-side-group">
          <div class="doc-side-label">Status Pemeriksaan Unit</div>
          ${flags.map((f) => `
            <div class="doc-toggle-row">
              <span style="font-size:11px;font-weight:700;">${f.label}</span>
              <button class="doc-toggle-btn ${_flagBtnClass(f.val)}" onclick="toggleTradeInFlag('${f.action}')">${escapeHtml(f.val || "-")}</button>
            </div>
          `).join("")}
        </div>

        ${docSideSelect(sh, "KERUSAKAN", 12, 22, cellAt(12, 22), ["PANEL NO DISPLAY", "PANEL LINE DEFECT", "PANEL ABNORMAL", "PANEL BROKEN"])}
        ${docSideSelect(sh, "KENDALA", 14, 22, cellAt(14, 22), ["STOK PART KOSONG", "DISCONTINUE"])}
        ${docSideInput(sh, "TYPE PENGGANTI", 16, 22, cellAt(16, 22), "PS-PLD...")}
        ${docSideInput(sh, "BIAYA", 17, 22, cellAt(17, 22), "CASE BY CASE / Nominal")}

        <details style="margin-bottom:10px;border-top:1px solid #e2e8f0;padding-top:8px;">
          <summary style="cursor:pointer;font-size:11px;font-weight:700;color:#0f766e;">Kelengkapan Unit (Ada / Tidak)</summary>
          <div style="margin-top:8px;display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            ${completenessOverrides.map((ov) => docSideSelect(sh, ov.label, ov.r, ov.c, cellAt(ov.r, ov.c), ["", "Ada", "Tidak"])).join("")}
          </div>
        </details>

        <div class="doc-side-group" style="border-top:1px solid #e2e8f0;padding-top:8px;">
          <div class="doc-side-label">Lampiran Foto (Halaman 2)</div>
          <div class="doc-pic-btn-grid">
            ${[1, 2, 3, 4, 5, 6, 7, 8].map((s) => `
              <button class="btn btn-sm" onclick="triggerPicUpload('TRADE_IN',${s})">INSERT PIC ${s}</button>
              <input id="picInput_TRADE_IN_${s}" type="file" accept="image/*" style="display:none" onchange="uploadFormPic('TRADE_IN',${s},this)" />
            `).join("")}
          </div>
          <button class="btn btn-sm doc-btn-danger" style="width:100%;" onclick="clearFormPics('TRADE_IN')">HAPUS SEMUA PICTURE</button>
        </div>
      </aside>
    </div>
  `;
}

function renderSkmForm(sh, valAt, cellAt) {
  const checklistDefs = [
    { r: 8, text: "TRANSFER STOCK KE PERWAKILAN LAIN (TFR)" },
    { r: 10, text: "PENUKARAN NO SERI UNTUK BARANG SERVICE (TSN) WEB MENU 09.10" },
    { r: 12, text: "PENUKARAN TYPE BEDA UNTUK BARANG SERVICE (MSV masuk, PSV keluar)" },
    { r: 14, text: "PENUKARAN TYPE BEDA TAMBAH HARGA (MOB-TFR/MFR-PSO-LSO)" },
    { r: 16, text: "PENERIMAAN RETUR/POTONG PIUTANG (MOB - TFR/MFR)" },
    { r: 18, text: "TRANSFER KE SERVICE (TFR)" },
    { r: 20, text: "PEMAKAIAN SENDIRI PT. SKM / KONSUMTIF (PFA)" },
    { r: 22, text: "PEMAKAIAN LAIN-LAIN POT BUDGET SALES (DMF)" },
    { r: 24, text: "PEMAKAIAN LAIN-LAIN POT BUDGET HIT (DMH)" },
    { r: 26, text: "BON PINJAM (BPJ )" },
    { r: 28, text: "TRANSFER KE TOKO KONSINYASI (TKY)" },
    { r: 30, text: "TRANSFER KE LOKASI SPREADING (TFL)" },
    { r: 33, text: "PENGELUARAN STOK UNTUK KEPERLUAN DEMO LIVE (PFM)" },
    { r: 35, text: "TRANSFER KE LOKASI BS (TBS)" },
    { r: 37, text: "WRITE OFF STOK (PWF)" },
  ];
  const selisihCol = sh === "FORM TSP" ? 12 : 13;

  // Collect populated rows 41..59, always keeping at least 3 rows rendered
  const itemRows = [];
  for (let r = 41; r <= 59; r++) {
    const hasData = [3, 4, 8, 9, 11, selisihCol, 16, 17, 18].some((c) => valAt(r, c).trim() !== "");
    if (hasData || itemRows.length < 3) itemRows.push(r);
  }

  let formCode = "PP.FG.007.R9";
  for (let rr = 60; rr <= 67; rr++) {
    const fc = valAt(rr, 19);
    if (fc) { formCode = fc; break; }
  }

  const qSh = sh.replace(/'/g, "\\'");
  return `
    <div class="doc-layout">
      <div class="doc-sheet">
        <div class="doc-skm-box">
          <div class="doc-skm-head">
            <div class="doc-skm-logo">${escapeHtml(valAt(3, 3) || "PT. SKM")}</div>
            <div class="doc-skm-title">${escapeHtml((valAt(3, 6) || "FORM PERMINTAAN BARANG JADI").trim())}</div>
          </div>

          <div style="display:flex;justify-content:space-between;gap:16px;margin-bottom:8px;">
            <table class="doc-kv" style="width:58%;">
              <tr><td class="k" style="width:90px;">NOMOR</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(5, 7))}</b></td></tr>
              <tr><td class="k" style="width:90px;">KEPADA</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(6, 7) || "(Kepala Gudang)")}</td></tr>
            </table>
            <table class="doc-kv" style="width:36%;">
              <tr><td class="k" style="width:76px;">Tanggal</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(5, 15))}</b></td></tr>
            </table>
          </div>

          <div class="doc-check-list">
            ${checklistDefs.map((item) => {
              const mark = valAt(item.r, 4).trim().toLowerCase();
              const checked = mark === "v" || mark === "✓" || mark === "x";
              const label = valAt(item.r, 6) || item.text;
              const extra = valAt(item.r, 16).trim();
              const toggleVal = checked ? "" : "v";
              return `
                <div class="doc-check-item">
                  <span class="doc-check-box ${checked ? "checked" : ""}" onclick="saveFormCell('${qSh}',${item.r},4,'${toggleVal}')" title="Klik untuk centang">${checked ? "✓" : ""}</span>
                  <span>${escapeHtml(label)}</span>
                  ${extra ? `<span class="doc-check-extra">${escapeHtml(extra)}</span>` : ""}
                </div>
              `;
            }).join("")}
          </div>

          <div style="font-size:10.5px;font-weight:700;color:#b91c1c;margin:4px 0;">* HARUS DIISI</div>
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:38px;">NO</th>
                <th>TYPE KELUAR</th>
                <th style="width:66px;">QTY OUT</th>
                <th>TYPE MASUK*</th>
                <th style="width:66px;">QTY IN</th>
                <th style="width:92px;">SELISIH HARGA</th>
                <th>KETERANGAN</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows.map((r) => {
                const noVal = valAt(r, 3);
                const ketJoined = [valAt(r, 16), valAt(r, 17), valAt(r, 18)].filter((x) => x && x !== "-").join(" • ");
                return `
                  <tr>
                    <td style="text-align:center;">${escapeHtml(noVal)}</td>
                    <td>${docInlineInput(sh, r, 4, cellAt(r, 4))}</td>
                    <td style="text-align:center;">${docInlineInput(sh, r, 8, cellAt(r, 8))}</td>
                    <td>${docInlineInput(sh, r, 9, cellAt(r, 9))}</td>
                    <td style="text-align:center;">${docInlineInput(sh, r, 11, cellAt(r, 11))}</td>
                    <td style="text-align:right;">${docInlineInput(sh, r, selisihCol, cellAt(r, selisihCol))}</td>
                    <td>${cellAt(r, 16).formula ? escapeHtml(ketJoined) : docInlineInput(sh, r, 16, cellAt(r, 16))}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>

          <div class="doc-footnote">*hanya diisi untuk transaksi penukaran barang service beda type</div>

          <div class="doc-sig-grid cols-2" style="margin-top:18px;">
            <div class="doc-sig-box">
              <div>DIBUAT OLEH</div>
              <div class="doc-sig-space"></div>
              <div>( …………………………………… )</div>
            </div>
            <div class="doc-sig-box">
              <div>DISETUJUI</div>
              <div class="doc-sig-space"></div>
              <div>( …………………………………… )</div>
            </div>
          </div>
          <div style="text-align:right;font-size:10px;color:#64748b;margin-top:6px;">${escapeHtml(formCode)}</div>
        </div>
      </div>

      <aside class="doc-side-panel no-print">
        <div class="doc-side-title">Pengaturan Surat Jalan</div>
        <div class="uf-act-pair" style="margin-bottom:10px;">
          <button class="btn btn-sm" onclick="goBack()">BACK</button>
          <button class="btn btn-sm btn-primary" onclick="printSuratSheet()">PRINT PDF</button>
        </div>
        <button class="btn btn-sm btn-primary" style="width:100%;margin-bottom:10px;" onclick="generateNoSurat('${qSh}')">BUAT NO SURAT</button>
        ${docSideInput(sh, "No. Surat", 5, 22, cellAt(5, 22), "097/ADM/SRV_TSM/XI/2026")}
        ${sh === "FORM NR" ? docSideInput(sh, "Nama Toko (NR)", 8, 22, cellAt(8, 22), "Nama Toko") : ""}
        <div style="font-size:11px;color:#64748b;line-height:1.45;">
          Klik kotak centang pada daftar transaksi atau ubah langsung kolom tabel untuk mengedit form sebelum dicetak.
        </div>
      </aside>
    </div>
  `;
}

function setPrintOrientation(landscape) {
  let st = document.getElementById("pageOrientationStyle");
  if (!st) {
    st = document.createElement("style");
    st.id = "pageOrientationStyle";
    document.head.appendChild(st);
  }
  st.textContent = landscape
    ? "@media print { @page { size: A4 landscape; margin: 0mm; } }"
    : "@media print { @page { size: A4 portrait; margin: 0mm; } }";
}

function renderAccPanelDoc(sh, valAt, cellAt, picMap = {}, wipAccItems = []) {
  const rows = [];
  for (let r = 16; r <= 19; r++) {
    const hasData = [2, 3, 4, 5, 6, 7].some((c) => valAt(r, c).trim() !== "");
    if (hasData || rows.length < 2) rows.push(r);
  }

  const renderPicSlot = (slot, capText) => {
    const src = picMap[String(slot)];
    return `
      <div style="display:flex;flex-direction:column;">
        <div class="doc-photo-slot" onclick="triggerPicUpload('ACC_PANEL',${slot})" title="Klik untuk INSERT PIC ${slot}">
          <span class="doc-photo-badge no-print">PIC ${slot}</span>
          ${src
            ? `<img src="${_picSrcUrl(src)}" alt="Lampiran Panel ${slot}" />`
            : `<div class="doc-photo-empty">Foto Panel #${slot} (klik untuk upload)</div>`}
        </div>
        ${capText ? `<div class="doc-photo-cap">${escapeHtml(capText)}</div>` : ""}
      </div>
    `;
  };

  return `
    <div class="doc-layout">
      <div class="doc-pages-stack">
        <!-- HALAMAN 1 (LANDSCAPE): HANYA SURAT -->
        <div class="doc-sheet doc-landscape">
          <div class="doc-page-label no-print">Halaman 1 — Surat ACC Panel (A4 Landscape)</div>
          <div class="doc-brand-row">
            <img class="doc-brand-skm" src="assets/forms/image5.png" alt="PT. SARANA KENCANA MULYA" />
            <img class="doc-brand-poly" src="assets/forms/image7.png" alt="POLYTRON" />
          </div>

          <div class="doc-office-head" style="margin-bottom:6px;padding-bottom:6px;">
            <div>
              <b>TASIKMALAYA OFFICE :</b><br/>
              Jl.I.R.H. Juanda NO.29, Bungursari<br/>
              Kota Tasikmalaya, Jawa Barat
            </div>
            <div>
              <b>HEAD OFFICE :</b><br/>
              JL.KHR Asnawi, P.O.Box 185, Kudus, Indonesia<br/>
              Phone : (0291) 433255, 433266 &nbsp;|&nbsp; Fax : (0291) 431001, 431030
            </div>
          </div>

          <table class="doc-kv" style="width:420px;margin-bottom:6px;">
            <tr><td class="k" style="width:90px;">No surat</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(10, 3))}</b></td></tr>
            <tr><td class="k" style="width:90px;">Tanggal</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(11, 3))}</td></tr>
          </table>

          <div class="doc-banner">${escapeHtml(valAt(12, 2) || "FORM PEMERIKSAAN PANEL PECAH UNTUK POTONG BUDGET")}</div>

          <table class="doc-table">
            <thead>
              <tr>
                <th rowspan="2">TGL. OS</th>
                <th rowspan="2">NO. OS</th>
                <th rowspan="2">TYPE</th>
                <th rowspan="2">NO. SERI</th>
                <th rowspan="2">STATUS</th>
                <th rowspan="2">NAMA PEMILIK</th>
                <th rowspan="2">KOTA</th>
                <th rowspan="2">KELENGKAPAN</th>
                <th colspan="2">KONDISI</th>
                <th colspan="2">KEPUTUSAN</th>
              </tr>
              <tr>
                <th>DUS</th><th>UNIT</th><th>ACC</th><th>TDK GARANSI</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td>${escapeHtml(valAt(r, 2))}</td>
                  <td>${escapeHtml(valAt(r, 3))}</td>
                  <td>${escapeHtml(valAt(r, 4))}</td>
                  <td>${escapeHtml(valAt(r, 5))}</td>
                  <td>${escapeHtml(valAt(r, 6))}</td>
                  <td>${escapeHtml(valAt(r, 7))}</td>
                  <td>${escapeHtml(valAt(r, 8))}</td>
                  <td>${escapeHtml(valAt(r, 9))}</td>
                  <td style="text-align:center;">${docInlineInput(sh, r, 10, cellAt(r, 10))}</td>
                  <td style="text-align:center;">${docInlineInput(sh, r, 11, cellAt(r, 11))}</td>
                  <td style="text-align:center;">${docInlineInput(sh, r, 12, cellAt(r, 12))}</td>
                  <td style="text-align:center;">${docInlineInput(sh, r, 13, cellAt(r, 13))}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>

          <div class="doc-grid-2" style="margin-top:8px;">
            <div class="doc-box-area">
              <div style="font-weight:700;margin-bottom:3px;">ANALISA SERVICE</div>
              <textarea class="doc-inline-textarea" style="min-height:38px;" onchange="saveFormCell('ACC PANEL',21,2,this.value)">${escapeHtml(valAt(21, 2))}</textarea>
            </div>
            <div class="doc-box-area">
              <div style="font-weight:700;margin-bottom:3px;">NOTE</div>
              <textarea class="doc-inline-textarea" style="min-height:38px;" onchange="saveFormCell('ACC PANEL',21,8,this.value)">${escapeHtml(valAt(21, 8))}</textarea>
            </div>
          </div>

          <div class="doc-sig-grid cols-3" style="margin-top:10px;">
            <div class="doc-sig-box">
              <div>Dibuat oleh</div>
              <img class="doc-sig-img" src="assets/forms/image6.jpeg" alt="TTD Baut Adhi W" />
              <div class="doc-sig-name">Baut Adhi W</div>
              <div class="doc-sig-role">HoDS Tasikmalaya</div>
            </div>
            <div class="doc-sig-box">
              <div>Mengetahui</div>
              <div class="doc-sig-space" style="height:38px;"></div>
              <div class="doc-sig-name">Suyono</div>
              <div class="doc-sig-role">Area Service</div>
            </div>
            <div class="doc-sig-box">
              <div>Menyetujui</div>
              <div class="doc-sig-space" style="height:38px;"></div>
              <div class="doc-sig-name">Ferry Ediyanto</div>
              <div class="doc-sig-role">District Manager</div>
            </div>
          </div>
          <div style="font-size:10px;font-weight:700;color:#475569;margin-top:4px;">${escapeHtml(valAt(35, 2))}</div>
        </div>

        <!-- HALAMAN 2 (LANDSCAPE): HANYA GAMBAR-GAMBARNYA -->
        <div class="doc-sheet doc-landscape doc-page-break">
          <div class="doc-page-label no-print">Halaman 2 — Lampiran Gambar ACC Panel (A4 Landscape)</div>
          <div class="doc-photo-grid-4" style="margin-top:0;">
            ${renderPicSlot(1, valAt(54, 3))}
            ${renderPicSlot(2, valAt(54, 8))}
            ${renderPicSlot(3, valAt(101, 3))}
            ${renderPicSlot(4, valAt(101, 8))}
          </div>
          ${(valAt(72, 2) || valAt(35, 2)) ? `<div style="font-size:10px;font-weight:700;color:#475569;margin-top:6px;">${escapeHtml(valAt(72, 2) || valAt(35, 2))}</div>` : ""}
        </div>
      </div>

      <aside class="doc-side-panel no-print">
        <div class="doc-side-title">Panel Input ACC Panel</div>
        <div class="uf-act-pair" style="margin-bottom:8px;">
          <button class="btn btn-sm" onclick="goBack()">BACK</button>
          <button class="btn btn-sm btn-primary" onclick="printSuratSheet()">PRINT PDF</button>
        </div>
        <button class="btn btn-sm btn-primary" style="width:100%;margin-bottom:10px;" onclick="generateNoSurat('ACC PANEL')">BUAT NO SURAT</button>

        ${docSideInput(sh, "NO SURAT", 4, 22, cellAt(4, 22), "091/ADM-TSM/INT/XI/26")}
        ${docSideInput(sh, "TANGGAL SURAT (kosong = hari ini)", 7, 22, cellAt(7, 22), "DD/MM/YYYY")}

        <div class="doc-side-group" style="border-top:1px solid #e2e8f0;padding-top:8px;">
          <div class="doc-side-label">Pilih Unit WIP ACC PANEL (${wipAccItems.length})</div>
          ${wipAccItems.length
            ? `<div style="max-height:165px;overflow:auto;display:flex;flex-direction:column;gap:4px;">
                ${wipAccItems.map((it) => `
                  <label class="doc-toggle-row" style="cursor:pointer;margin:0;justify-content:flex-start;">
                    <input type="checkbox" ${it.checked ? "checked" : ""} onchange="toggleWipAccRow(${it.row})" />
                    <span style="font-size:10.5px;line-height:1.25;"><b>${escapeHtml(it.no_scl || "#" + it.no)}</b><br/>${escapeHtml(it.type)} ${it.nama ? "• " + escapeHtml(it.nama) : ""}</span>
                  </label>
                `).join("")}
              </div>`
            : `<div style="font-size:11px;color:#64748b;padding:6px;background:#f8fafc;border-radius:6px;">Belum ada unit berstatus PANEL PECAH di WIP ACC PANEL.</div>`
          }
        </div>

        <div class="doc-side-group" style="border-top:1px solid #e2e8f0;padding-top:8px;">
          <div class="doc-side-label">Lampiran Foto Panel (Halaman 2)</div>
          <div class="doc-pic-btn-grid">
            ${[1, 2, 3, 4].map((s) => `
              <button class="btn btn-sm" onclick="triggerPicUpload('ACC_PANEL',${s})">INSERT PIC ${s}</button>
              <input id="picInput_ACC_PANEL_${s}" type="file" accept="image/*" style="display:none" onchange="uploadFormPic('ACC_PANEL',${s},this)" />
            `).join("")}
          </div>
          <button class="btn btn-sm doc-btn-danger" style="width:100%;" onclick="clearFormPics('ACC_PANEL')">HAPUS SEMUA PIC</button>
        </div>
      </aside>
    </div>
  `;
}

function renderAccMobDoc(sh, valAt, cellAt) {
  const rows = [];
  for (let r = 19; r <= 54; r++) {
    const hasData = [4, 5, 6, 7, 8, 9, 10].some((c) => valAt(r, c).trim() !== "");
    if (hasData || rows.length < 4) rows.push(r);
  }
  return `
    <div class="doc-layout">
      <div class="doc-sheet">
        <table class="doc-kv" style="width:360px;margin-bottom:8px;">
          <tr><td class="k" style="width:90px;">No surat</td><td class="sep">:</td><td class="v">${docInlineInput(sh, 14, 5, cellAt(14, 5), "-")}</td></tr>
          <tr><td class="k" style="width:90px;">Tanggal</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(15, 5))}</b></td></tr>
        </table>
        <div class="doc-banner">${escapeHtml(valAt(16, 4) || "FORM PENGAJUAN MOB PDS TSM")}</div>
        <table class="doc-table">
          <thead>
            <tr>
              <th>TGL. OS</th><th>NO. OS</th><th>TYPE</th><th>NO. SERI</th>
              <th>NAMA PEMILIK</th><th>KETERANGAN CACAT</th><th>USIA</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <td>${escapeHtml(valAt(r, 4))}</td>
                <td>${escapeHtml(valAt(r, 5))}</td>
                <td>${escapeHtml(valAt(r, 6))}</td>
                <td>${escapeHtml(valAt(r, 7))}</td>
                <td>${escapeHtml(valAt(r, 8))}</td>
                <td>${escapeHtml(valAt(r, 9))}</td>
                <td style="text-align:center;">${escapeHtml(valAt(r, 10))}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
        <div class="doc-sig-grid cols-3" style="margin-top:20px;">
          <div class="doc-sig-box">
            <div>Di Buat Oleh</div><div class="doc-sig-space"></div>
            <div class="doc-sig-name">Baut Adhi W</div><div class="doc-sig-role">HoDS Tasikmalaya</div>
          </div>
          <div class="doc-sig-box">
            <div>Mengetahui</div><div class="doc-sig-space"></div>
            <div class="doc-sig-name">Suyono</div><div class="doc-sig-role">Area Service</div>
          </div>
          <div class="doc-sig-box">
            <div>Menyetujui</div><div class="doc-sig-space"></div>
            <div class="doc-sig-name">Ferry Ediyanto</div><div class="doc-sig-role">District Manager</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderCaboDoc(sh, valAt, cellAt) {
  const slipHtml = (baseRow, startCol) => {
    const rTgl = baseRow + 3;
    const rTek = baseRow + 4;
    const rTyp = baseRow + 5;
    const rSer = baseRow + 6;
    const rHdr = baseRow + 7;
    const itemRows = [];
    for (let i = 1; i <= 10; i++) {
      const rr = rHdr + i;
      const hasAny = [0, 1, 2].some((dc) => valAt(rr, startCol + dc).trim() !== "");
      if (hasAny || itemRows.length < 4) itemRows.push(rr);
    }
    return `
      <div class="doc-cabo-slip">
        <div style="text-align:center;font-weight:800;font-size:12.5px;">PT SARANA KENCANA MULYA</div>
        <div style="text-align:center;font-weight:700;font-size:11px;border-bottom:1.5px solid #0f172a;padding-bottom:6px;margin-bottom:8px;">HASIL PEMERIKSAAN BARANG EX DISPLAY</div>
        <table class="doc-kv" style="margin-bottom:8px;">
          <tr><td class="k" style="width:150px;">TANGGAL</td><td class="sep">:</td><td class="v">${docInlineInput(sh, rTgl, startCol + 1, cellAt(rTgl, startCol + 1))}</td></tr>
          <tr><td class="k">NAMA TEKNISI PEMERIKSA</td><td class="sep">:</td><td class="v">${docInlineInput(sh, rTek, startCol + 1, cellAt(rTek, startCol + 1))}</td></tr>
          <tr><td class="k">TYPE</td><td class="sep">:</td><td class="v">${docInlineInput(sh, rTyp, startCol + 1, cellAt(rTyp, startCol + 1))}</td></tr>
          <tr><td class="k">NO SERI</td><td class="sep">:</td><td class="v">${docInlineInput(sh, rSer, startCol + 1, cellAt(rSer, startCol + 1))}</td></tr>
        </table>
        <table class="doc-table">
          <thead><tr><th>GRADE</th><th>KARTU GARANSI</th><th>RTR/BS</th></tr></thead>
          <tbody>
            ${itemRows.map((rr) => `
              <tr>
                <td>${docInlineInput(sh, rr, startCol, cellAt(rr, startCol))}</td>
                <td>${docInlineInput(sh, rr, startCol + 1, cellAt(rr, startCol + 1))}</td>
                <td>${docInlineInput(sh, rr, startCol + 2, cellAt(rr, startCol + 2))}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:12px;">
          <span style="font-weight:700;">TSM</span>
          <div style="text-align:center;">
            <div style="font-weight:700;">TEKNISI</div>
            <div style="height:28px;"></div>
            <div>( ………………………… )</div>
          </div>
        </div>
      </div>
    `;
  };
  return `
    <div class="doc-layout">
      <div class="doc-sheet doc-wide" style="background:transparent;border:none;box-shadow:none;padding:0;">
        <div class="doc-cabo-grid">
          ${slipHtml(2, 2)}
          ${slipHtml(2, 6)}
          ${slipHtml(27, 2)}
          ${slipHtml(27, 6)}
        </div>
      </div>
    </div>
  `;
}

function renderNotaDoc(sh, valAt, cellAt) {
  const renderBlock = (title, hdrRow, startItemRow, endItemRow, totalRow) => {
    const items = [];
    for (let r = startItemRow; r <= endItemRow; r++) {
      if (valAt(r, 3) || valAt(r, 4) || valAt(r, 8)) items.push(r);
    }
    if (!items.length) items.push(startItemRow);
    return `
      <div style="border:1.5px solid #0f172a;border-radius:6px;padding:14px 16px;margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #0f172a;padding-bottom:6px;margin-bottom:8px;">
          <span style="font-weight:800;font-size:13px;">${escapeHtml(title)}</span>
          <span style="font-size:11px;color:#475569;font-weight:600;">${escapeHtml(valAt(3, 13))}</span>
        </div>
        <div class="doc-grid-2" style="margin-bottom:8px;">
          <table class="doc-kv">
            <tr><td class="k" style="width:92px;">NO INVOICE</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(hdrRow, 6))}</b></td></tr>
            <tr><td class="k">TANGGAL</td><td class="sep">:</td><td class="v">${escapeHtml(valAt(hdrRow + 1, 6))}</td></tr>
          </table>
          <table class="doc-kv">
            <tr><td class="k" style="width:72px;">NAMA</td><td class="sep">:</td><td class="v"><b>${escapeHtml(valAt(hdrRow, 10))}</b></td></tr>
          </table>
        </div>
        <table class="doc-table">
          <thead><tr><th style="width:44px;">NO</th><th>KETERANGAN</th><th style="width:140px;">BIAYA</th></tr></thead>
          <tbody>
            ${items.map((r) => `
              <tr>
                <td style="text-align:center;">${escapeHtml(valAt(r, 3))}</td>
                <td>${docInlineInput(sh, r, 4, cellAt(r, 4))}</td>
                <td style="text-align:right;">${docInlineInput(sh, r, 8, cellAt(r, 8))}</td>
              </tr>
            `).join("")}
            <tr class="doc-total">
              <td colspan="2" style="text-align:right;">TOTAL</td>
              <td style="text-align:right;">${escapeHtml(valAt(totalRow, 10))}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  };
  return `
    <div class="doc-layout">
      <div class="doc-sheet">
        ${renderBlock(valAt(3, 2) || "DETAIL JASA", 5, 9, 20, 21)}
        ${renderBlock(valAt(26, 2) || "DETAIL SPAREPART", 28, 32, 43, 44)}
      </div>
    </div>
  `;
}

function renderCleanFallbackDoc(sh, rowMap, maxRows, maxCols, valAt, cellAt) {
  let activeRows = [];
  for (let r = 1; r <= maxRows; r++) {
    const cells = rowMap.get(r) || {};
    if (Object.values(cells).some((c) => c && c.display)) activeRows.push(r);
  }
  return `
    <div class="doc-layout">
      <div class="doc-sheet">
        <div class="doc-banner">${escapeHtml(sh)}</div>
        <table class="doc-table">
          <tbody>
            ${activeRows.map((r) => {
              const vals = [];
              for (let c = 1; c <= maxCols; c++) {
                const v = valAt(r, c).trim();
                if (v) vals.push({ c, cell: cellAt(r, c) });
              }
              return `<tr>${vals.map((it) => `<td>${it.cell.formula ? escapeHtml(it.cell.display) : docInlineInput(sh, r, it.c, it.cell)}</td>`).join("")}</tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function toggleTradeInFlag(actionName) {
  const res = await apiPost(`/api/action/${encodeURIComponent(actionName)}`);
  if (res.ok) {
    showToast(`${actionName} -> ${res.value}`);
    await loadSuratData();
  }
}

async function printSuratSheet() {
  document.body.dataset.view = "SURAT";
  await apiPost("/api/action/PRINTR", { sheet: state.activeTable });
  window.print();
}

function exportActiveXlsx() {
  window.location.href = `${API_BASE}/api/export/xlsx/${encodeURIComponent(state.activeTable)}`;
}

// =====================================================================
// MENU BARU: MONITORING SLA LAYANAN TSM & INPUT TANGGAL MERAH (LIBURNAS)
// =====================================================================
function _buildSlaQuery(includePagination = true, overrides = {}) {
  const s = state.sla;
  const params = new URLSearchParams({
    month: overrides.month !== undefined ? overrides.month : (s.month || ""),
    mode: "workdays",
    layanan: overrides.layanan !== undefined ? overrides.layanan : "ALL",
    status: overrides.status !== undefined ? overrides.status : "ALL",
    teknisi: overrides.teknisi !== undefined ? overrides.teknisi : "ALL",
    q: "",
  });
  if (includePagination) {
    params.set("page", "1");
    params.set("page_size", String(s.pageSize || 5000));
  }
  return params.toString();
}

function onSlaFilterChange() {
  state.sla.month = document.getElementById("slaMonthSel").value;
  loadSlaData();
}

function exportSlaXlsx() {
  window.location.href = `${API_BASE}/api/export/sla?${_buildSlaQuery(false)}`;
}

async function loadSlaData() {
  let d;
  try {
    d = await apiGet(`/api/sla?${_buildSlaQuery(true)}`);
  } catch (err) {
    showToast("Gagal memuat data SLA");
    return;
  }
  state.sla.lastData = d;
  state.sla.month = d.month || "ALL";
  state.sla.totalRows = d.total_rows || 0;

  const mSel = document.getElementById("slaMonthSel");
  const availM = (d.available_months || []).slice().reverse();
  mSel.innerHTML = `<option value="ALL">Semua Bulan Case</option>` + availM.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join("");
  mSel.value = state.sla.month;

  renderSlaDashboard(d);
}

function _slaStatusBadge(status, isDone = true) {
  if (status === "MET") return `<span class="sla-status-badge met">Masuk SLA</span>`;
  if (!isDone) return `<span class="sla-status-badge p_ov">Tidak Masuk SLA (Blm Ada Tgl)</span>`;
  return `<span class="sla-status-badge over">Tidak Masuk SLA</span>`;
}

function renderSlaDashboard(d) {
  const sum = d.summary || {};
  const monLbl = d.month && d.month !== "ALL" ? d.month : "Semua Bulan";
  document.getElementById("slaOverallBar").innerHTML = `
    <div><b>Capaian SLA (${escapeHtml(monLbl)}): ${sum.sla_pct ?? 0}%</b> (${sum.met ?? 0}/${sum.total ?? 0} Masuk SLA • Tidak Masuk SLA: ${sum.over ?? 0} [${sum.pending_total ?? 0} blm ada tgl] • Batal dikecualikan: ${sum.canceled_skipped ?? 0})</div>
    <div style="font-size:11.5px;opacity:.92;">Hari Kerja (Non-Minggu &amp; Tanggal Merah) • Klik batang grafik untuk detail Masuk vs Tidak Masuk SLA</div>
  `;

  // 4 Service KPI Cards -> click opens breakdown popup
  const cardsEl = document.getElementById("slaServiceCards");
  cardsEl.innerHTML = (d.by_service || []).map((sv) => {
    const pctCls = sv.sla_pct >= 90 ? "" : sv.sla_pct >= 75 ? " warn" : " bad";
    return `
      <button class="sla-kpi-card" onclick="openSlaBreakdownPopup({ title: 'Layanan: ${escapeHtml(sv.layanan)}', month: state.sla.month, layanan: '${escapeHtml(sv.layanan)}' })">
        <div class="sla-kpi-top">
          <span class="sla-kpi-title">${escapeHtml(sv.layanan)}</span>
          <span class="sla-target-pill">SLA TAT ≤ ${sv.target} Hari</span>
        </div>
        <div class="sla-kpi-pct${pctCls}">${sv.sla_pct}%</div>
        <div class="sla-kpi-meta">
          <span>Masuk: <b>${sv.met}/${sv.total}</b> • Tidak: <b style="color:#dc2626">${sv.over}</b></span>
          <span>Avg Selesai: <b>${sv.avg_days} hr</b></span>
        </div>
        <div class="sla-kpi-meta">
          <span>Beres: ${sv.done} • Belum Ada Tgl: <b style="color:#b91c1c">${sv.pending_total}</b></span>
        </div>
      </button>
    `;
  }).join("");

  renderSlaCharts(d);
  renderSlaTables(d);
}

function renderSlaCharts(d) {
  // 1. Capaian SLA per Layanan -> click bar opens breakdown popup
  const svcEl = document.getElementById("slaChartService");
  svcEl.innerHTML = (d.by_service || []).map((sv) => {
    const tot = Math.max(1, sv.total);
    const metW = Math.round((sv.met / tot) * 100);
    const overW = sv.total ? 100 - metW : 0;
    return `
      <div class="sla-hbar-row" onclick="openSlaBreakdownPopup({ title: 'Layanan: ${escapeHtml(sv.layanan)}', month: state.sla.month, layanan: '${escapeHtml(sv.layanan)}' })" title="Klik batang untuk lihat detail Masuk & Tidak Masuk SLA">
        <div class="sla-hbar-head">
          <span>${escapeHtml(sv.layanan)} (SLA TAT ≤ ${sv.target}h)</span>
          <span><b>${sv.sla_pct}%</b> (${sv.met}/${sv.total})</span>
        </div>
        <div class="sla-hbar-track">
          <div class="sla-hbar-fill-met" style="width:${metW}%"></div>
          <div class="sla-hbar-fill-over" style="width:${overW}%"></div>
        </div>
      </div>
    `;
  }).join("");

  // 2. Performa SLA per Teknisi -> click bar opens breakdown popup for that technician
  const techEl = document.getElementById("slaChartTech");
  const techs = (d.by_technician || []).filter((t) => t.total > 0).slice(0, 8);
  if (!techs.length) {
    techEl.innerHTML = `<div style="color:var(--muted);font-size:12px;text-align:center;">Belum ada data teknisi</div>`;
  } else {
    const maxTot = Math.max(1, ...techs.map((t) => t.total));
    techEl.innerHTML = techs.map((t) => {
      const metW = Math.round((t.met / maxTot) * 100);
      const overW = Math.round((t.over / maxTot) * 100);
      const safeName = t.name.replace(/'/g, "\\'");
      return `
        <div class="sla-hbar-row" onclick="openSlaBreakdownPopup({ title: 'Teknisi: ${escapeHtml(t.name)}', month: state.sla.month, teknisi: '${safeName}' })" title="Klik batang untuk lihat detail Masuk & Tidak Masuk SLA (${escapeHtml(t.name)})">
          <div class="sla-hbar-head">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:62%;">${escapeHtml(t.name)}</span>
            <span><b>${t.sla_pct}%</b> (${t.met}/${t.total})</span>
          </div>
          <div class="sla-hbar-track">
            <div class="sla-hbar-fill-met" style="width:${metW}%"></div>
            <div class="sla-hbar-fill-over" style="width:${overW}%"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  // 3. Tren Capaian SLA Bulanan -> click bar opens breakdown popup for that month
  const monEl = document.getElementById("slaChartMonthly");
  const months = d.by_month || [];
  if (!months.length) {
    monEl.innerHTML = `<div style="color:var(--muted);font-size:12px;text-align:center;">Belum ada tren bulanan</div>`;
  } else {
    monEl.innerHTML = `
      <div class="sla-month-vbars">
        ${months.map((m) => {
          const hPct = Math.max(8, Math.round(m.sla_pct));
          const isCur = d.month === m.month;
          const barBg = isCur ? "background:linear-gradient(180deg,#f59e0b,#d97706);" : "";
          const lblStyle = isCur ? "color:#b45309;font-weight:800;" : "";
          return `
            <div class="sla-mv-col" onclick="openSlaBreakdownPopup({ title: 'Bulan: ${escapeHtml(m.month)}', month: '${escapeHtml(m.month)}' })" title="Klik batang ${escapeHtml(m.month)} untuk detail Masuk & Tidak Masuk SLA">
              <div class="sla-mv-val">${m.sla_pct}%</div>
              <div class="sla-mv-bar" style="height:${hPct}%;${barBg}"></div>
              <div class="sla-mv-lbl" style="${lblStyle}">${escapeHtml(m.month)}</div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }
}

function renderSlaTables(d) {
  const techTbl = document.getElementById("slaTechTable");
  const techs = d.by_technician || [];
  techTbl.innerHTML = `
    <thead><tr class="hdr-titles">
      <th>Teknisi</th><th>Total Case</th><th>Masuk SLA</th><th>Tidak Masuk</th><th>Blm Ada Tgl</th><th>% SLA</th><th>Avg Selesai</th>
    </tr></thead>
    <tbody>
      ${techs.map((t) => `
        <tr onclick="openSlaBreakdownPopup({ title: 'Teknisi: ${escapeHtml(t.name)}', month: state.sla.month, teknisi: '${t.name.replace(/'/g, "\\'")}' })">
          <td><b>${escapeHtml(t.name)}</b></td>
          <td>${t.total}</td>
          <td style="color:#166534;font-weight:700;">${t.met}</td>
          <td style="color:#dc2626;font-weight:700;">${t.over}</td>
          <td style="color:#b45309;font-weight:700;">${t.pending_total}</td>
          <td><b>${t.sla_pct}%</b></td>
          <td>${t.avg_days} hr</td>
        </tr>
      `).join("")}
    </tbody>
  `;

  const detTbl = document.getElementById("slaDetailTable");
  const rows = d.rows || [];
  detTbl.innerHTML = `
    <thead><tr class="hdr-titles">
      <th>No</th><th>No Case</th><th>Tgl Case</th><th>Tgl Selesai</th><th>Sumber Tgl</th><th>Layanan</th><th>Target</th><th>Durasi</th><th>Status SLA</th><th>Teknisi</th><th>Nama Pemilik</th>
    </tr></thead>
    <tbody>
      ${rows.length ? rows.map((rec, idx) => `
        <tr style="cursor:pointer;" onclick="openSlaDetailModal(${idx})">
          <td class="col-no">${idx + 1}</td>
          <td><b>${escapeHtml(rec.no_case)}</b></td>
          <td>${escapeHtml(rec.tgl_case)}</td>
          <td>${escapeHtml(rec.tgl_selesai)}</td>
          <td>${escapeHtml(rec.sumber_tgl)}</td>
          <td>${escapeHtml(rec.layanan)}</td>
          <td>${rec.target} hr</td>
          <td><b>${rec.hari} hr</b></td>
          <td>${_slaStatusBadge(rec.status, rec.is_done)}</td>
          <td>${escapeHtml(rec.teknisi)}</td>
          <td>${escapeHtml(rec.pemilik)}</td>
        </tr>
      `).join("") : `<tr><td colspan="11" style="text-align:center;color:var(--muted);padding:18px;">Tidak ada data SLA pada bulan ini</td></tr>`}
    </tbody>
  `;
}

async function openSlaBreakdownPopup(params) {
  const qs = _buildSlaQuery(true, {
    month: params.month !== undefined ? params.month : state.sla.month,
    layanan: params.layanan || "ALL",
    teknisi: params.teknisi || "ALL",
  });
  let d;
  try {
    d = await apiGet(`/api/sla?${qs}`);
  } catch (err) {
    showToast("Gagal memuat detail grafik SLA");
    return;
  }
  const monLbl = d.month && d.month !== "ALL" ? d.month : "Semua Bulan";
  state.sla.breakData = { title: `${params.title} (${monLbl})`, rows: d.rows || [], summary: d.summary || {} };
  state.sla.breakTab = "ALL";
  document.getElementById("slaBreakTitle").textContent = state.sla.breakData.title;
  renderSlaBreakdownPopup();
  openModalWithBack("modalSlaBreakdown");
}

function setSlaBreakTab(tab) {
  state.sla.breakTab = tab;
  renderSlaBreakdownPopup();
}

function renderSlaBreakdownPopup() {
  const bd = state.sla.breakData;
  if (!bd) return;
  const rows = bd.rows || [];
  const notMet = rows.filter((r) => r.status !== "MET");
  const met = rows.filter((r) => r.status === "MET");
  const pct = rows.length ? ((met.length / rows.length) * 100).toFixed(1) : "0.0";
  const tab = state.sla.breakTab || "ALL";

  const makeTable = (list, kind) => `
    <div class="sla-break-sec">
      <div class="sla-break-hdr ${kind === "OVER" ? "bad" : "ok"}">
        <span>${kind === "OVER" ? `❌ Tidak Masuk SLA (${list.length} case)` : `✅ Masuk SLA (${list.length} case)`}</span>
        <span style="font-size:11px;font-weight:600;">Klik baris untuk detail lengkap</span>
      </div>
      <div style="overflow-x:auto;max-height:300px;">
        <table class="clean-table">
          <thead><tr class="hdr-titles">
            <th>No</th><th>No Case</th><th>Tgl Case</th><th>Tgl Selesai</th><th>Sumber Tgl</th><th>Layanan</th><th>Target</th><th>Durasi</th><th>Status</th><th>Teknisi</th><th>Pemilik</th>
          </tr></thead>
          <tbody>
            ${list.length ? list.map((rec, i) => `
              <tr style="cursor:pointer;" onclick="openSlaDetailRecord(${rows.indexOf(rec)})">
                <td class="col-no">${i + 1}</td>
                <td><b>${escapeHtml(rec.no_case)}</b></td>
                <td>${escapeHtml(rec.tgl_case)}</td>
                <td>${escapeHtml(rec.tgl_selesai)}</td>
                <td>${escapeHtml(rec.sumber_tgl)}</td>
                <td>${escapeHtml(rec.layanan)}</td>
                <td>${rec.target} hr</td>
                <td><b>${rec.hari} hr</b></td>
                <td>${_slaStatusBadge(rec.status, rec.is_done)}</td>
                <td>${escapeHtml(rec.teknisi)}</td>
                <td>${escapeHtml(rec.pemilik)}</td>
              </tr>
            `).join("") : `<tr><td colspan="11" style="text-align:center;color:var(--muted);padding:14px;">Tidak ada data</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("slaBreakBody").innerHTML = `
    <div class="sla-break-summary">
      <div class="sla-break-stat"><div class="k">Total Case</div><div class="v">${rows.length}</div></div>
      <div class="sla-break-stat ok"><div class="k">Masuk SLA</div><div class="v">${met.length}</div></div>
      <div class="sla-break-stat bad"><div class="k">Tidak Masuk SLA</div><div class="v">${notMet.length}</div></div>
      <div class="sla-break-stat"><div class="k">Capaian % SLA</div><div class="v">${pct}%</div></div>
    </div>
    <div class="sla-break-tabs">
      <button class="tab-btn ${tab === "ALL" ? "active" : ""}" onclick="setSlaBreakTab('ALL')">Semua (${rows.length})</button>
      <button class="tab-btn ${tab === "OVER" ? "active" : ""}" onclick="setSlaBreakTab('OVER')">❌ Tidak Masuk SLA (${notMet.length})</button>
      <button class="tab-btn ${tab === "MET" ? "active" : ""}" onclick="setSlaBreakTab('MET')">✅ Masuk SLA (${met.length})</button>
    </div>
    ${tab === "ALL" ? makeTable(notMet, "OVER") + makeTable(met, "MET") : (tab === "OVER" ? makeTable(notMet, "OVER") : makeTable(met, "MET"))}
  `;
}

function openSlaDetailRecord(breakIdx) {
  const rows = state.sla.breakData?.rows || [];
  const rec = rows[breakIdx];
  if (rec) _showSlaDetailRecord(rec);
}

function openSlaDetailModal(rowIdx) {
  const rows = state.sla.lastData?.rows || [];
  const rec = rows[rowIdx];
  if (rec) _showSlaDetailRecord(rec);
}

function _showSlaDetailRecord(rec) {
  document.getElementById("slaModalTitle").textContent = `Detail SLA • ${rec.no_case}`;
  document.getElementById("slaModalBody").innerHTML = `
    <div style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
      ${_slaStatusBadge(rec.status, rec.is_done)}
      <span style="font-size:12px;color:var(--muted);">Target <b>${rec.target} hari</b> • Durasi <b>${rec.hari} hari</b>${!rec.is_done ? " (Belum ada Tgl Selesai)" : rec.selisih > 0 ? ` (Lewat ${rec.selisih} hari)` : ""}</span>
    </div>
    <div class="sla-detail-grid">
      <div class="sla-kv-item"><div class="k">Nomor Case</div><div class="v">${escapeHtml(rec.no_case)}</div></div>
      <div class="sla-kv-item"><div class="k">Nomor Service Call</div><div class="v">${escapeHtml(rec.no_scl || "-")}</div></div>
      <div class="sla-kv-item"><div class="k">Tanggal Case</div><div class="v">${escapeHtml(rec.tgl_case)} (${escapeHtml(rec.bulan)})</div></div>
      <div class="sla-kv-item"><div class="k">Tanggal Selesai</div><div class="v">${escapeHtml(rec.tgl_selesai)} • ${escapeHtml(rec.sumber_tgl)}</div></div>
      <div class="sla-kv-item"><div class="k">Jenis Layanan</div><div class="v">${escapeHtml(rec.layanan)}</div></div>
      <div class="sla-kv-item"><div class="k">Teknisi</div><div class="v">${escapeHtml(rec.teknisi)}</div></div>
      <div class="sla-kv-item"><div class="k">Nama Pemilik</div><div class="v">${escapeHtml(rec.pemilik || "-")}</div></div>
      <div class="sla-kv-item"><div class="k">Kota / Kabupaten</div><div class="v">${escapeHtml(rec.kota || "-")}</div></div>
      <div class="sla-kv-item"><div class="k">Produk / Part</div><div class="v">${escapeHtml(rec.type_produk || "-")}</div></div>
      <div class="sla-kv-item"><div class="k">Nomor Seri</div><div class="v">${escapeHtml(rec.seri || "-")}</div></div>
      <div class="sla-kv-item" style="grid-column:1 / -1;"><div class="k">Keluhan</div><div class="v">${escapeHtml(rec.keluhan || "-")}</div></div>
    </div>
  `;
  openModalWithBack("modalSlaDetail");
}

function _setLibStatus(msg, isError = false) {
  const el = document.getElementById("libStatusMsg");
  if (!el) return;
  if (!msg) {
    el.style.display = "none";
    el.textContent = "";
    return;
  }
  el.style.display = "block";
  el.style.background = isError ? "#fef2f2" : "#f0fdf4";
  el.style.border = isError ? "1px solid #fecaca" : "1px solid #bbf7d0";
  el.style.color = isError ? "#991b1b" : "#166534";
  el.textContent = msg;
}

function _renderLiburnasItems(items) {
  document.querySelector("#tblLiburnasList tbody").innerHTML = (items || []).length
    ? items.map((it) => `
        <tr>
          <td><b>${escapeHtml(it.display_date)}</b></td>
          <td>${escapeHtml(it.day_name)}</td>
          <td>${escapeHtml(it.ket)}</td>
          <td style="text-align:center;"><button class="btn btn-sm" style="padding:2px 8px;font-size:11px;color:#b91c1c;" onclick="deleteLiburnas(${it.row}, this)">Hapus</button></td>
        </tr>
      `).join("")
    : `<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:12px;">Belum ada tanggal merah tersimpan</td></tr>`;
}

async function openLiburnasModal() {
  openModalWithBack("modalLiburnas");
  _setLibStatus("");
  const dInp = document.getElementById("libDateInp");
  if (dInp && !dInp.value) dInp.value = new Date().toISOString().slice(0, 10);
  onLibDateInput();
  await loadLiburnasList();
}

function onLibDateInput() {
  const val = document.getElementById("libDateInp")?.value;
  const warnEl = document.getElementById("libSundayWarn");
  const btn = document.getElementById("btnAddLibur");
  _setLibStatus("");
  if (!val) {
    if (warnEl) warnEl.style.display = "none";
    if (btn) btn.disabled = false;
    return;
  }
  const [y, m, d] = val.split("-").map(Number);
  const dtObj = new Date(y, m - 1, d);
  const isSunday = dtObj.getDay() === 0;
  if (warnEl) warnEl.style.display = isSunday ? "block" : "none";
  if (btn) btn.disabled = isSunday;
}

async function loadLiburnasList() {
  try {
    const res = await apiGet("/api/sla/holidays");
    _renderLiburnasItems(res.items || []);
  } catch (err) {
    _setLibStatus("Gagal memuat daftar tanggal merah", true);
  }
}

async function submitLiburnas() {
  const dateVal = document.getElementById("libDateInp").value;
  const ketVal = document.getElementById("libKetInp").value.trim() || "L";
  if (!dateVal) { _setLibStatus("Pilih tanggal terlebih dahulu", true); return; }
  const btn = document.getElementById("btnAddLibur");
  if (btn) { btn.disabled = true; btn.textContent = "Menyimpan..."; }
  _setLibStatus("");
  try {
    const r = await fetch(`${API_BASE}/api/sla/holidays`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: dateVal, ket: ketVal }),
    });
    const res = await r.json();
    if (!r.ok || !res.ok) {
      const errMsg = res.error || "Gagal menyimpan tanggal merah";
      _setLibStatus(errMsg, true);
      showToast(errMsg);
      return;
    }
    _setLibStatus(res.message || "Tanggal merah ditambahkan", false);
    showToast(res.message || "Tanggal merah ditambahkan");
    _renderLiburnasItems(res.items || []);
    if (state.activeView === "SLA") await loadSlaData();
  } catch (err) {
    _setLibStatus("Gagal menghubungi server saat menambah tanggal merah", true);
    showToast("Gagal menghubungi server");
  } finally {
    if (btn) { btn.textContent = "+ Tambah"; }
    onLibDateInput();
  }
}

async function deleteLiburnas(rowIdx, btnEl) {
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "..."; }
  _setLibStatus("");
  try {
    const r = await fetch(`${API_BASE}/api/sla/holidays/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ row: rowIdx }),
    });
    const res = await r.json();
    if (!r.ok || !res.ok) {
      const errMsg = res.error || "Gagal menghapus tanggal merah";
      _setLibStatus(errMsg, true);
      showToast(errMsg);
      return;
    }
    _setLibStatus(res.message || "Tanggal merah dihapus", false);
    showToast(res.message || "Tanggal merah dihapus");
    _renderLiburnasItems(res.items || []);
    if (state.activeView === "SLA") await loadSlaData();
  } catch (err) {
    _setLibStatus("Gagal menghubungi server saat menghapus tanggal merah", true);
    showToast("Gagal menghubungi server");
  }
}

document.body.dataset.view = state.activeView || "DASHBOARD";
refreshAppState();
setInterval(refreshAppState, 5000);
