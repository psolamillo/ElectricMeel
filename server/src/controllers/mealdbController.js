import { User } from "../models/User.js";
import {
  filterMealsByIngredient,
  getCategories,
  getMealById,
  searchMeals,
} from "../services/mealdbService.js";

export const search = async (req, res) => {
  try {
    res.json(await searchMeals(req.query.name || req.query.s));
  } catch (error) {
    console.error(error);
    res.status(error.name === "TimeoutError" ? 504 : 502).json({
      message: "Unable to retrieve recipes from MealDB",
    });
  }
};

export const categories = async (req, res) => {
  try {
    res.json(await getCategories());
  } catch (error) {
    console.error(error);
    res.status(error.name === "TimeoutError" ? 504 : 502).json({
      message: "Unable to retrieve recipes from MealDB",
    });
  }
};

export const mealById = async (req, res) => {
  try {
    res.json(await getMealById(req.params.id));
  } catch (error) {
    console.error(error);
    res.status(error.name === "TimeoutError" ? 504 : 502).json({
      message: "Unable to retrieve recipes from MealDB",
    });
  }
};

export const filterByIngredient = async (req, res) => {
  try {
    res.json(await filterMealsByIngredient(req.query.ingredient));
  } catch (error) {
    console.error(error);
    res.status(error.name === "TimeoutError" ? 504 : 502).json({
      message: "Unable to retrieve recipes from MealDB",
    });
  }
};

export const getFavourites = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ favourites: user.savedRecipes });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Something went wrong" });
  }
};

export const addFavourite = async (req, res) => {
  const idMeal = typeof req.body?.idMeal === "string" ? req.body.idMeal.trim() : "";
  if (!/^\d+$/.test(idMeal)) {
    return res.status(400).json({ message: "idMeal must be a numeric string" });
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $addToSet: { savedRecipes: idMeal } },
      { new: true },
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(201).json({ favourites: user.savedRecipes });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Something went wrong" });
  }
};

export const removeFavourite = async (req, res) => {
  const idMeal = typeof req.body?.idMeal === "string" ? req.body.idMeal.trim() : "";
  if (!/^\d+$/.test(idMeal)) {
    return res.status(400).json({ message: "idMeal must be a numeric string" });
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $pull: { savedRecipes: idMeal } },
      { new: true },
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ favourites: user.savedRecipes });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Something went wrong" });
  }
};
