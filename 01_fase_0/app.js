(function () {
  const DATA = window.FASE0_DATA;
  if (!DATA) return;

  let activeSelection = { pillarId: "p1", bulletId: "p1_b1" };
  let activeNodeId = "Kota Bandung";
  let activeCsvGroup = "Semua";
  let activeTrack = "trackA";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtNum(val, digits = 3) {
    if (val === null || val === undefined || Number.isNaN(val)) return "-";
    return Number(val).toFixed(digits).replace(".", ",");
  }

  // 1. INTERACTIVE DIAGRAM REPLICA + INSPECTOR
  function renderDiagram() {
    const host = document.getElementById("interactive-diagram");
    if (!host) return;
    host.innerHTML = "";

    DATA.diagramPillars.forEach((pillar, idx) => {
      const box = document.createElement("div");
      box.className = "diag-box" + (activeSelection.pillarId === pillar.id ? " is-active" : "");

      const headBtn = document.createElement("button");
      headBtn.type = "button";
      headBtn.className = "diag-box-head";
      headBtn.innerHTML = `<span>${escapeHtml(pillar.title)}</span><span class="hint">Klik blok</span>`;
      headBtn.addEventListener("click", () => {
        activeSelection = { pillarId: pillar.id, bulletId: null };
        renderDiagram();
        renderInspector();
      });

      const body = document.createElement("div");
      body.className = "diag-box-body";

      pillar.bullets.forEach((b) => {
        const bBtn = document.createElement("button");
        bBtn.type = "button";
        const isSelected = activeSelection.bulletId === b.id;
        bBtn.className = "diag-bullet-btn" + (isSelected ? " active" : "");
        bBtn.innerHTML = `<span>• ${escapeHtml(b.label)}</span><span class="chevron">&rarr;</span>`;
        bBtn.addEventListener("click", () => {
          activeSelection = { pillarId: pillar.id, bulletId: b.id };
          renderDiagram();
          renderInspector();
        });
        body.appendChild(bBtn);
      });

      const status = document.createElement("div");
      status.className = "diag-status";
      status.textContent = "Status: " + pillar.status;
      body.appendChild(status);

      box.appendChild(headBtn);
      box.appendChild(body);
      host.appendChild(box);

      if (idx < DATA.diagramPillars.length - 1) {
        const arr = document.createElement("div");
        arr.className = "diagram-arrow";
        arr.setAttribute("aria-hidden", "true");
        arr.textContent = "→";
        host.appendChild(arr);
      }
    });
  }

  function renderInspector() {
    const panel = document.getElementById("diagram-inspector");
    if (!panel) return;
    const pillar = DATA.diagramPillars.find((p) => p.id === activeSelection.pillarId) || DATA.diagramPillars[0];
    const bullet = activeSelection.bulletId
      ? pillar.bullets.find((b) => b.id === activeSelection.bulletId)
      : null;

    if (bullet) {
      panel.innerHTML = `
        <div class="inspector-top">
          <span class="inspector-tag">${escapeHtml(pillar.title)} • ${escapeHtml(bullet.tag)}</span>
          <span class="inspector-source">Sumber: <code>${escapeHtml(bullet.sourceFile)}</code></span>
        </div>
        <h3>${escapeHtml(bullet.headline)}</h3>
        <p>${escapeHtml(bullet.detail)}</p>
        <div class="inspector-metrics">
          ${bullet.metrics.map((m) => `<div class="inspector-metric-item">${escapeHtml(m)}</div>`).join("")}
        </div>
      `;
    } else {
      panel.innerHTML = `
        <div class="inspector-top">
          <span class="inspector-tag">Ringkasan Blok • ${escapeHtml(pillar.status)}</span>
          <span class="inspector-source">Klik salah satu butir di atas untuk rincian teknis</span>
        </div>
        <h3>${escapeHtml(pillar.title)}</h3>
        <p>${escapeHtml(pillar.summary)}</p>
        <div class="inspector-metrics">
          ${pillar.bullets
            .map(
              (b) =>
                `<div class="inspector-metric-item"><strong>${escapeHtml(b.tag)}:</strong> ${escapeHtml(b.label)}</div>`
            )
            .join("")}
        </div>
      `;
    }
  }

  // 2. WEST JAVA OSM LOGISTICS MAP (SVG)
  function projectLatLon(lat, lon) {
    // Bounding box covering 106.55..108.75 lon, -7.50..-6.10 lat
    const minLon = 106.58;
    const maxLon = 108.75;
    const minLat = -7.52;
    const maxLat = -6.08;
    const x = 55 + ((lon - minLon) / (maxLon - minLon)) * 650;
    const y = 355 - ((lat - minLat) / (maxLat - minLat)) * 310;
    return { x, y };
  }

  function roleColor(role) {
    if (role === "central_hub") return "#0f766e";
    if (role === "consumer_hub") return "#1d4ed8";
    if (role === "granary") return "#b45309";
    return "#475569";
  }

  function renderMap() {
    const svg = document.getElementById("jabar-map");
    if (!svg) return;
    const { nodes, corridors } = DATA.geoNetwork;
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

    let html = `
      <rect x="0" y="0" width="760" height="400" fill="#f8fafc"></rect>
      <text x="18" y="24" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#64748b">
        JARINGAN KORIDOR JALAN OSM JAWA BARAT (6.442 SIMPUL • 28.536 RUAS)
      </text>
    `;

    // Draw edges
    corridors.forEach((c) => {
      const a = byId[c.u];
      const b = byId[c.v];
      if (!a || !b) return;
      const p1 = projectLatLon(a.lat, a.lon);
      const p2 = projectLatLon(b.lat, b.lon);
      const connected = c.u === activeNodeId || c.v === activeNodeId;
      html += `
        <line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}"
              x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}"
              stroke="${connected ? "#0d9488" : "#cbd5e1"}"
              stroke-width="${connected ? 2.6 : 1.3}"
              stroke-opacity="${connected ? 0.95 : 0.7}"
              stroke-dasharray="${a.role === "granary" || b.role === "granary" ? "5,4" : "none"}"></line>
      `;
    });

    // Draw nodes
    nodes.forEach((n) => {
      const p = projectLatLon(n.lat, n.lon);
      const isSelected = n.id === activeNodeId;
      const fill = roleColor(n.role);
      const labelOffsetY = n.id === "Kota Bekasi" || n.id === "Kab. Indramayu" || n.id === "Kota Cirebon" ? -14 : 18;
      html += `
        <g class="map-node" data-node="${escapeHtml(n.id)}" style="cursor:pointer;">
          ${isSelected ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="14" fill="${fill}" fill-opacity="0.18"></circle>` : ""}
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isSelected ? 8.5 : 6.5}"
                  fill="${fill}" stroke="#ffffff" stroke-width="2"></circle>
          <text x="${p.x.toFixed(1)}" y="${(p.y + labelOffsetY).toFixed(1)}"
                text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif"
                font-size="12" font-weight="${isSelected ? "800" : "600"}"
                fill="${isSelected ? "#0f172a" : "#334155"}">${escapeHtml(n.id.replace("Kota ", "").replace("Kab. ", "Kab "))}</text>
        </g>
      `;
    });

    svg.innerHTML = html;
    svg.querySelectorAll(".map-node").forEach((g) => {
      g.addEventListener("click", () => {
        activeNodeId = g.getAttribute("data-node");
        renderMap();
        renderNodeInspector();
      });
    });
  }

  function renderNodeInspector() {
    const box = document.getElementById("node-inspector");
    if (!box) return;
    const node = DATA.geoNetwork.nodes.find((n) => n.id === activeNodeId) || DATA.geoNetwork.nodes[0];
    const links = DATA.geoNetwork.corridors
      .filter((c) => c.u === node.id || c.v === node.id)
      .sort((a, b) => a.osmHr - b.osmHr);

    box.innerHTML = `
      <div class="panel-header">
        <div>
          <span class="panel-badge">${escapeHtml(node.roleLabel)}</span>
          <h3 style="margin-top:8px;">${escapeHtml(node.id)}</h3>
        </div>
      </div>
      <div class="node-meta-grid">
        <div class="node-stat">
          <span>Kepadatan Jalan OSM</span>
          <strong>${escapeHtml(node.density)}</strong>
        </div>
        <div class="node-stat">
          <span>Waktu Tempuh ke Lumbung</span>
          <strong>${escapeHtml(node.granaryHr)}</strong>
        </div>
      </div>
      <div style="font-size:0.84rem; font-weight:700; color:#334155;">Koridor Jalan Riil Terhubung (OSM vs Euclidean):</div>
      <div class="corridor-list">
        ${links
          .map((c) => {
            const peer = c.u === node.id ? c.v : c.u;
            return `
              <div class="corridor-row">
                <span>&harr; <strong>${escapeHtml(peer)}</strong></span>
                <span class="corridor-metrics">${fmtNum(c.osmHr, 2)} jam • ${fmtNum(c.eucKm, 1)} km lurus</span>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  // 3. 17 CSV CATALOG
  function renderCsvCatalog() {
    const filterHost = document.getElementById("csv-filters");
    const listHost = document.getElementById("csv-list");
    if (!filterHost || !listHost) return;

    const groups = ["Semua", ...Array.from(new Set(DATA.csvCatalog.map((c) => c.group)))];
    filterHost.innerHTML = "";
    groups.forEach((g) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-pill" + (activeCsvGroup === g ? " active" : "");
      btn.textContent = g;
      btn.addEventListener("click", () => {
        activeCsvGroup = g;
        renderCsvCatalog();
      });
      filterHost.appendChild(btn);
    });

    const filtered =
      activeCsvGroup === "Semua"
        ? DATA.csvCatalog
        : DATA.csvCatalog.filter((c) => c.group === activeCsvGroup);

    listHost.innerHTML = filtered
      .map(
        (c) => `
        <div class="csv-item">
          <div class="csv-item-top">
            <span class="csv-num">CSV #${escapeHtml(c.id)}</span>
            <span class="csv-group">${escapeHtml(c.group)}</span>
          </div>
          <div class="csv-name">${escapeHtml(c.name)}</div>
          <div class="csv-desc">${escapeHtml(c.desc)}</div>
        </div>
      `
      )
      .join("");
  }

  // 4. REFUTATION SECTION
  function renderRefutation() {
    const tbody = document.getElementById("paradox-table-body");
    if (tbody) {
      tbody.innerHTML = DATA.refutation.paradox.correlations
        .map(
          (row) => `
          <tr>
            <td><strong>${escapeHtml(row.pair)}</strong></td>
            <td class="num"><span class="tone-pill tone-${row.tone}">${escapeHtml(row.rho)}</span></td>
            <td class="num">${escapeHtml(row.p)}</td>
            <td>${escapeHtml(row.note)}</td>
          </tr>
        `
        )
        .join("");
    }

    // SVG horizontal paired bar chart: OSM vs Euclid across 8 commodities
    const chartWrap = document.getElementById("osm-euclid-chart");
    if (chartWrap) {
      const rows = DATA.refutation.osmVsEuclid;
      const w = 540;
      const rowH = 38;
      const h = 44 + rows.length * rowH;
      const leftPad = 128;
      const barMaxW = 310;
      const zeroX = leftPad + 36;

      let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="min-width:440px;" role="img" aria-label="Perbandingan korelasi OSM vs Euclidean pada 8 komoditas">`;
      svg += `
        <rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"></rect>
        <line x1="${zeroX}" y1="24" x2="${zeroX}" y2="${h - 10}" stroke="#cbd5e1" stroke-width="1"></line>
        <text x="${zeroX}" y="16" font-family="JetBrains Mono, monospace" font-size="12" fill="#64748b">0,0</text>
        <text x="${zeroX + barMaxW * 0.5}" y="16" font-family="JetBrains Mono, monospace" font-size="12" fill="#64748b">+0,5</text>
        <circle cx="${w - 140}" cy="12" r="5" fill="#0f766e"></circle>
        <text x="${w - 130}" y="16" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#0f766e">OSM</text>
        <circle cx="${w - 80}" cy="12" r="5" fill="#94a3b8"></circle>
        <text x="${w - 70}" y="16" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="600" fill="#64748b">Euclid</text>
      `;

      rows.forEach((r, idx) => {
        const y = 34 + idx * rowH;
        const osmW = Math.max(2, Math.abs(r.osm) * barMaxW);
        const eucW = Math.max(2, Math.abs(r.euclid) * barMaxW);
        const osmX = r.osm >= 0 ? zeroX : zeroX - osmW;
        const eucX = r.euclid >= 0 ? zeroX : zeroX - eucW;

        svg += `
          <text x="6" y="${y + 15}" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="${r.winner === "OSM" ? "700" : "500"}" fill="#0f172a">${escapeHtml(r.commodity)}</text>
          <rect x="${osmX.toFixed(1)}" y="${y + 2}" width="${osmW.toFixed(1)}" height="10" rx="3" fill="${r.winner === "OSM" ? "#0f766e" : "#64748b"}"></rect>
          <text x="${(osmX + osmW + 6).toFixed(1)}" y="${y + 11}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" fill="${r.winner === "OSM" ? "#0f766e" : "#475569"}">${fmtNum(r.osm, 3)}</text>
          <rect x="${eucX.toFixed(1)}" y="${y + 15}" width="${eucW.toFixed(1)}" height="8" rx="3" fill="#cbd5e1"></rect>
          <text x="${(eucX + eucW + 6).toFixed(1)}" y="${y + 23}" font-family="JetBrains Mono, monospace" font-size="12" fill="#64748b">${fmtNum(r.euclid, 3)}</text>
        `;
      });

      svg += `</svg>`;
      chartWrap.innerHTML = svg;
    }

    // BMKG Bias List
    const bmkgHost = document.getElementById("bmkg-bias-list");
    if (bmkgHost) {
      bmkgHost.innerHTML = DATA.refutation.bmkgStations
        .map((st) => {
          const pct = Math.min(100, (Math.abs(st.biasC) / 5.5) * 100);
          const isPos = st.biasC > 0;
          const sign = isPos ? "+" : "";
          return `
            <div class="bmkg-card">
              <div class="bmkg-top">
                <span class="bmkg-name">${escapeHtml(st.station)} <span style="font-weight:500;color:#64748b;">(${escapeHtml(st.regency)})</span></span>
                <span class="bmkg-bias ${isPos ? "positive" : ""}">${sign}${fmtNum(st.biasC, 2)} &deg;C</span>
              </div>
              <div class="bmkg-bar-track">
                <div class="bmkg-bar-fill ${isPos ? "positive" : ""}" style="width:${pct.toFixed(1)}%;"></div>
              </div>
              <div class="bmkg-meta">
                <span>RMSE: ${fmtNum(st.rmseC, 2)} &deg;C</span>
                <span>r suhu: ${escapeHtml(st.tempR)}</span>
                <span>r hujan: ${escapeHtml(st.precipR)}</span>
                <span>n = ${st.nObs.toLocaleString("id-ID")} hari</span>
              </div>
            </div>
          `;
        })
        .join("");
    }
  }

  // 5. BENCHMARK 3-TRACK EXPLORER & REGIME DISCOVERY
  function renderBenchmark() {
    const trackData = DATA.benchmarks[activeTrack];
    if (!trackData) return;

    const sub = document.getElementById("track-period-sub");
    const callout = document.getElementById("track-highlight");
    const tbody = document.getElementById("benchmark-tbody");
    const hBox = document.getElementById("horizon-detail");

    if (sub) sub.textContent = `${trackData.title} • ${trackData.period}`;
    if (callout) callout.textContent = trackData.highlight;

    if (tbody) {
      const bestMape = Math.min(...trackData.models.map((m) => m.mape));
      const bestF1 = Math.max(...trackData.models.map((m) => m.f1Ews));
      tbody.innerHTML = trackData.models
        .map((m) => {
          const isChampion = m.mape === bestMape || m.f1Ews === bestF1;
          return `
            <tr class="${isChampion ? "row-highlight" : ""}">
              <td><code>${escapeHtml(m.name)}</code></td>
              <td class="num">${fmtNum(m.mape, 3)}%</td>
              <td class="num">${m.rmse.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
              <td class="num">${fmtNum(m.dirAccNz, 2)}%</td>
              <td class="num">${fmtNum(m.f1Ews, 3)}</td>
              <td class="num">${fmtNum(m.auroc, 3)}</td>
              <td>${escapeHtml(m.role)}</td>
            </tr>
          `;
        })
        .join("");
    }

    if (hBox) {
      if (activeTrack === "trackA") {
        hBox.innerHTML = `
          <h4>Rincian Horizon (1–3 Bulan) — Jalur A</h4>
          <p style="font-size:0.82rem;color:#475569;margin:0 0 8px;">Peringatan dini (PI-EWS) memuncak pada horizon 2–3 bulan sebelum lonjakan aktual.</p>
          ${DATA.benchmarks.trackA.horizonsV6
            .map(
              (hz) => `
              <div class="horizon-row">
                <div class="horizon-label">${escapeHtml(hz.h)}</div>
                <div class="horizon-vals">
                  <span>OSM-Sharp MAPE: <strong>${fmtNum(hz.osmSharpMape, 3)}%</strong></span>
                  <span>Persist: ${fmtNum(hz.persistenceMape, 3)}%</span>
                </div>
                <div class="horizon-vals">
                  <span>PI-EWS AUROC: <strong style="color:#0f766e;">${fmtNum(hz.v6Auroc, 3)}</strong></span>
                  <span>EWS F1: <strong>${fmtNum(hz.v6F1, 3)}</strong></span>
                </div>
              </div>
            `
            )
            .join("")}
        `;
      } else if (activeTrack === "trackB") {
        hBox.innerHTML = `
          <h4>Sorotan Uji Signifikansi — Jalur B (Cabai)</h4>
          <div class="horizon-row">
            <div class="horizon-label">Wilcoxon vs Persistence (N = 567)</div>
            <div class="horizon-vals"><span>Reduksi MAPE: <strong>-14,10% relatif</strong></span><span>p = 1,16 &times; 10<sup>-27</sup></span></div>
          </div>
          <div class="horizon-row">
            <div class="horizon-label">Wilcoxon vs Joint GRU (N = 567)</div>
            <div class="horizon-vals"><span>Reduksi MAPE: <strong>-2,54% relatif</strong></span><span>p = 7,38 &times; 10<sup>-5</sup></span></div>
          </div>
          <div class="horizon-row">
            <div class="horizon-label">Horizon h = 2 bulan (EWS Surge F1)</div>
            <div class="horizon-vals"><span>ALC-PI-STGNN v2.1: <strong style="color:#0f766e;">0,610</strong></span><span>Semua pembanding: 0,000</span></div>
          </div>
        `;
      } else {
        hBox.innerHTML = `
          <h4>Validasi Eksternal World Bank RTFP (N = 5.832)</h4>
          <div class="horizon-row">
            <div class="horizon-label">Food Price Index Komposit</div>
            <div class="horizon-vals"><span>OSM-Sharp MAPE: <strong style="color:#0f766e;">2,111%</strong></span><span>Persistence: 2,195%</span></div>
          </div>
          <div class="horizon-row">
            <div class="horizon-label">Gula (RTFP)</div>
            <div class="horizon-vals"><span>OSM-Sharp MAPE: <strong>1,498%</strong></span><span>Turun 15,1% vs Persistence</span></div>
          </div>
          <div class="horizon-row">
            <div class="horizon-label">Deteksi Lonjakan (EWS Surge F1)</div>
            <div class="horizon-vals"><span>v2.1: <strong style="color:#0f766e;">0,237</strong></span><span>Pembanding: 0,000–0,024 (p = 0,0194)</span></div>
          </div>
        `;
      }
    }
  }

  function initTrackTabs() {
    document.querySelectorAll(".track-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTrack = btn.getAttribute("data-track");
        document.querySelectorAll(".track-tab").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        renderBenchmark();
      });
    });
  }

  function renderRegimeDiscovery() {
    const host = document.getElementById("regime-bars");
    if (!host) return;
    host.innerHTML = DATA.regimeDiscovery
      .map(
        (r) => `
        <div class="regime-item">
          <div class="regime-head">
            <strong>${escapeHtml(r.commodity)}</strong>
            <span class="regime-cat">${escapeHtml(r.category)}</span>
          </div>
          <div class="meter-row">
            <span>Gerbang Iklim &gamma;<sub>c</sub></span>
            <div class="meter-track"><div class="meter-fill-gamma" style="width:${(r.v2Gamma * 100).toFixed(1)}%;"></div></div>
            <span class="meter-val">${fmtNum(r.v2Gamma, 3)}</span>
          </div>
          <div class="meter-row">
            <span>Graf OSM &alpha;<sub>c</sub> (v2.1)</span>
            <div class="meter-track"><div class="meter-fill-alpha" style="width:${(r.v21Alpha * 100).toFixed(1)}%;"></div></div>
            <span class="meter-val">${fmtNum(r.v21Alpha * 100, 1)}%</span>
          </div>
        </div>
      `
      )
      .join("");
  }

  // 6. ROADMAP
  function renderRoadmap() {
    const host = document.getElementById("roadmap-grid");
    if (!host) return;
    host.innerHTML = DATA.roadmap
      .map(
        (s) => `
        <article class="road-card state-${escapeHtml(s.state)}">
          <div class="road-period">${escapeHtml(s.period)}</div>
          <span class="road-tkt">${escapeHtml(s.tkt)}</span>
          <h3>${escapeHtml(s.title)}</h3>
          <p>${escapeHtml(s.desc)}</p>
        </article>
      `
      )
      .join("");
  }

  // Boot
  renderDiagram();
  renderInspector();
  renderMap();
  renderNodeInspector();
  renderCsvCatalog();
  renderRefutation();
  initTrackTabs();
  renderBenchmark();
  renderRegimeDiscovery();
  renderRoadmap();
})();
