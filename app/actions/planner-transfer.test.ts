import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: mocks.getUser }, rpc: mocks.rpc }) }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
import { transferPlannerItem } from "./planner";

const id = "00000000-0000-4000-8000-000000000001";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  mocks.rpc.mockResolvedValue({ error: null });
});

describe("planner transfers", () => {
  it.each(["debt", "wishlist"] as const)("transfers %s through one atomic operation", async kind => {
    await transferPlannerItem(kind, id);
    expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("transfer_planner_item", { p_kind: kind, p_id: id });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });
  it("rejects invalid IDs and unsupported sources", async () => {
    await expect(transferPlannerItem("debt", "invalid")).rejects.toThrow();
    // @ts-expect-error Runtime validation must also reject unsupported client input.
    await expect(transferPlannerItem("budget", id)).rejects.toThrow();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("requires a signed-in user", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(transferPlannerItem("wishlist", id)).rejects.toThrow("signed in");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("reports a failed transfer without claiming success", async () => {
    mocks.rpc.mockResolvedValue({ error: { message: "Item not found" } });
    await expect(transferPlannerItem("debt", id)).rejects.toThrow("Item not found");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
