(function () {
  const NS = "http://www.w3.org/2000/svg";

  function el(name, attrs = {}) {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null) continue;
      node.setAttribute(k, String(v));
    }
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function formatCompact(n) {
    if (!Number.isFinite(n)) return "—";
    const abs = Math.abs(n);
    if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
    if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `${(n / 1_000).toFixed(2)}K`;
    return String(Math.round(n));
  }

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n)) return "—";
    const abs = Math.abs(n);
    if (abs < 1024) return `${Math.round(n)} B`;
    if (abs < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
    if (abs < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(2)} MB`;
    return `${(n / 1024 ** 3).toFixed(2)} GB`;
  }

  function ensureDefs(svg) {
    let defs = svg.querySelector("defs");
    if (!defs) {
      defs = el("defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    return defs;
  }

  function renderDonut(svg, pass, fail, total) {
    if (!svg) return;
    clear(svg);

    const p = Number(pass) || 0;
    const f = Number(fail) || 0;
    const t = Number(total);
    const denom = Number.isFinite(t) && t > 0 ? t : Math.max(1, p + f);
    const passFrac = clamp(p / denom, 0, 1);
    const failFrac = clamp(f / denom, 0, 1);

    const cx = 160;
    const cy = 160;
    const r = 112;
    const stroke = 24;
    const C = 2 * Math.PI * r;

    const defs = ensureDefs(svg);
    const glowId = `donut-glow-${Math.random().toString(16).slice(2)}`;
    const filter = el("filter", { id: glowId, x: "-50%", y: "-50%", width: "200%", height: "200%" });
    filter.appendChild(el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: "3.2", result: "blur" }));
    filter.appendChild(el("feColorMatrix", {
      in: "blur",
      type: "matrix",
      values: "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.85 0",
      result: "glow",
    }));
    filter.appendChild(el("feMerge"));
    defs.appendChild(filter);

    svg.appendChild(el("circle", {
      cx,
      cy,
      r,
      fill: "none",
      stroke: "rgba(255,255,255,0.08)",
      "stroke-width": stroke,
    }));

    const startOffset = C * 0.25; // start at 12 o'clock

    const passCircle = el("circle", {
      cx,
      cy,
      r,
      fill: "none",
      stroke: "#39e6d7",
      "stroke-width": stroke,
      "stroke-linecap": "round",
      "stroke-dasharray": `${C * passFrac} ${C}`,
      "stroke-dashoffset": String(startOffset),
      filter: `url(#${glowId})`,
      transform: `rotate(-90 ${cx} ${cy})`,
    });
    svg.appendChild(passCircle);

    if (failFrac > 0) {
      const failCircle = el("circle", {
        cx,
        cy,
        r,
        fill: "none",
        stroke: "#ff4d5a",
        "stroke-width": stroke,
        "stroke-linecap": "round",
        "stroke-dasharray": `${C * failFrac} ${C}`,
        "stroke-dashoffset": String(startOffset - C * passFrac),
        transform: `rotate(-90 ${cx} ${cy})`,
      });
      svg.appendChild(failCircle);
    }

    svg.appendChild(el("circle", {
      cx,
      cy,
      r: 78,
      fill: "rgba(8,14,28,0.78)",
      stroke: "rgba(255,255,255,0.08)",
    }));

    const num = el("text", {
      x: cx,
      y: cy - 2,
      fill: "rgba(255,255,255,0.92)",
      "font-size": 54,
      "font-weight": 800,
      "text-anchor": "middle",
      style: "letter-spacing:-1px",
    });
    num.textContent = String(denom);
    svg.appendChild(num);

    const label = el("text", {
      x: cx,
      y: cy + 38,
      fill: "rgba(255,255,255,0.55)",
      "font-size": 22,
      "font-weight": 600,
      "text-anchor": "middle",
    });
    label.textContent = "projects";
    svg.appendChild(label);
  }

  function renderSkillsBars(container, skills) {
    if (!container) return;
    container.innerHTML = "";
    const list = Array.isArray(skills) ? skills : [];
    const top = list.slice(0, 16);
    const maxV = Math.max(1, ...top.map((s) => Number(s.value) || 0));

    for (const s of top) {
      const label = String(s.label || "").toUpperCase();
      const value = Number(s.value) || 0;
      const row = document.createElement("div");
      row.className = "skillRow";

      const left = document.createElement("div");
      left.className = "skillName";
      left.textContent = label;

      const track = document.createElement("div");
      track.className = "skillTrack";

      const bar = document.createElement("div");
      bar.className = "skillBar";
      bar.style.width = `${Math.round((value / maxV) * 100)}%`;
      track.appendChild(bar);

      const right = document.createElement("div");
      right.className = "skillValue";
      right.textContent = String(value);

      row.appendChild(left);
      row.appendChild(track);
      row.appendChild(right);
      container.appendChild(row);
    }
  }

  function renderLearningCurve(svg, points) {
    if (!svg) return;
    clear(svg);
    const pts = Array.isArray(points) ? points.filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y)) : [];
    if (!pts.length) {
      const t = el("text", { x: 28, y: 44, fill: "rgba(255,255,255,0.65)", "font-size": 16 });
      t.textContent = "No XP yet";
      svg.appendChild(t);
      return;
    }

    const width = 900;
    const height = 460;
    const pad = { l: 46, r: 36, t: 24, b: 42 };
    const xMin = pts[0].x;
    const xMax = pts[pts.length - 1].x;
    const yMax = Math.max(1, ...pts.map((p) => p.y));

    const xScale = (x) => {
      const t = (x - xMin) / Math.max(1, xMax - xMin);
      return pad.l + t * (width - pad.l - pad.r);
    };
    const yScale = (y) => {
      const t = y / Math.max(1, yMax);
      return height - pad.b - t * (height - pad.t - pad.b);
    };

    // background card area
    svg.appendChild(el("rect", {
      x: pad.l,
      y: pad.t,
      width: width - pad.l - pad.r,
      height: height - pad.t - pad.b,
      rx: 16,
      fill: "rgba(255,255,255,0.03)",
      stroke: "rgba(255,255,255,0.08)",
    }));

    // grid
    for (let i = 1; i <= 4; i++) {
      const y = pad.t + (i * (height - pad.t - pad.b)) / 5;
      svg.appendChild(el("line", {
        x1: pad.l,
        y1: y,
        x2: width - pad.r,
        y2: y,
        stroke: "rgba(255,255,255,0.06)",
      }));
    }

    // step path
    let d = "";
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const x = xScale(p.x);
      const y = yScale(p.y);
      if (i === 0) {
        d += `M ${x} ${y}`;
      } else {
        const prev = pts[i - 1];
        const px = xScale(prev.x);
        const py = yScale(prev.y);
        d += ` L ${x} ${py} L ${x} ${y}`;
      }
    }

    const defs = ensureDefs(svg);
    const glowId = `curve-glow-${Math.random().toString(16).slice(2)}`;
    const filter = el("filter", { id: glowId, x: "-50%", y: "-50%", width: "200%", height: "200%" });
    filter.appendChild(el("feGaussianBlur", { stdDeviation: "3.8", result: "blur" }));
    filter.appendChild(el("feMerge"));
    defs.appendChild(filter);

    svg.appendChild(el("path", {
      d,
      fill: "none",
      stroke: "rgba(57,230,215,0.25)",
      "stroke-width": 8,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      filter: `url(#${glowId})`,
    }));
    svg.appendChild(el("path", {
      d,
      fill: "none",
      stroke: "#39e6d7",
      "stroke-width": 3.2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }));

    const last = pts[pts.length - 1];
    const lx = xScale(last.x);
    const ly = yScale(last.y);
    svg.appendChild(el("circle", {
      cx: lx,
      cy: ly,
      r: 4.5,
      fill: "#39e6d7",
      stroke: "rgba(255,255,255,0.65)",
      "stroke-width": 1,
    }));

    const lastLabel = el("text", {
      x: lx - 8,
      y: ly - 12,
      fill: "rgba(255,255,255,0.85)",
      "font-size": 12,
      "font-weight": 700,
      "text-anchor": "end",
    });
    lastLabel.textContent = formatBytes(last.y);
    svg.appendChild(lastLabel);

    function shortDate(ts) {
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    }

    const leftDate = el("text", {
      x: pad.l,
      y: height - 14,
      fill: "rgba(255,255,255,0.35)",
      "font-size": 12,
      "font-weight": 600,
    });
    leftDate.textContent = shortDate(xMin);
    svg.appendChild(leftDate);

    const rightDate = el("text", {
      x: width - pad.r,
      y: height - 14,
      fill: "rgba(255,255,255,0.35)",
      "font-size": 12,
      "font-weight": 600,
      "text-anchor": "end",
    });
    rightDate.textContent = shortDate(xMax);
    svg.appendChild(rightDate);
  }

  function renderRadar(svg, skills) {
    if (!svg) return;
    clear(svg);

    const items = (Array.isArray(skills) ? skills : [])
      .filter((s) => s && String(s.label || "").trim())
      .slice(0, 12);
    if (!items.length) return;

    const width = 600;
    const height = 460;
    const cx = width / 2;
    const cy = height / 2 + 10;
    const radius = 150;

    const maxV = Math.max(1, ...items.map((s) => Number(s.value) || 0));

    const defs = ensureDefs(svg);
    const gradId = `radar-grad-${Math.random().toString(16).slice(2)}`;
    const grad = el("linearGradient", { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.appendChild(el("stop", { offset: "0%", "stop-color": "rgba(167,139,250,0.55)" }));
    grad.appendChild(el("stop", { offset: "100%", "stop-color": "rgba(167,139,250,0.12)" }));
    defs.appendChild(grad);

    // rings
    for (let r = 1; r <= 5; r++) {
      const rr = (radius * r) / 5;
      svg.appendChild(el("circle", {
        cx,
        cy,
        r: rr,
        fill: "none",
        stroke: "rgba(255,255,255,0.08)",
      }));
    }

    const angleStep = (Math.PI * 2) / items.length;
    // spokes + labels
    for (let i = 0; i < items.length; i++) {
      const a = -Math.PI / 2 + i * angleStep;
      const x = cx + Math.cos(a) * radius;
      const y = cy + Math.sin(a) * radius;
      svg.appendChild(el("line", {
        x1: cx,
        y1: cy,
        x2: x,
        y2: y,
        stroke: "rgba(255,255,255,0.08)",
      }));

      const tx = cx + Math.cos(a) * (radius + 32);
      const ty = cy + Math.sin(a) * (radius + 32);
      const label = el("text", {
        x: tx,
        y: ty,
        fill: "rgba(255,255,255,0.50)",
        "font-size": 12,
        "font-weight": 700,
        "text-anchor": tx < cx - 8 ? "end" : tx > cx + 8 ? "start" : "middle",
      });
      label.textContent = String(items[i].label).toUpperCase();
      svg.appendChild(label);
    }

    // polygon
    let d = "";
    for (let i = 0; i < items.length; i++) {
      const a = -Math.PI / 2 + i * angleStep;
      const v = clamp((Number(items[i].value) || 0) / maxV, 0, 1);
      const rr = radius * v;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
    }
    d += " Z";

    svg.appendChild(el("path", {
      d,
      fill: `url(#${gradId})`,
      stroke: "rgba(197,170,255,0.9)",
      "stroke-width": 2.2,
      "stroke-linejoin": "round",
    }));

    // points
    for (let i = 0; i < items.length; i++) {
      const a = -Math.PI / 2 + i * angleStep;
      const v = clamp((Number(items[i].value) || 0) / maxV, 0, 1);
      const rr = radius * v;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      svg.appendChild(el("circle", {
        cx: x,
        cy: y,
        r: 4,
        fill: "rgba(197,170,255,1)",
        stroke: "rgba(10,15,30,0.85)",
        "stroke-width": 2,
      }));
    }
  }

  // Keep old functions if anything still uses them
  function renderLineChart(svg, points, { width = 900, height = 260 } = {}) {
    // legacy: fallback to learning curve style
    renderLearningCurve(svg, points);
  }
  function renderBarChart(svg, items) {
    // legacy: not used by the new dashboard
    if (!svg) return;
    clear(svg);
    const t = el("text", { x: 28, y: 44, fill: "rgba(255,255,255,0.55)", "font-size": 16 });
    t.textContent = "(bar chart not used)";
    svg.appendChild(t);
  }

  window.Charts = {
    formatCompact,
    formatBytes,
    renderDonut,
    renderSkillsBars,
    renderLearningCurve,
    renderRadar,
    renderLineChart,
    renderBarChart,
  };
})();
