import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(), rpc: vi.fn(), insert: vi.fn(), update: vi.fn(), eq: vi.fn(), select: vi.fn(), single: vi.fn(), from: vi.fn(), revalidatePath: vi.fn()
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: mocks.getUser }, from: mocks.from, rpc: mocks.rpc }) }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
import { createExpenses, updateExpenseFields } from "./expenses";

const expense = { date: "2026-11-24", name: "Lunch", amount: 200, category: "Food", payment_mode: "UPI", details: null };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  mocks.from.mockReturnValue({ insert: mocks.insert, update: mocks.update });
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockReturnValue({ eq: mocks.eq, select: mocks.select });
  mocks.select.mockReturnValue({ single: mocks.single });
  mocks.single.mockResolvedValue({ error: null });
  mocks.rpc.mockResolvedValue({ data: "food-id", error: null });
  mocks.insert.mockResolvedValue({ error: null });
});

describe("expense batch persistence", () => {
  it("writes all reviewed rows together and uses the authenticated owner", async () => {
    expect(await createExpenses([{ ...expense, user_id: "someone-else" }, { ...expense, name: "Dinner" }])).toEqual({ inserted: 2 });
    expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("ensure_category", { p_name: "Food" });
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(mocks.insert).toHaveBeenCalledWith([{ ...expense, category_id: "food-id", user_id: "owner" }, { ...expense, name: "Dinner", category_id: "food-id", user_id: "owner" }]);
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


describe("inline expense updates", () => {
  const id = "00000000-0000-4000-8000-000000000001";
  it("updates only the changed cell and scopes it to the owner", async () => {
    await updateExpenseFields(id, { amount: "12.50" });
    expect(mocks.update).toHaveBeenCalledWith({ amount: 12.5 });
    expect(mocks.eq).toHaveBeenCalledWith("id", id);
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "owner");
  });
  it("rejects invalid properties and attempts to change ownership", async () => {
    for (const patch of [{}, { user_id: "someone-else" }, { amount: 0 }, { date: "2026-02-30" }, { name: "" }]) {
      await expect(updateExpenseFields(id, patch)).rejects.toThrow();
    }
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("allows clearing a note without changing other cells", async () => {
    await updateExpenseFields(id, { details: "" });
    expect(mocks.update).toHaveBeenCalledWith({ details: null });
  });
});
