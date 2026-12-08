const MEALDB_BASE_URL = "https://www.themealdb.com/api/json/v1/1";

const getMealDB = async (path, query = {}) => {
  const url = new URL(`${MEALDB_BASE_URL}/${path}`);

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`MealDB request failed. Status:${response.status}`);
  }

  return response.json();
};

export const searchMeals = (name) => getMealDB("search.php", { s: name });

export const getCategories = () => getMealDB("categories.php");

export const getMealById = (id) => getMealDB("lookup.php", { i: id });

export const filterMealsByIngredient = (ingredient) =>
  getMealDB("filter.php", { i: ingredient });
