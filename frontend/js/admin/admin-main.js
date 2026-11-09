(() => {
  const API_BASE = "http://localhost:8080/api/admin";
  const ROLE_KEY = "role";
  const TOKEN_KEY = "eatwellAdminSession";
  const status = document.getElementById("admin-status");
  const panel = document.getElementById("admin-panel");
  const heading = document.getElementById("admin-heading");
  const logoutButton = document.getElementById("admin-logout");
  const sections = {
    users: { title: "User Management", element: document.getElementById("admin-module-users"), module: "./admin-users.js?v=2", init: "initAdminUsers" },
    plans: { title: "Personalized Meal Plan", element: document.getElementById("admin-module-plans"), module: "./admin-plans.js?v=5", init: "initAdminPlans" },
    recipes: { title: "Recipe Management", element: document.getElementById("admin-module-recipes"), module: "./admin-recipes.js?v=5", init: "initAdminRecipes" },
    tracking: { title: "Nutrition Tracking", element: document.getElementById("admin-module-tracking"), module: "./admin-tracking.js?v=3", init: "initAdminTracking" }
  };
  const loaders = new Map();
  let activeSection = "users";

  function setStatus(message = "", isError = false) {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  }

  async function request(path, options = {}) {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token || sessionStorage.getItem(ROLE_KEY) !== "ROLE_ADMIN") {
      throw new Error("The admin session has expired. Please log in again.");
    }
    let response;
    try {
      response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
          Accept: "application/json",
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${token}`,
          ...(options.headers || {})
        }
      });
    } catch (error) {
      console.error("Could not reach the admin service.", error);
      throw new Error("Could not connect to the admin service. Confirm the backend is running.");
    }
    let result = null;
    if (response.status !== 204) {
      const text = await response.text();
      if (text) {
        try {
          result = JSON.parse(text);
        } catch (error) {
          console.error(`The admin service returned invalid JSON (${response.status}).`, error);
          throw new Error(`The admin service returned an invalid response (${response.status}).`);
        }
      }
    }
    if (!response.ok) {
      if (response.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(ROLE_KEY);
        window.dispatchEvent(new CustomEvent("eatwell:view-change", { detail: { page: "home" } }));
      }
      throw new Error(result?.error || result?.message || `Admin request failed (${response.status}).`);
    }
    return result;
  }

  async function activate(name) {
    const section = sections[name];
    if (!section) return;
    activeSection = name;
    heading.textContent = section.title;
    Object.entries(sections).forEach(([key, item]) => {
      item.element.hidden = key !== name;
      document.querySelector(`[data-admin-section="${key}"]`).classList.toggle("is-active", key === name);
    });
    setStatus();
    try {
      let load = loaders.get(name);
      if (!load) {
        const module = await import(section.module);
        load = module[section.init](section.element, request, setStatus);
        loaders.set(name, load);
      }
      await load();
    } catch (error) {
      setStatus(error.message || `Could not open ${section.title}.`, true);
    }
  }

  async function verifySession() {
    if (sessionStorage.getItem(ROLE_KEY) !== "ROLE_ADMIN" || !sessionStorage.getItem(TOKEN_KEY)) return false;
    try {
      const result = await request("/session");
      if (result?.role !== "ROLE_ADMIN") throw new Error("The admin service returned an invalid session.");
      return true;
    } catch (error) {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(ROLE_KEY);
      setStatus(error.message || "Please log in with an admin account.", true);
      return false;
    }
  }

  document.querySelectorAll("[data-admin-section]").forEach(button => {
    button.addEventListener("click", () => activate(button.dataset.adminSection));
  });
  logoutButton.addEventListener("click", () => window.dispatchEvent(new Event("eatwell:logout-request")));
  window.addEventListener("eatwell:view-change", event => {
    if (event.detail?.page === "admin") {
      verifySession().then(valid => {
        if (!valid) {
          window.dispatchEvent(new CustomEvent("eatwell:view-change", { detail: { page: "home" } }));
          return;
        }
        activate(activeSection);
      });
    }
  });

  if (sessionStorage.getItem(ROLE_KEY) === "ROLE_ADMIN") {
    window.dispatchEvent(new CustomEvent("eatwell:view-change", { detail: { page: "admin" } }));
  } else if (location.hash === "#admin") {
    window.dispatchEvent(new CustomEvent("eatwell:view-change", { detail: { page: "home" } }));
  }
})();
