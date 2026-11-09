const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);
const formatDate = value => value ? new Date(value).toLocaleString() : "—";
const formatCalories = value => `${Number(value || 0).toLocaleString()} kcal`;

export function initAdminPlans(root, request, setStatus) {
  let plans = [];
  let activePlanIndex = -1;
  let activeDayIndex = 0;
  let inspectTrigger = null;
  let searchQuery = "";
  let dietDistributionChart = null;
  let calorieRangeChart = null;
  root.innerHTML = `<section class="admin-plan-overview" id="admin-plan-overview"></section>
    <div class="admin-plan-table-slot" id="admin-plan-table-slot"></div>
    <dialog class="admin-plan-dialog" aria-labelledby="admin-plan-dialog-title">
      <article class="admin-plan-modal">
        <header class="admin-plan-modal-header">
          <div><span class="admin-eyebrow">WEEKLY MEAL PLAN</span><h2 id="admin-plan-dialog-title"></h2><p id="admin-plan-dialog-subtitle"></p></div>
          <button type="button" class="admin-plan-modal-close" data-close-plan aria-label="Close weekly plan">×</button>
        </header>
        <div class="admin-plan-day-tabs" role="tablist" aria-label="Meal plan days" id="admin-plan-day-tabs"></div>
        <section class="admin-plan-day-content" id="admin-plan-day-content" role="tabpanel" aria-live="polite"></section>
        <footer class="admin-plan-modal-footer"><button type="button" class="admin-button" data-close-plan>Close</button></footer>
      </article>
    </dialog>`;

  const overview = root.querySelector("#admin-plan-overview");
  const tableSlot = root.querySelector("#admin-plan-table-slot");
  const planDialog = root.querySelector(".admin-plan-dialog");
  const tabs = root.querySelector("#admin-plan-day-tabs");
  const dayContent = root.querySelector("#admin-plan-day-content");

  function filteredPlans() {
    const query = searchQuery.trim().toLocaleLowerCase();
    return plans
      .map((plan, index) => ({ plan, index }))
      .filter(({ plan }) => !query ||
        String(plan.userName ?? "").toLocaleLowerCase().includes(query) ||
        String(plan.userEmail ?? "").toLocaleLowerCase().includes(query));
  }

  function destroyAnalyticsCharts() {
    dietDistributionChart?.destroy();
    calorieRangeChart?.destroy();
    dietDistributionChart = null;
    calorieRangeChart = null;
  }

  function renderAnalyticsCharts(sourcePlans) {
    destroyAnalyticsCharts();
    const chartStatus = overview.querySelector("#admin-plan-chart-status");
    if (typeof window.Chart !== "function") {
      chartStatus.hidden = false;
      chartStatus.textContent = "Analytics charts could not be loaded. Check your network connection and refresh.";
      return;
    }
    chartStatus.hidden = true;
    const diets = { vegan: 0, "non-veg": 0, keto: 0 };
    const calorieRanges = [0, 0, 0];
    sourcePlans.forEach(plan => {
      const diet = String(plan.dietType || "").trim().toLocaleLowerCase().replace(/[_\s]+/g, "-");
      if (diet === "vegan") diets.vegan += 1;
      else if (["non-veg", "nonvegetarian", "non-vegetarian"].includes(diet)) diets["non-veg"] += 1;
      else if (["keto", "ketogenic"].includes(diet)) diets.keto += 1;

      const target = Number(plan.targetCalories);
      if (!Number.isFinite(target) || target <= 0) return;
      if (target < 1800) calorieRanges[0] += 1;
      else if (target < 2500) calorieRanges[1] += 1;
      else calorieRanges[2] += 1;
    });

    try {
      dietDistributionChart = new window.Chart(overview.querySelector("#dietDistributionChart"), {
        type: "doughnut",
        data: {
          labels: ["Vegan", "Non-Veg", "Keto"],
          datasets: [{
            data: [diets.vegan, diets["non-veg"], diets.keto],
            backgroundColor: ["#45a568", "#315641", "#9acb83"],
            borderColor: "#ffffff",
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom" } }
        }
      });
      calorieRangeChart = new window.Chart(overview.querySelector("#calorieRangeChart"), {
        type: "bar",
        data: {
          labels: ["<1800 kcal", "1800–2499 kcal", "2500+ kcal"],
          datasets: [{
            label: "Meal plans",
            data: calorieRanges,
            backgroundColor: ["#9acb83", "#45a568", "#315641"],
            borderRadius: 7,
            maxBarThickness: 62
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#edf2ed" } }
          },
          plugins: { legend: { display: false } }
        }
      });
    } catch (error) {
      console.error("Could not render meal plan analytics charts.", error);
      destroyAnalyticsCharts();
      chartStatus.hidden = false;
      chartStatus.textContent = "Analytics charts could not be rendered. Refresh the plan data to try again.";
    }
  }

  function renderPlanTable() {
    const query = searchQuery.trim().toLocaleLowerCase();
    const matchingPlans = filteredPlans();
    const tableRows = matchingPlans.map(({ plan, index }) => `<tr>
      <td><strong>${escapeHtml(plan.userName || "Unlinked user")}</strong><small>${escapeHtml(plan.userEmail || plan.userId || "Legacy plan")}</small></td>
      <td>${escapeHtml(Number(plan.targetCalories || 0).toLocaleString())} kcal</td>
      <td>${escapeHtml(plan.dietType || "Flexible")}</td>
      <td>${escapeHtml(formatDate(plan.createdAt))}</td>
      <td><button type="button" class="admin-button admin-plan-inspect" data-inspect-plan="${index}">Inspect ${plan.plan?.days?.length || 0} days</button></td>
    </tr>`).join("");
    tableSlot.innerHTML = `<div class="admin-table-wrap admin-table-scroll-container"><table class="admin-table"><thead><tr><th>User</th><th>Daily target</th><th>Diet</th><th>Created</th><th>Weekly plan</th></tr></thead>
      <tbody>${tableRows || `<tr><td colspan="5" class="admin-empty">${query ? "No meal plans match your search." : "No generated plans yet."}</td></tr>`}</tbody></table></div>`;
    renderAnalyticsCharts(matchingPlans.map(({ plan }) => plan));
    return matchingPlans.length;
  }

  function renderSelectedDay() {
    const plan = plans[activePlanIndex];
    if (!plan) return;
    const days = plan.plan?.days || [];
    const day = days[activeDayIndex];
    [...tabs.children].forEach((tab, index) => {
      const selected = index === activeDayIndex;
      tab.classList.toggle("is-selected", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    dayContent.setAttribute("aria-labelledby", `admin-plan-day-tab-${activeDayIndex}`);
    if (!day) {
      dayContent.innerHTML = `<p class="admin-empty">Plan details are unavailable.</p>`;
      return;
    }
    const meals = Array.isArray(day.meals) ? day.meals : [];
    dayContent.innerHTML = `<header class="admin-plan-day-heading">
        <div><span>DAY ${escapeHtml(day.day || activeDayIndex + 1)}</span><h3>${meals.length} planned meal${meals.length === 1 ? "" : "s"}</h3></div>
        <strong>${formatCalories(meals.reduce((sum, meal) => sum + Number(meal.calories || 0), 0))}</strong>
      </header>
      <div class="admin-plan-meal-cards">${meals.length ? meals.map(meal => `<article class="admin-plan-meal-card">
        <div class="admin-plan-meal-card-top"><span class="admin-plan-meal-type">${escapeHtml(meal.mealType || "Meal")}</span><span class="admin-plan-meal-calories">${formatCalories(meal.calories)}</span></div>
        <h4>${escapeHtml(meal.title || "Planned meal")}</h4>
        ${meal.dietType ? `<span class="admin-plan-meal-diet">${escapeHtml(meal.dietType)}</span>` : ""}
      </article>`).join("") : `<p class="admin-empty">No meals are listed for this day.</p>`}</div>`;
  }

  function openPlan(index, trigger) {
    const plan = plans[index];
    if (!plan) return;
    inspectTrigger = trigger;
    activePlanIndex = index;
    activeDayIndex = 0;
    const days = plan.plan?.days || [];
    root.querySelector("#admin-plan-dialog-title").textContent = plan.userName || "Weekly meal plan";
    root.querySelector("#admin-plan-dialog-subtitle").textContent =
      `${plan.userEmail || plan.userId || "Unlinked user"} · ${Number(plan.targetCalories || 0).toLocaleString()} kcal daily target`;
    tabs.innerHTML = Array.from({ length: 7 }, (_, index) => {
      const day = days[index];
      const dayNumber = day?.day || index + 1;
      return `<button type="button" class="admin-plan-day-tab${index === 0 ? " is-selected" : ""}" role="tab" id="admin-plan-day-tab-${index}" aria-controls="admin-plan-day-content" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}" data-plan-day="${index}">
        <span>Day ${dayNumber}</span><small>${day ? `${(day.meals || []).length} meals` : "No data"}</small>
      </button>`;
    }).join("");
    planDialog.showModal();
    renderSelectedDay();
    planDialog.querySelector(".admin-plan-day-tab")?.focus();
  }

  function closePlanDialog() {
    if (planDialog.open) planDialog.close();
  }

  planDialog.addEventListener("click", event => {
    if (event.target === planDialog || event.target.closest("[data-close-plan]")) {
      closePlanDialog();
    }
  });
  planDialog.addEventListener("close", () => inspectTrigger?.focus());
  tabs.addEventListener("click", event => {
    const tab = event.target.closest("[data-plan-day]");
    if (!tab) return;
    activeDayIndex = Number(tab.dataset.planDay);
    renderSelectedDay();
  });
  tabs.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const current = Number(event.target.closest("[data-plan-day]")?.dataset.planDay || 0);
    activeDayIndex = event.key === "Home" ? 0 : event.key === "End" ? 6
      : (current + (event.key === "ArrowRight" ? 1 : 6)) % 7;
    renderSelectedDay();
    tabs.children[activeDayIndex]?.focus();
  });

  async function load() {
    setStatus("Loading generated plans…");
    try {
      const result = await request("/plans");
      if (!Array.isArray(result)) throw new Error("The admin service returned an invalid plan list.");
      plans = result;
      destroyAnalyticsCharts();
      const average = plans.length
        ? Math.round(plans.reduce((sum, plan) => sum + Number(plan.targetCalories || 0), 0) / plans.length)
        : 0;
      overview.innerHTML = `<div class="admin-stats">
        <article class="admin-card admin-stat"><span>Generated plans</span><strong>${plans.length.toLocaleString()}</strong></article>
        <article class="admin-card admin-stat"><span>Average daily target</span><strong>${average.toLocaleString()} kcal</strong></article>
        <article class="admin-card admin-stat"><span>Plans with linked users</span><strong>${plans.filter(plan => plan.userId).length.toLocaleString()}</strong></article>
      </div>
      <section class="admin-plan-chart-grid" aria-label="Meal plan analytics">
        <article class="admin-card admin-plan-chart-card">
          <h2>Diet distribution</h2>
          <div class="admin-plan-chart-canvas"><canvas id="dietDistributionChart" role="img" aria-label="Doughnut chart showing Vegan, Non-Veg, and Keto meal plan counts"></canvas></div>
        </article>
        <article class="admin-card admin-plan-chart-card">
          <h2>Daily calorie targets</h2>
          <div class="admin-plan-chart-canvas"><canvas id="calorieRangeChart" role="img" aria-label="Bar chart showing meal plan counts by daily calorie target range"></canvas></div>
        </article>
      </section>
      <p class="admin-plan-chart-status" id="admin-plan-chart-status" role="status" hidden></p>
      <div class="admin-toolbar admin-plans-toolbar">
        <p>Inspect calorie targets, dietary preferences, and each week’s generated meals.</p>
        <label class="admin-user-search admin-plans-search">
          <span class="visually-hidden">Search meal plans by user name or email</span>
          <input id="admin-plan-search" type="search" placeholder="Search by user name or email..." value="${escapeHtml(searchQuery)}" autocomplete="off">
        </label>
      </div>`;
      const filteredCount = renderPlanTable();
      setStatus(searchQuery.trim()
        ? `${filteredCount} of ${plans.length} meal plans match your search.`
        : `${plans.length} generated plan${plans.length === 1 ? "" : "s"}.`);
    } catch (error) {
      setStatus(error.message || "Could not load generated plans.", true);
    }
  }

  root.addEventListener("click", event => {
    const button = event.target.closest("[data-inspect-plan]");
    if (button) openPlan(Number(button.dataset.inspectPlan), button);
  });
  root.addEventListener("input", event => {
    if (event.target.id !== "admin-plan-search") return;
    searchQuery = event.target.value;
    const filteredCount = renderPlanTable();
    const query = searchQuery.trim();
    setStatus(query
      ? `${filteredCount} of ${plans.length} meal plans match your search.`
      : `${plans.length} generated plan${plans.length === 1 ? "" : "s"}.`);
  });
  return load;
}
