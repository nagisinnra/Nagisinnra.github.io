// 初期表示の標準を必ず日本語に設定（localStorageに保存されていない場合は 'ja'）
let currentLang = localStorage.getItem('nagisinnra_lang') || 'ja';
let cachedData = {};
let charts = {};

// UI固定テキスト辞書 (JA / EN)
const i18n = {
  ja: {
    nav_overview: "概要",
    nav_stats: "統計",
    nav_releases: "リリース",
    nav_projects: "製品",
    nav_timeline: "年表",
    btn_official: "公式サイト",
    hero_desc: "Nagisinnra Technology および NagisinnraLinux の開発実績、リリース履歴、ダウンロード統計を事実に基づき記録・公開する公式アーカイブです。",
    sec_overview: "A. Overview — 活動概要",
    sec_stats: "B. Download Statistics — ダウンロード実績",
    chart_monthly: "月別ダウンロード推移",
    chart_os: "OS別ダウンロード割合 (%)",
    chart_country: "国・地域別ダウンロード割合 (%)",
    stats_history_toggle: "過去の集計スナップショットを表示",
    sec_releases: "C. Release History — リリース履歴",
    sec_projects: "D. Projects — 開発プロジェクト一覧",
    sec_timeline: "E. Development History — 開発年表",
    sec_milestones: "F. Milestones — 達成記録",
    sec_recognition: "G. External Recognition — 外部掲載・評価",
    footer_ecosystem: "Nagisinnra Ecosystem",
    label_start_date: "プロジェクト開始時期",
    label_duration: "開発継続期間",
    label_products: "開発製品数",
    label_releases: "公開リリース回数",
    label_public_projects: "公開中プロジェクト",
    label_total_dl: "累計ダウンロード数",
    label_period: "集計期間",
    label_updated: "最終確認日",
    rel_summary: "更新概要",
    rel_features: "主な機能",
    rel_fixes: "修正内容",
    btn_download: "ダウンロード",
    status_released: "公開済み",
    status_dev: "開発中",
    status_prep: "準備中",
    label_release_date: "公開日",
    btn_visit: "公式ページへ",
    recognition_empty: "現在、確認済みの外部メディア掲載・第三者評価の記録はありません（準備中）。",
    months_unit: "ヶ月"
  },
  en: {
    nav_overview: "Overview",
    nav_stats: "Statistics",
    nav_releases: "Releases",
    nav_projects: "Projects",
    nav_timeline: "Timeline",
    btn_official: "Official Site",
    hero_desc: "The official public archive documenting verified development records, release history, and download statistics for Nagisinnra Technology and NagisinnraLinux.",
    sec_overview: "A. Overview",
    sec_stats: "B. Download Statistics",
    chart_monthly: "Monthly Download Trend",
    chart_os: "Downloads by OS (%)",
    chart_country: "Downloads by Country/Region (%)",
    stats_history_toggle: "View Historical Data Snapshots",
    sec_releases: "C. Release History",
    sec_projects: "D. Projects",
    sec_timeline: "E. Development History",
    sec_milestones: "F. Milestones",
    sec_recognition: "G. External Recognition",
    footer_ecosystem: "Nagisinnra Ecosystem",
    label_start_date: "Project Started",
    label_duration: "Active Duration",
    label_products: "Developed Products",
    label_releases: "Total Releases",
    label_public_projects: "Public Projects",
    label_total_dl: "Cumulative Downloads",
    label_period: "Aggregation Period",
    label_updated: "Last Verified",
    rel_summary: "Summary",
    rel_features: "Key Features",
    rel_fixes: "Bug Fixes & Improvements",
    btn_download: "Download",
    status_released: "Released",
    status_dev: "In Development",
    status_prep: "Preparing",
    label_release_date: "Release Date",
    btn_visit: "Visit Project",
    recognition_empty: "No verified external media coverage or third-party recognition recorded yet (Preparing).",
    months_unit: "months"
  }
};

// JSONのバイリンガルオブジェクト {ja: "...", en: "..."} を現在の言語で取得
function t(field) {
  if (!field) return "";
  if (typeof field === "string") return field;
  return field[currentLang] || field.ja || field.en || "";
}

// 開始日から現在までの継続期間（ヶ月）を自動計算
function calculateMonths(startDateStr) {
  if (!startDateStr) return null;
  const start = new Date(startDateStr);
  const now = new Date();
  const months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  return Math.max(1, months);
}

async function loadAllData() {
  const files = ['statistics', 'releases', 'projects', 'timeline', 'milestones', 'recognition'];
  await Promise.all(files.map(async (name) => {
    try {
      const res = await fetch(`data/${name}.json`);
      cachedData[name] = await res.json();
    } catch (e) {
      console.error(`Failed to load data/${name}.json`, e);
      cachedData[name] = null;
    }
  }));
  renderAll();
}

