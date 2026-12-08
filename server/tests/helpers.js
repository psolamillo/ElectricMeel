import express from "express";
import cookieParser from "cookie-parser";
import { once } from "node:events";
import authRouter from "../src/routes/auth.js";
import mealdbRouter from "../src/routes/mealdb.js";

const httpFetch = globalThis.fetch;

export async function startTestApp(t) {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/auth", authRouter);
  app.use("/api/mealdb", mealdbRouter);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  }));
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;

  return async (path, { method = "GET", body, cookie } = {}) => {
    const res = await httpFetch(`${base}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(cookie && { Cookie: cookie }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(5000),
    });
    const text = await res.text();
    return {
      status: res.status,
      data: text ? JSON.parse(text) : null,
      cookie: res.headers.get("set-cookie"),
    };
  };
}
