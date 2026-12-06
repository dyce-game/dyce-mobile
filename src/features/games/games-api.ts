import type {
  CounterMatchRequest,
  CreateMatchRequest,
  GamesResponse,
  MatchView,
  PoolInfo,
  SubmitMoveRequest,
} from '@dyce/shared';
import type { ApiClient } from '../auth/api-client';

/** Typed wrappers over the games and matches endpoints of dyce-backend (apps/api). */
export function createGamesApi(api: ApiClient) {
  return {
    /** The games you can send from a chat. */
    list: () => api.get<GamesResponse>('/games'),
    /** Stake limits, today's Pool usage and whether the age gate has been answered. */
    poolInfo: () => api.get<PoolInfo>('/games/pool'),
    /** The age gate: the date of birth (`YYYY-MM-DD`), asked once, and only if onboarding did not get it. */
    ageGate: (birthDate: string) =>
      api.post<{ isAdult: boolean }>('/profile/age-gate', { birthDate }),
    /** `input.id` is chosen by the app, so retrying a failed send can't send two games. */
    create: (input: CreateMatchRequest) => api.post<MatchView>('/matches', input),
    get: (id: string) => api.get<MatchView>(`/matches/${id}`),
    accept: (id: string) => api.post<MatchView>(`/matches/${id}/accept`),
    /** The invitee suggests a smaller stake, or 0 to play free (once). */
    counter: (id: string, input: CounterMatchRequest) =>
      api.post<MatchView>(`/matches/${id}/counter`, input),
    decline: (id: string) => api.post<MatchView>(`/matches/${id}/decline`),
    cancel: (id: string) => api.post<MatchView>(`/matches/${id}/cancel`),
    /** Gives up a running 1v1 game: the other player wins (and takes a Pool pot). */
    resign: (id: string) => api.post<MatchView>(`/matches/${id}/resign`),
    /** Retrying the same move with the same `expectedVersion` is safe. */
    move: (id: string, input: SubmitMoveRequest) =>
      api.post<MatchView>(`/matches/${id}/moves`, input),
  };
}

export type GamesApi = ReturnType<typeof createGamesApi>;
