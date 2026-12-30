import { useToast } from '../../components/ui/Toast';
import { describeError } from '../../lib/errors';
import { supabase } from '../../lib/supabase';
import { createMatchActions } from '../match/matchService';
import { createRoomService } from './roomService';

/** The app's one room service, or null when Supabase is not configured. */
export const rooms = supabase
  ? { client: supabase, service: createRoomService(supabase), matches: createMatchActions(supabase) }
  : null;

/** Runs an action and tells the player if it fails. */
export function useAttempt() {
  const toast = useToast();
  return async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      console.warn(error);
      toast(describeError(error), 'error');
    }
  };
}
