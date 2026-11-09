(() => {
  const header = document.querySelector(".site-nav");
  if (!header) return;
  const menuButton = header.querySelector(".site-nav-toggle");
  const logoutButton = header.querySelector("[data-site-logout]");
  const loginLinks = header.querySelectorAll(".site-login, .site-signup");
  const profileLink = header.querySelector("[data-profile-link]");
  const aboutLink = header.querySelector("[data-about-link]");
  const validPages = ["home", "meal-plan", "recipes", "profile", "nutrition", "admin"];
  const userPages = ["meal-plan", "recipes", "profile", "nutrition"];
  let activeNavItem = null;

  function updateActivePage() {
    const page = document.body.dataset.page || "home";
    header.querySelectorAll(".site-navigation [data-page]").forEach(link => {
      const active = activeNavItem === "about" ? false : link.dataset.page === page;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (aboutLink) {
      const active = activeNavItem === "about";
      aboutLink.classList.toggle("active", active);
      if (active) aboutLink.setAttribute("aria-current", "location");
      else aboutLink.removeAttribute("aria-current");
    }
  }

  function setMenuOpen(open) {
    header.classList.toggle("is-open", open);
    menuButton?.setAttribute("aria-expanded", String(open));
    menuButton?.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
  }

  function updateSessionActions() {
    const admin = sessionStorage.getItem("role") === "ROLE_ADMIN";
    const user = Boolean(sessionStorage.getItem("eatwellUserSession")) && !admin;
    const active = admin || user;
    loginLinks.forEach(link => { link.hidden = active; });
    if (profileLink) profileLink.hidden = !user;
    if (logoutButton) logoutButton.hidden = !active || admin;
  }

  function applyPage(page) {
    const landing = document.getElementById("landing");
    const results = document.getElementById("plan-results");
    const recipes = document.getElementById("recipe-catalog");
    const profile = document.getElementById("profile-view");
    const nutrition = document.getElementById("nutrition-view");
    const admin = document.getElementById("admin-view");
    if (landing) landing.hidden = page !== "home";
    if (results) results.hidden = page !== "meal-plan";
    if (recipes) recipes.hidden = page !== "recipes";
    if (profile) profile.hidden = page !== "profile";
    if (nutrition) nutrition.hidden = page !== "nutrition";
    if (admin) admin.hidden = page !== "admin";
    document.body.classList.toggle("admin-mode", page === "admin");
  }

  function requestAuth(page) {
    const detail = { mode: "login", nextPage: page };
    window.EATWELL_PENDING_AUTH = detail;
    window.dispatchEvent(new CustomEvent("eatwell:auth-open", { detail }));
  }

  function navigate(page) {
    if (!validPages.includes(page)) return;
    activeNavItem = null;
    if (sessionStorage.getItem("role") === "ROLE_ADMIN" && page !== "admin") page = "admin";
    if (page === "admin" && sessionStorage.getItem("role") !== "ROLE_ADMIN") page = "home";
    if (userPages.includes(page) && !sessionStorage.getItem("eatwellUserSession")) {
      requestAuth(page);
      setMenuOpen(false);
      return;
    }
    document.body.dataset.page = page;
    applyPage(page);
    history.replaceState(null, "", `#${page}`);
    window.dispatchEvent(new CustomEvent("eatwell:view-change", { detail: { page } }));
    updateActivePage();
    setMenuOpen(false);
  }

  menuButton?.addEventListener("click", () => setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true"));
  header.querySelectorAll("[data-page]").forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      navigate(link.dataset.page);
    });
    aboutLink?.addEventListener("click", event => {
      event.preventDefault();
      navigate("home");
      if (document.body.dataset.page !== "home") return;
      activeNavItem = "about";
      updateActivePage();
      window.dispatchEvent(new Event("eatwell:about-request"));
    });
  });
  header.querySelectorAll('a[href="#meal-plan"], a[href="#nutrition"]').forEach(link => {
    link.addEventListener("click", event => {
      if (sessionStorage.getItem("eatwellUserSession")) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      window.dispatchEvent(new CustomEvent("eatwell:auth-open", {
        detail: { mode: "login" }
      }));
    }, true);
  });
  loginLinks.forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      window.dispatchEvent(new CustomEvent("eatwell:auth-open", { detail: { mode: link.dataset.authOpen || "login" } }));
    });
  });
  window.addEventListener("eatwell:view-change", event => {
    let page = event.detail?.page;
    if (page && validPages.includes(page)) {
      activeNavItem = null;
      const admin = sessionStorage.getItem("role") === "ROLE_ADMIN";
      if (admin && page !== "admin") page = "admin";
      if (page === "admin" && !admin) page = "home";
      if (userPages.includes(page) && !sessionStorage.getItem("eatwellUserSession")) {
        requestAuth(page);
        return;
      }
      document.body.dataset.page = page;
      applyPage(page);
      history.replaceState(null, "", `#${page}`);
      updateActivePage();
    }
  });
  if (logoutButton) logoutButton.addEventListener("click", () => {
    window.dispatchEvent(new Event("eatwell:logout-request"));
    navigate("home");
    updateSessionActions();
  });
  window.addEventListener("eatwell:auth-state", updateSessionActions);
  window.addEventListener("storage", updateSessionActions);

  const initialPage = location.hash.slice(1);
  if (initialPage && validPages.includes(initialPage)) {
    navigate(initialPage);
  } else {
    document.body.dataset.page = "home";
    applyPage("home");
    updateActivePage();
  }
  window.addEventListener("hashchange", () => {
    const page = location.hash.slice(1);
    if (validPages.includes(page)) navigate(page);
  });
  updateSessionActions();
})();
