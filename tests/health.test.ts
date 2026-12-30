import { afterEach, expect, test, vi } from "vitest";
import { GET } from "@/app/api/health/route";

const { queryRaw } = vi.hoisted(() => ({ queryRaw: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { $queryRaw: queryRaw } }));
vi.mock("next/server", () => ({ connection: vi.fn() }));

afterEach(() => vi.restoreAllMocks());

test("reports ok when the database answers", async () => {
  queryRaw.mockResolvedValueOnce([]);
  const response = await GET();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true });
});

test("reports a failure without leaking details", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  queryRaw.mockRejectedValueOnce(new Error("password=hunter2 host=db.internal"));
  const response = await GET();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ ok: false });
  expect(JSON.stringify(log.mock.calls)).not.toContain("hunter2");
});
