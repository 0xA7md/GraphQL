(function () {
  if (!window.Auth.requireAuthOrRedirect()) return;

  const logoutButton = document.getElementById("logoutButton");
  const profileError = document.getElementById("profileError");

  const loginBadge = document.getElementById("loginBadge");
  const userIdValue = document.getElementById("userIdValue");

  const totalXpValue = document.getElementById("totalXpValue");
  const xpTxCountValue = document.getElementById("xpTxCountValue");
  const passCountValue = document.getElementById("passCountValue");
  const failCountValue = document.getElementById("failCountValue");
  const passInline = document.getElementById("passInline");
  const failInline = document.getElementById("failInline");

  const auditRatioValue = document.getElementById("auditRatioValue");
  const auditRatioTop = document.getElementById("auditRatioTop");
  const auditDoneValue = document.getElementById("auditDoneValue");
  const auditReceivedValue = document.getElementById("auditReceivedValue");
  const auditProgress = document.getElementById("auditProgress");

  const skillsList = document.getElementById("skillsList");
  const skillsTotal = document.getElementById("skillsTotal");
  const skill1Label = document.getElementById("skill1Label");
  const skill2Label = document.getElementById("skill2Label");
  const skill3Label = document.getElementById("skill3Label");
  const skill1Value = document.getElementById("skill1Value");
  const skill2Value = document.getElementById("skill2Value");
  const skill3Value = document.getElementById("skill3Value");

  const projectsTotal = document.getElementById("projectsTotal");
  const donutSvg = document.getElementById("donutSvg");
  const flowRatio = document.getElementById("flowRatio");
  const flowDoneBar = document.getElementById("flowDoneBar");
  const flowReceivedBar = document.getElementById("flowReceivedBar");
  const flowDoneText = document.getElementById("flowDoneText");
  const flowReceivedText = document.getElementById("flowReceivedText");

  const curveTotal = document.getElementById("curveTotal");
  const radarTotal = document.getElementById("radarTotal");
  const xpOverTimeSvg = document.getElementById("xpOverTimeSvg");
  const radarSvg = document.getElementById("radarSvg");

  function setError(message) {
    profileError.textContent = message || "";
  }

  logoutButton.addEventListener("click", () => {
    window.Auth.signout();
    window.location.replace("./index.html");
  });

  function formatDateBucket(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "Invalid";
    // YYYY-MM-DD
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function computeXpSeries(transactions) {
    // Bucket by day and compute cumulative XP
    const byDay = new Map();
    for (const t of transactions) {
      const key = formatDateBucket(t.createdAt);
      const prev = byDay.get(key) || 0;
      byDay.set(key, prev + (t.amount || 0));
    }

    const days = Array.from(byDay.keys()).sort();
    let cumulative = 0;
    const points = [];

    for (const day of days) {
      cumulative += byDay.get(day) || 0;
      const x = new Date(`${day}T00:00:00Z`).getTime();
      points.push({ x, y: cumulative });
    }

    return points;
  }

  function computePassFail(results) {
    // Convention from the spec examples: grade 0/1.
    // Treat >= 1 as PASS, otherwise FAIL.
    let pass = 0;
    let fail = 0;
    for (const r of results) {
      const g = Number(r.grade);
      if (Number.isFinite(g) && g >= 1) pass++;
      else fail++;
    }
    return { pass, fail };
  }

  function isLikelyProjectRow(row) {
    const type = String(row?.object?.type || "").toLowerCase();
    if (type) return type === "project";

    // Strict fallback: only count if path clearly sits under a projects segment.
    // Avoid broad heuristics (like "project" substring) because it can match questions.
    const path = String(row?.path || "").toLowerCase();
    return path.includes("/projects/");
  }

  function uniqueProjectsFromProgress(rows) {
    const byKey = new Map();

    for (const r of rows || []) {
      if (!isLikelyProjectRow(r)) continue;

      const key = String(r.path || r.object?.name || r.id || "").trim();
      if (!key) continue;

      const grade = Number(r.grade);
      const ts = Date.parse(r.createdAt || "") || 0;
      const prev = byKey.get(key);
      if (!prev) {
        byKey.set(key, { bestGrade: Number.isFinite(grade) ? grade : -Infinity, latestTs: ts });
        continue;
      }
      if (Number.isFinite(grade)) prev.bestGrade = Math.max(prev.bestGrade, grade);
      prev.latestTs = Math.max(prev.latestTs, ts);
    }

    let pass = 0;
    // Important: On this platform, many non-project items (like questions)
    // show up with grade 0. We do NOT want to count those as "failed projects".
    // So: only count a project once it has a passing grade (>= 1).
    for (const v of byKey.values()) {
      if (Number.isFinite(v.bestGrade) && v.bestGrade >= 1) pass++;
    }

    return { pass, fail: 0, total: pass };
  }

  function normalizeSkill(type) {
    return String(type || "")
      .replace(/^skill_/, "")
      .replace(/_/g, "-")
      .trim();
  }

  function buildSkills(skillTransactions) {
    const map = new Map();
    for (const t of skillTransactions) {
      const key = normalizeSkill(t.type);
      if (!key) continue;
      const value = Number(t.amount) || 0;
      map.set(key, Math.max(map.get(key) || 0, value));
    }
    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }

  function setTopThree(skills) {
    const [a, b, c] = [skills[0], skills[1], skills[2]];
    skill1Label.textContent = (a?.label || "—").toUpperCase();
    skill2Label.textContent = (b?.label || "—").toUpperCase();
    skill3Label.textContent = (c?.label || "—").toUpperCase();
    skill1Value.textContent = String(a?.value ?? 0);
    skill2Value.textContent = String(b?.value ?? 0);
    skill3Value.textContent = String(c?.value ?? 0);
  }

  async function loadProfile() {
    setError("");

    // 1) Normal query: user
    const meData = await window.GQL.graphqlRequest({ query: window.QUERIES.me });
    const me = meData.user?.[0];

    if (!me) {
      throw new Error("Could not load user from GraphQL (user returned empty). ");
    }

    loginBadge.textContent = `● ${me.login ?? "user"}`;
    userIdValue.textContent = `ID ${me.id ?? 0}`;

    // 2) Arguments query: XP transactions (where + order_by)
    const xpData = await window.GQL.graphqlRequest({
      query: window.QUERIES.xpTransactions,
    });

    const tx = xpData.transaction || [];
    const totalXp = tx.reduce((sum, t) => sum + (t.amount || 0), 0);
    totalXpValue.textContent = window.Charts.formatBytes(totalXp);
    // Keep this populated later from project counting (not tx length).
    xpTxCountValue.textContent = "0";
    curveTotal.textContent = `${window.Charts.formatBytes(totalXp)} TOTAL`;

    // 3) Nested query: result + nested user
    let nestedResults = [];
    try {
      const nestedData = await window.GQL.graphqlRequest({
        query: window.QUERIES.nestedResults,
      });
      nestedResults = nestedData.result || [];
    } catch (e) {
      console.warn("Nested result query failed (non-blocking):", e);
    }

    // 4) Pass/fail projects ONLY (do not count questions)
    let pass = 0;
    let fail = 0;
    let totalProjects = 0;
    try {
      // Prefer server-side project filtering
      const projectProgressData = await window.GQL.graphqlRequest({
        query: window.QUERIES.projectsProgress,
      });
      ({ pass, fail, total: totalProjects } = uniqueProjectsFromProgress(projectProgressData.progress || []));
    } catch (e) {
      // Fallback to client-side filtering if relation filters aren't supported
      console.warn("ProjectsProgress query failed, falling back to progress filter:", e);
      try {
        const progressData = await window.GQL.graphqlRequest({
          query: window.QUERIES.progress,
        });
        ({ pass, fail, total: totalProjects } = uniqueProjectsFromProgress(progressData.progress || []));
      } catch (e2) {
        console.warn("Progress query failed (non-blocking):", e2);
        // No safe fallback here: counting from result can include questions.
        pass = 0;
        fail = 0;
        totalProjects = 0;
      }
    }
    passCountValue.textContent = String(pass);
    failCountValue.textContent = String(fail);
    passInline.textContent = String(pass);
    failInline.textContent = String(fail);
    projectsTotal.textContent = `${totalProjects} TOTAL`;
    xpTxCountValue.textContent = String(totalProjects);
    window.Charts.renderDonut(donutSvg, pass, fail, totalProjects);

    // 5) Audit ratio calculation
    let up = 0;
    let down = 0;
    try {
      const auditData = await window.GQL.graphqlRequest({
        query: window.QUERIES.audits,
      });
      const audits = auditData.transaction || [];
      up = audits.filter((a) => a.type === "up").reduce((sum, a) => sum + (a.amount || 0), 0);
      down = audits.filter((a) => a.type === "down").reduce((sum, a) => sum + (a.amount || 0), 0);
      const ratio = down > 0 ? (up / down).toFixed(2) : up > 0 ? "∞" : "—";
      auditRatioValue.textContent = ratio;
      auditRatioTop.textContent = `RATIO ${ratio}`;
      flowRatio.textContent = ratio;

      auditDoneValue.textContent = window.Charts.formatBytes(up);
      auditReceivedValue.textContent = window.Charts.formatBytes(down);
      flowDoneText.textContent = window.Charts.formatBytes(up);
      flowReceivedText.textContent = window.Charts.formatBytes(down);

      const maxFlow = Math.max(1, up, down);
      const donePercent = Math.round((up / maxFlow) * 100);
      const recvPercent = Math.round((down / maxFlow) * 100);
      flowDoneBar.style.width = `${donePercent}%`;
      flowReceivedBar.style.width = `${recvPercent}%`;
      auditProgress.style.width = `${Math.min(100, Math.round((up / Math.max(1, up + down)) * 100))}%`;
    } catch (e) {
      console.warn("Audit query failed (non-blocking):", e);
      auditRatioValue.textContent = "—";
      auditRatioTop.textContent = "RATIO —";
    }

    // 6) Skills
    let skills = [];
    try {
      const skillData = await window.GQL.graphqlRequest({
        query: window.QUERIES.skills,
      });
      const rawSkills = skillData.transaction || [];
      skills = buildSkills(rawSkills);
    } catch (e) {
      console.warn("Skills query failed (non-blocking):", e);
    }

    skillsTotal.textContent = `${skills.length} TOTAL`;
    radarTotal.textContent = `${skills.length} TOTAL`;
    window.Charts.renderSkillsBars(skillsList, skills);
    setTopThree(skills);
    window.Charts.renderRadar(radarSvg, skills.length ? skills : [
      { label: "js", value: 1 },
      { label: "go", value: 1 },
      { label: "prog", value: 1 },
      { label: "algo", value: 1 },
      { label: "docker", value: 1 },
      { label: "sql", value: 1 },
    ]);

    // 7) Arguments + variables query (object by id)
    const firstObjectId = tx.find((t) => Number.isFinite(t.objectId))?.objectId;
    const objectIdForDemo = Number.isFinite(firstObjectId) ? firstObjectId : 1;
    try {
      await window.GQL.graphqlRequest({
        query: window.QUERIES.objectById,
        variables: { id: objectIdForDemo },
      });
    } catch (e) {
      console.warn("ObjectById query failed (non-blocking):", e);
    }

    // Charts
    const series = computeXpSeries(tx);
    window.Charts.renderLearningCurve(xpOverTimeSvg, series);
  }

  (async () => {
    try {
      await loadProfile();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    }
  })();
})();
