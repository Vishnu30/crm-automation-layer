// app.js — Crypto CRM Automation Layer (final, cleaned, with better scoring)

/* ------------------- Automation library ------------------- */
const AUTOMATIONS = [
  {
    id: "kyc_stuck_new_signup",
    title: "KYC stuck after signup",
    goal: "activate",
    goalLabel: "Activate new users",
    category: "onboarding",
    categoryLabel: "Onboarding & KYC",
    signalKey: "no_kyc_24h",
    signalLabel: "No KYC completed after 24 hours",
    segment: "New signup • low history",
    segmentKey: "new_signup",
    riskProfile: "standard",
    channels: ["Email","In-app","WhatsApp / SMS"],
    kpis: ["KYC completion rate","Time to first deposit","KYC funnel drop-off"],
    steps: [
      { name: "Welcome + KYC value email", channel: "Email", wait: "T+0h", trigger: "Signup", contentTheme: "Trust, regulation, 2-minute KYC", notes: "Explain why KYC is required and how fast it is." },
      { name: "In-app KYC progress banner", channel: "In-app", wait: "T+6h", trigger: "No KYC started", contentTheme: "Progress bar + single CTA", notes: "Show 0/3 steps completed with persistent CTA." },
      { name: "WhatsApp / SMS reminder", channel: "WhatsApp / SMS", wait: "T+24h", trigger: "No KYC completion", contentTheme: "Short reminder + link", notes: "Use deep link to KYC screen; localized language." },
      { name: "Priority support CTA", channel: "Email", wait: "T+36h", trigger: "KYC started but abandoned", contentTheme: "Help available", notes: "Invite user to chat with support if stuck." }
    ],
    tags: ["KYC","Onboarding","Compliance"],
    platformMapping: { events: ["user_signed_up","kyc_started","kyc_completed"], primaryKey: "user_id" }
  },
  {
    id: "deposit_no_trade",
    title: "Deposit made but no trade",
    goal: "activate",
    goalLabel: "Activate first trade",
    category: "trading",
    categoryLabel: "Trading behaviour",
    signalKey: "deposit_no_trade_24h",
    signalLabel: "Deposit done, no trade in 24 hours",
    segment: "New or casual traders",
    segmentKey: "funded_no_trade",
    riskProfile: "standard",
    channels: ["Email","Push","In-app"],
    kpis: ["First trade conversion","Average time to first trade"],
    steps: [
      { name: "Educational first trade email", channel: "Email", wait: "T+0h (after deposit)", trigger: "Deposit received", contentTheme: "How to place first trade", notes: "Include GIF or video, simple buy/sell example." },
      { name: "In-app checklist", channel: "In-app", wait: "T+4h", trigger: "No order placed", contentTheme: "3-step checklist", notes: "Show progress: 1) KYC, 2) Deposit, 3) Trade." },
      { name: "Push: 0% fee on first trade", channel: "Push", wait: "T+24h", trigger: "No trade placed", contentTheme: "Limited-time offer", notes: "Personalize by asset they browsed (BTC/ETH etc.)." },
      { name: "Follow-up tips email", channel: "Email", wait: "T+48h", trigger: "Still no trade", contentTheme: "Low-risk ways to start", notes: "Explain market vs limit orders, small ticket trades." }
    ],
    tags: ["Activation","Education","Offer"],
    platformMapping: { events: ["deposit_success","order_placed"], primaryKey: "user_id" }
  },
  {
    id: "upi_failed_twice",
    title: "UPI payment failed twice",
    goal: "unblock_payments",
    goalLabel: "Unblock deposit frictions",
    category: "payments",
    categoryLabel: "Payments & funding",
    signalKey: "upi_failed_2x",
    signalLabel: "Two failed UPI attempts in 30 minutes",
    segment: "High intent funders",
    segmentKey: "funding_intent",
    riskProfile: "standard",
    channels: ["In-app","SMS","Email"],
    kpis: ["Deposit success rate","Drop-off after payment failure"],
    steps: [
      { name: "Inline error + alternative rails", channel: "In-app", wait: "Immediate", trigger: "UPI failure", contentTheme: "Retry with UPI/Netbanking/IMPS", notes: "Show 2–3 backup methods with success rates." },
      { name: "SMS with deep link", channel: "SMS", wait: "T+5m", trigger: "No successful retry", contentTheme: "Quick retry link", notes: "Keep under 140 chars; localized." },
      { name: "Payment support email", channel: "Email", wait: "T+1h", trigger: "Still no success", contentTheme: "Troubleshooting + FAQs", notes: "Ask for screenshot only for high value attempts." }
    ],
    tags: ["Payments","UPI","Support"],
    platformMapping: { events: ["upi_fail","deposit_success"], primaryKey: "user_id" }
  },
  {
    id: "market_dip_education",
    title: "Market dip — education & risk management",
    goal: "protect_and_educate",
    goalLabel: "Protect users & educate during volatility",
    category: "market",
    categoryLabel: "Market movements",
    signalKey: "btc_down_5",
    signalLabel: "BTC or top asset down 5%+ in 24h",
    segment: "Retail holders of affected asset",
    segmentKey: "holders",
    riskProfile: "conservative",
    channels: ["Email","Push","In-app"],
    kpis: ["Panic sell reduction","Support tickets during volatility"],
    steps: [
      { name: "Education email: volatility 101", channel: "Email", wait: "Trigger-time", trigger: "Market dip event", contentTheme: "Long-term thinking & risk controls", notes: "Include risk disclaimers & position sizing advice." },
      { name: "In-app banner: risk tools", channel: "In-app", wait: "T+2h", trigger: "User opens app after dip", contentTheme: "Stop-loss & alerts", notes: "Promote risk tooling instead of speculative content." },
      { name: "Push: check your risk settings", channel: "Push", wait: "T+6h", trigger: "User has open positions", contentTheme: "Review your positions", notes: "No price prediction; only nudges to review." }
    ],
    tags: ["Risk","Education","Market dip"],
    platformMapping: { events: ["market_dip","app_open","position_opened"], primaryKey: "user_id" }
  },
  {
    id: "dormant_high_value",
    title: "Dormant high-value traders",
    goal: "winback",
    goalLabel: "Win back high-value users",
    category: "engagement",
    categoryLabel: "Engagement & dormancy",
    signalKey: "no_trade_14d_hv",
    signalLabel: "No trades in 14 days, historically high volume",
    segment: "High-value traders (top 10% volume)",
    segmentKey: "high_value",
    riskProfile: "aggressive",
    channels: ["Email","Push","Account manager"],
    kpis: ["Reactivation rate","Recovered volume"],
    steps: [
      { name: "Personal performance recap email", channel: "Email", wait: "T+0d", trigger: "Dormancy hit 14d", contentTheme: "Their stats vs market", notes: "Show their historic PnL and volume, responsibly." },
      { name: "Priority reactivation offer", channel: "Email", wait: "T+2d", trigger: "No response", contentTheme: "Fee discounts / maker rebates", notes: "Cap promo budget; strict eligibility." },
      { name: "High-touch account outreach", channel: "Account manager", wait: "T+5d", trigger: "Still inactive", contentTheme: "Check-in & feedback", notes: "CS or sales rep reaches out 1:1 where applicable." }
    ],
    tags: ["Winback","VIP","Revenue"],
    platformMapping: { events: ["trade_placed","last_active"], primaryKey: "user_id" }
  },
  {
    id: "referral_non_activated",
    title: "Referral joined but not activated",
    goal: "activate",
    goalLabel: "Activate referred users",
    category: "referral",
    categoryLabel: "Referrals & growth",
    signalKey: "referral_no_kyc_deposit",
    signalLabel: "Referral signed up but no KYC and no deposit",
    segment: "Referred leads",
    segmentKey: "referred",
    riskProfile: "standard",
    channels: ["Email","Push","In-app"],
    kpis: ["Referral activation rate","KYC rate for referred"],
    steps: [
      { name: "Social proof email", channel: "Email", wait: "T+0d", trigger: "Referral signup", contentTheme: "What their friend is using", notes: "Explain benefits using referrer's activity (with consent)." },
      { name: "Referral progress widget", channel: "In-app", wait: "T+1d", trigger: "No KYC", contentTheme: "You + friend rewards", notes: "Show both sides' reward status to motivate completion." },
      { name: "Push: complete steps to unlock reward", channel: "Push", wait: "T+2d", trigger: "No deposit", contentTheme: "Simple checklist", notes: "List 3 steps: KYC, deposit, first trade." }
    ],
    tags: ["Referrals","Activation"],
    platformMapping: { events: ["referral_signup","kyc_completed","deposit_success"], primaryKey: "user_id" }
  },
  {
    id: "risk_flag_large_withdrawal",
    title: "Risk flag — large withdrawal",
    goal: "protect_and_educate",
    goalLabel: "Risk & compliance",
    category: "risk",
    categoryLabel: "Risk & compliance",
    signalKey: "large_withdrawal_flag",
    signalLabel: "Withdrawal above risk threshold or unusual pattern",
    segment: "Flagged accounts",
    segmentKey: "risk_flag",
    riskProfile: "conservative",
    channels: ["Email","In-app","Support"],
    kpis: ["Fraud detection rate","False positive rate","Investigation SLA"],
    steps: [
      { name: "Security verification email", channel: "Email", wait: "Immediate", trigger: "Flagged withdrawal requested", contentTheme: "Verification required", notes: "No scare tactics; clear steps to verify identity." },
      { name: "In-app status banner", channel: "In-app", wait: "Immediate", trigger: "User opens app", contentTheme: "Withdrawal under review", notes: "Set expectations on review timelines." },
      { name: "CS ticket auto-creation", channel: "Support system", wait: "Immediate", trigger: "Flagged event", contentTheme: "Internal workflow", notes: "Route to risk/compliance queue with context." }
    ],
    tags: ["Risk","Compliance","Security"],
    platformMapping: { events: ["withdrawal_requested","withdrawal_approved","withdrawal_rejected"], primaryKey: "user_id" }
  },
  {
    id: "education_series_new_trader",
    title: "Education series for brand new traders",
    goal: "educate",
    goalLabel: "Educate & build confidence",
    category: "education",
    categoryLabel: "Education & content",
    signalKey: "new_trader_flag",
    signalLabel: "New user with first small deposit",
    segment: "First-time investors",
    segmentKey: "first_time",
    riskProfile: "conservative",
    channels: ["Email","In-app"],
    kpis: ["Content engagement","First trade success","Repeat usage"],
    steps: [
      { name: "Day 0: Welcome to crypto", channel: "Email", wait: "T+0d", trigger: "First deposit under small threshold", contentTheme: "Basics of crypto, security", notes: "Non-promotional, safety-first." },
      { name: "Day 1: How to read the app", channel: "Email", wait: "T+1d", trigger: "No trade yet", contentTheme: "App tour, watchlists, alerts", notes: "Simple UI guide with screenshots." },
      { name: "Day 3: Understanding risk", channel: "Email", wait: "T+3d", trigger: "Has not churned", contentTheme: "Volatility, diversification, position size", notes: "Clear disclaimers; no tips or predictions." }
    ],
    tags: ["Education","New user","Trust"],
    platformMapping: { events: ["deposit_success","email_open"], primaryKey: "user_id" }
  }
];

