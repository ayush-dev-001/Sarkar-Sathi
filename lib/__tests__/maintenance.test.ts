import { test } from "node:test";
import assert from "node:assert/strict";
import { maintenanceOn } from "../maintenance";

test("FlagFlow controls maintenance without visitor data and keeps failures closed", async (t) => {
  const old = { ...process.env };
  t.after(() => { process.env = old; });
  process.env.FLAGFLOW_API_KEY = "test-only";
  delete process.env.MAINTENANCE_MODE;
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  let flags: Record<string, unknown> = { maintenance_mode: true };
  let status = 200;
  const calls = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://flagflow.onrender.com/v1/flags/evaluate?userId=sarkari_saathi");
    assert.equal(new Headers(init.headers).get("x-api-key"), "test-only");
    return Response.json({ flags }, { status });
  });
  assert.deepEqual(await Promise.all([maintenanceOn(), maintenanceOn()]), [true, true]);
  assert.equal(calls.mock.callCount(), 1);
  flags.maintenance_mode = false;
  now += 5100;
  assert.equal(await maintenanceOn(), false);
  assert.equal(await maintenanceOn(), false);
  assert.equal(calls.mock.callCount(), 2);
  now += 5100;
  status = 401;
  assert.equal(await maintenanceOn(), true);
  now += 5100;
  status = 200;
  flags = {};
  assert.equal(await maintenanceOn(), true);
  process.env.MAINTENANCE_MODE = "0";
  assert.equal(await maintenanceOn(), false);
  process.env.MAINTENANCE_MODE = "1";
  assert.equal(await maintenanceOn(), true);
});
