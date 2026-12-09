import assert from "node:assert/strict";
import test from "node:test";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../src/models/User.js";
import { startTestApp } from "./helpers.js";

const secret = "local-test-secret-not-for-production";

function authCookie(t) {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  t.after(() => {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });
  return `token=${jwt.sign({ userId: "507f1f77bcf86cd799439011" }, secret)}`;
}

test("auth rejects invalid signup and login input", async (t) => {
  const request = await startTestApp(t);
  for (const path of ["/auth/signup", "/auth/login"]) {
    const res = await request(path, { method: "POST", body: {} });
    assert.equal(res.status, 400);
    assert.ok(res.data.errors.length > 0);
  }
});

test("signup does not create a user when JWT_SECRET is missing", async (t) => {
  const request = await startTestApp(t);
  const previous = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  t.after(() => {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });
  const create = t.mock.method(User, "create", async () => {
    throw new Error("Invalid configuration must not access MongoDB");
  });

  const res = await request("/auth/signup", {
    method: "POST",
    body: { name: "Test User", email: "test@example.com", password: "Test-password-123!" },
  });
  assert.equal(res.status, 500);
  assert.equal(create.mock.callCount(), 0);
});

test("signup and login return an authenticated user", async (t) => {
  const request = await startTestApp(t);
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  t.after(() => {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });
  const credentials = {
    name: "Test User",
    email: "test@example.com",
    password: "Test-password-123!",
  };
  const passwordHash = await bcrypt.hash(credentials.password, 10);
  t.mock.method(User, "create", async (data) => new User(data));
  t.mock.method(User, "findOne", async () => new User({ ...credentials, passwordHash }));

  const signup = await request("/auth/signup", { method: "POST", body: credentials });
  assert.equal(signup.status, 201);
  assert.equal(signup.data.user.email, credentials.email);
  assert.equal(signup.data.user.passwordHash, undefined);
  assert.match(signup.cookie, /HttpOnly/i);
  const token = signup.cookie.split(";")[0].replace("token=", "");
  assert.equal(jwt.verify(token, secret).userId, signup.data.user.id);

  const login = await request("/auth/login", {
    method: "POST",
    body: { email: credentials.email, password: credentials.password },
  });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.email, credentials.email);
  assert.match(login.cookie, /HttpOnly/i);
});

test("logout clears the authentication cookie", async (t) => {
  const request = await startTestApp(t);
  const res = await request("/auth/logout", { method: "POST" });
  assert.equal(res.status, 204);
  assert.match(res.cookie, /^token=;/);
});

test("protected endpoints reject missing or invalid cookies", async (t) => {
  const request = await startTestApp(t);
  for (const path of ["/auth/me", "/api/mealdb/favourites"]) {
    for (const cookie of [undefined, "token=invalid"]) {
      assert.equal((await request(path, { cookie })).status, 401);
    }
  }
  for (const method of ["POST", "DELETE"]) {
    assert.equal((await request("/api/mealdb/favourites", { method })).status, 401);
  }
});

test("all proxy routes forward parameters and JSON", async (t) => {
  const request = await startTestApp(t);
  for (const [path, endpoint, key, value] of [
    ["/search?name=chicken%20soup", "search.php", "s", "chicken soup"],
    ["/search?s=pasta", "search.php", "s", "pasta"],
    ["/categories", "categories.php"],
    ["/meal/52772", "lookup.php", "i", "52772"],
    ["/filter?ingredient=chicken", "filter.php", "i", "chicken"],
  ]) {
    const payload = endpoint === "categories.php" ? { categories: [] } : { meals: [] };
    const stub = t.mock.method(globalThis, "fetch", async (url, options) => {
      assert.ok(url.pathname.endsWith(endpoint));
      if (key) assert.equal(url.searchParams.get(key), value);
      assert.ok(options.signal instanceof AbortSignal);
      return { ok: true, json: async () => payload };
    });
    const res = await request(`/api/mealdb${path}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.data, payload);
    assert.equal(stub.mock.callCount(), 1);
    stub.mock.restore();
  }
});

test("all proxy routes return JSON on upstream failures and timeouts", async (t) => {
  const request = await startTestApp(t);
  t.mock.method(console, "error", () => {});
  for (const path of ["/search?name=pasta", "/categories", "/meal/52772", "/filter?ingredient=chicken"]) {
    for (const status of [502, 504]) {
      const stub = t.mock.method(globalThis, "fetch", async () => {
        throw Object.assign(new Error("Upstream unavailable"), {
          name: status === 504 ? "TimeoutError" : "Error",
        });
      });
      const res = await request(`/api/mealdb${path}`);
      assert.equal(res.status, status);
      assert.equal(typeof res.data.message, "string");
      stub.mock.restore();
    }
  }
});

test("upstream non-2xx responses become 502", async (t) => {
  const request = await startTestApp(t);
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async () => ({ ok: false, status: 503 }));
  assert.equal((await request("/api/mealdb/categories")).status, 502);
});

test("favourite mutations reject malformed IDs without accessing MongoDB", async (t) => {
  const request = await startTestApp(t);
  const cookie = authCookie(t);
  const update = t.mock.method(User, "findByIdAndUpdate", () => {
    throw new Error("Invalid input must not access MongoDB");
  });
  for (const method of ["POST", "DELETE"]) {
    for (const body of [undefined, {}, { idMeal: null }, { idMeal: 123 }, { idMeal: {} }, { idMeal: [] }, { idMeal: " " }, { idMeal: "abc" }]) {
      const res = await request("/api/mealdb/favourites", { method, body, cookie });
      assert.equal(res.status, 400);
    }
  }
  assert.equal(update.mock.callCount(), 0);
});

test("favourite mutations use atomic updates scoped to the authenticated user", async (t) => {
  const request = await startTestApp(t);
  const cookie = authCookie(t);
  for (const [method, operator, status] of [["POST", "$addToSet", 201], ["DELETE", "$pull", 200]]) {
    const stub = t.mock.method(User, "findByIdAndUpdate", async (id, update, options) => {
      assert.equal(id, "507f1f77bcf86cd799439011");
      assert.deepEqual(update, { [operator]: { savedRecipes: "52772" } });
      assert.deepEqual(options, { new: true });
      return { savedRecipes: [] };
    });
    const res = await request("/api/mealdb/favourites", {
      method, cookie, body: { idMeal: " 52772 " },
    });
    assert.equal(res.status, status);
    assert.deepEqual(res.data, { favourites: [] });
    assert.equal(stub.mock.callCount(), 1);
    stub.mock.restore();
  }
});
