const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);
const formatDate = value => value ? new Date(value).toLocaleDateString() : "—";
const displayValue = value => {
  if (value === null || value === undefined) return "Not specified";
  if (Array.isArray(value)) return value.length ? value.filter(item => item != null).join(", ") : "None specified";
  return String(value);
};
const profileValue = (sources, keys) => {
  for (const source of sources) {
    if (!source || typeof source !== "object") continue;
    for (const key of keys) {
      if (source[key] !== null && source[key] !== undefined) return source[key];
    }
  }
  return undefined;
};
const normalizeUserProfile = (response, listedUser) => {
  const data = response?.data ?? response;
  const user = data?.user ?? data;
  const roots = [
    data,
    user,
    data?.profile,
    data?.quizAnswers,
    data?.quizInputs,
    data?.preferences,
    user?.profile,
    user?.quizAnswers,
    user?.quizInputs,
    user?.preferences,
    data?.profile?.quizAnswers,
    data?.profile?.quizInputs,
    user?.profile?.quizAnswers,
    user?.profile?.quizInputs
  ];
  const fields = {
    age: ["age"],
    gender: ["gender"],
    height: ["height"],
    weight: ["weight"],
    targetWeight: ["targetWeight", "target_weight"],
    dietType: ["dietType", "diet_type"],
    goals: ["goals", "goal"],
    activityLevel: ["activityLevel", "activity", "activity_level"],
    allergies: ["allergies"]
  };
  const profile = { ...listedUser, ...user };
  Object.entries(fields).forEach(([field, keys]) => {
    const value = profileValue(roots, keys);
    if (value !== undefined) profile[field] = value;
  });
  return profile;
};

