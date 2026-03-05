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

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n)) return "—";
    const abs = Math.abs(n);
    if (abs < 1000) return `${Math.round(n)} B`;
    if (abs < 1000 ** 2) return `${(n / 1000).toFixed(0)} KB`;
    if (abs < 1000 ** 3) return `${(n / 1000 ** 2).toFixed(2)} MB`;
    return `${(n / 1000 ** 3).toFixed(2)} GB`;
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

    // New viewBox is 200x200
    const cx = 100;
    const cy = 100;
    const r = 70;
    const stroke = 16;
    const C = 2 * Math.PI * r;

    const defs = ensureDefs(svg);
    const glowId = `donut-glow-${Math.random().toString(16).slice(2)}`;
    const filter = el("filter", { id: glowId, x: "-50%", y: "-50%", width: "200%", height: "200%" });
    filter.appendChild(el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: "3", result: "blur" }));
    const merge = el("feMerge");
    merge.appendChild(el("feMergeNode", { in: "blur" }));
    merge.appendChild(el("feMergeNode", { in: "SourceGraphic" }));
    filter.appendChild(merge);
    defs.appendChild(filter);

    // Background track
    svg.appendChild(el("circle", {
      cx,
      cy,
      r,
      fill: "none",
      stroke: "rgba(255,255,255,0.08)",
      "stroke-width": stroke,
    }));

    // Pass arc (cyan)
    const passCircle = el("circle", {
      cx,
      cy,
      r,
      fill: "none",
      stroke: "#06b6d4",
      "stroke-width": stroke,
      "stroke-linecap": "round",
      "stroke-dasharray": `${C * passFrac} ${C}`,
      "stroke-dashoffset": "0",
      filter: `url(#${glowId})`,
      transform: `rotate(-90 ${cx} ${cy})`,
    });
    svg.appendChild(passCircle);

    // Fail arc (red)
    if (failFrac > 0) {
      const failCircle = el("circle", {
        cx,
        cy,
        r,
        fill: "none",
        stroke: "#ef4444",
        "stroke-width": stroke,
        "stroke-linecap": "round",
        "stroke-dasharray": `${C * failFrac} ${C}`,
        "stroke-dashoffset": String(-C * passFrac),
        transform: `rotate(-90 ${cx} ${cy})`,
      });
      svg.appendChild(failCircle);
    }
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
      const t = el("text", { x: 28, y: 44, fill: "rgba(255,255,255,0.5)", "font-size": 14 });
      t.textContent = "No XP data";
      svg.appendChild(t);
      return;
    }

    // New viewBox is 800x300
    const width = 800;
    const height = 300;
    const pad = { l: 40, r: 30, t: 20, b: 36 };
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
      rx: 12,
      fill: "rgba(255,255,255,0.02)",
      stroke: "rgba(255,255,255,0.06)",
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

    // Gradient fill under curve
    const gradId = `curve-fill-${Math.random().toString(16).slice(2)}`;
    const grad = el("linearGradient", { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.appendChild(el("stop", { offset: "0%", "stop-color": "rgba(59,130,246,0.3)" }));
    grad.appendChild(el("stop", { offset: "100%", "stop-color": "rgba(59,130,246,0)" }));
    defs.appendChild(grad);

    // Fill area
    const lastPt = pts[pts.length - 1];
    const fillD = d + ` L ${xScale(lastPt.x)} ${height - pad.b} L ${xScale(pts[0].x)} ${height - pad.b} Z`;
    svg.appendChild(el("path", {
      d: fillD,
      fill: `url(#${gradId})`,
    }));

    // Glow line
    svg.appendChild(el("path", {
      d,
      fill: "none",
      stroke: "rgba(59,130,246,0.3)",
      "stroke-width": 6,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      filter: `url(#${glowId})`,
    }));

    // Main line
    svg.appendChild(el("path", {
      d,
      fill: "none",
      stroke: "#3b82f6",
      "stroke-width": 2.5,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }));

    // End dot
    const last = pts[pts.length - 1];
    const lx = xScale(last.x);
    const ly = yScale(last.y);
    svg.appendChild(el("circle", {
      cx: lx,
      cy: ly,
      r: 5,
      fill: "#3b82f6",
      stroke: "#0a0a0f",
      "stroke-width": 2,
    }));

    // Label at end
    const lastLabel = el("text", {
      x: lx - 10,
      y: ly - 10,
      fill: "#fff",
      "font-size": 11,
      "font-weight": 600,
      "text-anchor": "end",
    });
    lastLabel.textContent = formatBytes(last.y);
    svg.appendChild(lastLabel);

    function shortDate(ts) {
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleDateString(undefined, { month: "short", year: "2-digit" });
    }

    const leftDate = el("text", {
      x: pad.l,
      y: height - 10,
      fill: "rgba(255,255,255,0.4)",
      "font-size": 11,
      "font-weight": 500,
    });
    leftDate.textContent = shortDate(xMin);
    svg.appendChild(leftDate);

    const rightDate = el("text", {
      x: width - pad.r,
      y: height - 10,
      fill: "rgba(255,255,255,0.4)",
      "font-size": 11,
      "font-weight": 500,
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
      .slice(0, 8);
    if (!items.length) return;

    // New viewBox is 400x350
    const width = 400;
    const height = 350;
    const cx = width / 2;
    const cy = height / 2;
    const radius = 110;

    const maxV = Math.max(1, ...items.map((s) => Number(s.value) || 0));

    const defs = ensureDefs(svg);
    const gradId = `radar-grad-${Math.random().toString(16).slice(2)}`;
    const grad = el("linearGradient", { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.appendChild(el("stop", { offset: "0%", "stop-color": "rgba(139,92,246,0.4)" }));
    grad.appendChild(el("stop", { offset: "100%", "stop-color": "rgba(139,92,246,0.05)" }));
    defs.appendChild(grad);

    // rings
    for (let r = 1; r <= 4; r++) {
      const rr = (radius * r) / 4;
      svg.appendChild(el("circle", {
        cx,
        cy,
        r: rr,
        fill: "none",
        stroke: "rgba(255,255,255,0.06)",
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

      const tx = cx + Math.cos(a) * (radius + 24);
      const ty = cy + Math.sin(a) * (radius + 24);
      const label = el("text", {
        x: tx,
        y: ty,
        fill: "rgba(255,255,255,0.5)",
        "font-size": 10,
        "font-weight": 600,
        "text-anchor": tx < cx - 8 ? "end" : tx > cx + 8 ? "start" : "middle",
        "dominant-baseline": "middle",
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
      stroke: "#8b5cf6",
      "stroke-width": 2,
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
        fill: "#8b5cf6",
        stroke: "#0a0a0f",
        "stroke-width": 2,
      }));
    }
  }

  window.Charts = {
    formatBytes,
    renderDonut,
    renderSkillsBars,
    renderLearningCurve,
    renderRadar,
  };
})();
