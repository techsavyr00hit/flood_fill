import { afterEach, describe, expect, it, vi } from "vitest";
import * as gameApi from "../services/gameApi";

describe("gameApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts preset and optional seed to /new", async () => {
    const mockReply = { gameId: "g1", preset: "12-easy", n: 12 };
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => mockReply,
    } as Response);

    const res = await gameApi.newGame({ preset: "12-easy", seed: 42 });
    expect(res).toEqual(mockReply);
    expect(fetchSpy).toHaveBeenCalledWith("/new", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preset: "12-easy", seed: 42 }),
    });
  });

  it("posts gameId and colour to /move", async () => {
    const mockReply = { gameId: "g1", added: [1, 2] };
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => mockReply,
    } as Response);

    const res = await gameApi.sendMove("g1", 3);
    expect(res).toEqual(mockReply);
    expect(fetchSpy).toHaveBeenCalledWith("/move", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gameId: "g1", colour: 3 }),
    });
  });

  it("throws server error message on 400/404 responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ error: "Unknown gameId" }),
    } as Response);

    await expect(gameApi.undo("missing")).rejects.toThrow("Unknown gameId");
  });

  it("asks /solve to skip the second, measured solver run", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ steps: [] }),
    } as unknown as Response);

    await gameApi.solve("g1");
    expect(fetchSpy.mock.calls[0][1]?.body).toBe(
      JSON.stringify({ gameId: "g1", measure: false })
    );
  });

  it("recognises only a missing game as an unknown game error", async () => {
    const reply = (status: number, error: string) =>
      vi.spyOn(globalThis, "fetch").mockResolvedValue({
        ok: false,
        status,
        json: async () => ({ error }),
      } as Response);

    reply(404, "Unknown gameId");
    const missing = await gameApi.undo("gone").catch((err: unknown) => err);
    expect(gameApi.isUnknownGameError(missing)).toBe(true);

    reply(400, "Invalid colour");
    const invalid = await gameApi.sendMove("g1", 9).catch((err: unknown) => err);
    expect(gameApi.isUnknownGameError(invalid)).toBe(false);
  });

  it("throws clear message on 502/503/504 backend unavailable", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new Error("invalid json");
      },
    } as unknown as Response);

    await expect(gameApi.getHint("g1")).rejects.toThrow(
      "Game server is unavailable"
    );
  });

  it("throws clear message on network failure", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(gameApi.solve("g1")).rejects.toThrow(
      "Unable to reach the game server"
    );
  });
});