export function initAdminUsers(root, request, setStatus) {
  root.innerHTML = `<div class="admin-toolbar admin-users-toolbar">
      <p>Review registered accounts and their profile details.</p>
      <label class="admin-user-search">
        <span class="visually-hidden">Search users by name or mobile number</span>
        <input id="admin-user-search" type="search" placeholder="Search by name or mobile number..." autocomplete="off">
      </label>
    </div>
    <div class="admin-table-wrap admin-table-scroll-container"><table class="admin-table">
      <thead><tr><th>User</th><th>Contact</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody id="admin-users-rows"></tbody>
    </table></div>
    <dialog class="admin-user-dialog" aria-labelledby="admin-user-dialog-name">
      <article class="admin-user-modal">
        <header class="admin-user-modal-header">
          <div class="admin-user-modal-identity">
            <span class="admin-user-modal-avatar" aria-hidden="true"></span>
            <div>
              <h2 id="admin-user-dialog-name"></h2>
              <p class="admin-user-modal-email"></p>
            </div>
          </div>
          <button type="button" class="admin-user-modal-close" data-close-user-dialog aria-label="Close profile">×</button>
          <div class="admin-user-modal-contact">
            <span class="admin-user-modal-status"></span>
            <span class="admin-user-modal-mobile"></span>
            <span class="admin-user-modal-joined"></span>
          </div>
        </header>
        <div class="admin-user-modal-sections">
          <section class="admin-user-info-section">
            <h3>Personal Information</h3>
            <dl class="admin-user-info-grid">
              <div><dt>Age</dt><dd data-profile-field="age"></dd></div>
              <div><dt>Gender</dt><dd data-profile-field="gender"></dd></div>
              <div><dt>Height</dt><dd data-profile-field="height"></dd></div>
              <div><dt>Weight</dt><dd data-profile-field="weight"></dd></div>
              <div><dt>Target Weight</dt><dd data-profile-field="targetWeight"></dd></div>
            </dl>
          </section>
          <section class="admin-user-info-section">
            <h3>Preferences &amp; Goals</h3>
            <dl class="admin-user-info-grid">
              <div><dt>Diet Type</dt><dd data-profile-field="dietType"></dd></div>
              <div><dt>Goals</dt><dd data-profile-field="goals"></dd></div>
              <div><dt>Activity Level</dt><dd data-profile-field="activityLevel"></dd></div>
              <div><dt>Allergies</dt><dd data-profile-field="allergies"></dd></div>
            </dl>
          </section>
        </div>
        <p class="admin-user-modal-error" role="alert" hidden></p>
        <footer class="admin-user-modal-footer">
          <button type="button" class="admin-button" data-close-user-dialog>Close</button>
        </footer>
      </article>
    </dialog>`;

  const rows = root.querySelector("#admin-users-rows");
  const search = root.querySelector("#admin-user-search");
  const profileDialog = root.querySelector(".admin-user-dialog");
  let profileTrigger = null;
  let profileRequestId = 0;
  let users = [];

  function populateUserProfile(user) {
    const name = displayValue(user.name);
    profileDialog.querySelector("#admin-user-dialog-name").textContent = name;
    profileDialog.querySelector(".admin-user-modal-avatar").textContent =
      name === "Not specified" ? "?" : name.slice(0, 1).toLocaleUpperCase();
    profileDialog.querySelector(".admin-user-modal-email").textContent = displayValue(user.email);
    profileDialog.querySelector(".admin-user-modal-mobile").textContent =
      `Contact: ${displayValue(user.mobileNumber)}`;
    const status = profileDialog.querySelector(".admin-user-modal-status");
    status.textContent = user.active ? "Active" : "Inactive";
    status.classList.toggle("is-muted", !user.active);
    profileDialog.querySelector(".admin-user-modal-joined").textContent =
      `Joined ${displayValue(formatDate(user.createdAt))}`;
    const units = { height: " cm", weight: " kg", targetWeight: " kg" };
    profileDialog.querySelectorAll("[data-profile-field]").forEach(field => {
      const key = field.dataset.profileField;
      const value = displayValue(user[key]);
      field.textContent = value !== "Not specified" && value !== "None specified" && units[key] ? `${value}${units[key]}` : value;
      field.classList.toggle("is-empty", value === "Not specified");
    });
  }

  async function openUserProfile(user, trigger) {
    profileTrigger = trigger;
    const requestId = ++profileRequestId;
    const error = profileDialog.querySelector(".admin-user-modal-error");
    error.hidden = true;
    error.textContent = "";
    populateUserProfile(user);
    profileDialog.showModal();
    profileDialog.querySelector("[data-close-user-dialog]").focus();
    try {
      const result = await request(`/users/${encodeURIComponent(user.id)}`);
      if (requestId !== profileRequestId || !profileDialog.open) return;
      const fullProfile = normalizeUserProfile(result, user);
      populateUserProfile(fullProfile);
    } catch (requestError) {
      if (requestId !== profileRequestId || !profileDialog.open) return;
      error.textContent = requestError.message || "Could not load the full user profile.";
      error.hidden = false;
      setStatus(error.textContent, true);
    }
  }

  profileDialog.addEventListener("click", event => {
    if (event.target === profileDialog || event.target.closest("[data-close-user-dialog]")) {
      profileDialog.close();
    }
  });
  profileDialog.addEventListener("close", () => profileTrigger?.focus());

  function renderUsers() {
    const query = search.value.trim().toLocaleLowerCase();
    const queryDigits = query.replace(/\D/g, "");
    const filteredUsers = users.filter(user => {
      const name = String(user.name ?? "").toLocaleLowerCase();
      const mobile = String(user.mobileNumber ?? "").toLocaleLowerCase();
      const mobileDigits = mobile.replace(/\D/g, "");
      return !query || name.includes(query) || mobile.includes(query) ||
        (queryDigits.length > 0 && mobileDigits.includes(queryDigits));
    });
    rows.innerHTML = filteredUsers.length ? filteredUsers.map(user => `<tr>
        <td><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.email)}</small></td>
        <td>${escapeHtml(user.mobileNumber || "No phone provided")}</td>
        <td>${escapeHtml(formatDate(user.createdAt))}</td>
        <td><span class="admin-pill ${user.active ? "" : "is-muted"}">${user.active ? "Active" : "Inactive"}</span></td>
        <td><div class="admin-actions">
          <button type="button" class="admin-button admin-view-profile" data-user-action="view" data-user-id="${escapeHtml(user.id)}"><span aria-hidden="true">◉</span> View profile</button>
          <button type="button" class="admin-button" data-user-action="toggle" data-user-id="${escapeHtml(user.id)}" data-next-active="${!user.active}">${user.active ? "Deactivate" : "Activate"}</button>
          <button type="button" class="admin-button is-danger" data-user-action="delete" data-user-id="${escapeHtml(user.id)}">Delete</button>
        </div></td>
      </tr>`).join("") : `<tr><td colspan="5" class="admin-empty">${users.length ? "No users match your search." : "No registered users yet."}</td></tr>`;
    const resultCount = filteredUsers.length;
    setStatus(query
      ? `${resultCount} of ${users.length} user${users.length === 1 ? "" : "s"} match your search.`
      : `${users.length} registered user${users.length === 1 ? "" : "s"}.`);
  }

  search.addEventListener("input", renderUsers);

  async function load() {
    setStatus("Loading users…");
    try {
      const result = await request("/users");
      if (!Array.isArray(result)) throw new Error("The admin service returned an invalid user list.");
      users = result;
      renderUsers();
    } catch (error) {
      setStatus(error.message || "Could not load users.", true);
    }
  }

  root.addEventListener("click", async event => {
    const button = event.target.closest("[data-user-action]");
    if (!button) return;
    const userId = button.dataset.userId;
    if (button.dataset.userAction === "view") {
      const user = users.find(item => String(item.id) === userId);
      if (user) void openUserProfile(user, button);
      return;
    }
    try {
      if (button.dataset.userAction === "delete") {
        if (!confirm("Permanently delete this user account?")) return;
        await request(`/users/${encodeURIComponent(userId)}`, { method: "DELETE" });
        setStatus("User account deleted.");
      } else {
        await request(`/users/${encodeURIComponent(userId)}/status`, {
          method: "PUT",
          body: JSON.stringify({ active: button.dataset.nextActive === "true" })
        });
        setStatus("User status updated.");
      }
      await load();
    } catch (error) {
      setStatus(error.message || "Could not update the user.", true);
    }
  });
  return load;
}
