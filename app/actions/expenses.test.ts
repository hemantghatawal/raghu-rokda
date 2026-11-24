import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(), insert: vi.fn(), from: vi.fn(), revalidatePath: vi.fn()
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: mocks.getUser }, from: mocks.from }) }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
import { createExpenses } from "./expenses";

const expense = { date: "2026-11-24", name: "Lunch", amount: 200, category: "Food", payment_mode: "UPI", details: null };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  mocks.from.mockReturnValue({ insert: mocks.insert });
  mocks.insert.mockResolvedValue({ error: null });
});

describe("expense batch persistence", () => {
  it("writes all reviewed rows together and uses the authenticated owner", async () => {
    expect(await createExpenses([{ ...expense, user_id: "someone-else" }, { ...expense, name: "Dinner" }])).toEqual({ inserted: 2 });
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(mocks.insert).toHaveBeenCalledWith([{ ...expense, user_id: "owner" }, { ...expense, name: "Dinner", user_id: "owner" }]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });
  it("rejects the entire batch if any row is invalid", async () => {
    await expect(createExpenses([expense, { ...expense, amount: 0 }])).rejects.toThrow();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("refuses unauthenticated writes", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(createExpenses([expense])).rejects.toThrow("signed in");
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("surfaces database failures without claiming success", async () => {
    mocks.insert.mockResolvedValue({ error: { message: "Database unavailable" } });
    await expect(createExpenses([expense])).rejects.toThrow("Database unavailable");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
