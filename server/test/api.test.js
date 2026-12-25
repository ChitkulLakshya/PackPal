const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");

process.env.JWT_SECRET = "test-secret";
process.env.AUTH_RATE_LIMIT = "1000";

const app = require("../app");
const Trip = require("../models/Trip");
const User = require("../models/User");

let memoryServer;

before(async () => {
  // Set MONGO_TEST_URI to use a MongoDB you already run; its "packpal_test" database is wiped.
  let uri = process.env.MONGO_TEST_URI;
  if (!uri) {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri, { dbName: "packpal_test" });
  await Promise.all([Trip.init(), User.init()]);
});

after(async () => {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
});

beforeEach(async () => {
  await Promise.all([Trip.deleteMany({}), User.deleteMany({})]);
});

const signUp = async (email = "asha@example.com") => {
  const res = await request(app).post("/api/auth/register").send({ name: "Asha", email, password: "correct-horse" });
  assert.equal(res.status, 201);
  return { token: res.body.token, id: res.body.user._id };
};
const as = (req, user) => req.set("Authorization", `Bearer ${user.token}`);

const tripDoc = (changes = {}) => ({
  stops: [{ id: "s1", name: "Goa", country: "India", lat: 15.3, lon: 74.1 }],
  tripType: "leisure",
  startDate: "2027-01-05",
  endDate: "2027-01-10",
  updatedAt: "2026-12-25T10:00:00.000Z",
  items: [{ id: "i1", name: "Passport", category: "documents", qty: 1, weight: 40, packed: true }],
  ...changes,
});

test("registers, logs in with any email casing, and returns the current user", async () => {
  await signUp("Asha@Example.com");
  const login = await request(app).post("/api/auth/login").send({ email: "ASHA@example.com", password: "correct-horse" });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.password, undefined);
  const me = await as(request(app).get("/api/auth/user"), login.body);
  assert.equal(me.body.email, "asha@example.com");
});

test("rejects bad sign-ups and duplicate emails", async () => {
  const register = (body) => request(app).post("/api/auth/register").send(body);
  assert.equal((await register({ name: "A", email: "nope", password: "long-enough" })).status, 400);
  assert.equal((await register({ name: "A", email: "a@b.co", password: "short" })).status, 400);
  assert.equal((await register({ name: "A", email: "a@b.co", password: "x".repeat(73) })).status, 400);
  await signUp();
  assert.equal((await register({ name: "A", email: "ASHA@example.com", password: "long-enough" })).status, 409);
});

test("login refuses wrong passwords and query-operator injection", async () => {
  await signUp();
  const login = (body) => request(app).post("/api/auth/login").send(body);
  assert.equal((await login({ email: "asha@example.com", password: "wrong-one" })).status, 401);
  assert.equal((await login({ email: "nobody@example.com", password: "wrong-one" })).status, 401);
  assert.equal((await login({ email: { $gt: "" }, password: "correct-horse" })).status, 400);
});

test("trip routes need a valid token", async () => {
  assert.equal((await request(app).put("/api/trips/sync/t1").send(tripDoc())).status, 401);
  assert.equal((await as(request(app).get("/api/trips/user/x"), { token: "junk" })).status, 401);
});

test("sync creates, updates and keeps packing progress", async () => {
  const user = await signUp();
  const put = (body) => as(request(app).put("/api/trips/sync/t1"), user).send(body);
  assert.equal((await put(tripDoc())).status, 201);
  const second = await put(tripDoc({ updatedAt: "2026-12-25T11:00:00.000Z", notes: "window seat" }));
  assert.equal(second.status, 200);
  const all = await as(request(app).get(`/api/trips/user/${user.id}`), user);
  assert.equal(all.body.length, 1);
  assert.equal(all.body[0].data.notes, "window seat");
  assert.equal(all.body[0].data.items[0].packed, true);
});