function applyStaticI18n() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (i18n[currentLang][key]) {
      el.textContent = i18n[currentLang][key];
    }
  });
  document.getElementById('lang-toggle').textContent = currentLang === 'ja' ? 'English' : '日本語';
}

function renderAll() {
  applyStaticI18n();
  renderOverview();
  renderStatistics();
  renderReleases();
  renderProjects();
  renderTimeline();
  renderMilestones();
  renderRecognition();
}

// A. Overview (未確認の数値は表示しないルールを適用)
function renderOverview() {
  const stats = cachedData.statistics;
  const projects = cachedData.projects || [];
  const releases = cachedData.releases || [];
  const grid = document.getElementById('overview-grid');
  grid.innerHTML = '';

  const startDate = stats?.project_start_date || null;
  const durationMonths = startDate ? calculateMonths(startDate) : null;
  const publicCount = projects.filter(p => p.status === 'released').length;

  const items = [
    { label: i18n[currentLang].label_start_date, value: startDate },
    { label: i18n[currentLang].label_duration, value: durationMonths ? `${durationMonths} ${i18n[currentLang].months_unit}` : null },
    { label: i18n[currentLang].label_products, value: projects.length > 0 ? projects.length : null },
    { label: i18n[currentLang].label_releases, value: releases.length > 0 ? releases.length : null },
    { label: i18n[currentLang].label_public_projects, value: publicCount > 0 ? publicCount : null }
  ];

  // 値が存在するもののみ表示
  items.forEach(item => {
    if (item.value !== null && item.value !== undefined && item.value !== "") {
      const div = document.createElement('div');
      div.className = 'stat-box';
      div.innerHTML = `
        <div class="stat-label">${item.label}</div>
        <div class="stat-value">${item.value}</div>
      `;
      grid.appendChild(div);
    }
  });

  if (stats?.last_verified) {
    document.getElementById('overview-updated').textContent = `${i18n[currentLang].label_updated}: ${stats.last_verified}`;
  }
}