/* ------------------- Intelligence helpers ------------------- */

function computeGlobalStats(){
  const total = AUTOMATIONS.length;
  const signals = new Set(AUTOMATIONS.map(a => a.signalKey));
  const avgSteps = AUTOMATIONS.reduce((acc,a)=> acc + (a.steps ? a.steps.length : 0),0) / (total || 1);
  return { totalAutomations: total, uniqueSignals: signals.size, avgSteps: Math.round(avgSteps * 10) / 10 };
}

function computeIntensity(automation){
  const steps = (automation.steps || []).length;
  if(steps <= 3) return {level:"Low", score:1, hint:"Light touch — safe for most users."};
  if(steps <= 5) return {level:"Medium", score:2, hint:"Balanced comms. Monitor frequency caps."};
  return {level:"High", score:3, hint:"High touch — ensure global frequency caps and prioritisation."};
}

function findOverlaps(automation){
  return AUTOMATIONS.filter(a =>
    a.id !== automation.id &&
    a.segmentKey === automation.segmentKey &&
    (a.goal === automation.goal || a.category === automation.category)
  );
}

/* ------------------- General helpers ------------------- */

function byGoalLabel(goalKey){
  const mapping = {
    activate: "Activate users",
    winback: "Win back users",
    unblock_payments: "Unblock payments",
    protect_and_educate: "Protect & educate",
    educate: "Educate"
  };
  return mapping[goalKey] || goalKey;
}