test("an older copy never overwrites a newer one", async () => {
  const user = await signUp();
  const put = (body) => as(request(app).put("/api/trips/sync/t1"), user).send(body);
  await put(tripDoc({ updatedAt: "2026-12-25T12:00:00.000Z", notes: "new" }));
  const stale = await put(tripDoc({ updatedAt: "2026-12-25T11:00:00.000Z", notes: "old" }));
  assert.equal(stale.status, 409);
  assert.equal(stale.body.trip.data.notes, "new");
});

test("simultaneous first syncs leave a single trip", async () => {
  const user = await signUp();
  const results = await Promise.all(
    Array.from({ length: 6 }, () => as(request(app).put("/api/trips/sync/same"), user).send(tripDoc()))
  );
  assert.ok(results.every((r) => [200, 201, 409].includes(r.status)), results.map((r) => r.status).join());
  assert.equal(await Trip.countDocuments({ clientId: "same" }), 1);
});

test("sync validates and whitelists data", async () => {
  const user = await signUp();
  const put = (body) => as(request(app).put("/api/trips/sync/t1"), user).send(body);
  assert.equal((await put(tripDoc({ stops: [] }))).status, 400);
  assert.equal((await put(tripDoc({ tripType: "heist" }))).status, 400);
  assert.equal((await put(tripDoc({ endDate: "2027-01-01" }))).status, 400);
  assert.equal((await put(tripDoc({ startDate: "2027-02-31", endDate: "2027-03-05" }))).status, 400);
  const ok = await put(tripDoc({ $where: "1", items: [null, { id: "a", name: "Socks", qty: -4, evil: { $gt: 1 } }] }));
  assert.equal(ok.status, 201);
  assert.equal(ok.body.data.$where, undefined);
  assert.equal(ok.body.data.items.length, 1);
  assert.equal(ok.body.data.items[0].qty, 1);
  assert.equal(ok.body.data.items[0].evil, undefined);
});

test("people cannot read, change or delete each other's trips", async () => {
  const [asha, ben] = [await signUp(), await signUp("ben@example.com")];
  const saved = await as(request(app).put("/api/trips/sync/t1"), asha).send(tripDoc());
  assert.equal((await as(request(app).get(`/api/trips/user/${asha.id}`), ben)).status, 403);
  assert.equal((await as(request(app).delete(`/api/trips/${saved.body._id}`), ben)).status, 404);
  assert.equal((await as(request(app).delete("/api/trips/t1"), ben)).status, 404);
  // Aiming at Asha's database id creates a separate trip for Ben and leaves hers alone.
  await as(request(app).put(`/api/trips/sync/${saved.body._id}`), ben).send(tripDoc({ notes: "ben" }));
  assert.equal((await Trip.findById(saved.body._id)).data.notes, "");
});

test("trips saved by the previous version still work and can be upgraded", async () => {
  const user = await signUp();
  const old = await as(request(app).post("/api/trips/save"), user).send({
    destination: "Paris",
    tripType: "romantic",
    startDate: "2027-02-10",
    endDate: "2027-02-14",
  });
  assert.equal(old.status, 201);
  const upgraded = await as(request(app).put(`/api/trips/sync/${old.body._id}`), user).send(tripDoc());
  assert.equal(upgraded.status, 200);
  assert.equal(await Trip.countDocuments({}), 1);
  assert.equal((await as(request(app).delete(`/api/trips/${old.body._id}`), user)).status, 200);
});

test("deleting an account needs the password and removes its trips", async () => {
  const user = await signUp();
  await as(request(app).put("/api/trips/sync/t1"), user).send(tripDoc());
  assert.equal((await as(request(app).delete("/api/auth/user"), user).send({ password: "nope" })).status, 403);
  assert.equal((await as(request(app).delete("/api/auth/user"), user).send({ password: "correct-horse" })).status, 200);
  assert.equal(await Trip.countDocuments({}), 0);
  assert.equal(await User.countDocuments({}), 0);
});

test("bad JSON and unknown routes give clean errors", async () => {
  const bad = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{oops");
  assert.equal(bad.status, 400);
  assert.equal((await request(app).get("/api/nope")).status, 404);
  assert.equal((await request(app).get("/api/health")).body.database, true);
});
