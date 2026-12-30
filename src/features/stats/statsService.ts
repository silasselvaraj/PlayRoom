import type { SupabaseClient } from '@supabase/supabase-js';

export interface GameStats {
  gameId: string;
  played: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface MatchRecord {
  id: string;
  gameId: string;
  result: 'win' | 'loss' | 'draw';
  opponent: string;
  endReason: 'rules' | 'resignation' | 'abandonment';
  seconds: number;
  playedAt: string;
}

export interface Leader {
  playerId: string;
  username: string;
  avatarId: string;
  played: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export type LeaderSort = 'wins' | 'win_rate';
export const MIN_PLAYED_FOR_RATE = 10;

export function createStatsService(client: SupabaseClient) {
  return {
    async myStats(playerId: string): Promise<GameStats[]> {
      const { data, error } = await client
        .from('player_statistics')
        .select('game_id, played, wins, losses, draws')
        .eq('player_id', playerId)
        .order('played', { ascending: false });
      if (error) throw error;
      return data.map((r) => ({ gameId: r.game_id, played: r.played, wins: r.wins, losses: r.losses, draws: r.draws }));
    },
    /** Newest first. RLS limits results to this player's own matches. */
    async history(playerId: string, limit = 30): Promise<MatchRecord[]> {
      const { data, error } = await client
        .from('match_results')
        .select(
          'id, game_id, winner_id, outcome, end_reason, duration_seconds, created_at, player_one_id,' +
            'one:profiles!match_results_player_one_id_fkey (username),' +
            'two:profiles!match_results_player_two_id_fkey (username)',
        )
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data as unknown as Record<string, any>[]).map((r) => ({
        id: r.id,
        gameId: r.game_id,
        result: r.outcome === 'draw' ? 'draw' : r.winner_id === playerId ? 'win' : 'loss',
        opponent: (r.player_one_id === playerId ? r.two?.username : r.one?.username) ?? 'a departed player',
        endReason: r.end_reason,
        seconds: r.duration_seconds,
        playedAt: r.created_at,
      }));
    },
    async leaderboard(gameId: string | null, sort: LeaderSort): Promise<Leader[]> {
      const { data, error } = await client.rpc('get_leaderboard', {
        p_game_id: gameId,
        p_sort: sort,
        p_min_played: MIN_PLAYED_FOR_RATE,
      });
      if (error) throw error;
      return (data as Record<string, any>[]).map((r) => ({
        playerId: r.player_id,
        username: r.username,
        avatarId: r.avatar_id,
        played: Number(r.played),
        wins: Number(r.wins),
        losses: Number(r.losses),
        draws: Number(r.draws),
        winRate: Number(r.win_rate),
      }));
    },
  };
}

export type StatsService = ReturnType<typeof createStatsService>;