function setText(id,value){
  const el = document.getElementById(id);
  if(el) el.textContent = value;
}

/* ------------------- Quick list rendering ------------------- */

let currentAutomation = null;

function renderGoalFilter(){
  const select = document.getElementById("goalFilter");
  if(!select) return;
  select.innerHTML = '<option value="all">All goals</option>';
  const goals = Array.from(new Set(AUTOMATIONS.map(a => a.goal)));
  goals.forEach(g => {
    const opt = document.createElement("option");
    opt.value = g;
    opt.textContent = byGoalLabel(g);
    select.appendChild(opt);
  });
  const stats = computeGlobalStats();
  setText("kpiRecipes", stats.totalAutomations);
  setText("kpiSignals", stats.uniqueSignals);
  setText("kpiAvgSteps", stats.avgSteps);
}

function renderRecipeList(){
  const listEl = document.getElementById("recipeList");
  if(!listEl) return;
  listEl.innerHTML = "";
  const goalFilter = document.getElementById("goalFilter").value;
  const filtered = AUTOMATIONS.filter(a => goalFilter === "all" || a.goal === goalFilter);
  filtered.forEach(a => {
    const card = document.createElement("div");
    card.className = "recipe-card";
    card.dataset.id = a.id;
    card.innerHTML = `
      <div class="recipe-title">${a.title}</div>
      <div class="recipe-meta">
        <span class="badge goal">${a.goalLabel}</span>
        <span class="badge cat">${a.categoryLabel}</span>
      </div>
      <div class="recipe-meta">
        <span class="badge seg">${a.segment}</span>
      </div>
    `;
    card.addEventListener("click", () => selectAutomation(a.id));
    listEl.appendChild(card);
  });
}

