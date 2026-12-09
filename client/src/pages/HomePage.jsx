import { useState } from "react";
import SearchBar from "../components/SearchBar.jsx";
import "./HomePage.css";

function HomePage({ user }) {
  const [meals, setMeals] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  async function handleSearch(query, mode) {
    const parameter = mode === "ingredient" ? "ingredient" : "name";
    const endpoint = mode === "ingredient" ? "filter" : "search";
    const params = new URLSearchParams({ [parameter]: query });

    setIsSearching(true);
    setError("");
    setHasSearched(true);

    try {
      const response = await fetch(`/api/mealdb/${endpoint}?${params}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to search recipes.");
      }
      setMeals(Array.isArray(data.meals) ? data.meals : []);
    } catch (searchError) {
      setMeals([]);
      setError(searchError.message || "Unable to search recipes.");
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <section className="home-page">
      <h1>Find your next meal</h1>
      <p>Search recipes by name or by an ingredient you have on hand.</p>
      <SearchBar onSearch={handleSearch} isSearching={isSearching} />

      {user === null && (
        <aside className="save-recipes-prompt">
          <p>
            <strong>Log in to save recipes.</strong> Use the account buttons
            above to log in or create an account.
          </p>
        </aside>
      )}

      {error && (
        <p className="home-page__message" role="alert">
          {error}
        </p>
      )}
      {!error && hasSearched && !isSearching && meals.length === 0 && (
        <p className="home-page__message" role="status">
          No recipes found. Try another search.
        </p>
      )}
      {meals.length > 0 && (
        <ul className="meal-results">
          {meals.map((meal) => (
            <li className="meal-result" key={meal.idMeal}>
              {meal.strMealThumb && (
                <img src={meal.strMealThumb} alt="" loading="lazy" />
              )}
              <h2>{meal.strMeal}</h2>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default HomePage;
