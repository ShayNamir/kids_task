import type { ChildAvatar, PetType } from '../types/models';
import type {
  ChildTodayProgress,
  CreateRewardInput,
  CreateTaskInput,
  FamilyReward,
  FamilyTask,
  PendingRequest,
  UpdateChildInput,
  UpdateRewardInput,
  UpdateTaskInput,
} from '../types/parent';
import { hashPin } from '../utils/pin';
import { familyApi } from './familyApi';
import { mockBackend } from './mockBackend';
import { getSupabase, isMockBackend, rpcSetPin } from './supabase';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function weekday(): number {
  return new Date().getDay();
}

async function requireFamilyId(): Promise<string> {
  const family = await familyApi.loadFamily();
  if (!family) {
    throw new Error('No family');
  }
  return family.id;
}

export const parentApi = {
  isMock: isMockBackend,

  async listTasks(): Promise<FamilyTask[]> {
    if (isMockBackend) {
      return mockBackend.listTasks();
    }
    const familyId = await requireFamilyId();
    const { data: tasks, error } = await getSupabase()
      .from('tasks')
      .select('id, family_id, title_he, title_en, icon, coins, is_template')
      .eq('family_id', familyId);
    if (error) {
      throw error;
    }
    const result: FamilyTask[] = [];
    for (const task of tasks ?? []) {
      const { data: assignments, error: assignmentError } = await getSupabase()
        .from('task_assignments')
        .select('id, task_id, child_id, days_of_week')
        .eq('task_id', task.id);
      if (assignmentError) {
        throw assignmentError;
      }
      for (const assignment of assignments ?? []) {
        result.push({
          id: task.id,
          familyId: task.family_id,
          titleHe: task.title_he,
          titleEn: task.title_en,
          icon: task.icon,
          coins: task.coins,
          isTemplate: task.is_template,
          assignmentId: assignment.id,
          childId: assignment.child_id,
          daysOfWeek: assignment.days_of_week ?? [],
        });
      }
    }
    return result;
  },

  async createTask(input: CreateTaskInput): Promise<string> {
    if (isMockBackend) {
      return mockBackend.createTask(input);
    }
    const familyId = await requireFamilyId();
    const { data: task, error } = await getSupabase()
      .from('tasks')
      .insert({
        family_id: familyId,
        title_he: input.titleHe.trim(),
        title_en: input.titleEn.trim(),
        icon: input.icon,
        coins: input.coins,
        is_template: false,
      })
      .select('id')
      .single();
    if (error || !task) {
      throw error ?? new Error('Task create failed');
    }
    const { error: assignmentError } = await getSupabase().from('task_assignments').insert({
      task_id: task.id,
      child_id: input.childId,
      days_of_week: [...input.daysOfWeek].sort((a, b) => a - b),
    });
    if (assignmentError) {
      throw assignmentError;
    }
    return task.id;
  },

  async updateTask(input: UpdateTaskInput): Promise<void> {
    if (isMockBackend) {
      await mockBackend.updateTask(input);
      return;
    }
    const { error } = await getSupabase()
      .from('tasks')
      .update({
        title_he: input.titleHe.trim(),
        title_en: input.titleEn.trim(),
        icon: input.icon,
        coins: input.coins,
      })
      .eq('id', input.taskId);
    if (error) {
      throw error;
    }
    const { error: assignmentError } = await getSupabase()
      .from('task_assignments')
      .update({
        child_id: input.childId,
        days_of_week: [...input.daysOfWeek].sort((a, b) => a - b),
      })
      .eq('id', input.assignmentId);
    if (assignmentError) {
      throw assignmentError;
    }
  },

  async deleteTask(taskId: string): Promise<void> {
    if (isMockBackend) {
      await mockBackend.deleteTask(taskId);
      return;
    }
    const { error } = await getSupabase().from('tasks').delete().eq('id', taskId);
    if (error) {
      throw error;
    }
  },

  async listRewards(): Promise<FamilyReward[]> {
    if (isMockBackend) {
      return mockBackend.listRewards();
    }
    const familyId = await requireFamilyId();
    const { data, error } = await getSupabase()
      .from('rewards')
      .select('id, family_id, title, icon, cost')
      .eq('family_id', familyId)
      .order('cost');
    if (error) {
      throw error;
    }
    return (data ?? []).map((reward) => ({
      id: reward.id,
      familyId: reward.family_id,
      title: reward.title,
      icon: reward.icon,
      cost: reward.cost,
    }));
  },

  async createReward(input: CreateRewardInput): Promise<string> {
    if (isMockBackend) {
      return mockBackend.createReward(input);
    }
    const familyId = await requireFamilyId();
    const { data, error } = await getSupabase()
      .from('rewards')
      .insert({
        family_id: familyId,
        title: input.title.trim(),
        icon: input.icon,
        cost: input.cost,
      })
      .select('id')
      .single();
    if (error || !data) {
      throw error ?? new Error('Reward create failed');
    }
    return data.id;
  },

  async updateReward(input: UpdateRewardInput): Promise<void> {
    if (isMockBackend) {
      await mockBackend.updateReward(input);
      return;
    }
    const { error } = await getSupabase()
      .from('rewards')
      .update({
        title: input.title.trim(),
        icon: input.icon,
        cost: input.cost,
      })
      .eq('id', input.rewardId);
    if (error) {
      throw error;
    }
  },

  async deleteReward(rewardId: string): Promise<void> {
    if (isMockBackend) {
      await mockBackend.deleteReward(rewardId);
      return;
    }
    const { error } = await getSupabase().from('rewards').delete().eq('id', rewardId);
    if (error) {
      throw error;
    }
  },

  async createChild(args: {
    name: string;
    age: number;
    avatar: ChildAvatar;
    petType: PetType;
    petName: string;
  }): Promise<string> {
    return familyApi.createChildWithPet(args);
  },

  async updateChild(input: UpdateChildInput): Promise<void> {
    if (isMockBackend) {
      await mockBackend.updateChildProfile(input);
      return;
    }
    const { error } = await getSupabase()
      .from('children')
      .update({
        name: input.name.trim(),
        age: input.age,
        avatar: input.avatar,
      })
      .eq('id', input.childId);
    if (error) {
      throw error;
    }
  },

  async deleteChild(childId: string): Promise<void> {
    if (isMockBackend) {
      await mockBackend.deleteChild(childId);
      return;
    }
    const { error } = await getSupabase().from('children').delete().eq('id', childId);
    if (error) {
      throw error;
    }
  },

  async listPendingRequests(): Promise<PendingRequest[]> {
    if (isMockBackend) {
      return mockBackend.listPendingRequests();
    }
    const children = await familyApi.loadChildren();
    const childById = new Map(children.map((child) => [child.id, child]));
    const pending: PendingRequest[] = [];

    const { data: completions, error: completionsError } = await getSupabase()
      .from('completions')
      .select('id, assignment_id, date, status, created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (completionsError) {
      throw completionsError;
    }

    for (const completion of completions ?? []) {
      const { data: assignment } = await getSupabase()
        .from('task_assignments')
        .select('id, child_id, task_id')
        .eq('id', completion.assignment_id)
        .maybeSingle();
      if (!assignment) {
        continue;
      }
      const child = childById.get(assignment.child_id);
      const { data: task } = await getSupabase()
        .from('tasks')
        .select('title_he, title_en, icon, coins')
        .eq('id', assignment.task_id)
        .maybeSingle();
      if (!child || !task) {
        continue;
      }
      pending.push({
        kind: 'completion',
        id: completion.id,
        childId: child.id,
        childName: child.name,
        taskTitleHe: task.title_he,
        taskTitleEn: task.title_en,
        icon: task.icon,
        coins: task.coins,
        date: completion.date,
        createdAt: completion.created_at,
        status: completion.status,
      });
    }

    const { data: redemptions, error: redemptionsError } = await getSupabase()
      .from('redemptions')
      .select('id, reward_id, child_id, status, created_at')
      .eq('status', 'requested')
      .order('created_at', { ascending: false });
    if (redemptionsError) {
      throw redemptionsError;
    }

    for (const redemption of redemptions ?? []) {
      const child = childById.get(redemption.child_id);
      const { data: reward } = await getSupabase()
        .from('rewards')
        .select('title, icon, cost')
        .eq('id', redemption.reward_id)
        .maybeSingle();
      if (!child || !reward) {
        continue;
      }
      pending.push({
        kind: 'redemption',
        id: redemption.id,
        childId: child.id,
        childName: child.name,
        rewardTitle: reward.title,
        icon: reward.icon,
        cost: reward.cost,
        createdAt: redemption.created_at,
        status: redemption.status,
      });
    }

    return pending.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async approveCompletion(completionId: string): Promise<void> {
    if (isMockBackend) {
      await mockBackend.approveCompletion(completionId);
      return;
    }
    const { error } = await getSupabase().rpc('approve_completion', {
      completion_id: completionId,
    });
    if (error) {
      throw error;
    }
  },

  async returnCompletion(completionId: string): Promise<void> {
    if (isMockBackend) {
      await mockBackend.returnCompletion(completionId);
      return;
    }
    const { error } = await getSupabase().rpc('return_completion', {
      completion_id: completionId,
    });
    if (error) {
      throw error;
    }
  },

  async resolveRedemption(redemptionId: string, fulfil: boolean): Promise<void> {
    if (isMockBackend) {
      await mockBackend.resolveRedemption(redemptionId, fulfil);
      return;
    }
    const { error } = await getSupabase().rpc('resolve_redemption', {
      redemption_id: redemptionId,
      fulfil,
    });
    if (error) {
      throw error;
    }
  },

  async listTodayProgress(): Promise<ChildTodayProgress[]> {
    if (isMockBackend) {
      return mockBackend.listTodayProgress();
    }
    const children = await familyApi.loadChildren();
    const day = weekday();
    const date = todayIso();
    const progress: ChildTodayProgress[] = [];

    for (const child of children) {
      const { data: assignments, error } = await getSupabase()
        .from('task_assignments')
        .select('id, days_of_week')
        .eq('child_id', child.id);
      if (error) {
        throw error;
      }
      const todays = (assignments ?? []).filter((assignment) => {
        const days = assignment.days_of_week ?? [];
        return days.length === 0 || days.includes(day);
      });
      let done = 0;
      for (const assignment of todays) {
        const { data: completion } = await getSupabase()
          .from('completions')
          .select('id')
          .eq('assignment_id', assignment.id)
          .eq('date', date)
          .eq('status', 'approved')
          .maybeSingle();
        if (completion) {
          done += 1;
        }
      }
      progress.push({
        childId: child.id,
        childName: child.name,
        done,
        total: todays.length,
      });
    }
    return progress;
  },

  async changePin(userId: string, currentPin: string, newPin: string): Promise<boolean> {
    const ok = await familyApi.verifyParentPin(userId, currentPin);
    if (!ok) {
      return false;
    }
    const newHash = await hashPin(newPin, userId);
    if (isMockBackend) {
      await mockBackend.setPin(userId, newPin);
      return true;
    }
    await rpcSetPin(newHash);
    return true;
  },

  subscribePending(onChange: () => void): () => void {
    if (isMockBackend) {
      return mockBackend.subscribe(onChange);
    }
    const client = getSupabase();
    const channel = client
      .channel(`parent-pending-${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'completions' },
        () => onChange(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'redemptions' },
        () => onChange(),
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  },
};
