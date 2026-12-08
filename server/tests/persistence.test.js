import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "../src/models/User.js";
import { startTestApp } from "./helpers.js";

const uri = process.env.TEST_MONGODB_URI;

test("signup, login, account isolation and favourites survive a database reconnect", {
  skip: !uri && "Set TEST_MONGODB_URI to run the real MongoDB persistence test",
  timeout: 30000,
}, async (t) => {
  const database = new URL(uri).pathname.slice(1);
  assert.match(database, /_test$/, "Use a dedicated database whose name ends in _test");
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "persistence-test-secret-not-for-production";
  t.after(async () => {
    await mongoose.disconnect();
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await User.init();
  const request = await startTestApp(t);
  const credentials = {
    name: "Persistence Test",
    email: `test-${randomUUID()}@example.com`,
    password: "Test-password-123!",
  };
  const signup = await request("/auth/signup", { method: "POST", body: credentials });
  assert.equal(signup.status, 201);
  assert.equal(signup.data.user.email, credentials.email);
  assert.equal(signup.data.user.passwordHash, undefined);
  assert.match(signup.cookie, /HttpOnly/i);
  let cookie = signup.cookie.split(";")[0];
  const stored = await User.findOne({ email: credentials.email });
  assert.ok(stored);
  assert.notEqual(stored.passwordHash, credentials.password);
  assert.ok(await bcrypt.compare(credentials.password, stored.passwordHash));
  assert.equal((await request("/auth/signup", { method: "POST", body: credentials })).status, 409);
  assert.equal((await request("/auth/login", {
    method: "POST", body: { email: credentials.email, password: "wrong-password" },
  })).status, 401);
  assert.equal((await request("/auth/me", { cookie })).data.user.id, signup.data.user.id);

  for (let i = 0; i < 2; i++) {
    const added = await request("/api/mealdb/favourites", {
      method: "POST", cookie, body: { idMeal: "52772" },
    });
    assert.equal(added.status, 201);
    assert.deepEqual(added.data.favourites, ["52772"]);
  }
  const other = await request("/auth/signup", {
    method: "POST", body: { ...credentials, email: `other-${randomUUID()}@example.com` },
  });
  assert.equal(other.status, 201);
  const otherCookie = other.cookie.split(";")[0];
  assert.deepEqual((await request("/api/mealdb/favourites", { cookie: otherCookie })).data.favourites, []);

  const logout = await request("/auth/logout", { method: "POST", cookie });
  assert.equal(logout.status, 204);
  assert.match(logout.cookie, /^token=;/);
  assert.equal((await request("/auth/me")).status, 401);
  await mongoose.disconnect();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  const login = await request("/auth/login", { method: "POST", body: credentials });
  assert.equal(login.status, 200);
  cookie = login.cookie.split(";")[0];
  assert.deepEqual((await request("/api/mealdb/favourites", { cookie })).data.favourites, ["52772"]);
  assert.deepEqual((await User.findById(stored._id)).savedRecipes.toObject(), ["52772"]);

  const removed = await request("/api/mealdb/favourites", {
    method: "DELETE", cookie, body: { idMeal: "52772" },
  });
  assert.equal(removed.status, 200);
  assert.deepEqual(removed.data.favourites, []);
  await mongoose.disconnect();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  assert.deepEqual((await request("/api/mealdb/favourites", { cookie })).data.favourites, []);
  assert.deepEqual((await User.findById(stored._id)).savedRecipes.toObject(), []);
});
