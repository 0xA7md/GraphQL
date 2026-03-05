(function () {
  if (!window.Auth.requireAuthOrRedirect()) return;

  const logoutButton = document.getElementById("logoutButton");
  const profileError = document.getElementById("profileError");

  const loginBadge = document.getElementById("loginBadge");
  const usernameValue = document.getElementById("usernameValue");
  const userAvatar = document.getElementById("userAvatar");

  const totalXpValue = document.getElementById("totalXpValue");
  const xpTxCountValue = document.getElementById("xpTxCountValue");
  const xpBarFill = document.getElementById("xpBarFill");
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
  const legendPassCount = document.getElementById("legendPassCount");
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
      map.set(key, (map.get(key) || 0) + 1);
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

    loginBadge.textContent = me.login ?? "User";
    if (usernameValue) usernameValue.textContent = me.login ?? "—";
    if (userAvatar && me.login) {
      userAvatar.textContent = me.login.charAt(0).toUpperCase();
    }

    // 2) Arguments query: XP transactions (where + order_by)
    const xpHistoryData = await window.GQL.graphqlRequest({
      query: window.QUERIES.xpHistory,
    });
    const xpTotalData = await window.GQL.graphqlRequest({
      query: window.QUERIES.xpTotal,
    });

    const tx = xpHistoryData.transaction || [];
    const totalXp = Number(xpTotalData?.transaction_aggregate?.aggregate?.sum?.amount) || 0;
    
    // Format XP for display (just the number)
    const xpMB = (totalXp / 1000000).toFixed(3);
    totalXpValue.textContent = xpMB;
    
    // Animate XP bar (assume 2MB is "full" for visual purposes)
    if (xpBarFill) {
      const fill = Math.min(100, (totalXp / 2000000) * 100);
      setTimeout(() => { xpBarFill.style.width = `${fill}%`; }, 100);
    }
    
    // Keep this populated later from project counting (not tx length).
    xpTxCountValue.textContent = "0";
    curveTotal.textContent = `${window.Charts.formatBytes(totalXp)} total`;

    // 3) Pass/fail project stats
    let pass = 0;
    let fail = 0;
    let totalProjects = 0;
    try {
      const statsData = await window.GQL.graphqlRequest({
        query: window.QUERIES.projectStats,
      });
      totalProjects = Number(statsData?.total_projects?.aggregate?.count) || 0;
      pass = Number(statsData?.passed_projects?.aggregate?.count) || 0;
      fail = Number(statsData?.failed_projects?.aggregate?.count) || 0;

      totalProjects = Math.max(0, totalProjects);
      pass = Math.max(0, pass);
      fail = Math.max(0, fail);
    } catch (e) {
      console.warn("ProjectStats query failed (non-blocking):", e);
    }
    passCountValue.textContent = String(pass);
    failCountValue.textContent = String(fail);
    if (legendPassCount) legendPassCount.textContent = String(pass);
    if (passInline) passInline.textContent = String(pass);
    if (failInline) failInline.textContent = String(fail);
    projectsTotal.textContent = `${totalProjects} total`;
    xpTxCountValue.textContent = String(totalProjects);
    
    window.Charts.renderDonut(donutSvg, pass, fail, totalProjects);

    // 4) Audit ratio calculation
    let up = 0;
    let down = 0;
    try {
      const auditData = await window.GQL.graphqlRequest({
        query: window.QUERIES.audits,
      });
      const upRaw = Number(auditData?.Done?.aggregate?.sum?.amount) || 0;
      const downRaw = Number(auditData?.Receive?.aggregate?.sum?.amount) || 0;
      up = Math.abs(upRaw);
      down = Math.abs(downRaw);
      const ratio = down > 0 ? (up / down).toFixed(1) : up > 0 ? "∞" : "—";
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

    // 5) Skills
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

    skillsTotal.textContent = `${skills.length} total`;
    radarTotal.textContent = `${skills.length} skills`;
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
