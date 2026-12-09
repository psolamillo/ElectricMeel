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
      : data.message || "Unable to update your favourites.");
  }
  return data;
}

function MealCard({ meal, canSave, saved, disabled, pending, onToggle }) {
  const action = saved ? "Remove from" : "Add to";

  return (
    <li className="meal-result">
      {meal.strMealThumb && (
        <img src={meal.strMealThumb} alt="" loading="lazy" />
      )}
      <h3>{meal.strMeal}</h3>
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
      />
    );
  }

  return (
    <>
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
