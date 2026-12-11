import { rewardTemplates } from '../data/rewardTemplates';
import { taskTemplates } from '../data/taskTemplates';
import type { KidRealtimeHandlers, KidReward, KidTodayTask } from '../types/kid';
import { mockBackend } from './mockBackend';
import { kidMock, subscribeKidMock } from './kidMock';
import { getSupabase, isMockBackend } from './supabase';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function titleFromTask(row: {
  title_he: string;
  title_en: string;
  icon: string | null;
  coins: number;
  id: string;
}): Pick<KidTodayTask, 'titleHe' | 'titleEn' | 'icon' | 'coins' | 'taskId'> {
  return {
    taskId: row.id,
    titleHe: row.title_he,
    titleEn: row.title_en,
    icon: row.icon ?? 'Star',
    coins: row.coins,
  };
}

export const kidApi = {
  isMock: isMockBackend,

  async getTodayTasks(childId: string): Promise<KidTodayTask[]> {
    if (isMockBackend) {
      return kidMock.getTodayTasks(childId);
    }

    const weekday = new Date().getDay();
    const date = todayIso();
    const { data: assignments, error } = await getSupabase()
      .from('task_assignments')
      .select('id, task_id, days_of_week, tasks(id, title_he, title_en, icon, coins)')
      .eq('child_id', childId);

    if (error || !assignments) {
      throw error ?? new Error('Failed to load assignments');
    }

    const todayAssignments = assignments.filter((row) => {
      const days = row.days_of_week ?? [];
      return days.includes(weekday);
    });

    const assignmentIds = todayAssignments.map((row) => row.id);
    const { data: completions } = await getSupabase()
      .from('completions')
      .select('id, assignment_id, status')
      .eq('date', date)
      .in('assignment_id', assignmentIds.length > 0 ? assignmentIds : ['00000000-0000-0000-0000-000000000000']);

    return todayAssignments.map((row) => {
      const task = Array.isArray(row.tasks) ? row.tasks[0] : row.tasks;
      const completion = completions?.find((item) => item.assignment_id === row.id);
      let status: KidTodayTask['status'] = 'todo';
      if (completion?.status === 'pending') {
        status = 'pending';
      } else if (completion?.status === 'approved') {
        status = 'approved';
      }
      const titles = task
        ? titleFromTask(task)
        : {
            taskId: row.task_id,
            titleHe: row.task_id,
            titleEn: row.task_id,
            icon: 'Star',
            coins: 5,
          };
      return {
        assignmentId: row.id,
        ...titles,
        status,
        completionId: completion?.id,
      };
    });
  },

  async submitCompletion(assignmentId: string): Promise<string> {
    if (isMockBackend) {
      return kidMock.submitCompletion(assignmentId);
    }
    const { data, error } = await getSupabase()
      .from('completions')
      .insert({
        assignment_id: assignmentId,
        date: todayIso(),
        status: 'pending',
      })
      .select('id')
      .single();
    if (error || !data) {
      throw error ?? new Error('Failed to submit completion');
    }
    return data.id;
  },

  async getRewards(familyId: string): Promise<KidReward[]> {
    if (isMockBackend) {
      return kidMock.getRewards(familyId);
    }
    const { data, error } = await getSupabase()
      .from('rewards')
      .select('id, title, icon, cost')
      .eq('family_id', familyId);
    if (error) {
      throw error;
    }
    if (!data || data.length === 0) {
      // Fallback display from templates until parent seeds rewards.
      return rewardTemplates.map((template) => ({
        id: template.id,
        titleHe: template.title.he,
        titleEn: template.title.en,
        icon: template.icon,
        cost: template.cost,
      }));
    }
    return data.map((row) => {
      const match = rewardTemplates.find(
        (template) => template.title.he === row.title || template.title.en === row.title,
      );
      return {
        id: row.id,
        titleHe: match?.title.he ?? row.title,
        titleEn: match?.title.en ?? row.title,
        icon: row.icon ?? match?.icon ?? 'Gift',
        cost: row.cost,
      };
    });
  },

  async requestRedemption(rewardId: string, childId: string): Promise<string> {
    if (isMockBackend) {
      return kidMock.requestRedemption(rewardId, childId);
    }
    const { data, error } = await getSupabase().rpc('request_redemption', {
      reward_id: rewardId,
      child_id: childId,
    });
    if (error || data == null) {
      throw error ?? new Error('Failed to request redemption');
    }
    return String(data);
  },

  async getRequestedRewardIds(childId: string): Promise<string[]> {
    if (isMockBackend) {
      return kidMock.getRequestedRewardIds(childId);
    }
    const { data, error } = await getSupabase()
      .from('redemptions')
      .select('reward_id')
      .eq('child_id', childId)
      .eq('status', 'requested');
    if (error || !data) {
      return [];
    }
    return data.map((row) => row.reward_id);
  },

  subscribeRealtime(childId: string, handlers: KidRealtimeHandlers): () => void {
    if (isMockBackend) {
      return subscribeKidMock(() => {
        handlers.onCompletionChange?.();
      });
    }

    const client = getSupabase();
    const channel = client
      .channel(`kid-${childId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'completions' },
        () => handlers.onCompletionChange?.(),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'children', filter: `id=eq.${childId}` },
        (payload) => {
          const coins = (payload.new as { coins?: number }).coins;
          if (typeof coins === 'number') {
            handlers.onChildCoins?.(childId, coins);
          }
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'pets', filter: `child_id=eq.${childId}` },
        (payload) => {
          const next = payload.new as {
            happiness?: number;
            hunger?: number;
            stage?: number;
            last_active?: string | null;
          };
          if (
            typeof next.happiness === 'number' &&
            typeof next.hunger === 'number' &&
            typeof next.stage === 'number'
          ) {
            handlers.onPetUpdate?.(childId, {
              happiness: next.happiness,
              hunger: next.hunger,
              stage: next.stage,
              lastActive: next.last_active ?? null,
            });
          }
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  },

  /** Mock-only helper for demos / screenshots. */
  async mockApproveLatest(childId: string): Promise<void> {
    if (!isMockBackend) {
      return;
    }
    await kidMock.approveLatestPending(childId);
  },
};

export function getTaskTemplateIconName(icon: string): string {
  return taskTemplates.find((task) => task.icon === icon)?.icon ?? icon;
}