// B. Statistics
function renderStatistics() {
  const stats = cachedData.statistics;
  if (!stats) return;

  document.getElementById('stats-period').textContent = `${i18n[currentLang].label_period}: ${t(stats.aggregation_period)}`;

  const summary = document.getElementById('stats-summary');
  summary.innerHTML = `
    <div>
      <div class="stat-label">${i18n[currentLang].label_total_dl} (NagisinnraLinux)</div>
      <div class="stat-value" style="font-size: 2.2rem;">${Number(stats.total_downloads).toLocaleString()}</div>
    </div>
    <div style="text-align: right;">
      <div class="stat-label">${i18n[currentLang].label_period}</div>
      <div style="font-weight: 600; color: var(--text-primary);">${t(stats.aggregation_period)}</div>
    </div>
  `;

  // 過去の記録スナップショット
  const snapContainer = document.getElementById('stats-snapshots');
  snapContainer.innerHTML = '';
  (stats.snapshots || []).forEach(snap => {
    const row = document.createElement('div');
    row.className = 'snapshot-item';
    row.innerHTML = `<span>${snap.date} (${t(snap.note)})</span><strong>${Number(snap.total).toLocaleString()} DL</strong>`;
    snapContainer.appendChild(row);
  });

  // 既存チャート破棄（言語切り替え時の再描画用）
  Object.values(charts).forEach(c => c.destroy());

  const sagePalette = ['#2c3e30', '#5c7662', '#829c88', '#a8bca9', '#cbd5cc'];

  // 1. 月別推移
  const mCtx = document.getElementById('monthlyChart').getContext('2d');
  charts.monthly = new Chart(mCtx, {
    type: 'line',
    data: {
      labels: stats.monthly.map(m => m.month),
      datasets: [{
        label: 'Downloads',
        data: stats.monthly.map(m => m.count),
        borderColor: '#5c7662',
        backgroundColor: 'rgba(92, 118, 98, 0.12)',
        fill: true,
        tension: 0.25,
        pointRadius: 4
      }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
  });

  // 2. OS別割合
  const osCtx = document.getElementById('osChart').getContext('2d');
  charts.os = new Chart(osCtx, {
    type: 'doughnut',
    data: {
      labels: stats.by_os.map(o => o.name),
      datasets: [{
        data: stats.by_os.map(o => o.percentage),
        backgroundColor: sagePalette,
        borderWidth: 1
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  // 3. 国別割合
  const cCtx = document.getElementById('countryChart').getContext('2d');
  charts.country = new Chart(cCtx, {
    type: 'bar',
    data: {
      labels: stats.by_country.map(c => t(c.name)),
      datasets: [{
        label: '%',
        data: stats.by_country.map(c => c.percentage),
        backgroundColor: '#5c7662',
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } }
    }
  });
}

// C. Releases
function renderReleases() {
  const list = document.getElementById('releases-list');
  list.innerHTML = '';
  (cachedData.releases || []).forEach(rel => {
    const features = (rel.features?.[currentLang] || rel.features?.ja || [])
      .map(f => `<li>${f}</li>`).join('');
    const fixes = (rel.fixes?.[currentLang] || rel.fixes?.ja || [])
      .map(f => `<li>${f}</li>`).join('');

    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="release-header">
        <div>
          <span class="release-ver">${rel.version}</span>
          <span class="release-date">${rel.release_date}</span>
        </div>
        ${rel.download_url ? `<a href="${rel.download_url}" class="btn-download-sm" target="_blank" rel="noopener">${i18n[currentLang].btn_download}</a>` : ''}
      </div>
      <div class="release-body">
        <p>${t(rel.summary)}</p>
        ${features ? `<h4>${i18n[currentLang].rel_features}</h4><ul>${features}</ul>` : ''}
        ${fixes ? `<h4>${i18n[currentLang].rel_fixes}</h4><ul>${fixes}</ul>` : ''}
      </div>
    `;
    list.appendChild(card);
  });
}

// E. Projects
function renderProjects() {
  const grid = document.getElementById('projects-grid');
  grid.innerHTML = '';
  (cachedData.projects || []).forEach(proj => {
    const isReleased = proj.status === 'released';
    const statusText = isReleased ? i18n[currentLang].status_released : i18n[currentLang].status_dev;
    const statusClass = isReleased ? 'status-released' : 'status-dev';

    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="project-top">
        <span class="project-title">${proj.name}</span>
        <span class="status-badge ${statusClass}">${statusText}</span>
      </div>
      <p class="project-desc">${t(proj.description)}</p>
      <div class="project-meta">
        <span>${proj.release_date ? `${i18n[currentLang].label_release_date}: ${proj.release_date}` : i18n[currentLang].status_prep}</span>
        ${proj.url ? `<a href="${proj.url}" target="_blank" rel="noopener">${i18n[currentLang].btn_visit} &rarr;</a>` : ''}
      </div>
    `;
    grid.appendChild(card);
  });
}

// D. Timeline
function renderTimeline() {
  const list = document.getElementById('timeline-list');
  list.innerHTML = '';
  (cachedData.timeline || []).forEach(item => {
    const div = document.createElement('div');
    div.className = 'timeline-item';
    div.innerHTML = `
      <div class="timeline-date">${item.date}</div>
      <div class="timeline-title">${t(item.title)}</div>
      <div class="timeline-desc">${t(item.description)}</div>
    `;
    list.appendChild(div);
  });
}

// F. Milestones (達成済みのものだけ表示)
function renderMilestones() {
  const grid = document.getElementById('milestones-grid');
  grid.innerHTML = '';
  const achieved = (cachedData.milestones || []).filter(m => m.achieved === true);
  achieved.forEach(m => {
    const div = document.createElement('div');
    div.className = 'milestone-card';
    div.innerHTML = `
      <div class="milestone-date">${m.date}</div>
      <div class="milestone-title">${t(m.title)}</div>
      <div class="milestone-note">${t(m.note)}</div>
    `;
    grid.appendChild(div);
  });
}

// G. External Recognition (OINメンバー等のロゴ表示対応)
function renderRecognition() {
  const container = document.getElementById('recognition-container');
  const items = (cachedData.recognition || []).filter(r => r.evidence_url);
  if (items.length === 0) {
    container.innerHTML = `<div class="empty-notice">${i18n[currentLang].recognition_empty}</div>`;
    return;
  }
  container.innerHTML = `<div class="recognition-list">${items.map(r => `
    <div class="card recognition-card">
      <div class="recognition-info">
        <div class="milestone-date">${r.date} — ${t(r.category)}</div>
        <div class="milestone-title" style="margin: 6px 0;">${t(r.title)}</div>
        <p class="project-desc">${t(r.summary)}</p>
        <a href="${r.evidence_url}" target="_blank" rel="noopener">Official Link &rarr;</a>
      </div>
      ${r.logo_url ? `
        <div class="recognition-logo-box">
          <img src="${r.logo_url}" alt="${t(r.title)}">
        </div>
      ` : ''}
    </div>
  `).join('')}</div>`;
}

// 言語切り替えイベント
document.getElementById('lang-toggle').addEventListener('click', () => {
  currentLang = currentLang === 'ja' ? 'en' : 'ja';
  localStorage.setItem('nagisinnra_lang', currentLang);
  renderAll();
});

loadAllData();
