const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const RECIPE_DIET_OPTIONS = [
  { value: "", label: "Flexible" },
  { value: "Vegan", label: "Vegan" },
  { value: "Vegetarian", label: "Vegetarian" },
  { value: "Non-Veg", label: "Non-Veg" },
  { value: "Keto", label: "Keto" }
];

function fileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Could not read the selected image."));
        return;
      }
      resolve(reader.result);
    });
    reader.addEventListener("error", () => reject(new Error("Could not read the selected image.")));
    reader.readAsDataURL(file);
  });
}

export function initAdminRecipes(root, request, setStatus) {
  let editingId = null;
  let currentImage = "";
  let previewObjectUrl = null;
  let submitTrigger = null;
  let recipeCatalog = [];
  root.innerHTML = `<div class="admin-toolbar admin-recipes-toolbar">
      <p>Manage the recipes available across EatWell.</p>
      <div class="admin-recipes-controls">
        <label class="admin-recipe-search"><span class="visually-hidden">Search recipes by name</span>
          <input type="search" id="admin-recipe-search" placeholder="Search recipes by name..." autocomplete="off">
        </label>
        <label class="admin-recipe-filter">Category
          <select id="admin-recipe-category-filter">
            <option value="all">All</option>
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snack">Snack</option>
          </select>
        </label>
        <label class="admin-recipe-filter">Diet
          <select id="admin-recipe-diet-filter">
            <option value="all">All</option>
            <option value="vegan">Vegan</option>
            <option value="non-veg">Non-Veg</option>
            <option value="keto">Keto</option>
          </select>
        </label>
        <button type="button" class="admin-button admin-add-recipe" id="admin-add-recipe"><span aria-hidden="true">+</span> Add Recipe</button>
      </div>
    </div>
    <div class="admin-table-wrap admin-table-scroll-container"><table class="admin-table">
      <thead><tr><th>Recipe</th><th>Type</th><th>Nutrition</th><th>Actions</th></tr></thead>
      <tbody id="admin-recipes-rows"></tbody>
    </table></div>
    <dialog class="admin-recipe-dialog" aria-labelledby="admin-recipe-form-title">
      <form class="admin-recipe-modal" id="admin-recipe-form">
        <header class="admin-recipe-modal-header">
          <div><span class="admin-eyebrow">RECIPE CATALOG</span><h2 id="admin-recipe-form-title">Add a recipe</h2></div>
          <button type="button" class="admin-recipe-modal-close" data-close-recipe aria-label="Close recipe form">×</button>
        </header>
        <div class="admin-recipe-modal-content">
          <section class="admin-recipe-fields" aria-label="Recipe details">
            <label class="admin-recipe-field">Recipe title<input name="title" required maxlength="120" placeholder="e.g. Green goddess grain bowl"></label>
            <label class="admin-recipe-field">Description<textarea name="description" maxlength="500" rows="2" placeholder="A short description of this recipe"></textarea></label>
            <div class="admin-form-row">
              <label class="admin-recipe-field">Meal type<select name="mealType"><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option></select></label>
              <label class="admin-recipe-field">Diet type<select name="dietType">${RECIPE_DIET_OPTIONS.map(({ value, label }) => `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`).join("")}</select></label>
            </div>
            <div class="admin-form-row admin-recipe-nutrition-fields">
              <label class="admin-recipe-field">Calories<input name="calories" type="number" min="1" required></label>
              <label class="admin-recipe-field">Prep time<input name="prepTime" maxlength="40" placeholder="20 min"></label>
            </div>
            <div class="admin-form-row admin-recipe-nutrition-fields">
              <label class="admin-recipe-field">Protein (g)<input name="protein" type="number" min="0" value="0"></label>
              <label class="admin-recipe-field">Carbs (g)<input name="carbs" type="number" min="0" value="0"></label>
              <label class="admin-recipe-field">Fat (g)<input name="fat" type="number" min="0" value="0"></label>
            </div>
            <label class="admin-recipe-field">Ingredients <span class="admin-recipe-hint">One ingredient per line</span><textarea name="ingredients" rows="4" placeholder="1 cup quinoa"></textarea></label>
            <label class="admin-recipe-field">Instructions <span class="admin-recipe-hint">One step per line</span><textarea name="instructions" rows="4" placeholder="Rinse and cook the quinoa"></textarea></label>
            <label class="admin-recipe-field">Allergies <span class="admin-recipe-hint">Separate with commas</span><input name="allergies" placeholder="e.g. nuts, dairy"></label>
          </section>
          <section class="admin-recipe-image-panel" aria-label="Recipe image">
            <div class="admin-recipe-image-preview" id="admin-recipe-image-preview">
              <img id="admin-recipe-image" alt="Recipe image preview" hidden>
              <span id="admin-recipe-image-placeholder">Image preview</span>
            </div>
            <label class="admin-recipe-field">Recipe image<input id="admin-recipe-image-file" name="imageFile" type="file" accept="image/*"><span class="admin-recipe-hint">Choose an image file up to 5 MB.</span></label>
            <p class="admin-inline-error" id="admin-recipe-error" role="alert" aria-live="polite"></p>
          </section>
        </div>
        <footer class="admin-recipe-modal-actions">
          <button type="button" class="admin-button" data-close-recipe>Cancel</button>
          <button class="admin-button admin-recipe-save" type="submit" id="admin-recipe-submit">Save Recipe</button>
        </footer>
      </form>
    </dialog>`;

  const form = root.querySelector("#admin-recipe-form");
  const dialog = root.querySelector(".admin-recipe-dialog");
  const formError = root.querySelector("#admin-recipe-error");
  const imageInput = root.querySelector("#admin-recipe-image-file");
  const imagePreview = root.querySelector("#admin-recipe-image");
  const imagePlaceholder = root.querySelector("#admin-recipe-image-placeholder");
  const rows = root.querySelector("#admin-recipes-rows");
  const recipeSearch = root.querySelector("#admin-recipe-search");
  const categoryFilter = root.querySelector("#admin-recipe-category-filter");
  const dietFilter = root.querySelector("#admin-recipe-diet-filter");

  function normalizeFilterValue(value) {
    return String(value || "").trim().toLocaleLowerCase().replace(/[_\s]+/g, "-");
  }

  function filterRecipeRows() {
    const query = recipeSearch.value.trim().toLocaleLowerCase();
    const category = categoryFilter.value;
    const diet = dietFilter.value;
    let matches = 0;
    rows.querySelectorAll("tr[data-recipe-row]").forEach(row => {
      const titleMatches = row.dataset.recipeName.includes(query);
      const categoryMatches = category === "all" || row.dataset.recipeCategory === category;
      const rowDiet = row.dataset.recipeDiet;
      const dietMatches = diet === "all" || (
        diet === "non-veg"
          ? ["non-veg", "nonvegetarian", "non-vegetarian"].includes(rowDiet)
          : diet === "keto"
            ? ["keto", "ketogenic"].includes(rowDiet)
            : rowDiet === diet
      );
      const visible = titleMatches && categoryMatches && dietMatches;
      row.hidden = !visible;
      if (visible) matches += 1;
    });
    rows.querySelector(".admin-recipe-no-results")?.remove();
    if (recipeCatalog.length && matches === 0) {
      rows.insertAdjacentHTML("beforeend", '<tr class="admin-recipe-no-results"><td colspan="4" class="admin-empty">No recipes match these filters.</td></tr>');
    }
  }

  function releasePreviewUrl() {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }

  function showImagePreview(source) {
    releasePreviewUrl();
    imagePreview.hidden = !source;
    imagePlaceholder.hidden = Boolean(source);
    if (source) imagePreview.src = source;
    else imagePreview.removeAttribute("src");
  }

  function resetForm() {
    editingId = null;
    currentImage = "";
    form.reset();
    form.elements.protein.value = "0";
    form.elements.carbs.value = "0";
    form.elements.fat.value = "0";
    formError.textContent = "";
    root.querySelector("#admin-recipe-form-title").textContent = "Add a recipe";
    root.querySelector("#admin-recipe-submit").textContent = "Save Recipe";
    showImagePreview("");
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
  }

  function openCreateDialog(trigger) {
    submitTrigger = trigger;
    resetForm();
    dialog.showModal();
    form.elements.title.focus();
  }

  async function openEditDialog(id, trigger) {
    submitTrigger = trigger;
    setStatus("Loading recipe…");
    try {
      const recipe = await request(`/recipes/${encodeURIComponent(id)}`);
      resetForm();
      editingId = id;
      currentImage = recipe.image || "";
      if (recipe.dietType && ![...form.elements.dietType.options].some(option => option.value === recipe.dietType)) {
        form.elements.dietType.add(new Option(recipe.dietType, recipe.dietType));
      }
      Object.entries({
        title: recipe.title,
        description: recipe.description,
        mealType: recipe.mealType,
        dietType: recipe.dietType,
        calories: recipe.calories,
        prepTime: recipe.prepTime,
        protein: recipe.protein,
        carbs: recipe.carbs,
        fat: recipe.fat,
        ingredients: (recipe.ingredients || []).join("\n"),
        instructions: (recipe.instructions || []).join("\n"),
        allergies: (recipe.allergies || []).join(", ")
      }).forEach(([name, value]) => { form.elements[name].value = value ?? ""; });
      root.querySelector("#admin-recipe-form-title").textContent = "Edit recipe";
      root.querySelector("#admin-recipe-submit").textContent = "Update Recipe";
      showImagePreview(currentImage);
      dialog.showModal();
      form.elements.title.focus();
      setStatus();
    } catch (error) {
      setStatus(error.message || "Could not load the recipe.", true);
    }
  }

  root.querySelector("#admin-add-recipe").addEventListener("click", event => openCreateDialog(event.currentTarget));

  imageInput.addEventListener("change", () => {
    formError.textContent = "";
    const file = imageInput.files?.[0];
    if (!file) {
      showImagePreview(currentImage);
      return;
    }
    if (!file.type.startsWith("image/")) {
      imageInput.value = "";
      showImagePreview(currentImage);
      formError.textContent = "Choose a valid image file.";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      imageInput.value = "";
      showImagePreview(currentImage);
      formError.textContent = "The image must be 5 MB or smaller.";
      return;
    }
    releasePreviewUrl();
    previewObjectUrl = URL.createObjectURL(file);
    imagePreview.src = previewObjectUrl;
    imagePreview.hidden = false;
    imagePlaceholder.hidden = true;
  });

  dialog.addEventListener("click", event => {
    if (event.target === dialog || event.target.closest("[data-close-recipe]")) closeDialog();
  });
  dialog.addEventListener("close", () => {
    releasePreviewUrl();
    submitTrigger?.focus();
  });

  async function load() {
    setStatus("Loading recipes…");
    try {
      const recipes = await request("/recipes");
      if (!Array.isArray(recipes)) throw new Error("The admin service returned an invalid recipe list.");
      recipeCatalog = recipes;
      rows.innerHTML = recipes.length ? recipes.map(recipe => `<tr data-recipe-row data-recipe-name="${escapeHtml(String(recipe.title || "").toLocaleLowerCase())}" data-recipe-category="${escapeHtml(normalizeFilterValue(recipe.mealType))}" data-recipe-diet="${escapeHtml(normalizeFilterValue(recipe.dietType))}">
        <td><strong>${escapeHtml(recipe.title)}</strong><small>${escapeHtml(recipe.description || "")}</small></td>
        <td>${escapeHtml(recipe.mealType)}<small>${escapeHtml(recipe.dietType || "Flexible")}</small></td>
        <td>${escapeHtml(recipe.calories)} kcal<small>P ${escapeHtml(recipe.protein)}g · C ${escapeHtml(recipe.carbs)}g · F ${escapeHtml(recipe.fat)}g</small></td>
        <td><div class="admin-actions"><button type="button" class="admin-button" data-recipe-action="edit" data-recipe-id="${escapeHtml(recipe.id)}">Edit</button>
          <button type="button" class="admin-button is-danger" data-recipe-action="delete" data-recipe-id="${escapeHtml(recipe.id)}">Delete</button></div></td>
      </tr>`).join("") : `<tr><td colspan="4" class="admin-empty">No recipes in the catalog yet.</td></tr>`;
      filterRecipeRows();
      setStatus(`${recipes.length} recipe${recipes.length === 1 ? "" : "s"} in the catalog.`);
    } catch (error) {
      setStatus(error.message || "Could not load recipes.", true);
    }
  }

  recipeSearch.addEventListener("input", filterRecipeRows);
  categoryFilter.addEventListener("change", filterRecipeRows);
  dietFilter.addEventListener("change", filterRecipeRows);

  form.addEventListener("submit", async event => {
    event.preventDefault();
    formError.textContent = "";
    const values = Object.fromEntries(new FormData(form));
    const file = imageInput.files?.[0];
    if (file && (!file.type.startsWith("image/") || file.size > MAX_IMAGE_SIZE)) {
      formError.textContent = file.size > MAX_IMAGE_SIZE ? "The image must be 5 MB or smaller." : "Choose a valid image file.";
      return;
    }
    const submitButton = root.querySelector("#admin-recipe-submit");
    submitButton.disabled = true;
    try {
      const image = file ? await fileAsDataUrl(file) : currentImage;
      const recipe = {
        title: values.title.trim(),
        description: values.description.trim(),
        mealType: values.mealType,
        dietType: values.dietType,
        calories: Number(values.calories),
        prepTime: values.prepTime.trim(),
        protein: Number(values.protein || 0),
        carbs: Number(values.carbs || 0),
        fat: Number(values.fat || 0),
        image,
        ingredients: values.ingredients.split(/\r?\n/).map(value => value.trim()).filter(Boolean),
        instructions: values.instructions.split(/\r?\n/).map(value => value.trim()).filter(Boolean),
        allergies: values.allergies.split(",").map(value => value.trim()).filter(Boolean)
      };
      await request(editingId ? `/recipes/${encodeURIComponent(editingId)}` : "/recipes", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(recipe)
      });
      setStatus(editingId ? "Recipe updated." : "Recipe created.");
      closeDialog();
      resetForm();
      await load();
    } catch (error) {
      formError.textContent = error.message || "Could not save the recipe.";
    } finally {
      submitButton.disabled = false;
    }
  });

  root.addEventListener("click", async event => {
    const button = event.target.closest("[data-recipe-action]");
    if (!button) return;
    const id = button.dataset.recipeId;
    if (button.dataset.recipeAction === "edit") {
      await openEditDialog(id, button);
      return;
    }
    try {
      if (!confirm("Delete this recipe from the catalog?")) return;
      await request(`/recipes/${encodeURIComponent(id)}`, { method: "DELETE" });
      setStatus("Recipe deleted.");
      await load();
    } catch (error) {
      setStatus(error.message || "Could not delete the recipe.", true);
    }
  });
  return load;
}
