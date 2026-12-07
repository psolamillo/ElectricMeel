import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  savedRecipes: [{ type: String }], // MealDB idMeal values for example  i="52772"
}, 
{
  timestamps: true,
  toJSON: {
  virtuals: true,
  transform: (doc, ret) => {
      delete ret._id;
      delete ret.__v;
      delete ret.passwordHash;
    }
  }
});

const User = mongoose.model("User", userSchema);

export { User };
