import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ getUser: vi.fn(), update: vi.fn(), eq: vi.fn(), single: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: mocks.getUser }, from: () => ({ update: mocks.update }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
import { savePersonalNote } from "./personal-note";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockReturnValue({ select: () => ({ single: mocks.single }) });
  mocks.single.mockResolvedValue({ error: null });
});

describe("personal notes", () => {
  it("preserves multiline text and limits updates to the signed-in user", async () => {
    const note = "My plan\n\nSave ₹5,000 this month.";
    expect(await savePersonalNote(note)).toBe(note);
    expect(mocks.update).toHaveBeenCalledWith({ dashboard_note: note });
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "owner");
  });
  it("allows clearing a saved note", async () => {
    expect(await savePersonalNote("")).toBe("");
  });
  it("rejects oversized text and unsigned requests", async () => {
    await expect(savePersonalNote("a".repeat(5001))).rejects.toThrow();
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(savePersonalNote("Private note")).rejects.toThrow("signed in");
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("reports failed writes without claiming a save", async () => {
    mocks.single.mockResolvedValue({ error: { message: "unavailable" } });
    await expect(savePersonalNote("My plan")).rejects.toThrow("Could not save");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
