(function () {
  const ageOptions = [
    { value: "18-29", title: "18–29", description: "Finding your rhythm" },
    { value: "30-39", title: "30–39", description: "Building healthy habits" },
    { value: "40-49", title: "40–49", description: "Feeling your best" },
    { value: "50+", title: "50+", description: "Wellness at every age" }
  ];
  const goalOptions = [
    { value: "get-fit", title: "Get fit", description: "Feel stronger and more energized", icon: "↗" },
    { value: "lose-weight", title: "Lose weight", description: "Build a sustainable routine", icon: "◒" },
    { value: "healthy-habits", title: "Develop healthy habits", description: "Make nourishing choices easier", icon: "✳" },
    { value: "well-being", title: "Improve overall well-being", description: "Support how you feel every day", icon: "♡" }
  ];
  const bodyOptions = [
    { value: "slim", title: "Slim" },
    { value: "mid-sized", title: "Mid-sized" },
    { value: "plus-sized", title: "Plus-sized" },
    { value: "overweight", title: "Overweight" }
  ];
  const dreamOptions = [
    { value: "thin", title: "Thin" },
    { value: "toned", title: "Toned" },
    { value: "curvy", title: "Curvy / Muscular" },
    { value: "athletic", title: "Athletic" }
  ];
  const activityOptions = [
    { value: "sedentary", title: "Mostly sitting", description: "A mostly seated day" },
    { value: "light", title: "A little movement", description: "1–3 active days each week" },
    { value: "moderate", title: "Regular movement", description: "3–5 active days each week" },
    { value: "active", title: "Very active", description: "6–7 active days each week" },
    { value: "very_active", title: "On the go", description: "Active for most of the day" }
  ];
  const dietOptions = [
    { value: "Vegan", title: "Vegan", icon: "🌱" },
    { value: "Vegetarian", title: "Vegetarian", icon: "🥑" },
    { value: "Keto", title: "Keto", icon: "🥚" },
    { value: "Non-Veg", title: "Non-Veg", description: "I eat a varied diet", icon: "🍽" }
  ];
  const allergyOptions = ["Dairy", "Nuts", "Seafood", "Eggs", "Soy", "Sesame", "Gluten"]
    .map(value => ({ value, title: value, icon: "＋" }));
  const planModeOptions = [
    { value: "Balance", title: "Balance", description: "Your calculated daily target", icon: "✳" },
    { value: "Light", title: "Light", description: "A gentle 300 kcal reduction", icon: "◒" },
    { value: "Energy", title: "Energy", description: "An extra 300 kcal for your day", icon: "↗" }
  ];
  const steps = [
    { key: "gender", title: "Choose your gender", description: "This helps us tailor your nutrition estimates.", type: "single", options: [
      { value: "male", title: "Male", image: "assets/gender-male.png" },
      { value: "female", title: "Female", image: "assets/gender-female.png" }
    ] },
    { key: "ageRange", title: "How old are you?", description: "Choose the age range that includes you.", type: "single", imageGroup: "age", options: ageOptions },
    { key: "goals", title: "What do you want to achieve?", description: "Choose all the goals that matter to you.", type: "multi", options: goalOptions },
    { key: "bodyType", title: "How would you describe your current body type?", description: "Choose the one that feels closest to you.", type: "single", options: bodyOptions, imageGroup: "body" },
    { key: "dreamBodyGoal", title: "What’s your dream body goal?", description: "Choose a goal that feels healthy and right for you.", type: "single", options: dreamOptions, imageGroup: "goal" },
    { key: "height", title: "Select your preferred units & height", description: "You can change your units at any time.", type: "height" },
    { key: "weight", title: "What’s your weight?", description: "This helps us personalize your daily calorie target.", type: "weight" },
    { key: "activity", title: "How active are you most weeks?", description: "Choose the description that best matches your routine.", type: "single", options: activityOptions },
    { key: "dietary", title: "How do you like to eat?", description: "Select any dietary preferences you follow, or leave blank for no preference.", type: "multi", optional: true, options: dietOptions },
    { key: "allergies", title: "Any ingredients to avoid?", description: "Choose any allergies we should keep in mind, or leave blank if there are none.", type: "multi", optional: true, options: allergyOptions },
    { key: "planMode", title: "Choose your plan style", description: "Use your calculated target, a gentler reset, or extra energy.", type: "single", options: planModeOptions }
  ];

  let currentStep = 0;
  let answers = {};
  const modal = document.getElementById("quiz-modal");
  const content = document.getElementById("quiz-content");
  const quizImageBase = modal.dataset.quizImageBase || "assets/";
  const profileStorageKey = "eatwellProfile";
  const API_BASE = "http://localhost:8080/api";
  const AUTH_TOKEN_KEY = "eatwellUserSession";
  const ACCOUNT_KEY = "eatwellAccount";
  const ADMIN_TOKEN_KEY = "eatwellAdminSession";
  const ROLE_KEY = "role";
  function accountAuthorizationHeaders() {
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
  function activeUserId() {
    try {
      return JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null")?.id || "";
    } catch (error) {
      console.error("Could not read the signed-in account.", error);
      return "";
    }
  }
  function trackingQuery(date) {
    const params = new URLSearchParams({ date });
    const userId = activeUserId();
    if (userId) params.set("userId", userId);
    return params.toString();
  }
  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  function safeFormatDate(dateInput) {
    const today = localDateString(new Date());
    if (!dateInput) return today;
    try {
      if (dateInput instanceof Date) {
        return Number.isNaN(dateInput.getTime()) ? today : localDateString(dateInput);
      }
      if (typeof dateInput === "string") {
        const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput);
        if (dateOnly) {
          const [, year, month, day] = dateOnly;
          const date = new Date(Number(year), Number(month) - 1, Number(day));
          return date.getFullYear() === Number(year)
            && date.getMonth() === Number(month) - 1
            && date.getDate() === Number(day)
            ? dateInput
            : today;
        }
      }
      const date = new Date(dateInput);
      return Number.isNaN(date.getTime()) ? today : localDateString(date);
    } catch (error) {
      return today;
    }
  }
  async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } catch (error) {
      if (error?.name === "AbortError") throw new Error("The request timed out. Please try again.");
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }
  const authModal = document.getElementById("auth-modal");
  const authForm = document.getElementById("auth-form");
  const signupMobileInput = document.getElementById("signup-mobile");
  const authError = document.getElementById("auth-error");
  const authSubmit = document.getElementById("auth-submit");
  const planOverwriteModal = document.getElementById("plan-overwrite-modal");
  const planOverwriteTitle = document.getElementById("plan-overwrite-title");
  const planOverwriteMessage = document.getElementById("plan-overwrite-message");
  const planOverwriteCancel = document.getElementById("plan-overwrite-cancel");
  const planOverwriteConfirm = document.getElementById("plan-overwrite-confirm");
  const deletePlanButton = document.getElementById("delete-plan-button");
  const profileEditModal = document.getElementById("profile-edit-modal");
  const profileEditForm = document.getElementById("profile-edit-form");
  const profileEditError = document.getElementById("profile-edit-error");
  const profileEditSubmit = document.getElementById("profile-edit-submit");
  const profileDeleteAccountButton = document.getElementById("profile-delete-account");
  let authMode = "login";
  let openQuizAfterAuth = false;
  let pendingAuthPage = null;
  let currentProfileUser = null;
  let profileEditFocusTarget = null;
  let planOverwriteFocusTarget = null;
  let planConfirmationAction = "new-plan";
  let authErrorTimeout = null;

  signupMobileInput.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    if (!/^[0-9]$/.test(event.key)) event.preventDefault();
  });
  signupMobileInput.addEventListener("input", event => {
    event.target.value = event.target.value.replace(/[^0-9]/g, "").slice(0, 10);
    if (authError.textContent === "Mobile number must be exactly 10 digits (e.g., 0712345678).") {
      authError.textContent = "";
    }
  });
  signupMobileInput.addEventListener("invalid", event => {
    if (authMode !== "signup") return;
    event.preventDefault();
    authError.textContent = "Mobile number must be exactly 10 digits (e.g., 0712345678).";
  });

  // User Type කරද්දී Error clear වීම
  authForm.querySelectorAll("input").forEach(input => {
    input.addEventListener("input", () => {
      if (authError.textContent) authError.textContent = "";
    });
  });

  const nextButton = document.getElementById("quiz-next");
  const backButton = document.getElementById("quiz-back");
  const errorMessage = document.getElementById("quiz-error");

  function caloriesForMode(baseCalories, mode) {
    return Math.max(1200, baseCalories + ({ Balance: 0, Light: -300, Energy: 300 }[mode] || 0));
  }

  function macrosForCalories(calories) {
    return {
      protein: Math.round(calories * 0.3 / 4),
      fat: Math.round(calories * 0.3 / 9),
      carbs: Math.round(calories * 0.4 / 4)
    };
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function isSelected(key, value) {
    const selected = answers[key];
    return Array.isArray(selected) ? selected.includes(value) : selected === value;
  }

  function imageForOption(step, option) {
    const gender = answers.gender || "female";
    if (step.key === "gender") return `${quizImageBase}gender-${option.value}.png`;
    if (step.key === "ageRange") {
      const ageRange = option.value === "50+" ? "50-plus" : option.value;
      return `${quizImageBase}${gender}-${ageRange}.png`;
    }
    if (step.key === "bodyType" || step.key === "dreamBodyGoal") {
      return `${quizImageBase}${gender}-${option.value}.png`;
    }
    return "";
  }

  function renderOptions(step) {
    return `<div class="quiz-option-grid ${step.type === "multi" ? "quiz-option-grid-multi" : ""} ${step.imageGroup ? "quiz-option-grid-image" : ""}">
      ${step.options.map(option => {
        const selected = isSelected(step.key, option.value);
        const image = imageForOption(step, option);
        return `<button class="quiz-option-card ${selected ? "is-active" : ""} ${image ? "has-image" : ""}" type="button" data-option-key="${step.key}" data-option-value="${escapeHTML(option.value)}" aria-pressed="${selected}">
          ${image
            ? `<span class="quiz-option-image"><img src="${image}" alt="${escapeHTML(option.title)}" loading="lazy"></span>`
            : `<span class="quiz-option-icon" aria-hidden="true">${option.icon || "✳"}</span>`}
          <span class="quiz-option-title">${escapeHTML(option.title)}</span>
          ${option.description ? `<span class="quiz-option-description">${escapeHTML(option.description)}</span>` : ""}
        </button>`;
      }).join("")}
    </div>`;
  }

  function renderHeightStep() {
    const imperial = answers.unitSystem === "imperial";
    const cm = Number(answers.height) || "";
    const totalInches = cm ? Math.round(cm / 2.54) : 0;
    const feet = imperial && totalInches ? Math.floor(totalInches / 12) : "";
    const inches = imperial && totalInches ? totalInches % 12 : "";
    return `
      <div class="unit-toggle" role="group" aria-label="Measurement units">
        <button type="button" data-unit="metric" class="${!imperial ? "is-active" : ""}" aria-pressed="${!imperial}">cm / kg</button>
        <button type="button" data-unit="imperial" class="${imperial ? "is-active" : ""}" aria-pressed="${imperial}">ft / lbs</button>
      </div>
      ${imperial
        ? `<div class="quiz-input-row"><label class="quiz-input-card"><span>Feet</span><input name="heightFeet" type="number" min="3" max="8" step="1" value="${feet}" placeholder="5" required></label><label class="quiz-input-card"><span>Inches</span><input name="heightInches" type="number" min="0" max="11" step="1" value="${inches}" placeholder="6" required></label></div>`
        : `<label class="quiz-input-card quiz-measure-input"><span>Height in centimeters</span><input name="heightCm" type="number" min="100" max="250" step="0.1" value="${cm}" placeholder="e.g. 170" required></label>`}`;
  }

  function renderWeightStep() {
    const imperial = answers.unitSystem === "imperial";
    const weight = Number(answers.weight) || "";
    const shownWeight = imperial && weight ? Math.round(weight * 2.20462 * 10) / 10 : weight;
    return `<label class="quiz-input-card quiz-measure-input"><span>Current weight (${imperial ? "lbs" : "kg"})</span><input name="targetWeight" type="number" min="${imperial ? 66 : 30}" max="${imperial ? 660 : 300}" step="0.1" value="${shownWeight}" placeholder="${imperial ? "e.g. 150" : "e.g. 68"}" required></label>`;
  }

  function renderStepBody(step) {
    if (step.type === "single" || step.type === "multi") return renderOptions(step);
    if (step.type === "height") return renderHeightStep();
    if (step.type === "weight") return renderWeightStep();
    return "";
  }

  function updateContinueButton() {
    const step = steps[currentStep];
    let ready = false;
    if (step.type === "multi") ready = step.optional || (answers[step.key] || []).length > 0;
    else if (step.type === "single") ready = Boolean(answers[step.key]);
    else if (step.type === "height") ready = Boolean(answers.height);
    else if (step.type === "weight") ready = Boolean(answers.weight);
    else ready = false;
    nextButton.disabled = !ready;
    nextButton.classList.toggle("is-ready", ready);
    document.getElementById("quiz-selection-hint").textContent = ready
      ? "Your choice is saved for this plan"
      : step.type === "multi" && !step.optional ? "Select at least one option to continue" : "Choose an option to continue";
    document.getElementById("quiz-step-label").textContent = `STEP ${currentStep + 1} OF ${steps.length}`;
    document.getElementById("quiz-progress-bar").style.width = `${((currentStep + 1) / steps.length) * 100}%`;
    backButton.hidden = currentStep === 0;
    nextButton.innerHTML = `${currentStep === steps.length - 1 ? "Create my plan" : "Continue"} <span aria-hidden="true">→</span>`;
  }

  function renderStep() {
    const step = steps[currentStep];
    errorMessage.textContent = "";
    content.innerHTML = `<div class="quiz-content"><span class="quiz-step-kicker">A PLAN THAT FITS YOU</span><h1 id="quiz-title">${step.title}</h1><p>${step.description}</p>${renderStepBody(step)}</div>`;
    updateContinueButton();
    content.querySelectorAll("[data-option-key]").forEach(button => button.addEventListener("click", () => {
      const key = button.dataset.optionKey;
      const value = button.dataset.optionValue;
      if (steps[currentStep].type === "multi") {
        const selected = new Set(answers[key] || []);
        if (selected.has(value)) selected.delete(value);
        else selected.add(value);
        answers[key] = [...selected];
      } else {
        answers[key] = value;
      }
      renderStep();
    }));
    content.querySelectorAll("[data-unit]").forEach(button => button.addEventListener("click", () => {
      if (answers.unitSystem !== button.dataset.unit) {
        answers.unitSystem = button.dataset.unit;
        renderStep();
      }
    }));
    content.querySelectorAll("input").forEach(input => input.addEventListener("input", captureInputs));
  }

  function captureInputs() {
    const step = steps[currentStep];
    if (step.type === "height") {
      if (answers.unitSystem === "imperial") {
        const feet = Number(content.querySelector('[name="heightFeet"]')?.value);
        const inches = Number(content.querySelector('[name="heightInches"]')?.value);
        answers.height = feet > 0 || inches > 0 ? Math.round((feet * 12 + inches) * 2.54 * 10) / 10 : "";
      } else {
        answers.height = Number(content.querySelector('[name="heightCm"]')?.value) || "";
      }
    } else if (step.type === "weight") {
      const enteredWeight = Number(content.querySelector('[name="targetWeight"]')?.value);
      answers.weight = enteredWeight
        ? Math.round((answers.unitSystem === "imperial" ? enteredWeight / 2.20462 : enteredWeight) * 10) / 10
        : "";
    }
    updateContinueButton();
  }

  function normalizeProfile() {
    const ageByRange = { "18-29": 24, "30-39": 34, "40-49": 44, "50+": 55 };
    const goals = answers.goals || [];
    const goal = goals.includes("lose-weight")
      ? "lose"
      : goals.includes("get-fit") && answers.dreamBodyGoal !== "thin" ? "gain" : "maintain";
    return {
      ...answers,
      age: ageByRange[answers.ageRange],
      height: Number(answers.height),
      weight: Number(answers.weight),
      goal
    };
  }

  function validateStep() {
    const step = steps[currentStep];
    captureInputs();
    if (step.type === "single" && !answers[step.key]) return "Choose one option to continue.";
    if (step.type === "multi" && !step.optional && !(answers[step.key] || []).length) return "Choose at least one option to continue.";
    if (step.type === "height" && (!answers.height || answers.height < 100 || answers.height > 250)) return "Enter a height between 100 and 250 cm (or the equivalent in feet and inches).";
    if (step.type === "weight" && (!answers.weight || answers.weight < 30 || answers.weight > 300)) return "Enter a target weight between 30 and 300 kg (or the equivalent in pounds).";
    return "";
  }

  async function requestWeeklyPlan(profile, calories) {
    const response = await fetchWithTimeout(`${API_BASE}/meals/weekly-plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...accountAuthorizationHeaders() },
      body: JSON.stringify({
        calories,
        dietType: (profile.dietary || []).join(","),
        dietary: profile.dietary || [],
        allergies: profile.allergies || [],
        quizInputs: profile
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `Could not prepare your weekly plan (${response.status}).`);
    if (!Array.isArray(result.days) || result.days.length !== 7) throw new Error("The meal service returned an invalid weekly plan.");
    return result;
  }

  async function requestQuizCalculation(profile) {
    const response = await fetchWithTimeout(`${API_BASE}/quiz/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `Could not calculate your nutrition (${response.status}).`);
    return result;
  }

  async function finishQuiz() {
    nextButton.disabled = true;
    nextButton.textContent = "Building your plan…";
    backButton.disabled = true;
    let profileData;
    try {
      profileData = normalizeProfile();
      const account = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null");
      if (account?.name) profileData.name = account.name;
      if (account?.email) profileData.email = account.email;
    } catch (error) {
      console.error("Could not prepare the signed-in profile.", error);
      errorMessage.textContent = error.message || "Could not prepare your profile. Please try again.";
      nextButton.disabled = false;
      backButton.disabled = false;
      updateContinueButton();
      return;
    }
    try {
      const calculation = await requestQuizCalculation(profileData);
      if (!Number.isFinite(Number(calculation?.nutrition?.calories))) {
        throw new Error("The nutrition service returned an invalid calorie calculation.");
      }
      const planMode = profileData.planMode || "Balance";
      const targetCalories = caloriesForMode(Number(calculation.nutrition.calories), planMode);
      const nutrition = {
        ...calculation.nutrition,
        calories: targetCalories,
        macros: macrosForCalories(targetCalories)
      };
      await requestWeeklyPlan(profileData, targetCalories);
      const account = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null");
      if (!account?.id) throw new Error("Could not identify the signed-in account to reload its meal plan.");
      const response = await fetchWithTimeout(`${API_BASE}/plan/user/${encodeURIComponent(account.id)}`, {
        headers: { Accept: "application/json", ...accountAuthorizationHeaders() }
      });
      if (response.status === 204) throw new Error("Your new meal plan was not found after it was generated.");
      const savedPlan = await response.json().catch(() => null);
      if (!response.ok) throw new Error(savedPlan?.error || `Could not refresh your meal plan (${response.status}).`);
      if (!savedPlan?.plan || !Array.isArray(savedPlan.plan.days) || savedPlan.plan.days.length !== 7) {
        throw new Error("The meal service returned an invalid saved weekly plan.");
      }
      const planProfile = savedPlan.quizInputs || profileData;
      planProfile.dietary = savedPlan.dietaryPreferences || planProfile.dietary || [];
      planProfile.allergies = savedPlan.allergies || planProfile.allergies || [];
      const storedProfile = {
        profile: planProfile,
        nutrition,
        planMode,
        weeklyPlan: savedPlan.plan
      };
      localStorage.setItem(profileStorageKey, JSON.stringify(storedProfile));
      renderPlan(storedProfile, false);
      window.dispatchEvent(new CustomEvent("eatwell:nutrition-plan-updated", { detail: storedProfile }));
      close();
      skipNextPlanLoad = true;
      notifyViewChange("meal-plan");
    } catch (error) {
      console.error("Could not create the weekly meal plan.", error);
      errorMessage.textContent = error.message || "Could not create your meal plan. Please try again.";
      nextButton.disabled = false;
      backButton.disabled = false;
      updateContinueButton();
    } finally {
      if (modal.classList.contains("is-open")) {
        nextButton.disabled = false;
        backButton.disabled = false;
        updateContinueButton();
      }
    }
  }

  nextButton.addEventListener("click", async () => {
    const error = validateStep();
    if (error) {
      errorMessage.textContent = error;
      return;
    }
    errorMessage.textContent = "";
    if (currentStep < steps.length - 1) {
      currentStep += 1;
      renderStep();
      return;
    }
    await finishQuiz();
  });

  backButton.addEventListener("click", () => {
    if (currentStep === 0 || backButton.disabled) return;
    captureInputs();
    currentStep -= 1;
    renderStep();
  });

  function open() {
    currentStep = 0;
    answers = {};
    renderStep();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    content.querySelector("button,input")?.focus();
  }

  function close() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    backButton.disabled = false;
    updateContinueButton();
  }

  modal.querySelectorAll("[data-close-modal]").forEach(button => button.addEventListener("click", close));
  modal.addEventListener("click", event => { if (event.target === modal) close(); });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) close();
  });
  window.EatwellQuiz = { open };

  const mealGrid = document.getElementById("meal-grid");
  const globalStatus = document.getElementById("global-status");
  const homeComponentMounts = [
    ["how-it-works-container", "./components/how-it-works.html"],
    ["features-container", "./components/features.html?v=2"],
    ["about-container", "./components/about.html"],
    ["footer-container", "./components/footer.html"]
  ];
  let homeComponentsPromise = null;
  let homeComponentsLoaded = false;

  async function loadHomeComponents() {
    if (homeComponentsLoaded) return;
    if (homeComponentsPromise) return homeComponentsPromise;
    homeComponentsPromise = Promise.all(homeComponentMounts.map(async ([containerId, path]) => {
      const container = document.getElementById(containerId);
      if (!container) throw new Error(`Home component container "${containerId}" is missing.`);
      const response = await fetchWithTimeout(path, { headers: { Accept: "text/html" } });
      if (!response.ok) throw new Error(`Could not load home content (${response.status}): ${path}`);
      const markup = await response.text();
      if (!markup.trim()) throw new Error(`The home component is empty: ${path}`);
      return { container, markup };
    })).then(components => {
      components.forEach(({ container, markup }) => { container.innerHTML = markup; });
      document.querySelectorAll("[data-current-year]").forEach(element => {
        element.textContent = String(new Date().getFullYear());
      });
      const footer = document.getElementById("footer-container");
      footer.addEventListener("click", event => {
        const link = event.target.closest("[data-home-page]");
        if (!link) return;
        event.preventDefault();
        if (link.dataset.homePage === "about") {
          document.getElementById("about-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        notifyViewChange(link.dataset.homePage);
      });
      homeComponentsLoaded = true;
    }).catch(error => {
      homeComponentsPromise = null;
      throw error;
    });
    return homeComponentsPromise;
  }

  const planContent = document.getElementById("plan-content");
  const planEmpty = document.getElementById("plan-empty");
  const planLoading = document.getElementById("plan-loading");
  const mealTypes = ["Breakfast", "Lunch", "Dinner", "Snacks"];
  const mealFilterButtons = [...document.querySelectorAll("[data-meal-filter]")];
  const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const mealPlanCurrentDate = document.getElementById("meal-plan-current-date");
  const weekdayFormatter = new Intl.DateTimeFormat(undefined, { weekday: "long" });
  const shortDateFormatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  const fullDateFormatter = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "2-digit", year: "numeric" });
  let activeMealFilter = "all";
  let savedPlan = null;
  let skipNextPlanLoad = false;
  let lastRenderedToday = "";
  let todayTrackingEntries = [];
  let todayTrackingRequestId = 0;
  let mealPlanTrackingEntries = [];
  let mealPlanTrackingLoaded = false;
  let mealPlanTrackingRequestId = 0;

  function entryMatchesMeal(entry, meal) {
    const recipeId = meal.recipeId || meal.id;
    if (recipeId && entry.recipeId && String(recipeId) === String(entry.recipeId)) return true;
    const title = String(meal.title || meal.name || "").trim().toLocaleLowerCase();
    return title && title === String(entry.food || "").trim().toLocaleLowerCase();
  }

  function isMealTrackedOnDate(meal, date) {
    return [...mealPlanTrackingEntries, ...todayTrackingEntries].some(entry =>
      safeFormatDate(entry.date) === date && entryMatchesMeal(entry, meal));
  }

  function currentDateString() {
    return safeFormatDate(new Date());
  }

  function getTodayPlanIndex(date = new Date()) {
    return (date.getDay() + 6) % 7;
  }

  function dateForPlanOffset(offset) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + offset);
    return date;
  }

  function updateMealPlanCurrentDate() {
    const today = new Date();
    mealPlanCurrentDate.textContent = `Today is ${fullDateFormatter.format(today)}`;
    lastRenderedToday = currentDateString();
  }
  updateMealPlanCurrentDate();

  function notifyViewChange(page) {
    window.dispatchEvent(new CustomEvent("eatwell:view-change", { detail: { page } }));
  }

  function escapeText(value) {
    return escapeHTML(value == null ? "" : value);
  }

  function renderPlan(profileResult, shouldNavigate = true) {
    savedPlan = profileResult;
    mealPlanTrackingEntries = [];
    mealPlanTrackingLoaded = false;
    deletePlanButton.hidden = false;
    planLoading.hidden = true;
    planEmpty.hidden = true;
    planContent.hidden = false;
    const profile = profileResult.profile || {};
    const nutrition = profileResult.nutrition || {};
    const days = profileResult.weeklyPlan?.days || [];
    if (days.length !== 7) {
      throw new Error("The recommendation service did not return a complete 7-day plan.");
    }
    document.getElementById("plan-title").textContent = `Your ${profile.planMode || "Balance"} plan`;
    document.getElementById("plan-summary").textContent =
      `${Number(nutrition.calories || 0).toLocaleString()} kcal daily target · ${profile.dietary?.length ? profile.dietary.join(", ") : "Flexible diet"} · ${profile.allergies?.length ? `Avoiding ${profile.allergies.join(", ")}` : "No selected allergies"}`;
    const macros = nutrition.macros || {};
    document.getElementById("nutrition-summary").innerHTML = [
      ["Daily calories", `${Number(nutrition.calories || 0).toLocaleString()} kcal`],
      ["Protein", `${macros.protein || 0} g`],
      ["Carbohydrates", `${macros.carbs || 0} g`],
      ["Fat", `${macros.fat || 0} g`]
    ].map(([label, value]) => `<article><span>${label}</span><strong>${value}</strong></article>`).join("");
    renderMeals();
    void refreshMealPlanTracking();
    if (shouldNavigate) notifyViewChange("meal-plan");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function loadUserPlan() {
    planLoading.hidden = false;
    planEmpty.hidden = true;
    planContent.hidden = true;
    globalStatus.textContent = "";
    try {
      const response = await fetchWithTimeout(`${API_BASE}/plan/user`, {
        headers: { Accept: "application/json", ...accountAuthorizationHeaders() }
      });
      if (response.status === 204) {
        savedPlan = null;
        deletePlanButton.hidden = true;
        planLoading.hidden = true;
        planEmpty.hidden = false;
        return;
      }
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || `Could not load your meal plan (${response.status}).`);
      if (!result?.plan || !Array.isArray(result.plan.days) || result.plan.days.length !== 7) {
        throw new Error("The meal service returned an invalid saved weekly plan.");
      }
      const profile = result.quizInputs || {};
      profile.dietary = result.dietaryPreferences || profile.dietary || [];
      profile.allergies = result.allergies || profile.allergies || [];
      const targetCalories = Number(result.targetCalories || result.plan.targetCalories || 0);
      const profileResult = {
        profile,
        nutrition: { calories: targetCalories, macros: macrosForCalories(targetCalories) },
        planMode: profile.planMode || "Balance",
        weeklyPlan: result.plan
      };
      localStorage.setItem(profileStorageKey, JSON.stringify(profileResult));
      renderPlan(profileResult, false);
    } catch (error) {
      planLoading.hidden = true;
      globalStatus.textContent = error.message || "Could not load your meal plan.";
    } finally {
      planLoading.hidden = true;
    }
  }

  function mealPortionMultiplier(meal) {
    const multiplier = Number(meal?.servings ?? meal?.portion);
    return Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
  }

  function mealNutritionValue(meal, nutrient) {
    const baseValue = nutrient === "calories"
      ? Number(meal?.plannedCalories ?? meal?.calories ?? 0)
      : Number(meal?.[nutrient] ?? 0);
    return (Number.isFinite(baseValue) ? baseValue : 0) * mealPortionMultiplier(meal);
  }

  function formatMealNutrition(value) {
    return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }

  function getMealForDay(day, mealType) {
    if (Array.isArray(day.meals)) return day.meals.find(meal => {
      const actual = meal.mealType?.toLowerCase();
      return actual === mealType.toLowerCase() || (mealType === "Snacks" && actual === "snack");
    });
    return day.meals?.[mealType];
  }

  function renderMeals() {
    if (!savedPlan) return;
    updateMealPlanCurrentDate();
    const days = savedPlan.weeklyPlan.days;
    const todayPlanIndex = getTodayPlanIndex();
    mealGrid.innerHTML = Array.from({ length: 7 }, (_, dayOffset) => {
      const planDayIndex = (todayPlanIndex + dayOffset) % days.length;
      const planDay = days[planDayIndex];
      const meals = Array.isArray(planDay.meals) ? planDay.meals : Object.values(planDay.meals || {});
      const dailyCalories = meals.reduce((total, meal) => total + mealNutritionValue(meal, "calories"), 0);
      const visibleMealTypes = activeMealFilter === "all" ? mealTypes : [activeMealFilter];
      const dayNumber = Number(planDay.day) || planDayIndex + 1;
      const dateString = safeFormatDate(dateForPlanOffset(dayOffset));
      const date = dateFromString(dateString);
      const dayLabel = `${weekdayFormatter.format(date)}, ${shortDateFormatter.format(date)}`;
      const isToday = dayOffset === 0;
      return `<section class="weekly-day-row${isToday ? " is-today" : ""}" aria-labelledby="weekly-day-title-${dayOffset}">
        <header class="weekly-day-header">
          <h2 id="weekly-day-title-${dayOffset}" class="weekly-day-title">${dayLabel}<span class="${isToday ? "today-badge" : "upcoming-badge"}">${isToday ? "TODAY" : "UPCOMING"}</span></h2>
          <p>Daily subtotal <strong>${dailyCalories.toLocaleString()} kcal</strong></p>
        </header>
        <div class="day-meal-grid${activeMealFilter === "all" ? "" : " is-filtered"}">
          ${visibleMealTypes.map(mealType => renderMealCard(planDay, dayOffset, mealType, planDayIndex)).join("")}
        </div>
      </section>`;
    }).join("");
    mealGrid.querySelectorAll(".view-recipe").forEach(button => {
      button.disabled = !button.dataset.recipeId;
    });
  }

  mealFilterButtons.forEach(button => {
    button.addEventListener("click", () => {
      activeMealFilter = button.dataset.mealFilter;
      mealFilterButtons.forEach(filterButton => {
        const active = filterButton === button;
        filterButton.classList.toggle("is-active", active);
        filterButton.setAttribute("aria-pressed", String(active));
      });
      renderMeals();
    });
  });

  function renderMealCard(day, dayOffset, mealType, planDayIndex = Number(day.day) - 1) {
    const dayNumber = Number(day.day) || planDayIndex + 1;
    const meal = getMealForDay(day, mealType);
    if (!meal) {
      return `<article class="meal-card recommendation-meal-card is-empty" data-day="${dayNumber}" data-meal-type="${mealType}">
        <div class="meal-body"><p class="empty-state">No meal added</p></div>
      </article>`;
    }
    const title = meal.title || meal.name || "Recommended meal";
    const servings = mealPortionMultiplier(meal);
    const calories = mealNutritionValue(meal, "calories");
    const servingBadge = servings > 1
      ? `<span class="meal-serving-badge">${formatMealNutrition(servings)}x Servings</span>`
      : "";
    const planDate = safeFormatDate(dateForPlanOffset(dayOffset));
    const alreadyEaten = isMealTrackedOnDate(meal, planDate);
    const swapDisabled = alreadyEaten || !mealPlanTrackingLoaded;
    const swapLabel = alreadyEaten ? "Swap Disabled" : mealPlanTrackingLoaded ? "Swap Meal" : "Checking…";
    const image = meal.image
      ? `<img src="${escapeText(meal.image)}" alt="${escapeText(title)}" loading="lazy">`
      : `<span class="recommendation-placeholder" aria-hidden="true">✳</span>`;
    return `<article class="meal-card recommendation-meal-card" data-day="${dayNumber}" data-meal-type="${mealType}">
      <div class="meal-visual">${image}</div>
      <div class="meal-body">
        <div class="meal-title-row"><h3>${escapeText(title)}</h3>${servingBadge}</div>
        <p class="weekly-meal-calories">${formatMealNutrition(calories)} kcal</p>
        <div class="weekly-meal-macros"><span>P ${formatMealNutrition(mealNutritionValue(meal, "protein"))}g</span><span>C ${formatMealNutrition(mealNutritionValue(meal, "carbs"))}g</span><span>F ${formatMealNutrition(mealNutritionValue(meal, "fat"))}g</span></div>
        <div class="weekly-meal-actions">
          <button class="meal-action view-recipe" type="button" data-recipe-id="${escapeText(meal.id || "")}">View</button>
          <button class="meal-action swap-meal${swapDisabled ? " is-disabled" : ""}" type="button" data-day="${dayNumber}" data-meal-type="${mealType}" ${swapDisabled ? "disabled" : ""}>${swapLabel}</button>
        </div>
      </div>
    </article>`;
  }

  mealGrid.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.classList.contains("view-recipe")) {
      if (button.dataset.recipeId) openRecipeDetail(button.dataset.recipeId);
    } else if (button.classList.contains("swap-meal") && !button.disabled) {
      swapMeal(button);
    }
  });

  async function refreshMealPlanTracking() {
    if (!savedPlan) return;
    const requestId = ++mealPlanTrackingRequestId;
    mealPlanTrackingLoaded = false;
    renderMeals();
    try {
      const dates = Array.from({ length: 7 }, (_, offset) =>
        safeFormatDate(dateForPlanOffset(offset)));
      const dailyEntries = await Promise.all(dates.map(date =>
        requestNutrition(`${API_BASE}/tracking?${trackingQuery(date)}`)));
      if (requestId !== mealPlanTrackingRequestId) return;
      if (dailyEntries.some(entries => !Array.isArray(entries))) {
        throw new Error("The tracking service returned an invalid meal-plan log.");
      }
      mealPlanTrackingEntries = [...dailyEntries.flat(), ...mealPlanTrackingEntries]
        .map(normalizeTrackingEntry)
        .filter((entry, index, entries) =>
          entries.findIndex(candidate => sameTrackingEntry(candidate, entry)) === index);
    } catch (error) {
      console.error("Could not load meal-plan tracking entries.", error);
      globalStatus.textContent = error.message || "Could not check which meals have been eaten.";
      mealPlanTrackingEntries = [];
    } finally {
      if (requestId === mealPlanTrackingRequestId) {
        mealPlanTrackingLoaded = true;
        renderMeals();
      }
    }
  }

  async function swapMeal(button) {
    const dayNumber = Number(button.dataset.day);
    const mealType = button.dataset.mealType;
    const day = savedPlan?.weeklyPlan?.days?.[dayNumber - 1];
    const currentMeal = day && getMealForDay(day, mealType);
    if (!currentMeal) return;
    if (!mealPlanTrackingLoaded) return;
    const planDayIndex = Number(day.day) ? Number(day.day) - 1 : dayNumber - 1;
    const dayOffset = (planDayIndex - getTodayPlanIndex() + savedPlan.weeklyPlan.days.length) % savedPlan.weeklyPlan.days.length;
    if (isMealTrackedOnDate(currentMeal, safeFormatDate(dateForPlanOffset(dayOffset)))) {
      button.disabled = true;
      button.classList.add("is-disabled");
      button.textContent = "Swap Disabled";
      return;
    }
    button.disabled = true;
    button.textContent = "Swapping…";
    globalStatus.textContent = "";
    try {
      const response = await fetchWithTimeout(`${API_BASE}/plan/swap`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...accountAuthorizationHeaders() },
        body: JSON.stringify({ day: dayNumber, mealType })
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || `Could not swap this meal (${response.status}).`);
      const mealIndex = day.meals.findIndex(meal =>
        meal.mealType?.toLowerCase() === mealType.toLowerCase()
          || mealType === "Snacks" && meal.mealType?.toLowerCase() === "snack");
      if (mealIndex < 0) throw new Error("The saved plan could not be updated with this meal.");
      day.meals[mealIndex] = result;
      const card = mealGrid.querySelector(`.recommendation-meal-card[data-day="${dayNumber}"][data-meal-type="${mealType}"]`);
      if (card) {
        const planDayIndex = Number(day.day) ? Number(day.day) - 1 : dayNumber - 1;
        const dayOffset = (planDayIndex - getTodayPlanIndex() + savedPlan.weeklyPlan.days.length) % savedPlan.weeklyPlan.days.length;
        card.outerHTML = renderMealCard(day, dayOffset, mealType, planDayIndex);
      }
      const dailyCalories = (Array.isArray(day.meals) ? day.meals : Object.values(day.meals || {}))
        .reduce((total, meal) => total + mealNutritionValue(meal, "calories"), 0);
      const daySection = mealGrid.querySelector(`.recommendation-meal-card[data-day="${dayNumber}"][data-meal-type="${mealType}"]`)?.closest(".weekly-day-row");
      const subtotal = daySection?.querySelector(".weekly-day-header strong");
      if (subtotal) subtotal.textContent = `${dailyCalories.toLocaleString()} kcal`;
      localStorage.setItem(profileStorageKey, JSON.stringify(savedPlan));
    } catch (error) {
      globalStatus.textContent = error.message || "Could not swap this meal.";
      button.disabled = false;
      button.textContent = "Swap Meal";
    }
  }

  const recipeGrid = document.getElementById("recipe-grid");
  const recipeStatus = document.getElementById("recipe-status");
  const recipeSearch = document.getElementById("catalog-search");
  const recipeMealFilter = document.getElementById("catalog-meal-filter");
  const recipeDietFilter = document.getElementById("catalog-diet-filter");
  const recipeResetFilters = document.getElementById("catalog-reset-filters");
  const recipeDetailModal = document.getElementById("recipe-detail-modal");
  const recipeDetailContent = document.getElementById("recipe-detail-content");
  const recipeDetailStatus = document.getElementById("recipe-detail-status");
  const nutritionDate = document.getElementById("selected-date");
  const nutritionStatus = document.getElementById("status");
  const nutritionForm = document.getElementById("entry-form");
  const nutritionDialog = document.getElementById("meal-dialog");
  const nutritionEntries = document.getElementById("entries");
  const nutritionToast = document.getElementById("tracking-toast");
  const demoDayTabs = document.getElementById("demo-day-tabs");
  const demoMealGrid = document.getElementById("demo-meal-grid");
  const nutritionPlanStatus = document.getElementById("nutrition-plan-status");

  function todayDate() {
    return safeFormatDate(new Date());
  }

  let allRecipes = [];
  let recipesLoadPromise = null;
  let favoriteRecipeIds = new Set();
  let nutritionRequestId = 0;
  let weekEntries = [];
  let selectedPlanDay = (new Date().getDay() + 6) % 7;
  let selectedPlanTabIndex = 0;
  let nutritionPlan = null;
  let nutritionPlanStartDate = null;
  let lastValidNutritionDate = todayDate();
  let nutritionPlanLoaded = false;
  let nutritionPlanPromise = null;
  const loggedPlanMealKeys = new Set();
  let toastTimeout;
  let dailyGoal = 0;
  let editingTrackingEntryId = null;

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  }

  function renderFavoriteRecipes() {
    const list = document.getElementById("profile-favorite-recipes");
    if (!list) return;
    list.replaceChildren();
    if (!favoriteRecipeIds.size) {
      list.append(createElement("p", "favorite-recipes-empty", "No favorite recipes saved yet."));
      return;
    }
    favoriteRecipeIds.forEach(recipeId => {
      const recipe = allRecipes.find(candidate => String(candidate.id) === recipeId);
      const item = createElement("div", "favorite-recipe-item");
      const openButton = createElement("button", "favorite-recipe-open");
      openButton.type = "button";
      openButton.dataset.favoriteRecipeId = recipeId;
      openButton.disabled = !recipe;
      const image = createElement("img", "favorite-recipe-thumb");
      image.src = recipe?.image || recipe?.imageUrl || "assets/BG.jpeg";
      image.alt = "";
      image.loading = "lazy";
      image.addEventListener("error", () => { image.src = "assets/BG.jpeg"; }, { once: true });
      openButton.append(image, createElement("span", "favorite-recipe-title", recipe?.title || "Saved recipe unavailable"));
      const removeButton = createElement("button", "favorite-recipe-remove", "×");
      removeButton.type = "button";
      removeButton.dataset.removeFavoriteId = recipeId;
      removeButton.setAttribute("aria-label", `Remove ${recipe?.title || "recipe"} from favorites`);
      item.append(openButton, removeButton);
      list.append(item);
    });
  }

  async function loadUserFavorites() {
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      favoriteRecipeIds = new Set();
      renderFavoriteRecipes();
      return;
    }
    const response = await fetchWithTimeout(`${API_BASE}/users/favorites`, {
      headers: { Accept: "application/json", ...accountAuthorizationHeaders() }
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.error || `Could not load your favorite recipes (${response.status}).`);
    if (!Array.isArray(result) || result.some(recipeId => typeof recipeId !== "string")) {
      throw new Error("The account service returned invalid favorite recipes.");
    }
    favoriteRecipeIds = new Set(result);
    renderFavoriteRecipes();
    renderRecipeCatalog();
  }

  async function toggleFavoriteRecipe(recipeId, button) {
    if (!sessionStorage.getItem(AUTH_TOKEN_KEY)) {
      requireLogin("recipes");
      return;
    }
    const isFavorite = favoriteRecipeIds.has(recipeId);
    if (button) button.disabled = true;
    try {
      const response = await fetchWithTimeout(
        `${API_BASE}/users/favorites/${encodeURIComponent(recipeId)}`,
        {
          method: isFavorite ? "DELETE" : "POST",
          headers: { Accept: "application/json", ...accountAuthorizationHeaders() }
        }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || `Could not update favorites (${response.status}).`);
      if (!Array.isArray(result) || result.some(id => typeof id !== "string")) {
        throw new Error("The account service returned invalid favorite recipes.");
      }
      favoriteRecipeIds = new Set(result);
      renderRecipeCatalog();
      renderFavoriteRecipes();
    } catch (error) {
      console.error("Could not update favorite recipes.", error);
      globalStatus.textContent = error.message || "Could not update favorite recipes.";
      if (button) button.disabled = false;
    }
  }

  function renderRecipeCatalog() {
    const query = recipeSearch.value.trim().toLocaleLowerCase();
    const mealFilter = recipeMealFilter.value;
    const dietFilter = recipeDietFilter.value;
    const normalizeFilterValue = value => String(value || "").toLocaleLowerCase().replace(/[_\s]+/g, "-");
    const visible = allRecipes.filter(recipe => {
      const titleMatches = String(recipe.title || "").toLocaleLowerCase().includes(query);
      const mealType = normalizeFilterValue(recipe.mealType);
      const dietType = normalizeFilterValue(recipe.dietType);
      const mealMatches = mealFilter === "all" || mealType === mealFilter;
      const dietMatches = dietFilter === "all" || (
        dietFilter === "non-veg" ? ["non-veg", "nonvegetarian", "non-vegetarian"].includes(dietType) :
        dietFilter === "keto" ? ["keto", "ketogenic"].includes(dietType) :
        dietType === dietFilter
      );
      return titleMatches && mealMatches && dietMatches;
    });
    recipeResetFilters.hidden = !query && mealFilter === "all" && dietFilter === "all";
    recipeGrid.replaceChildren();
    if (!visible.length) {
      recipeGrid.append(createElement("p", "recipe-catalog-empty", allRecipes.length
        ? "No recipes found matching your search."
        : "There are no recipes in the catalog yet."));
      return;
    }
    visible.forEach(recipe => {
      const card = createElement("article", "recipe-catalog-card");
      const image = createElement("img", "recipe-catalog-image");
      image.src = recipe.image || recipe.imageUrl || "assets/BG.jpeg";
      image.alt = recipe.title || "Recipe";
      image.loading = "lazy";
      image.addEventListener("error", () => { image.src = "assets/BG.jpeg"; }, { once: true });
      const body = createElement("div", "recipe-catalog-card-body");
      const meta = createElement("p", "recipe-catalog-meta", `${recipe.mealType || "Meal"} · ${recipe.prepTime || "Time not specified"}`);
      const title = createElement("h2", "", recipe.title || "Untitled recipe");
      const nutrition = createElement("p", "recipe-catalog-nutrition",
        `${Number(recipe.calories || 0)} kcal · P ${Number(recipe.protein || 0)}g · C ${Number(recipe.carbs || 0)}g · F ${Number(recipe.fat || 0)}g`);
      const view = createElement("button", "button button-outline recipe-view-button", "View Recipe");
      view.type = "button";
      view.addEventListener("click", () => openRecipeDetail(recipe.id));
      const favorite = favoriteRecipeIds.has(String(recipe.id));
      const favoriteButton = createElement("button", `button recipe-favorite-button${favorite ? " is-favorite" : ""}`,
        `${favorite ? "♥" : "♡"} ${favorite ? "Favorited" : "Favorite"}`);
      favoriteButton.type = "button";
      favoriteButton.setAttribute("aria-pressed", String(favorite));
      favoriteButton.disabled = !recipe.id;
      favoriteButton.addEventListener("click", () => void toggleFavoriteRecipe(String(recipe.id), favoriteButton));
      const actions = createElement("div", "recipe-card-actions");
      actions.append(view, favoriteButton);
      body.append(meta, title, nutrition, actions);
      card.append(image, body);
      recipeGrid.append(card);
    });
  }

  async function loadRecipes() {
    if (recipesLoadPromise) return recipesLoadPromise;
    recipesLoadPromise = loadRecipeData();
    return recipesLoadPromise;
  }

  async function loadRecipeData() {
    recipeStatus.textContent = "Loading recipes…";
    try {
      const response = await fetchWithTimeout(`${API_BASE}/recipes`, {
        headers: { Authorization: `Bearer ${sessionStorage.getItem(AUTH_TOKEN_KEY)}` }
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401) {
        requireLogin("recipes");
        throw new Error(data?.error || "Please log in to browse recipes.");
      }
      if (!response.ok) throw new Error(data?.error || `Could not load recipes (${response.status}).`);
      if (!Array.isArray(data)) throw new Error("The recipe service returned an invalid catalog.");
      allRecipes = data;
      recipeStatus.textContent = `${data.length} recipes available`;
      renderRecipeCatalog();
    } catch (error) {
      console.error("Could not load the recipe catalog.", error);
      recipeStatus.textContent = error.message || "Could not load recipes.";
    } finally {
      try {
        await loadUserFavorites();
      } catch (error) {
        console.error("Could not load favorite recipes.", error);
        globalStatus.textContent = error.message || "Could not load favorite recipes.";
      }
      recipesLoadPromise = null;
    }
  }

  function renderRecipeDetail(recipe) {
    recipeDetailContent.replaceChildren();
    const image = createElement("img", "recipe-detail-image");
    image.src = recipe.image || recipe.imageUrl || "assets/BG.jpeg";
    image.alt = recipe.title || "Recipe";
    image.addEventListener("error", () => { image.src = "assets/BG.jpeg"; }, { once: true });
    const heading = createElement("div", "recipe-detail-heading");
    const recipeTitle = createElement("h2", "", recipe.title || "Recipe details");
    recipeTitle.id = "recipe-detail-title";
    heading.append(
      createElement("p", "eyebrow", `${recipe.mealType || "Recipe"} · ${recipe.dietType || "Flexible"}`),
      recipeTitle,
      createElement("p", "", recipe.description || `Preparation time: ${recipe.prepTime || "not specified"}`)
    );
    const macros = createElement("div", "recipe-detail-macros");
    [["Calories", `${Number(recipe.calories || 0)} kcal`], ["Protein", `${Number(recipe.protein || 0)} g`],
      ["Carbohydrates", `${Number(recipe.carbs || 0)} g`], ["Fat", `${Number(recipe.fat || 0)} g`]]
      .forEach(([label, value]) => macros.append(createElement("div", "", `${label}: ${value}`)));
    const ingredientsSection = createElement("section", "recipe-detail-section");
    ingredientsSection.append(createElement("h3", "", "Ingredients"));
    const ingredients = createElement("ul");
    const ingredientValues = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
    (ingredientValues.length ? ingredientValues : ["Ingredients have not been added."])
      .forEach(item => ingredients.append(createElement("li", "", item)));
    ingredientsSection.append(ingredients);
    const instructionsSection = createElement("section", "recipe-detail-section");
    instructionsSection.append(createElement("h3", "", "Cooking instructions"));
    const instructions = createElement("ol");
    const instructionValues = Array.isArray(recipe.instructions) ? recipe.instructions : [];
    (instructionValues.length ? instructionValues : ["Cooking instructions have not been added."])
      .forEach(item => instructions.append(createElement("li", "", item)));
    instructionsSection.append(instructions);
    const allergens = createElement("section", "recipe-detail-section");
    allergens.append(createElement("h3", "", "Allergen warnings"));
    const allergyList = Array.isArray(recipe.allergies) ? recipe.allergies.filter(Boolean) : [];
    allergens.append(createElement("p", "", allergyList.length ? allergyList.join(", ") : "No allergens listed."));
    recipeDetailContent.append(image, heading, macros, ingredientsSection, instructionsSection, allergens);
  }

  async function openRecipeDetail(recipeId) {
    recipeDetailStatus.textContent = "Loading recipe details…";
    recipeDetailModal.classList.add("is-open");
    recipeDetailModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    try {
      const response = await fetchWithTimeout(`${API_BASE}/recipes/${encodeURIComponent(recipeId)}`, {
        headers: { Authorization: `Bearer ${sessionStorage.getItem(AUTH_TOKEN_KEY)}` }
      });
      const recipe = await response.json().catch(() => null);
      if (response.status === 401) {
        closeRecipeDetail();
        requireLogin("recipes");
        throw new Error(recipe?.error || "Please log in to view this recipe.");
      }
      if (!response.ok) throw new Error(recipe?.error || `Could not load recipe details (${response.status}).`);
      renderRecipeDetail(recipe);
      recipeDetailStatus.textContent = "";
    } catch (error) {
      console.error("Could not load recipe details.", error);
      recipeDetailStatus.textContent = error.message || "Could not load recipe details.";
    }
  }

  function closeRecipeDetail() {
    recipeDetailModal.classList.remove("is-open");
    recipeDetailModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function requireLogin(nextPage) {
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(ACCOUNT_KEY);
    favoriteRecipeIds = new Set();
    renderFavoriteRecipes();
    renderRecipeCatalog();
    window.dispatchEvent(new Event("eatwell:auth-state"));
    pendingAuthPage = nextPage;
    notifyViewChange("home");
    openAuth("login");
  }

  recipeSearch.addEventListener("input", renderRecipeCatalog);
  recipeMealFilter.addEventListener("change", renderRecipeCatalog);
  recipeDietFilter.addEventListener("change", renderRecipeCatalog);
  recipeResetFilters.addEventListener("click", () => {
    recipeSearch.value = "";
    recipeMealFilter.value = "all";
    recipeDietFilter.value = "all";
    renderRecipeCatalog();
    recipeSearch.focus();
  });
  recipeDetailModal.querySelectorAll("[data-close-recipe]").forEach(button => button.addEventListener("click", closeRecipeDetail));
  recipeDetailModal.addEventListener("click", event => {
    if (event.target === recipeDetailModal) closeRecipeDetail();
  });
  const favoriteRecipesList = document.getElementById("profile-favorite-recipes");
  favoriteRecipesList?.addEventListener("click", event => {
    const removeButton = event.target.closest("[data-remove-favorite-id]");
    if (removeButton) {
      void toggleFavoriteRecipe(removeButton.dataset.removeFavoriteId, removeButton);
      return;
    }
    const openButton = event.target.closest("[data-favorite-recipe-id]");
    if (!openButton || openButton.disabled) return;
    const recipeId = openButton.dataset.favoriteRecipeId;
    notifyViewChange("recipes");
    window.scrollTo({ top: 0, behavior: "smooth" });
    void openRecipeDetail(recipeId);
  });

  function openQuiz() {
    open();
  }

  function showPlanOverwriteModal(action = "new-plan") {
    planConfirmationAction = action;
    planOverwriteFocusTarget = document.activeElement;
    const deleting = action === "delete-plan";
    planOverwriteTitle.textContent = deleting
      ? "Delete Meal Plan?"
      : "You Already Have an Active Plan";
    planOverwriteMessage.textContent = deleting
      ? "Are you sure you want to delete your active meal plan? This will remove your current 7-day meal plan and reset your daily nutrition tracking."
      : "You already have a personalized meal plan active. Generating a new plan will permanently delete your existing plan and nutrition logs. Do you want to continue?";
    planOverwriteConfirm.textContent = deleting ? "Delete Plan" : "Get New Plan";
    planOverwriteConfirm.classList.toggle("is-delete-action", deleting);
    planOverwriteConfirm.disabled = false;
    planOverwriteModal.hidden = false;
    planOverwriteModal.classList.add("is-open");
    planOverwriteModal.setAttribute("aria-hidden", "false");
    planOverwriteCancel.focus();
  }

  function closePlanOverwriteModal() {
    planOverwriteModal.classList.remove("is-open");
    planOverwriteModal.setAttribute("aria-hidden", "true");
    planOverwriteModal.hidden = true;
    if (planOverwriteFocusTarget instanceof HTMLElement && !planOverwriteFocusTarget.hidden) {
      planOverwriteFocusTarget.focus();
    }
    planOverwriteFocusTarget = null;
  }

  planOverwriteCancel.addEventListener("click", closePlanOverwriteModal);
  planOverwriteConfirm.addEventListener("click", async () => {
    if (planConfirmationAction !== "delete-plan") {
      closePlanOverwriteModal();
      openQuiz();
      return;
    }
    planOverwriteConfirm.disabled = true;
    planOverwriteConfirm.textContent = "Deleting…";
    try {
      await requestNutrition(`${API_BASE}/plan/user`, { method: "DELETE" });
      savedPlan = null;
      mealPlanTrackingEntries = [];
      mealPlanTrackingLoaded = false;
      mealPlanTrackingRequestId++;
      todayTrackingEntries = [];
      weekEntries = [];
      loggedPlanMealKeys.clear();
      nutritionPlan = null;
      nutritionPlanStartDate = null;
      nutritionPlanLoaded = true;
      nutritionPlanPromise = null;
      clearCachedNutritionGoal();
      updateNutritionGoal(0);
      updateNutritionDateBounds();
      demoDayTabs.replaceChildren();
      delete demoDayTabs.dataset.planStartDate;
      planLoading.hidden = true;
      planContent.hidden = true;
      planEmpty.hidden = false;
      deletePlanButton.hidden = true;
      nutritionPlanStatus.textContent = "No weekly plan found yet. Take the meal plan quiz to generate yours.";
      nutritionPlanStatus.classList.remove("is-error");
      renderNutritionWeeklyPlan();
      const selectedDate = nutritionDate.value || todayDate();
      renderNutritionDashboardData(selectedDate, getNutritionWeekDates(selectedDate));
      globalStatus.textContent = "Your meal plan and nutrition tracking history have been deleted.";
      planOverwriteFocusTarget = document.getElementById("results-home");
      closePlanOverwriteModal();
    } catch (error) {
      console.error("Could not delete the meal plan.", error);
      globalStatus.textContent = error.message || "Could not delete your meal plan.";
      planOverwriteConfirm.disabled = false;
      planOverwriteConfirm.textContent = "Delete Plan";
    }
  });
  deletePlanButton.addEventListener("click", () => showPlanOverwriteModal("delete-plan"));
  planOverwriteModal.addEventListener("click", event => {
    if (event.target === planOverwriteModal) closePlanOverwriteModal();
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && !planOverwriteModal.hidden) closePlanOverwriteModal();
  });

  async function openQuizWithPlanConfirmation() {
    if (!sessionStorage.getItem(AUTH_TOKEN_KEY)) {
      openQuiz();
      return;
    }
    try {
      const response = await fetchWithTimeout(`${API_BASE}/plan/user`, {
        headers: { Accept: "application/json", ...accountAuthorizationHeaders() }
      });
      if (response.status !== 204 && !response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || `Could not check your active meal plan (${response.status}).`);
      }
      const existingPlan = response.status !== 204
        ? await response.json().catch(() => null)
        : null;
      const hasActivePlan = Array.isArray(existingPlan?.plan?.days)
        && existingPlan.plan.days.length === 7;
      if (hasActivePlan) {
        showPlanOverwriteModal();
        return;
      }
      openQuiz();
    } catch (error) {
      console.error("Could not check for an existing meal plan before opening the quiz.", error);
      globalStatus.textContent = error.message || "Could not check your active meal plan.";
    }
  }

  function setAuthMode(mode) {
    authMode = mode === "signup" ? "signup" : "login";
    const signup = authMode === "signup";
    authError.textContent = "";
    if (authErrorTimeout) clearTimeout(authErrorTimeout);
    document.getElementById("auth-title").textContent = signup ? "Create your account" : "Welcome back";
    document.getElementById("auth-description").textContent = signup
      ? "Create an account to continue to your personal meal plan."
      : "Log in or create an account to continue to your personal meal plan.";
    document.getElementById("auth-submit").textContent = signup ? "Create account" : "Login";
    document.getElementById("auth-switch-text").textContent = signup ? "Already have an account?" : "New to EatWell?";
    document.getElementById("auth-switch").textContent = signup ? "Login" : "Sign Up";
    document.getElementById("auth-switch").dataset.authMode = signup ? "login" : "signup";
    document.getElementById("auth-name-field").hidden = !signup;
    document.getElementById("auth-mobile-field").hidden = !signup;
    authForm.elements.name.required = signup;
    authForm.elements.mobileNumber.required = signup;
    authForm.elements.password.autocomplete = signup ? "new-password" : "current-password";
    authSubmit.textContent = signup ? "Create account" : "Login";
    authModal.querySelectorAll(".auth-tab").forEach(tab => {
      const active = tab.dataset.authMode === authMode;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
  }

  function openAuth(mode = "login") {
    setAuthMode(mode);
    authModal.classList.add("is-open");
    authModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    authModal.querySelector("input:not([type=hidden])")?.focus();
  }

  function closeAuth() {
    authModal.classList.remove("is-open");
    authModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (authErrorTimeout) clearTimeout(authErrorTimeout);
    authError.textContent = "";
  }

  async function authRequest(path, payload) {
    const endpoint = `${API_BASE}/users${path}`;
    let response;
    try {
      response = await fetchWithTimeout(endpoint, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch (error) {
      console.error(`Could not reach ${endpoint}.`, error);
      throw new Error(`Could not connect to ${endpoint}. Confirm the backend is running and open EatWell from http://localhost (not as a file).`);
    }
    let result = null;
    if (response.status !== 204) {
      const responseText = await response.text();
      if (responseText) {
        try {
          result = JSON.parse(responseText);
        } catch (error) {
          console.error(`The account service returned invalid JSON from ${endpoint}.`, error);
          throw new Error(`The account service returned an invalid response (${response.status}).`);
        }
      }
    }
    if (!response.ok) {
      throw new Error(result?.error || result?.message || `Account request failed (${response.status}).`);
    }
    return result;
  }

  authForm.addEventListener("submit", async event => {
    event.preventDefault();
    authError.textContent = "";
    if (authErrorTimeout) clearTimeout(authErrorTimeout);
    const values = Object.fromEntries(new FormData(authForm));
    if (authMode === "signup" && !/^[0-9]{10}$/.test(values.mobileNumber || "")) {
      authError.textContent = "Mobile number must be exactly 10 digits (e.g., 0712345678).";
      authErrorTimeout = setTimeout(() => { authError.textContent = ""; }, 4000);
      signupMobileInput.focus();
      return;
    }
    authSubmit.disabled = true;
    authSubmit.textContent = authMode === "signup" ? "Creating account…" : "Logging in…";
    try {
      if (authMode === "login" && values.email.trim().toLowerCase() === "admin@eatwell.com") {
        const endpoint = `${API_BASE}/admin/login`;
        let response;
        try {
          response = await fetchWithTimeout(endpoint, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify({ email: values.email.trim(), password: values.password })
          });
        } catch (error) {
          console.error("Could not reach the admin account service.", error);
          throw new Error("Could not connect to the account service. Confirm the backend is running.");
        }
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error || `Admin login failed (${response.status}).`);
        if (!result?.token || result.role !== "ROLE_ADMIN") {
          throw new Error("The admin service returned an invalid login response.");
        }
        sessionStorage.setItem(ADMIN_TOKEN_KEY, result.token);
        sessionStorage.setItem(ROLE_KEY, result.role);
        window.dispatchEvent(new Event("eatwell:auth-state"));
        authForm.reset();
        openQuizAfterAuth = false;
        pendingAuthPage = null;
        closeAuth();
        window.dispatchEvent(new CustomEvent("eatwell:view-change", { detail: { page: "admin" } }));
        return;
      }
      if (authMode === "signup") {
        await authRequest("/register", {
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          mobileNumber: values.mobileNumber.trim()
        });
      }
      const result = await authRequest("/login", {
        email: values.email.trim(),
        password: values.password
      });
      if (!result?.token || !result.user) throw new Error("The account service returned an invalid login response.");
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      sessionStorage.removeItem(ROLE_KEY);
      sessionStorage.setItem(AUTH_TOKEN_KEY, result.token);
      localStorage.setItem(ACCOUNT_KEY, JSON.stringify(result.user));
      clearCachedNutritionGoal();
      updateNutritionGoal(0);
      window.dispatchEvent(new Event("eatwell:auth-state"));
      const continueToQuiz = openQuizAfterAuth;
      openQuizAfterAuth = false;
      authForm.reset();
      closeAuth();
      if (continueToQuiz) void openQuizWithPlanConfirmation();
      else if (pendingAuthPage) {
        const nextPage = pendingAuthPage;
        pendingAuthPage = null;
        notifyViewChange(nextPage);
      }
    } catch (error) {
      authError.textContent = error.message || "Could not sign in. Please try again.";
      authErrorTimeout = setTimeout(() => {
        authError.textContent = "";
      }, 4000);
    } finally {
      authSubmit.disabled = false;
      authSubmit.textContent = authMode === "signup" ? "Create account" : "Login";
    }
  });

  authModal.querySelectorAll("[data-auth-mode]").forEach(button => {
    button.addEventListener("click", () => setAuthMode(button.dataset.authMode));
  });
  window.addEventListener("eatwell:auth-open", event => {
    pendingAuthPage = event.detail?.nextPage || null;
    openQuizAfterAuth = false;
    openAuth(event.detail?.mode || "login");
    window.EATWELL_PENDING_AUTH = null;
  });
  authModal.querySelectorAll("[data-auth-close]").forEach(button => button.addEventListener("click", () => {
    openQuizAfterAuth = false;
    closeAuth();
  }));
  authModal.addEventListener("click", event => {
    if (event.target === authModal) {
      openQuizAfterAuth = false;
      closeAuth();
    }
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && authModal.classList.contains("is-open")) {
      openQuizAfterAuth = false;
      closeAuth();
    }
  });
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-open-quiz]");
    if (!button) return;
    if (sessionStorage.getItem(AUTH_TOKEN_KEY)) {
      event.preventDefault();
      void openQuizWithPlanConfirmation();
      return;
    }
    event.preventDefault();
    openQuizAfterAuth = true;
    openAuth("login");
  });
  window.addEventListener("eatwell:logout-request", async () => {
    if (sessionStorage.getItem(ROLE_KEY) === "ROLE_ADMIN") {
      const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);
      if (token) {
        try {
          const response = await fetchWithTimeout(`${API_BASE}/admin/logout`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` }
          });
          if (!response.ok) throw new Error(`Admin logout failed (${response.status}).`);
        } catch (error) {
          console.error("The admin session could not be closed on the server.", error);
        }
      }
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      sessionStorage.removeItem(ROLE_KEY);
      window.dispatchEvent(new Event("eatwell:auth-state"));
      window.dispatchEvent(new CustomEvent("eatwell:view-change", { detail: { page: "home" } }));
      return;
    }
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      try {
        const response = await fetchWithTimeout(`${API_BASE}/users/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) throw new Error(`Logout failed (${response.status}).`);
      } catch (error) {
        console.error("The server session could not be closed.", error);
      }
    }
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(ACCOUNT_KEY);
    favoriteRecipeIds = new Set();
    renderFavoriteRecipes();
    renderRecipeCatalog();
    clearCachedNutritionGoal();
    updateNutritionGoal(0);
    nutritionPlan = null;
    nutritionPlanLoaded = false;
    window.dispatchEvent(new Event("eatwell:auth-state"));
  });
  if (location.hash === "#login" || location.hash === "#signup") {
    openAuth(location.hash === "#signup" ? "signup" : "login");
  }
  document.getElementById("results-home").addEventListener("click", event => {
    event.preventDefault();
    notifyViewChange("home");
  });
  document.querySelectorAll("#profile-view [data-page]").forEach(button => {
    button.addEventListener("click", () => notifyViewChange(button.dataset.page));
  });
  window.addEventListener("eatwell:view-change", event => {
    const page = event.detail?.page;
    if (page === "home") {
      void loadHomeComponents().catch(error => {
        console.error("Could not load the Home page sections.", error);
        globalStatus.textContent = error.message || "Could not load the Home page content.";
      });
    }
    if (page === "meal-plan") {
      if (skipNextPlanLoad) skipNextPlanLoad = false;
      else loadUserPlan();
      void refreshTodayTracking();
    }
    if (page === "recipes") {
      loadRecipes();
    }
    if (page === "profile") loadUserProfile();
    if (page === "nutrition") {
      nutritionPlanLoaded = false;
      updateNutritionGoal(0);
      nutritionDate.value = todayDate();
      lastValidNutritionDate = todayDate();
      renderNutritionDashboard();
      void refreshTodayTracking();
    }
  });
  window.addEventListener("eatwell:about-request", () => {
    void loadHomeComponents().then(() => {
      document.getElementById("about-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }).catch(error => {
      console.error("Could not navigate to the About section.", error);
      globalStatus.textContent = error.message || "Could not open the About section.";
    });
  });
  window.addEventListener("eatwell:nutrition-plan-updated", event => {
    const profileResult = event.detail;
    if (!profileResult?.weeklyPlan?.days?.length) return;
    nutritionPlan = {
      plan: profileResult.weeklyPlan,
      targetCalories: profileResult.nutrition?.calories ?? profileResult.weeklyPlan.targetCalories
    };
    const planStartDate = profileResult.startDate || profileResult.weeklyPlan.startDate;
    nutritionPlanStartDate = planStartDate ? safeFormatDate(planStartDate) : todayDate();
    updateNutritionDateBounds();
    selectNutritionDate(nutritionPlanStartDate);
    nutritionPlanLoaded = true;
    nutritionPlanPromise = null;
    updateNutritionGoal(nutritionPlan.targetCalories);
    nutritionPlanStatus.textContent = "";
    nutritionPlanStatus.classList.remove("is-error");
    renderNutritionWeeklyPlan();
  });
  window.addEventListener("eatwell:tracking-updated", event => {
    if (event.detail?.date && nutritionDate) nutritionDate.value = safeFormatDate(event.detail.date);
    renderNutritionDashboard();
    void refreshTodayTracking();
  });
  if (window.EATWELL_PENDING_AUTH) {
    pendingAuthPage = window.EATWELL_PENDING_AUTH.nextPage || null;
    openAuth(window.EATWELL_PENDING_AUTH.mode || "login");
    window.EATWELL_PENDING_AUTH = null;
  }
  if (document.body.dataset.page === "recipes") loadRecipes();
  if (document.body.dataset.page === "home") {
    void loadHomeComponents().catch(error => {
      console.error("Could not load the Home page sections.", error);
      globalStatus.textContent = error.message || "Could not load the Home page content.";
    });
  }
  if (document.body.dataset.page === "meal-plan") loadUserPlan();
  if (document.body.dataset.page === "profile") loadUserProfile();
  if (!sessionStorage.getItem(AUTH_TOKEN_KEY)) {
    clearCachedNutritionGoal();
    updateNutritionGoal(0);
  }
  initializeNutritionDashboard();
  if (document.body.dataset.page === "nutrition") renderNutritionDashboard();
  if (sessionStorage.getItem(AUTH_TOKEN_KEY)) void refreshTodayTracking();

  window.setInterval(() => {
    const today = currentDateString();
    if (today === lastRenderedToday) return;
    updateMealPlanCurrentDate();
    if (savedPlan) {
      renderMeals();
      void refreshMealPlanTracking();
    }
    if (nutritionDate && nutritionDate.value !== todayDate()) {
      nutritionDate.value = todayDate();
      nutritionForm.elements.date.value = todayDate();
      void renderNutritionDashboard();
    }
  }, 60_000);

  function setProfileText(id, value, fallback = "Not added") {
    const element = document.getElementById(id);
    if (element) element.textContent = value == null || value === "" ? fallback : String(value);
  }

  function populateProfile(user, savedPlan) {
    const profile = savedPlan?.profile || {};
    const nutrition = savedPlan?.nutrition || {};
    const hasQuizData = Boolean(savedPlan?.quizInputs);
    const name = user.name || "Your profile";
    const goalLabels = {
      "get-fit": "Get fit",
      "lose-weight": "Lose weight",
      "healthy-habits": "Develop healthy habits",
      "well-being": "Improve overall well-being",
      lose: "Lose weight",
      gain: "Gain weight",
      maintain: "Maintain weight"
    };
    const activityLabels = {
      sedentary: "Mostly sitting",
      light: "A little movement",
      moderate: "Regular movement",
      active: "Very active",
      very_active: "On the go"
    };
    setProfileText("profile-name", name);
    setProfileText("profile-email", user.email, "");
    setProfileText("profile-mobile", user.mobileNumber, "Mobile number not provided");
    setProfileText("profile-avatar", name.trim().charAt(0).toUpperCase() || "E");
    const age = profile.ageRange ? `${profile.ageRange} years` : profile.age != null ? `${profile.age} years` : null;
    setProfileText("profile-age", age);
    setProfileText("profile-gender", profile.gender ? `${profile.gender.charAt(0).toUpperCase()}${profile.gender.slice(1)}` : null);
    setProfileText("profile-height", profile.height != null ? `${profile.height} cm` : null);
    setProfileText("profile-weight", profile.weight != null ? `${profile.weight} kg` : null);
    setProfileText("profile-activity", activityLabels[profile.activity] || profile.activity?.replaceAll("_", " "));
    setProfileText("profile-goal", goalLabels[profile.goal] || profile.goal?.replaceAll("-", " "));
    setProfileText("profile-calories", nutrition.calories ? `${Number(nutrition.calories).toLocaleString()} kcal / day` : null, "Not calculated");
    setProfileText("profile-plan-mode", savedPlan?.planMode, "Not specified");
    setProfileText("profile-diet", Array.isArray(profile.dietary) && profile.dietary.length ? profile.dietary.join(", ") : null, "Not specified");
    setProfileText("profile-allergies", Array.isArray(profile.allergies) && profile.allergies.length ? profile.allergies.join(", ") : null, "Not specified");
    setProfileText("profile-goals", Array.isArray(profile.goals) && profile.goals.length ? profile.goals.map(goal => goalLabels[goal] || goal).join(", ") : null, "Not specified");
    document.getElementById("profile-quiz-prompt").hidden = hasQuizData;
    setProfileText("profile-meal-plan-title", savedPlan?.weeklyPlan?.days?.length === 7 ? `Your ${savedPlan.planMode || "personalized"} plan is ready` : null);
    setProfileText("profile-meal-plan-summary", savedPlan?.weeklyPlan?.days?.length === 7
      ? `${Number(nutrition.calories || 0).toLocaleString()} kcal daily target · 7 days of meals`
      : null, "Complete the quiz to create a personalized weekly plan.");
  }

  function openProfileEdit() {
    if (!currentProfileUser) {
      globalStatus.textContent = "Your profile is still loading. Please try again in a moment.";
      return;
    }
    profileEditFocusTarget = document.activeElement;
    profileEditError.textContent = "";
    profileEditForm.elements.name.value = currentProfileUser.name || "";
    profileEditForm.elements.mobileNumber.value = currentProfileUser.mobileNumber || "";
    profileEditModal.classList.add("is-open");
    profileEditModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    profileEditForm.elements.name.focus();
  }

  function closeProfileEdit() {
    profileEditModal.classList.remove("is-open");
    profileEditModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (profileEditFocusTarget instanceof HTMLElement && !profileEditFocusTarget.hidden) {
      profileEditFocusTarget.focus();
    }
    profileEditFocusTarget = null;
  }

  profileEditForm.addEventListener("submit", async event => {
    event.preventDefault();
    profileEditError.textContent = "";
    profileEditSubmit.disabled = true;
    profileEditSubmit.textContent = "Saving…";
    const values = Object.fromEntries(new FormData(profileEditForm));
    try {
      const response = await fetchWithTimeout(`${API_BASE}/users/profile`, {
        method: "PUT",
        headers: { Accept: "application/json", "Content-Type": "application/json", ...accountAuthorizationHeaders() },
        body: JSON.stringify({ name: values.name, mobileNumber: values.mobileNumber })
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || `Could not update your profile (${response.status}).`);
      if (!result?.name || !result?.mobileNumber) throw new Error("The account service returned an invalid profile response.");

      currentProfileUser = { ...currentProfileUser, ...result };
      setProfileText("profile-name", result.name);
      setProfileText("profile-mobile", result.mobileNumber, "Mobile number not provided");
      setProfileText("profile-avatar", result.name.trim().charAt(0).toUpperCase() || "E");
      try {
        const account = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null");
        if (account && typeof account === "object") {
          localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ ...account, name: result.name, mobileNumber: result.mobileNumber }));
        }
      } catch (error) {
        console.error("Could not update the cached account details.", error);
      }
      closeProfileEdit();
      globalStatus.textContent = "Your profile has been updated.";
    } catch (error) {
      console.error("Could not update profile details.", error);
      profileEditError.textContent = error.message || "Could not update your profile. Please try again.";
    } finally {
      profileEditSubmit.disabled = false;
      profileEditSubmit.textContent = "Save changes";
    }
  });
  profileEditModal.querySelectorAll("[data-profile-edit-close]").forEach(button => {
    button.addEventListener("click", closeProfileEdit);
  });
  profileEditModal.addEventListener("click", event => {
    if (event.target === profileEditModal) closeProfileEdit();
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && profileEditModal.classList.contains("is-open")) closeProfileEdit();
  });
  profileDeleteAccountButton.addEventListener("click", async () => {
    if (!window.confirm("Delete your EatWell account permanently? Your meal plan and nutrition history will also be deleted. This cannot be undone.")) return;
    profileEditError.textContent = "";
    profileDeleteAccountButton.disabled = true;
    profileDeleteAccountButton.textContent = "Deleting account…";
    try {
      const response = await fetchWithTimeout(`${API_BASE}/users/profile`, {
        method: "DELETE",
        headers: { Accept: "application/json", ...accountAuthorizationHeaders() }
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || `Could not delete your account (${response.status}).`);
      }

      sessionStorage.removeItem(AUTH_TOKEN_KEY);
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      sessionStorage.removeItem(ROLE_KEY);
      localStorage.removeItem(ACCOUNT_KEY);
      localStorage.removeItem(profileStorageKey);
      favoriteRecipeIds = new Set();
      renderFavoriteRecipes();
      renderRecipeCatalog();
      currentProfileUser = null;
      savedPlan = null;
      todayTrackingEntries = [];
      mealPlanTrackingEntries = [];
      mealPlanTrackingLoaded = false;
      weekEntries = [];
      loggedPlanMealKeys.clear();
      nutritionPlan = null;
      nutritionPlanStartDate = null;
      nutritionPlanLoaded = false;
      nutritionPlanPromise = null;
      planContent.hidden = true;
      planEmpty.hidden = false;
      deletePlanButton.hidden = true;
      closeProfileEdit();
      updateNutritionGoal(0);
      renderNutritionDashboard();
      window.dispatchEvent(new Event("eatwell:auth-state"));
      notifyViewChange("home");
      globalStatus.textContent = "Your account and associated data have been deleted.";
    } catch (error) {
      console.error("Could not delete the account.", error);
      profileEditError.textContent = error.message || "Could not delete your account. Please try again.";
    } finally {
      profileDeleteAccountButton.disabled = false;
      profileDeleteAccountButton.textContent = "Delete Account";
    }
  });

  async function loadUserProfile() {
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      window.dispatchEvent(new CustomEvent("eatwell:auth-open", { detail: { mode: "login", nextPage: "profile" } }));
      return;
    }
    try {
      const response = await fetchWithTimeout(`${API_BASE}/users/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const user = await response.json().catch(() => null);
      if (!response.ok) throw new Error(user?.error || `Could not load your profile (${response.status}).`);
      if (!user?.id || !user?.name) throw new Error("The account service returned an invalid profile response.");
      currentProfileUser = user;
      await loadRecipes();
      try {
        const planResponse = await fetchWithTimeout(`${API_BASE}/plan/user`, {
          headers: { Accept: "application/json", ...accountAuthorizationHeaders() }
        });
        if (planResponse.status === 204) {
          populateProfile(user, null);
          return;
        }
        const result = await planResponse.json().catch(() => null);
        if (!planResponse.ok) throw new Error(result?.error || `Could not load saved quiz details (${planResponse.status}).`);
        if (!result || typeof result !== "object") throw new Error("The meal service returned invalid saved quiz details.");
        const profile = result.quizInputs && typeof result.quizInputs === "object" ? result.quizInputs : {};
        profile.dietary = result.dietaryPreferences ?? profile.dietary ?? [];
        profile.allergies = result.allergies ?? profile.allergies ?? [];
        const savedPlan = {
          quizInputs: result.quizInputs,
          profile,
          nutrition: { calories: result.targetCalories || result.plan?.targetCalories },
          planMode: profile.planMode,
          weeklyPlan: result.plan
        };
        populateProfile(user, savedPlan);
      } catch (error) {
        console.error("Could not load saved quiz details.", error);
        globalStatus.textContent = error.message || "Could not load saved quiz details.";
        populateProfile(user, null);
        document.getElementById("profile-quiz-prompt").hidden = true;
      }
    } catch (error) {
      console.error("Could not load account profile.", error);
      sessionStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(ACCOUNT_KEY);
      window.dispatchEvent(new Event("eatwell:auth-state"));
      pendingAuthPage = "profile";
      openAuth("login");
      document.body.dataset.page = "home";
      notifyViewChange("home");
    }

  }

  function clearCachedNutritionGoal() {
    try {
      const saved = JSON.parse(localStorage.getItem(profileStorageKey) || "null");
      if (!saved || typeof saved !== "object") return;
      delete saved.weeklyPlan;
      saved.nutrition = {
        ...(saved.nutrition || {}),
        calories: 0,
        macros: { protein: 0, carbs: 0, fat: 0 }
      };
      localStorage.setItem(profileStorageKey, JSON.stringify(saved));
    } catch (error) {
      console.error("Could not clear the cached nutrition goal.", error);
    }
  }

  function nutritionDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function addNutritionDateDays(dateString, days) {
    const date = dateFromString(dateString);
    if (!date) throw new Error("Choose a valid date to view your meal plan.");
    date.setDate(date.getDate() + days);
    return nutritionDateString(date);
  }

  function nutritionPlanDateRange() {
    if (!nutritionPlanStartDate) return null;
    return {
      start: nutritionPlanStartDate,
      end: addNutritionDateDays(nutritionPlanStartDate, 6)
    };
  }

  function updateNutritionDateBounds() {
    const range = nutritionPlanDateRange();
    if (!range) {
      nutritionDate.removeAttribute("min");
      nutritionDate.removeAttribute("max");
      return;
    }
    nutritionDate.min = range.start;
    nutritionDate.max = range.end;
  }

  function selectNutritionDate(date) {
    const range = nutritionPlanDateRange();
    if (range && (date < range.start || date > range.end)) return false;
    nutritionDate.value = date;
    nutritionForm.elements.date.value = date;
    lastValidNutritionDate = date;
    const selectedDate = dateFromString(date);
    if (selectedDate && range) {
      const startDate = dateFromString(range.start);
      const selectedUtcDay = Date.UTC(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const startUtcDay = Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
      selectedPlanTabIndex = Math.round((selectedUtcDay - startUtcDay) / 86_400_000);
      selectedPlanDay = ((startDate.getDay() + 6) % 7 + selectedPlanTabIndex) % 7;
    } else if (selectedDate) {
      selectedPlanTabIndex = 0;
      selectedPlanDay = (selectedDate.getDay() + 6) % 7;
    }
    return true;
  }

  function handleNutritionDateChange() {
    const selectedDate = nutritionDate.value;
    const range = nutritionPlanDateRange();
    if (!dateFromString(selectedDate) || (range && (selectedDate < range.start || selectedDate > range.end))) {
      window.alert("Please select a date within your active meal plan week");
      nutritionDate.value = lastValidNutritionDate;
      nutritionForm.elements.date.value = lastValidNutritionDate;
      return;
    }
    selectNutritionDate(selectedDate);
    renderNutritionWeeklyPlan();
    void renderNutritionDashboard();
  }

  function dateFromString(value) {
    const match = typeof value === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
      ? date
      : null;
  }

  function getNutritionWeekDates(dateString) {
    const selected = dateFromString(dateString);
    if (!selected) throw new Error("Choose a valid date to view nutrition tracking.");
    selected.setDate(selected.getDate() - ((selected.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(selected);
      date.setDate(selected.getDate() + index);
      return nutritionDateString(date);
    });
  }

  function roundNutrition(value) {
    return Math.round(Number(value) || 0);
  }

  function totalsForNutrition(rows) {
    return rows.reduce((totals, row) => ({
      calories: totals.calories + Number(row.calories || 0),
      protein: totals.protein + Number(row.protein || 0),
      carbs: totals.carbs + Number(row.carbs || 0),
      fat: totals.fat + Number(row.fat || 0)
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }

  async function requestNutrition(url, options = {}) {
    let response;
    try {
      response = await fetchWithTimeout(url, {
        ...options,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...accountAuthorizationHeaders(),
          ...(options.headers || {})
        }
      });
    } catch (error) {
      throw new Error(error.message === "The request timed out. Please try again."
        ? error.message
        : "The nutrition API could not be reached.");
    }
    let data = null;
    if (response.status !== 204) {
      const text = await response.text();
      if (text) {
        try {
          data = JSON.parse(text);
        } catch (error) {
          throw new Error(`The nutrition API returned an invalid response (${response.status}).`);
        }
      }
    }
    if (!response.ok) throw new Error(data?.message || data?.error || `Nutrition request failed (${response.status}).`);
    return data;
  }

  function sameTrackingEntry(first, second) {
    if (first.id && second.id && first.id === second.id) return true;
    return first.date === second.date
      && String(first.meal || "").toLocaleLowerCase() === String(second.meal || "").toLocaleLowerCase()
      && String(first.food || "").trim().toLocaleLowerCase() === String(second.food || "").trim().toLocaleLowerCase()
      && (!first.recipeId || !second.recipeId || String(first.recipeId) === String(second.recipeId));
  }

  function normalizeTrackingEntry(entry) {
    return { ...entry, date: safeFormatDate(entry.date) };
  }

  function replaceTrackedEntry(entry) {
    const replace = entries => entries.map(existing => existing.id === entry.id ? entry : existing);
    weekEntries = replace(weekEntries);
    todayTrackingEntries = replace(todayTrackingEntries);
    mealPlanTrackingEntries = replace(mealPlanTrackingEntries);
  }

  function mergeTrackedEntry(entry) {
    if (!entry) return;
    entry = normalizeTrackingEntry(entry);
    mealPlanTrackingEntries = mealPlanTrackingEntries.filter(existing => !sameTrackingEntry(existing, entry));
    mealPlanTrackingEntries.push(entry);
    if (savedPlan) renderMeals();
    if (entry.date === todayDate()) {
      todayTrackingEntries = todayTrackingEntries.filter(existing => !sameTrackingEntry(existing, entry));
      todayTrackingEntries.push(entry);
    }
    weekEntries = weekEntries.filter(existing => !sameTrackingEntry(existing, entry));
    weekEntries.push(entry);
    if (nutritionDate?.value === entry.date) {
      renderNutritionDashboardData(entry.date, getNutritionWeekDates(entry.date));
    }
    renderNutritionWeeklyPlan();
  }

  async function refreshTodayTracking() {
    const userId = activeUserId();
    if (!userId || !sessionStorage.getItem(AUTH_TOKEN_KEY)) return;
    const requestId = ++todayTrackingRequestId;
    try {
      const entries = await requestNutrition(`${API_BASE}/tracking?${trackingQuery(todayDate())}`);
      if (!Array.isArray(entries)) throw new Error("The tracking service returned an invalid daily log.");
      if (requestId !== todayTrackingRequestId) return;
      todayTrackingEntries = entries.map(normalizeTrackingEntry);
      mealPlanTrackingEntries = mealPlanTrackingEntries
        .filter(entry => safeFormatDate(entry.date) !== todayDate())
        .concat(todayTrackingEntries);
      weekEntries = weekEntries.filter(entry => safeFormatDate(entry.date) !== todayDate()).concat(todayTrackingEntries);
      if (savedPlan) renderMeals();
      renderNutritionWeeklyPlan();
      if (nutritionDate?.value === todayDate()) {
        renderNutritionDashboardData(todayDate(), getNutritionWeekDates(todayDate()));
      }
    } catch (error) {
      console.error("Could not refresh today's nutrition tracking entries.", error);
      if (requestId === todayTrackingRequestId) {
        setNutritionStatus(error.message || "Could not refresh today's food log.", true);
      }
    }
  }

  function updateNutritionGoal(target) {
    const value = Number(target);
    dailyGoal = Number.isFinite(value) && value > 0 ? value : 0;
    document.getElementById("calorie-goal").textContent = dailyGoal.toLocaleString();
    document.getElementById("weekly-goal-legend").textContent = `Daily goal · ${dailyGoal.toLocaleString()} kcal`;
    document.getElementById("goal-quiz-prompt").hidden = dailyGoal > 0;
  }

  async function loadNutritionWeeklyPlan(force = false) {
    if (nutritionPlanPromise) return nutritionPlanPromise;
    if (nutritionPlanLoaded && !force) return;
    nutritionPlanPromise = (async () => {
      nutritionPlanStatus.textContent = "Loading your generated meal plan…";
      nutritionPlanStatus.classList.remove("is-error");
      try {
        const result = await requestNutrition(`${API_BASE}/plan/user`);
        if (result == null) {
          nutritionPlan = null;
          nutritionPlanStartDate = null;
          updateNutritionDateBounds();
          demoDayTabs.replaceChildren();
          delete demoDayTabs.dataset.planStartDate;
          clearCachedNutritionGoal();
          updateNutritionGoal(0);
          nutritionPlanStatus.textContent = "No weekly plan found yet. Take the meal plan quiz to generate yours.";
          renderNutritionWeeklyPlan();
          return;
        }
        if (!result.plan || !Array.isArray(result.plan.days) || result.plan.days.length !== 7) {
          throw new Error("The meal service returned an invalid saved weekly plan.");
        }
        nutritionPlan = result;
        const planStartDate = result.startDate || result.plan.startDate;
        nutritionPlanStartDate = planStartDate ? safeFormatDate(planStartDate) : todayDate();
        updateNutritionDateBounds();
        const selectedDate = safeFormatDate(nutritionDate.value || todayDate());
        const range = nutritionPlanDateRange();
        if (!range || selectedDate < range.start || selectedDate > range.end) {
          selectNutritionDate(nutritionPlanStartDate);
        } else {
          selectNutritionDate(selectedDate);
        }
        const responseTarget = Number(result.targetCalories);
        const planTarget = Number(result.plan.targetCalories);
        const activePlanTarget = responseTarget > 0 ? responseTarget : planTarget;
        updateNutritionGoal(activePlanTarget);
        const profile = result.quizInputs || {};
        profile.dietary = result.dietaryPreferences || profile.dietary || [];
        profile.allergies = result.allergies || profile.allergies || [];
        localStorage.setItem(profileStorageKey, JSON.stringify({
          profile,
          nutrition: { calories: dailyGoal, macros: macrosForCalories(dailyGoal) },
          planMode: profile.planMode || "Balance",
          weeklyPlan: result.plan
        }));
        nutritionPlanStatus.textContent = "";
        renderNutritionWeeklyPlan();
      } catch (error) {
        nutritionPlan = null;
        nutritionPlanStartDate = null;
        updateNutritionDateBounds();
        demoDayTabs.replaceChildren();
        delete demoDayTabs.dataset.planStartDate;
        clearCachedNutritionGoal();
        updateNutritionGoal(0);
        nutritionPlanStatus.textContent = error.message || "Could not load your generated meal plan.";
        nutritionPlanStatus.classList.add("is-error");
        renderNutritionWeeklyPlan();
      } finally {
        nutritionPlanLoaded = true;
        nutritionPlanPromise = null;
      }
    })();
    return nutritionPlanPromise;
  }

  function setNutritionStatus(message = "", isError = false) {
    nutritionStatus.textContent = message;
    nutritionStatus.classList.toggle("is-error", isError);
  }

  function showNutritionToast(message, isError = false) {
    nutritionToast.textContent = message;
    nutritionToast.classList.toggle("is-error", isError);
    nutritionToast.classList.add("is-visible");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => nutritionToast.classList.remove("is-visible"), 3600);
  }

  function renderNutritionSummary(rows) {
    const totals = totalsForNutrition(rows);
    const calories = roundNutrition(totals.calories);
    const remaining = Math.max(0, dailyGoal - totals.calories);
    const progress = dailyGoal > 0 ? Math.min(100, totals.calories / dailyGoal * 100) : 0;
    document.getElementById("calories-total").textContent = calories.toLocaleString();
    document.getElementById("calorie-goal").textContent = dailyGoal.toLocaleString();
    document.getElementById("remaining-calories").textContent = dailyGoal > 0
      ? `${roundNutrition(remaining).toLocaleString()} kcal left to reach your goal`
      : "Set a daily goal to track calories remaining.";
    document.getElementById("goal-progress").style.width = `${progress}%`;
    document.getElementById("goal-percent").textContent = dailyGoal > 0
      ? `${Math.round(progress)}% of daily goal`
      : "Daily goal not set";
    const ring = document.getElementById("calorie-ring");
    ring.style.setProperty("--progress", `${progress}%`);
    ring.setAttribute("aria-label", dailyGoal > 0
      ? `${calories} calories consumed of ${dailyGoal} calorie goal`
      : `${calories} calories consumed; daily goal not set`);
    document.getElementById("weekly-goal-legend").textContent = `Daily goal · ${dailyGoal.toLocaleString()} kcal`;

    const macroCalories = { carbs: totals.carbs * 4, protein: totals.protein * 4, fat: totals.fat * 9 };
    const energyTotal = macroCalories.carbs + macroCalories.protein + macroCalories.fat;
    document.getElementById("macro-total-grams").textContent = roundNutrition(totals.carbs + totals.protein + totals.fat);
    ["carbs", "protein", "fat"].forEach(key => {
      const percent = energyTotal ? macroCalories[key] / energyTotal * 100 : 0;
      document.getElementById(`${key}-total`).textContent = `${roundNutrition(totals[key])}g`;
      document.getElementById(`${key}-percent`).textContent = `${Math.round(percent)}%`;
      document.getElementById(`${key}-segment`).style.width = `${percent}%`;
    });
  }

  function nutritionMealIcon(meal) {
    return ({
      breakfast: ["☀", "breakfast"],
      lunch: ["◉", "lunch"],
      dinner: ["☾", "dinner"],
      snack: ["✦", "snack"]
    })[String(meal || "").toLowerCase()] || ["✳", "snack"];
  }

  function renderNutritionMeals(rows) {
    nutritionEntries.replaceChildren();
    if (!rows.length) {
      nutritionEntries.append(createElement("p", "empty-state", "No meals logged for this date yet. Add your first meal to start tracking."));
      return;
    }
    rows.forEach(entry => {
      const item = createElement("article", "meal-row");
      const [icon, iconClass] = nutritionMealIcon(entry.meal);
      const illustration = createElement("span", `meal-icon ${iconClass}`, icon);
      illustration.setAttribute("aria-hidden", "true");
      const details = createElement("div", "meal-details");
      details.append(
        createElement("strong", "", entry.food || "Meal"),
        createElement("span", "", `${entry.meal || "Meal"} · P ${roundNutrition(entry.protein)}g · C ${roundNutrition(entry.carbs)}g · F ${roundNutrition(entry.fat)}g`)
      );
      const calories = createElement("span", "meal-calories");
      calories.append(document.createTextNode(`${roundNutrition(entry.calories)} `), createElement("small", "", "kcal"));
      item.append(illustration, details, calories);
      if (entry.id) {
        const actions = createElement("div", "meal-row-actions");
        if (!entry.recipeId) {
          const edit = createElement("button", "edit-meal");
          edit.type = "button";
          edit.setAttribute("aria-label", `Edit ${entry.food || "custom meal"}`);
          edit.title = "Edit custom meal";
          const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          icon.setAttribute("viewBox", "0 0 24 24");
          icon.setAttribute("aria-hidden", "true");
          const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
          path.setAttribute("d", "M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z");
          path.setAttribute("fill", "none");
          path.setAttribute("stroke", "currentColor");
          path.setAttribute("stroke-width", "1.8");
          path.setAttribute("stroke-linecap", "round");
          path.setAttribute("stroke-linejoin", "round");
          icon.append(path);
          edit.append(icon);
          edit.addEventListener("click", () => openEditNutritionMeal(entry));
          actions.append(edit);
        }
        const remove = createElement("button", "delete-meal", "×");
        remove.type = "button";
        remove.setAttribute("aria-label", `Delete ${entry.food || "meal"}`);
        remove.title = "Delete meal";
        remove.addEventListener("click", () => deleteNutritionMeal(entry));
        actions.append(remove);
        item.append(actions);
      }
      nutritionEntries.append(item);
    });
  }

  function renderNutritionWeek(dates, selectedDate) {
    const dailyTotals = dates.map(date => {
      const rows = date <= todayDate() ? weekEntries.filter(entry => entry.date === date) : [];
      return { date, rows, calories: totalsForNutrition(rows).calories };
    });
    const loggedDays = dailyTotals.filter(day => day.rows.length);
    const average = loggedDays.reduce((sum, day) => sum + day.calories, 0) / (loggedDays.length || 1);
    document.getElementById("weekly-average").textContent = roundNutrition(average).toLocaleString();
    const chart = document.getElementById("weekly-chart");
    chart.replaceChildren();
    const maxCalories = Math.max(dailyGoal, ...dailyTotals.map(day => day.calories));
    dailyTotals.forEach(({ date, calories, rows }) => {
      const day = createElement("div", "chart-day");
      const hasConsumption = rows.length > 0 && calories > 0;
      const column = createElement("div", `chart-column${date === selectedDate ? " is-selected" : ""}${hasConsumption ? "" : " is-empty"}`);
      column.style.height = hasConsumption ? `${Math.max(3, calories / maxCalories * 100)}%` : "0%";
      const chartDate = dateFromString(safeFormatDate(date));
      if (!chartDate) throw new Error("The nutrition service returned an invalid tracking date.");
      column.title = `${new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(chartDate)}: ${roundNutrition(calories)} kcal`;
      column.setAttribute("aria-label", hasConsumption ? `${roundNutrition(calories)} calories` : "0 calories");
      if (calories) {
        const value = createElement("span", "chart-value", roundNutrition(calories) >= 1000 ? `${(roundNutrition(calories) / 1000).toFixed(1)}k` : String(roundNutrition(calories)));
        column.append(value);
      }
      const label = createElement("span", `chart-label${date === selectedDate ? " is-selected" : ""}`,
        new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(chartDate));
      day.append(column, label);
      chart.append(day);
    });
    chart.setAttribute("aria-label", `Weekly calorie consumption, average ${roundNutrition(average)} calories per logged day`);
  }

  function renderNutritionDashboardData(selectedDate, dates) {
    const rows = weekEntries.filter(entry => entry.date === selectedDate);
    renderNutritionSummary(rows);
    renderNutritionMeals(rows);
    renderNutritionWeek(dates, selectedDate);
  }

  async function renderNutritionDashboard() {
    if (!nutritionDate || !nutritionEntries || !nutritionStatus) return;
    const requestId = ++nutritionRequestId;
    await loadNutritionWeeklyPlan();
    if (requestId !== nutritionRequestId) return;
    const selectedDate = safeFormatDate(nutritionDate.value || todayDate());
    if (!dateFromString(selectedDate)) {
      nutritionDate.value = todayDate();
      setNutritionStatus("Choose a valid date to view nutrition tracking.", true);
      return;
    }
    const range = nutritionPlanDateRange();
    if (range && (selectedDate < range.start || selectedDate > range.end)) {
      selectNutritionDate(nutritionPlanStartDate);
    } else {
      selectNutritionDate(selectedDate);
    }
    const activeDate = nutritionDate.value;
    const dates = getNutritionWeekDates(activeDate);
    renderNutritionWeeklyPlan();
    nutritionDate.value = activeDate;
    nutritionForm.elements.date.value = activeDate;
    setNutritionStatus("Loading your nutrition data…");
    try {
      const entries = await Promise.all(dates.map(date =>
        requestNutrition(`${API_BASE}/tracking?${trackingQuery(date)}`)
      ));
      if (requestId !== nutritionRequestId) return;
      if (entries.some(dayEntries => !Array.isArray(dayEntries))) {
        throw new Error("The nutrition service returned an invalid tracking response.");
      }
      weekEntries = entries.flat().map(normalizeTrackingEntry);
      renderNutritionDashboardData(activeDate, dates);
      setNutritionStatus();
    } catch (error) {
      if (requestId !== nutritionRequestId) return;
      console.error("Could not load nutrition tracking data.", error);
      weekEntries = [];
      renderNutritionDashboardData(activeDate, dates);
      setNutritionStatus(error.message || "Could not load your nutrition data.", true);
    }
  }

  async function deleteNutritionMeal(entry) {
    setNutritionStatus();
    try {
      await requestNutrition(`${API_BASE}/tracking/${encodeURIComponent(entry.id)}`, { method: "DELETE" });
      weekEntries = weekEntries.filter(row => row.id !== entry.id);
      todayTrackingEntries = todayTrackingEntries.filter(row => row.id !== entry.id);
      mealPlanTrackingEntries = mealPlanTrackingEntries.filter(row => row.id !== entry.id);
      renderNutritionDashboardData(nutritionDate.value || todayDate(), getNutritionWeekDates(nutritionDate.value || todayDate()));
      renderMeals();
      renderNutritionWeeklyPlan();
      window.dispatchEvent(new CustomEvent("eatwell:tracking-updated", { detail: { date: entry.date } }));
    } catch (error) {
      setNutritionStatus(error.message, true);
    }
  }

  function initializeNutritionDashboard() {
    if (!nutritionDate) return;
    nutritionDate.value = todayDate();
    nutritionForm.elements.date.value = todayDate();
    lastValidNutritionDate = todayDate();
    document.getElementById("goal-progress").style.width = "0%";
    updateNutritionGoal(dailyGoal);
    nutritionDate.addEventListener("change", handleNutritionDateChange);
    document.getElementById("open-meal-modal").addEventListener("click", () => {
      nutritionForm.reset();
      setNutritionFormMode(null);
      nutritionForm.elements.date.value = nutritionDate.value || todayDate();
      document.getElementById("form-error").textContent = "";
      nutritionDialog.showModal();
      nutritionForm.elements.food.focus();
    });
    document.getElementById("close-meal-modal").addEventListener("click", () => nutritionDialog.close());
    document.getElementById("cancel-meal-modal").addEventListener("click", () => nutritionDialog.close());
    nutritionDialog.addEventListener("click", event => {
      if (event.target === nutritionDialog) nutritionDialog.close();
    });
    nutritionDialog.addEventListener("close", () => {
      nutritionForm.reset();
      setNutritionFormMode(null);
      nutritionForm.elements.date.value = nutritionDate.value || todayDate();
      document.getElementById("form-error").textContent = "";
    });
    nutritionForm.addEventListener("submit", async event => {
      event.preventDefault();
      const formError = document.getElementById("form-error");
      formError.textContent = "";
      const formValues = Object.fromEntries(new FormData(nutritionForm));
      const payload = {
        calories: Number(formValues.calories),
        protein: Number(formValues.protein),
        carbs: Number(formValues.carbs),
        fat: Number(formValues.fat)
      };
      if (editingTrackingEntryId) {
        payload.meal = formValues.meal;
      } else {
        payload.date = safeFormatDate(formValues.date);
        payload.meal = formValues.meal;
        payload.food = formValues.food;
        payload.recipeId = null;
      }
      if (["calories", "protein", "carbs", "fat"].some(key => !Number.isFinite(payload[key]) || payload[key] < 0)) {
        formError.textContent = "Enter valid nutrition values of zero or more.";
        return;
      }
      try {
        const userId = activeUserId();
        if (!userId) throw new Error("Please sign in again to save this meal.");
        if (editingTrackingEntryId) {
          const original = weekEntries.find(entry => entry.id === editingTrackingEntryId);
          if (!original || original.recipeId) throw new Error("Only custom meals can be edited.");
          const saved = await requestNutrition(`${API_BASE}/tracking/${encodeURIComponent(editingTrackingEntryId)}`, {
            method: "PUT",
            body: JSON.stringify(payload)
          });
          const updatedEntry = { ...original, ...saved };
          replaceTrackedEntry(updatedEntry);
          nutritionDialog.close();
          renderNutritionDashboardData(nutritionDate.value || updatedEntry.date, getNutritionWeekDates(nutritionDate.value || updatedEntry.date));
          renderMeals();
          renderNutritionWeeklyPlan();
          window.dispatchEvent(new CustomEvent("eatwell:tracking-updated", { detail: updatedEntry }));
          return;
        }
        payload.userId = userId;
        const saved = await requestNutrition(`${API_BASE}/tracking/custom`, { method: "POST", body: JSON.stringify(payload) });
        const savedEntry = saved ? { ...payload, ...saved } : { ...payload, userId };
        nutritionDate.value = payload.date;
        nutritionDialog.close();
        mergeTrackedEntry(savedEntry);
        renderNutritionDashboardData(payload.date, getNutritionWeekDates(payload.date));
        window.dispatchEvent(new CustomEvent("eatwell:tracking-updated", { detail: savedEntry }));
      } catch (error) {
        formError.textContent = error.message;
      }
    });
    renderNutritionWeeklyPlan();
    void loadNutritionWeeklyPlan();
  }

  function setNutritionFormMode(entry) {
    editingTrackingEntryId = entry?.id || null;
    const title = document.getElementById("meal-dialog-title");
    const submit = document.getElementById("save-meal-submit");
    const food = nutritionForm.elements.food;
    const date = nutritionForm.elements.date;
    const meal = nutritionForm.elements.meal;
    title.textContent = entry ? "Edit custom meal" : "Add a meal";
    submit.textContent = entry ? "Save changes" : "Save meal";
    food.readOnly = Boolean(entry);
    date.disabled = Boolean(entry);
    meal.disabled = false;
    if (entry) {
      date.value = safeFormatDate(entry.date);
      meal.value = entry.meal || "Snack";
      food.value = entry.food || "";
      for (const key of ["calories", "protein", "carbs", "fat"]) {
        nutritionForm.elements[key].value = Number(entry[key] || 0);
      }
    }
  }

  function openEditNutritionMeal(entry) {
    if (!entry?.id || entry.recipeId) return;
    nutritionForm.reset();
    setNutritionFormMode(entry);
    document.getElementById("form-error").textContent = "";
    nutritionDialog.showModal();
    nutritionForm.elements.calories.focus();
  }

  function renderNutritionWeeklyPlan() {
    const range = nutritionPlanDateRange();
    const startDate = range?.start || "";
    if (!startDate && demoDayTabs.children.length) {
      demoDayTabs.replaceChildren();
      delete demoDayTabs.dataset.planStartDate;
    }
    if (startDate && (demoDayTabs.dataset.planStartDate !== startDate || demoDayTabs.children.length !== 7)) {
      demoDayTabs.replaceChildren();
      Array.from({ length: 7 }, (_, offset) => {
        const date = addNutritionDateDays(startDate, offset);
        const dateValue = dateFromString(date);
        const dayName = `${new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(dateValue)} ${new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(dateValue)}`;
        const tab = createElement("button", "demo-day-tab", dayName);
        tab.type = "button";
        tab.setAttribute("role", "tab");
        tab.addEventListener("click", () => {
          selectNutritionDate(date);
          renderNutritionWeeklyPlan();
          void renderNutritionDashboard();
        });
        demoDayTabs.append(tab);
      });
      demoDayTabs.dataset.planStartDate = startDate;
    }
    [...demoDayTabs.children].forEach((tab, index) => {
      const selected = index === selectedPlanTabIndex;
      tab.classList.toggle("is-selected", selected);
      tab.setAttribute("aria-selected", String(selected));
    });
    demoMealGrid.replaceChildren();
    const day = nutritionPlan?.plan?.days?.[selectedPlanDay];
    if (!day) {
      demoMealGrid.append(createElement("p", "empty-state", "Your generated meals will appear here when a weekly plan is available."));
      return;
    }
    const meals = Array.isArray(day.meals) ? day.meals : Object.values(day.meals || {});
    meals.forEach(meal => {
      const mealType = String(meal.mealType || meal.meal || "Meal");
      const mealName = meal.title || meal.name || "Recommended meal";
      const caloriesValue = mealNutritionValue(meal, "calories");
      const date = safeFormatDate(nutritionDate.value || todayDate());
      const logKey = `${date}:${meal.id || mealName}`;
      const logged = loggedPlanMealKeys.has(logKey) || [...weekEntries, ...todayTrackingEntries].some(entry =>
        entry.date === date && entryMatchesMeal(entry, meal));
      const card = createElement("article", "demo-meal-card");
      if (meal.image) {
        const image = createElement("img", "demo-meal-image");
        image.src = meal.image;
        image.alt = mealName;
        image.loading = "lazy";
        card.append(image);
      }
      const header = createElement("div", "demo-meal-card-top");
      const [icon, iconClass] = nutritionMealIcon(mealType);
      header.append(createElement("span", "demo-meal-type", mealType), createElement("span", `demo-meal-symbol ${iconClass}`, icon));
      const calories = createElement("p", "demo-meal-calories", formatMealNutrition(caloriesValue));
      calories.append(createElement("span", "", "kcal"));
      const macros = createElement("div", "demo-meal-macros");
      [["P", "protein"], ["C", "carbs"], ["F", "fat"]].forEach(([label, nutrient]) =>
        macros.append(createElement("span", "", `${label} ${formatMealNutrition(mealNutritionValue(meal, nutrient))}g`)));
      const servings = mealPortionMultiplier(meal);
      if (servings > 1) {
        card.append(createElement("span", "meal-serving-badge", `${formatMealNutrition(servings)}x Servings`));
      }
      const addButton = createElement("button", `demo-eat-button${logged ? " is-saved" : ""}`, logged ? "Eaten ✓" : "I ate this");
      addButton.type = "button";
      addButton.disabled = logged || date !== todayDate();
      addButton.addEventListener("click", () => logNutritionPlanMeal(meal, addButton, date, logKey));
      card.append(header, createElement("h3", "", mealName), calories, macros, addButton);
      demoMealGrid.append(card);
    });
  }

  async function logNutritionPlanMeal(meal, button, date, logKey) {
    const food = meal.title || meal.name || "Recommended meal";
    const userId = activeUserId();
    if (!userId) {
      showNutritionToast("Please sign in again to log this meal.", true);
      return;
    }
    const payload = {
      userId,
      recipeId: meal.recipeId || meal.id || null,
      date: safeFormatDate(new Date()),
      meal: meal.mealType || meal.meal || "Meal",
      food,
      calories: mealNutritionValue(meal, "calories"),
      protein: mealNutritionValue(meal, "protein"),
      carbs: mealNutritionValue(meal, "carbs"),
      fat: mealNutritionValue(meal, "fat")
    };
    button.disabled = true;
    button.textContent = "Saving…";
    button.classList.add("is-loading");
    button.setAttribute("aria-busy", "true");
    setNutritionStatus();
    let savedSuccessfully = false;
    try {
      const saved = await requestNutrition(`${API_BASE}/tracking`, { method: "POST", body: JSON.stringify(payload) });
      loggedPlanMealKeys.add(logKey);
      nutritionDate.value = date;
      nutritionForm.elements.date.value = date;
      const savedEntry = saved ? { ...payload, ...saved } : payload;
      mergeTrackedEntry(savedEntry);
      renderNutritionDashboardData(date, getNutritionWeekDates(date));
      renderNutritionWeeklyPlan();
      showNutritionToast(`${food} added to your ${dayNames[selectedPlanDay]} nutrition log.`);
      button.textContent = "Eaten ✓";
      savedSuccessfully = true;
      window.dispatchEvent(new CustomEvent("eatwell:tracking-updated", { detail: savedEntry }));
    } catch (error) {
      button.disabled = false;
      button.textContent = "I ate this";
      showNutritionToast(`${error.message} Meal was not added.`, true);
    } finally {
      button.classList.remove("is-loading");
      button.removeAttribute("aria-busy");
      if (!savedSuccessfully && button.textContent === "Saving…") {
        button.disabled = false;
        button.textContent = "I ate this";
      }
    }
  }

  window.renderNutritionDashboard = renderNutritionDashboard;
  document.querySelector("#profile-view [data-profile-edit]")?.addEventListener("click", openProfileEdit);
  document.querySelectorAll("#profile-view [data-profile-page]").forEach(button => {
    button.addEventListener("click", () => notifyViewChange(button.dataset.profilePage));
  });

  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && recipeDetailModal.classList.contains("is-open")) closeRecipeDetail();
  });
  window.addEventListener("eatwell:profile-created", event => {
    try {
      renderPlan(event.detail);
      globalStatus.textContent = "";
    } catch (error) {
      console.error("Could not render the recommendation plan.", error);
      globalStatus.textContent = error.message;
      notifyViewChange("home");
    }
  });

  if (sessionStorage.getItem(AUTH_TOKEN_KEY)) {
    try {
      const saved = JSON.parse(localStorage.getItem(profileStorageKey) || "null");
      if (saved?.weeklyPlan?.days?.length === 7 && location.hash === "#meal-plan") {
        renderPlan(saved);
      }
    } catch (error) {
      console.error("Could not restore the saved meal plan.", error);
    }
  }
})();