function selectAutomation(id){
  const automation = AUTOMATIONS.find(a => a.id === id);
  if(!automation) return;
  currentAutomation = automation;

  document.querySelectorAll(".recipe-card").forEach(card => {
    card.classList.toggle("active", card.dataset.id === id);
  });

  const intensity = computeIntensity(automation);
  const overlaps = findOverlaps(automation);

  const detail = document.getElementById("recipeDetail");
  if(!detail) return;
  detail.innerHTML = `
    <h3>${automation.title}</h3>
    <p class="muted small">${automation.signalLabel}</p>
    <div class="flow-tags">
      <span class="tag">Goal: ${automation.goalLabel}</span>
      <span class="tag">Category: ${automation.categoryLabel}</span>
      <span class="tag">Segment: ${automation.segment}</span>
      <span class="tag">Risk: ${automation.riskProfile}</span>
      <span class="tag">Intensity: ${intensity.level}</span>
    </div>
    <div class="flow-steps">
      ${automation.steps.map((s, idx) => `
        <div class="flow-step">
          <div class="flow-step-title">${idx + 1}. ${s.name}</div>
          <div class="flow-step-meta">
            <span>${s.channel}</span> • 
            <span>${s.wait}</span> • 
            <span>Trigger: ${s.trigger}</span>
          </div>
          <div class="flow-step-meta">Theme: ${s.contentTheme}</div>
          <div class="flow-step-meta">Notes: ${s.notes}</div>
        </div>
      `).join("")}
    </div>
    <div style="margin-top:10px;">
      <strong>KPIs:</strong>
      <span class="muted small">${automation.kpis.join(" · ")}</span>
    </div>
    <div style="margin-top:10px;">
      <strong>Layer intelligence:</strong>
      <div class="muted small">Channel intensity: <b>${intensity.level}</b> — ${intensity.hint}</div>
      ${
        overlaps.length
          ? `<div class="muted small" style="margin-top:6px;">Potential overlaps on <b>${automation.segment}</b> with:<ul>` +
            overlaps.map(o => `<li>${o.title} (${o.goalLabel})</li>`).join("") +
            `</ul><span class="muted small">Use this insight to set campaign priority / global frequency caps.</span></div>`
          : `<div class="muted small" style="margin-top:6px;">No overlapping flows detected for this segment in the current library.</div>`
      }
    </div>
  `;
  updateExportJson();
}

/* ------------------- Configurator ------------------- */

