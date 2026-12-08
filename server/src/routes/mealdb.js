import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  search,
  categories,
  filterByIngredient,
  mealById,
  addFavourite,
  removeFavourite,
  getFavourites,
} from "../controllers/mealdbController.js";

const router = express.Router();

router.get("/search", search);
router.get("/categories", categories);
router.get("/meal/:id", mealById);
router.get("/filter", filterByIngredient);

router.get("/favourites", requireAuth, getFavourites);
router.post("/favourites", requireAuth, addFavourite);
router.delete("/favourites", requireAuth, removeFavourite);

export default router;
