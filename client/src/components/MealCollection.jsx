import { useEffect, useRef, useState } from "react";

async function requestRecipes(path, options = {}) {
  const response = await fetch(`/api/mealdb${path}`, {
    credentials: "include",
    ...options,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(response.status === 401
      ? "Your session has expired. Please log out and log in again."
      : data.message || "Unable to complete the recipe request.");
  }
  return data;
}

function RecipeDetails({ meal, onClose }) {
  const dialog = useRef(null);
  const [recipe, setRecipe] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    dialog.current.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    async function loadRecipe() {
      try {
        const data = await requestRecipes(`/meal/${encodeURIComponent(meal.idMeal)}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (!data.meals?.[0]) throw new Error("This recipe is no longer available.");
        setRecipe(data.meals[0]);
      } catch (loadError) {
        if (!controller.signal.aborted) setError(loadError.message || "Unable to load this recipe.");
      }
    }

    loadRecipe();
    return () => {
      controller.abort();
      document.body.style.overflow = previousOverflow;
    };
  }, [meal.idMeal]);

  return (
    <dialog ref={dialog} className="recipe-details" aria-labelledby="recipe-title" onClose={onClose}>
      <form method="dialog" className="recipe-details__close">
        <button type="submit" autoFocus>Close</button>
      </form>
      <h2 id="recipe-title">{recipe?.strMeal || meal.strMeal}</h2>
      {error && <p role="alert">{error}</p>}
      {!recipe && !error && <p role="status">Loading recipe...</p>}
      {recipe && (
        <>
          {recipe.strMealThumb && <img src={recipe.strMealThumb} alt={recipe.strMeal} />}
          {(recipe.strCategory || recipe.strArea) && (
            <p>{[recipe.strCategory, recipe.strArea].filter(Boolean).join(" / ")}</p>
          )}
          <h3>Ingredients</h3>
          <ul>
            {Array.from({ length: 20 }, (_, index) => index + 1)
              .filter((index) => recipe[`strIngredient${index}`]?.trim())
              .map((index) => (
                <li key={index}>
                  {[recipe[`strMeasure${index}`]?.trim(), recipe[`strIngredient${index}`].trim()].filter(Boolean).join(" ")}
                </li>
              ))}
          </ul>
          <h3>Instructions</h3>
          <p className="recipe-details__instructions">{recipe.strInstructions || "No instructions available."}</p>
        </>
      )}
    </dialog>
  );
}

function MealCard({ meal, canSave, saved, disabled, pending, onToggle, onOpen }) {
  const action = saved ? "Remove from" : "Add to";

  return (
    <li className="meal-result">
      <button type="button" className="meal-open" onClick={() => onOpen(meal)} aria-label={`View recipe: ${meal.strMeal}`} aria-haspopup="dialog">
        {meal.strMealThumb && (
          <img src={meal.strMealThumb} alt="" loading="lazy" />
        )}
        <span className="meal-result__name">{meal.strMeal}</span>
      </button>
      {canSave && (
        <button
          type="button"
          className={`meal-favourite${saved ? " meal-favourite--saved" : ""}`}
          aria-label={`${action} favourites: ${meal.strMeal}`}
          aria-pressed={saved}
          aria-busy={pending}
          title={`${action} favourites`}
          disabled={disabled}
          onClick={() => onToggle(meal)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="m12 3 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.6l6.2-.9Z" />
          </svg>
        </button>
      )}
    </li>
  );
}

function MealCollection({ meals, user }) {
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [favouriteIds, setFavouriteIds] = useState([]);
  const [savedMeals, setSavedMeals] = useState({});
  const [loading, setLoading] = useState(Boolean(user));
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingId, setPendingId] = useState(null);
  const [reload, setReload] = useState(0);
  const saving = useRef(false);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();

    async function loadFavourites() {
      setLoading(true);
      setLoaded(false);
      setError("");
      try {
        const { favourites } = await requestRecipes("/favourites", { signal: controller.signal });
        const results = await Promise.allSettled(favourites.map(async (id) => {
          const data = await requestRecipes(`/meal/${encodeURIComponent(id)}`, { signal: controller.signal });
          return data.meals?.[0] || null;
        }));
        if (controller.signal.aborted) return;
        const details = {};
        results.forEach((result, index) => {
          if (result.status === "fulfilled" && result.value) {
            details[favourites[index]] = result.value;
          }
        });
        setFavouriteIds(favourites);
        setSavedMeals(details);
        setLoaded(true);
        if (Object.keys(details).length < favourites.length) {
          setError("Some saved recipes could not be loaded. You can retry or remove them below.");
        }
      } catch (loadError) {
        if (!controller.signal.aborted) setError(loadError.message || "Unable to load favourites.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadFavourites();
    return () => controller.abort();
  }, [userId, reload]);

  async function toggleFavourite(meal) {
    if (saving.current || loading || !loaded) return;
    saving.current = true;
    setPendingId(meal.idMeal);
    setError("");
    setNotice("");
    const saved = favouriteIds.includes(meal.idMeal);
    try {
      const { favourites } = await requestRecipes("/favourites", {
        method: saved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idMeal: meal.idMeal }),
      });
      setFavouriteIds(favourites);
      setSavedMeals((current) => ({ ...current, [meal.idMeal]: meal }));
      setNotice(`${meal.strMeal} ${saved ? "removed from" : "added to"} favourites.`);
    } catch (saveError) {
      setError(saveError.message || "Unable to update favourites. Please try again.");
    } finally {
      saving.current = false;
      setPendingId(null);
    }
  }

  function renderCard(meal) {
    return (
      <MealCard
        key={meal.idMeal}
        meal={meal}
        canSave={Boolean(user)}
        saved={favouriteIds.includes(meal.idMeal)}
        disabled={loading || !loaded || pendingId !== null}
        pending={pendingId === meal.idMeal}
        onToggle={toggleFavourite}
        onOpen={setSelectedMeal}
      />
    );
  }

  return (
    <>
      {selectedMeal && (
        <RecipeDetails key={selectedMeal.idMeal} meal={selectedMeal} onClose={() => setSelectedMeal(null)} />
      )}
      {meals.length > 0 && (
        <section aria-labelledby="search-results-heading">
          <h2 id="search-results-heading">Search results</h2>
          <ul className="meal-results">{meals.map(renderCard)}</ul>
        </section>
      )}
      {user && (
        <section className="favourites-section" aria-labelledby="favourites-heading" aria-busy={loading}>
          <h2 id="favourites-heading">Your favourites</h2>
          <p>Keep your go-to meals in one place. Select a filled star to remove a recipe.</p>
          {notice && <p role="status">{notice}</p>}
          {error && (
            <div className="favourites-error" role="alert">
              <p>{error}</p>
              <button type="button" disabled={loading || pendingId !== null} onClick={() => setReload((value) => value + 1)}>
                Reload favourites
              </button>
            </div>
          )}
          {loading && <p role="status">Loading your favourites...</p>}
          {!loading && loaded && favouriteIds.length === 0 && (
            <p>Nothing saved yet. Search for a meal and select its star to add your first favourite.</p>
          )}
          {!loading && favouriteIds.length > 0 && (
            <ul className="meal-results">
              {favouriteIds.map((id) => renderCard(savedMeals[id] || {
                idMeal: id,
                strMeal: `Recipe ${id} (details unavailable)`,
              }))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

export default MealCollection;