function initConfigurator(){
  const goalSelect = document.getElementById("cfgGoal");
  const catSelect = document.getElementById("cfgCategory");
  if(!goalSelect || !catSelect) return;

  const goals = Array.from(new Set(AUTOMATIONS.map(a => a.goal)));
  goals.forEach(g => {
    const opt = document.createElement("option");
    opt.value = g;
    opt.textContent = byGoalLabel(g);
    goalSelect.appendChild(opt);
  });

  const cats = Array.from(new Set(AUTOMATIONS.map(a => a.category)));
  cats.forEach(c => {
    const a = AUTOMATIONS.find(x => x.category === c);
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = a ? a.categoryLabel : c;
    catSelect.appendChild(opt);
  });

  const btn = document.getElementById("btnSuggest");
  if(!btn) return;

  btn.addEventListener("click", () => {
    const g = goalSelect.value;
    const c = catSelect.value;
    const risk = document.getElementById("cfgRisk").value;
    const suggestion = suggestAutomation(g, c, risk);
    const box = document.getElementById("cfgSuggestion");
    if(!suggestion){
      box.innerHTML = "<p class='muted'>No matching automation found. Try a different combination.</p>";
      return;
    }
    box.innerHTML = `
      <div class="flow-tags" style="margin-bottom:8px;">
        <span class="tag">Suggested: ${suggestion.title}</span>
        <span class="tag">Risk: ${suggestion.riskProfile}</span>
      </div>
      <p class="muted small">${suggestion.signalLabel}</p>
      <div class="flow-steps">
        ${suggestion.steps.slice(0,3).map((s, idx) => `
          <div class="flow-step">
            <div class="flow-step-title">${idx + 1}. ${s.name}</div>
            <div class="flow-step-meta">${s.channel} • ${s.wait}</div>
          </div>
        `).join("")}
      </div>
      <button class="btn primary" id="cfgApply">Load this automation in main view</button>
    `;
    const applyBtn = document.getElementById("cfgApply");
    if(applyBtn){
      applyBtn.addEventListener("click", () => {
        switchSection("quick");
        const goalFilter = document.getElementById("goalFilter");
        if (goalFilter) goalFilter.value = "all";
        renderRecipeList();
        // ensure cards are rendered before selecting
        setTimeout(() => { selectAutomation(suggestion.id); }, 0);
      });
    }
  });
}

function suggestAutomation(goal, category, risk){
  let best = null;
  let bestScore = -Infinity;

  AUTOMATIONS.forEach(a => {
    let score = 0;
    if (a.goal === goal) score += 5;
    if (a.category === category) score += 3;
    if (a.riskProfile === risk) score += 2;

    const intensity = computeIntensity(a);
    if (risk === "conservative" && intensity.level === "Low") score += 2;
    if (risk === "aggressive" && intensity.level === "High") score += 2;
    if (risk === "standard" && intensity.level === "Medium") score += 1;

    if (score > bestScore) {
      bestScore = score;
      best = a;
    }
  });

  return best;
}

/* ------------------- Export ------------------- */

function buildExportObject(){
  if(!currentAutomation) return {};
  const intensity = computeIntensity(currentAutomation);
  const overlaps = findOverlaps(currentAutomation).map(o => ({
    id: o.id,
    title: o.title,
    goal: o.goal,
    category: o.category
  }));
  return {
    id: currentAutomation.id,
    goal: currentAutomation.goal,
    goalLabel: currentAutomation.goalLabel,
    category: currentAutomation.category,
    categoryLabel: currentAutomation.categoryLabel,
    signalKey: currentAutomation.signalKey,
    signalLabel: currentAutomation.signalLabel,
    segmentKey: currentAutomation.segmentKey,
    segmentLabel: currentAutomation.segment,
    riskProfile: currentAutomation.riskProfile,
    kpis: currentAutomation.kpis,
    channels: currentAutomation.channels,
    steps: currentAutomation.steps,
    platformMapping: currentAutomation.platformMapping,
    intelligence: {
      intensityLevel: intensity.level,
      intensityScore: intensity.score,
      overlaps
    },
    metadata: {
      generatedBy: "Crypto CRM Automation Layer (static prototype)",
      version: "1.2.0"
    }
  };
}

function updateExportJson(){
  const pre = document.getElementById("exportJson");
  if(!pre) return;
  pre.textContent = JSON.stringify(buildExportObject(), null, 2);
}

function setupDownload(){
  const btn = document.getElementById("btnDownloadJson");
  if(!btn) return;
  btn.addEventListener("click", () => {
    const obj = buildExportObject();
    const json = JSON.stringify(obj, null, 2);
    const blob = new Blob([json], {type: "application/json"});
    const goal = (obj.goal || "goal").replace(/[^a-z0-9]+/gi,"_").toLowerCase();
    const signal = (obj.signalKey || "signal").replace(/[^a-z0-9]+/gi,"_").toLowerCase();
    const filename = `crm_automation_${goal}_${signal}.json`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
}

/* ------------------- Navigation ------------------- */

function switchSection(name){
  document.querySelectorAll(".section").forEach(s => {
    s.classList.toggle("visible", s.id === `section-${name}`);
  });
  document.querySelectorAll(".nav-link").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.section === name);
  });
}

/* ------------------- Init ------------------- */

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".nav-link").forEach(btn => {
    btn.addEventListener("click", () => switchSection(btn.dataset.section));
  });

  renderGoalFilter();
  renderRecipeList();
  initConfigurator();
  setupDownload();

  if(AUTOMATIONS.length > 0){
    selectAutomation(AUTOMATIONS[0].id);
  }
});
