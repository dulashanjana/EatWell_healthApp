const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);
const formatNumber = value => Math.round(Number(value || 0)).toLocaleString();
const visualPercentage = value => Math.max(0, Math.min(100, Number(value) || 0));
const adherenceLevel = value => value >= 75 ? "high" : value >= 40 ? "moderate" : "low";

export function initAdminTracking(root, request, setStatus) {
  root.innerHTML = `<section class="admin-adherence-section" aria-labelledby="admin-adherence-title">
      <header class="admin-adherence-header">
        <div><span class="admin-eyebrow">WEEKLY OVERVIEW</span><h2 id="admin-adherence-title">User adherence &amp; progress</h2><p id="admin-adherence-dates"></p></div>
        <div class="admin-adherence-actions">
          <label class="admin-adherence-search">
            <input type="search" id="admin-adherence-search" aria-label="Search by user name or email" placeholder="Search by user name or email..." autocomplete="off">
          </label>
          <button type="button" class="admin-button" id="admin-tracking-refresh">Refresh data</button>
        </div>
      </header>
      <div class="admin-table-wrap admin-adherence-table-wrap"><table class="admin-table admin-adherence-table">
        <thead><tr><th>User</th><th>Meal Plan Adherence</th><th>Today’s Calories</th><th>Details</th></tr></thead>
        <tbody id="admin-adherence-rows"></tbody>
      </table></div>
    </section>
    <section class="admin-tracking-feed-section" aria-labelledby="admin-tracking-feed-title">
      <header class="admin-tracking-feed-header">
        <div><h2 id="admin-tracking-feed-title">Logged meal activity <span class="admin-tracking-count" id="admin-tracking-count">0 items</span></h2><p>Review individual entries and remove invalid logs.</p></div>
        <label class="admin-tracking-filter">Filter by date<input class="admin-date-filter" id="admin-tracking-date" type="date"></label>
      </header>
      <div class="admin-tracking-feed-summary">
        <span id="admin-tracking-feed-summary">Activity details are collapsed.</span>
        <button type="button" class="admin-tracking-toggle" id="admin-tracking-toggle" aria-expanded="false" aria-controls="admin-tracking-collapse">
          <span id="admin-tracking-toggle-label">Show Logged Meals</span><span class="admin-tracking-toggle-icon" aria-hidden="true">▼</span>
        </button>
      </div>
      <div class="admin-tracking-collapse is-collapsed" id="admin-tracking-collapse" aria-hidden="true" inert>
        <div class="admin-tracking-collapse-inner">
          <div class="admin-table-wrap"><table class="admin-table">
            <thead><tr><th>Date</th><th>User</th><th>Meal</th><th>Calories</th><th>Macros (P / C / F)</th><th>Actions</th></tr></thead>
            <tbody id="admin-tracking-rows"></tbody>
          </table></div>
        </div>
      </div>
    </section>
    <dialog class="admin-adherence-dialog" aria-labelledby="admin-adherence-dialog-title">
      <article class="admin-adherence-modal">
        <header class="admin-adherence-modal-header">
          <div><span class="admin-eyebrow">SEVEN-DAY REPORT</span><h2 id="admin-adherence-dialog-title"></h2><p class="admin-adherence-dialog-subtitle"></p></div>
          <button type="button" class="admin-adherence-close" data-close-adherence aria-label="Close detailed log">×</button>
        </header>
        <div class="admin-adherence-days" id="admin-adherence-days"></div>
        <footer class="admin-adherence-modal-footer"><button type="button" class="admin-button" data-close-adherence>Close</button></footer>
      </article>
    </dialog>`;
  const dateInput = root.querySelector("#admin-tracking-date");
  const adherenceRows = root.querySelector("#admin-adherence-rows");
  const trackingRows = root.querySelector("#admin-tracking-rows");
  const adherenceDialog = root.querySelector(".admin-adherence-dialog");
  const detailsContainer = root.querySelector("#admin-adherence-days");
  const refreshButton = root.querySelector("#admin-tracking-refresh");
  const adherenceSearch = root.querySelector("#admin-adherence-search");
  const toggleButton = root.querySelector("#admin-tracking-toggle");
  const toggleLabel = root.querySelector("#admin-tracking-toggle-label");
  const toggleIcon = root.querySelector(".admin-tracking-toggle-icon");
  const collapsePanel = root.querySelector("#admin-tracking-collapse");
  const countLabel = root.querySelector("#admin-tracking-count");
  const summaryLabel = root.querySelector("#admin-tracking-feed-summary");
  let adherenceUsers = [];
  let detailTrigger = null;
  let feedExpanded = false;

  function filterAdherenceRows() {
    const query = adherenceSearch.value.trim().toLocaleLowerCase();
    const rows = [...adherenceRows.querySelectorAll("tr[data-user-search]")];
    let visibleRows = 0;
    rows.forEach(row => {
      const matches = row.dataset.userSearch.includes(query);
      row.hidden = !matches;
      if (matches) visibleRows += 1;
    });
    adherenceRows.querySelector(".admin-adherence-no-results")?.remove();
    if (rows.length && visibleRows === 0) {
      adherenceRows.insertAdjacentHTML("beforeend", '<tr class="admin-adherence-no-results"><td colspan="4" class="admin-empty">No users match your search.</td></tr>');
    }
  }

  function setFeedExpanded(expanded) {
    feedExpanded = expanded;
    collapsePanel.classList.toggle("is-collapsed", !expanded);
    collapsePanel.classList.toggle("is-expanded", expanded);
    collapsePanel.setAttribute("aria-hidden", String(!expanded));
    collapsePanel.inert = !expanded;
    toggleButton.setAttribute("aria-expanded", String(expanded));
    toggleLabel.textContent = expanded ? "Hide Logged Meals" : "Show Logged Meals";
    toggleIcon.textContent = expanded ? "▲" : "▼";
    summaryLabel.textContent = expanded ? "Showing logged activity details." : "Activity details are collapsed.";
  }

  function renderAdherence(data) {
    adherenceUsers = Array.isArray(data.users) ? data.users : [];
    const start = data.weekStart ? new Date(`${data.weekStart}T12:00:00`) : null;
    const end = data.weekEnd ? new Date(`${data.weekEnd}T12:00:00`) : null;
    root.querySelector("#admin-adherence-dates").textContent = start && end
      ? `${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${end.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`
      : "Current week";
    adherenceRows.innerHTML = adherenceUsers.length ? adherenceUsers.map(user => {
      const adherence = Number(user.adherencePercentage || 0);
      const caloriePercent = Number(user.calorieGoalPercentage || 0);
      const level = adherenceLevel(adherence);
      const hasPlan = Number(user.scheduledMeals || 0) > 0;
      const searchText = `${user.userName || ""} ${user.userEmail || user.userId || ""}`.toLocaleLowerCase();
      return `<tr data-user-search="${escapeHtml(searchText)}">
        <td><strong>${escapeHtml(user.userName || "Unnamed user")}</strong><small>${escapeHtml(user.userEmail || user.userId)}</small></td>
        <td><div class="admin-adherence-progress-wrap">
          <div class="admin-adherence-progress-label"><strong>${hasPlan ? `${adherence}%` : "No active plan"}</strong><span>${formatNumber(user.loggedMeals)} / ${formatNumber(user.scheduledMeals)} meals logged</span></div>
          <div class="admin-adherence-progress ${hasPlan ? `is-${level}` : "is-empty"}" role="progressbar" aria-label="Meal plan adherence" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${hasPlan ? visualPercentage(adherence) : 0}"><span style="width:${hasPlan ? visualPercentage(adherence) : 0}%"></span></div>
        </div></td>
        <td><strong>${formatNumber(user.caloriesConsumedToday)} / ${formatNumber(user.calorieTarget)} kcal</strong><small>Calorie goal: ${user.calorieTarget ? `${caloriePercent}%` : "No target"}${user.calorieTarget && caloriePercent >= 100 ? " · Achieved" : ""}</small></td>
        <td><button type="button" class="admin-button admin-adherence-detail-button" data-adherence-user="${escapeHtml(user.userId)}">View Detailed Log</button></td>
      </tr>`;
    }).join("") : `<tr><td colspan="4" class="admin-empty">No registered users to report.</td></tr>`;
    filterAdherenceRows();
  }

  function renderDay(day) {
    const dayName = String(day.dayName || "").toLocaleLowerCase();
    const formattedDate = day.date ? new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, {
      month: "short", day: "numeric"
    }) : "";
    const caloriesPercent = Number(day.calorieGoalPercentage || 0);
    const meals = Array.isArray(day.meals) ? day.meals : [];
    const mealList = meals.length ? meals.map(meal => {
      const status = meal.logged ? "logged" : meal.missed ? "missed" : "upcoming";
      const statusText = meal.logged ? "Logged" : meal.missed ? "Missed" : "Upcoming";
      return `<li class="admin-adherence-meal is-${status}">
        <span class="admin-adherence-meal-indicator" aria-hidden="true">${meal.logged ? "✓" : meal.missed ? "–" : "·"}</span>
        <span class="admin-adherence-meal-name"><strong>${escapeHtml(meal.title || "Planned meal")}</strong><small>${escapeHtml(meal.mealType || "Meal")}</small></span>
        <span class="admin-adherence-meal-status">${statusText}</span>
      </li>`;
    }).join("") : `<li class="admin-adherence-no-meals">No scheduled meals for this day.</li>`;
    return `<article class="admin-adherence-day">
      <header class="admin-adherence-day-header">
        <div><h3>${escapeHtml(dayName ? `${dayName[0].toLocaleUpperCase()}${dayName.slice(1)}` : "Day")} <span>${escapeHtml(formattedDate)}</span></h3>
          <p>${formatNumber(day.loggedMeals)} / ${formatNumber(day.scheduledMeals)} meals logged · ${formatNumber(day.missedMeals)} missed</p></div>
          <div class="admin-adherence-day-calories"><strong>${formatNumber(day.caloriesConsumed)} kcal</strong><small>Goal ${formatNumber(day.calorieTarget)} · ${day.calorieTarget ? `${caloriesPercent}%` : "No target"}</small></div>
        </header>
        <div class="admin-adherence-macros">
          ${[["Protein", day.proteinConsumed, day.proteinTarget, "protein"], ["Carbs", day.carbsConsumed, day.carbsTarget, "carbs"], ["Fat", day.fatConsumed, day.fatTarget, "fat"]].map(([label, consumed, target, key]) =>
            `<div class="admin-adherence-macro is-${key}"><span>${label}</span><strong>${formatNumber(consumed)}<small> / ${formatNumber(target)} g</small></strong></div>`).join("")}
        </div>
        <ul class="admin-adherence-meal-list">${mealList}</ul>
      </article>`;
  }

  function openDetailedLog(user, trigger) {
    detailTrigger = trigger;
    root.querySelector("#admin-adherence-dialog-title").textContent = user.userName || "User progress";
    const weekStart = user.days?.[0]?.date;
    const weekEnd = user.days?.[6]?.date;
    const dateRange = weekStart && weekEnd
      ? `${new Date(`${weekStart}T12:00:00`).toLocaleDateString()} – ${new Date(`${weekEnd}T12:00:00`).toLocaleDateString()}`
      : "Current active week";
    root.querySelector(".admin-adherence-dialog-subtitle").textContent =
      `${dateRange} · ${formatNumber(user.loggedMeals)} of ${formatNumber(user.scheduledMeals)} planned meals logged`;
    detailsContainer.innerHTML = (user.days || []).map(renderDay).join("") ||
      `<p class="admin-empty">No daily plan data is available for this user.</p>`;
    if (adherenceDialog.open) adherenceDialog.close();
    adherenceDialog.showModal();
    adherenceDialog.querySelector("[data-close-adherence]").focus();
  }

  adherenceDialog.addEventListener("click", event => {
    if (event.target === adherenceDialog || event.target.closest("[data-close-adherence]")) {
      adherenceDialog.close();
    }
  });
  adherenceDialog.addEventListener("close", () => detailTrigger?.focus());

  async function loadFeed() {
    const query = dateInput.value ? `?date=${encodeURIComponent(dateInput.value)}` : "";
    const entries = await request(`/tracking${query}`);
    if (!Array.isArray(entries)) throw new Error("The admin service returned an invalid tracking feed.");
    countLabel.textContent = `${entries.length} item${entries.length === 1 ? "" : "s"}`;
    toggleButton.disabled = entries.length === 0;
    if (!entries.length && feedExpanded) setFeedExpanded(false);
    trackingRows.innerHTML = entries.length ? entries.map(entry => `<tr>
      <td>${escapeHtml(entry.date)}</td>
      <td><strong>${escapeHtml(entry.userName || "Unlinked user")}</strong><small>${escapeHtml(entry.userEmail || entry.userId || "Legacy entry")}</small></td>
      <td><strong>${escapeHtml(entry.food)}</strong><small>${escapeHtml(entry.meal)}</small></td>
      <td>${escapeHtml(entry.calories)} kcal</td>
      <td>${escapeHtml(entry.protein)}g / ${escapeHtml(entry.carbs)}g / ${escapeHtml(entry.fat)}g</td>
      <td><button type="button" class="admin-button is-danger" data-tracking-delete="${escapeHtml(entry.id)}">Delete</button></td>
    </tr>`).join("") : `<tr><td colspan="6" class="admin-empty">No meals logged for this date range.</td></tr>`;
    return entries.length;
  }

  async function load() {
    setStatus("Loading weekly nutrition activity…");
    refreshButton.disabled = true;
    try {
      const [overview, feedCount] = await Promise.all([
        request("/tracking/adherence"),
        loadFeed()
      ]);
      if (!overview || !Array.isArray(overview.users)) {
        throw new Error("The admin service returned an invalid adherence report.");
      }
      renderAdherence(overview);
      setStatus(`${overview.users.length} users · ${feedCount} logged meal${feedCount === 1 ? "" : "s"} in the activity feed.`);
    } catch (error) {
      setStatus(error.message || "Could not load nutrition activity.", true);
    } finally {
      refreshButton.disabled = false;
    }
  }

  refreshButton.addEventListener("click", load);
  adherenceSearch.addEventListener("input", filterAdherenceRows);
  toggleButton.addEventListener("click", () => setFeedExpanded(!feedExpanded));
  dateInput.addEventListener("change", async () => {
    try {
      const feedCount = await loadFeed();
      setStatus(`${feedCount} logged meal${feedCount === 1 ? "" : "s"} shown.`);
    } catch (error) {
      setStatus(error.message || "Could not load logged meals.", true);
    }
  });
  window.setInterval(() => {
    if (!root.hidden && document.visibilityState === "visible") load();
  }, 30000);
  root.addEventListener("click", async event => {
    const detailButton = event.target.closest("[data-adherence-user]");
    if (detailButton) {
      const user = adherenceUsers.find(item => String(item.userId) === detailButton.dataset.adherenceUser);
      if (user) openDetailedLog(user, detailButton);
      return;
    }
    const button = event.target.closest("[data-tracking-delete]");
    if (!button || !confirm("Delete this nutrition entry?")) return;
    try {
      await request(`/tracking/${encodeURIComponent(button.dataset.trackingDelete)}`, { method: "DELETE" });
      setStatus("Nutrition entry deleted.");
      await load();
    } catch (error) {
      setStatus(error.message || "Could not delete the nutrition entry.", true);
    }
  });
  return load;
}
