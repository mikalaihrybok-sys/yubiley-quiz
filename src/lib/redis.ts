import { Redis } from "@upstash/redis";
import type { GameState } from "./types";
import { GAME_KEY, TEAMS } from "./types";
import { createInitialState } from "./game";

function getRedis(): Redis | null {
  const url =
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.REDIS_URL;
  const token =
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.REDIS_TOKEN;

  if (!url || !token) return null;
  return new Redis({ url, token });
}

/** In-memory fallback for local dev without Redis */
const memoryStore = new Map<string, GameState>();

export function hasRedisConfig(): boolean {
  return getRedis() !== null;
}

function normalizeGame(data: GameState): GameState {
  const scoreById = new Map(
    (data.teams ?? []).map((t) => [t.id, t.score] as const),
  );

  // Имена/цвета всегда из кода — в Redis могли остаться старые «Алые» и т.п.
  const teams = TEAMS.map((t) => ({
    ...t,
    score: scoreById.get(t.id) ?? 0,
  }));

  return {
    ...createInitialState(),
    ...data,
    teams,
    roundIntroIndex: data.roundIntroIndex ?? null,
  };
}

export async function loadGame(): Promise<GameState> {
  const redis = getRedis();
  if (redis) {
    const data = await redis.get<GameState>(GAME_KEY);
    if (data) return normalizeGame(data);
    const initial = createInitialState();
    await redis.set(GAME_KEY, initial);
    return initial;
  }

  const existing = memoryStore.get(GAME_KEY);
  if (existing) return normalizeGame(existing);
  const initial = createInitialState();
  memoryStore.set(GAME_KEY, initial);
  return initial;
}

export async function saveGame(state: GameState): Promise<void> {
  state.updatedAt = Date.now();
  const redis = getRedis();
  if (redis) {
    await redis.set(GAME_KEY, state);
    return;
  }
  memoryStore.set(GAME_KEY, state);
}
