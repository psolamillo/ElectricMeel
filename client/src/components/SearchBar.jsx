import { useState } from "react";
import "./SearchBar.css";

function SearchBar({ onSearch, isSearching = false }) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("name");

  function handleSubmit(event) {
    event.preventDefault();
    const trimQuery = query.trim();
    if (trimQuery) {
      onSearch(trimQuery, mode);
    }
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <label className="search-bar__query">
        <span>Search recipes</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Example: Chicken Parmesan"
          required
        />
      </label>
      <label className="search-bar__mode">
        <span>Search by</span>
        <select value={mode} onChange={(event) => setMode(event.target.value)}>
          <option value="name">Recipe name</option>
          <option value="ingredient">Ingredient</option>
        </select>
      </label>
      <button type="submit" disabled={isSearching || !query.trim()}>
        {isSearching ? "Searching..." : "Search"}
      </button>
    </form>
  );
}

export default SearchBar;
