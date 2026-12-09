'use server';

import { supabaseAdmin } from '@/lib/supabase-server';
import { resolveWallActor } from '@/app/franchize/lib/wall-access';

const STAGES = [
  'researched', 'ready', 'attempted', 'contacted', 'replied', 'qualified',
  'meeting', 'proposal', 'won', 'lost', 'nurture', 'not_a_fit',
  'do_not_contact', 'active_client', 'partner_active',
] as const;
const ACCOUNT_TYPES = ['prospect', 'partner', 'client', 'vendor'] as const;
const PRIORITIES = ['low', 'medium', 'high'] as const;
const ACTIVITY_TYPES = ['call', 'email', 'message', 'meeting', 'note'] as const;

type Stage = typeof STAGES[number];
type AccountType = typeof ACCOUNT_TYPES[number];
type Priority = typeof PRIORITIES[number];
type ActivityType = typeof ACTIVITY_TYPES[number];

type AccountInput = {
  id?: string;
  name: string;
  account_type?: AccountType;
  stage?: Stage;
  priority?: Priority;
  industry?: string;
  city?: string;
  website?: string;
  contact_name?: string;
  contact_role?: string;
  contact_phone?: string;
  contact_email?: string;
  contact_channel?: string;
  source_url?: string;
  source_confidence?: 'A' | 'B' | 'C' | 'D' | 'user_confirmed';
  source_checked_at?: string | null;
  current_state?: string;
  hypothesis?: string;
  notes?: string;
  next_action?: string;
  next_follow_up_at?: string | null;
};

type ActivityInput = {
  account_id: string;
  activity_type: ActivityType;
  direction?: 'outbound' | 'inbound' | 'internal';
  outcome?: string;
  subject: string;
  body?: string;
  stage_after?: Stage | '';
  next_follow_up_at?: string;
};

function clean(value: unknown, max = 4000): string | null {
  if (typeof value !== 'string') return null;
  const result = value.trim().slice(0, max);
  return result || null;
}

function cleanHttpUrl(value: unknown, max = 500): string | null {
  const raw = clean(value, max);
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const candidate = lower.startsWith('http://') || lower.startsWith('https://') ? raw : 'https://' + raw;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function validDate(value?: string | null): string | null {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

async function requirePartnerCrmMember(initData?: string) {
  const actor = await resolveWallActor(initData);
  if (!actor?.userId) return { error: 'Не удалось подтвердить Telegram-сессию.' as const };

  const { data: member, error } = await supabaseAdmin
    .from('partner_crm_members')
    .select('user_id, member_role')
    .eq('user_id', actor.userId)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !member) return { error: 'Нет доступа к партнёрской CRM.' as const };
  return { actor, member };
}

export async function getPartnerCrmData(initData?: string) {
  try {
    const access = await requirePartnerCrmMember(initData);
    if ('error' in access) return { success: false as const, error: access.error };

    const [accountsResult, tasksResult, membersResult] = await Promise.all([
      supabaseAdmin.from('partner_crm_accounts').select('*').order('updated_at', { ascending: false }).limit(300),
      supabaseAdmin.from('partner_crm_tasks').select('*').order('due_at', { ascending: true, nullsFirst: false }).limit(150),
      supabaseAdmin.from('partner_crm_members').select('user_id, member_role, is_active').eq('is_active', true),
    ]);

    const error = accountsResult.error || tasksResult.error || membersResult.error;
    if (error) throw error;

    return {
      success: true as const,
      data: {
        accounts: accountsResult.data ?? [],
        activities: [],
        tasks: tasksResult.data ?? [],
        members: membersResult.data ?? [],
        viewer: { userId: access.actor.userId, role: access.member.member_role },
      },
    };
  } catch (error) {
    return { success: false as const, error: error instanceof Error ? error.message : 'Не удалось загрузить CRM.' };
  }
}

export async function getPartnerCrmActivities(accountId: string, offset = 0, initData?: string) {
  try {
    const access = await requirePartnerCrmMember(initData);
    if ('error' in access) return { success: false as const, error: access.error };
    if (!accountId || !/^[0-9a-f-]{36}$/i.test(accountId)) {
      return { success: false as const, error: 'Некорректная карточка компании.' };
    }
    const safeOffset = Number.isSafeInteger(offset) ? Math.max(0, Math.min(offset, 10000)) : 0;
    const pageSize = 50;
    const { data, error, count } = await supabaseAdmin
      .from('partner_crm_activities')
      .select('*', { count: 'exact' })
      .eq('account_id', accountId)
      .order('occurred_at', { ascending: false })
      .range(safeOffset, safeOffset + pageSize - 1);
    if (error) throw error;
    const items = data ?? [];
    const total = count ?? items.length;
    return {
      success: true as const,
      data: {
        items,
        total,
        nextOffset: safeOffset + items.length,
        hasMore: safeOffset + items.length < total,
      },
    };
  } catch (error) {
    return { success: false as const, error: error instanceof Error ? error.message : 'Не удалось загрузить историю.' };
  }
}

export async function savePartnerCrmAccount(input: AccountInput, initData?: string) {
  try {
    const access = await requirePartnerCrmMember(initData);
    if ('error' in access) return { success: false as const, error: access.error };
    const name = clean(input?.name, 180);
    if (!name) return { success: false as const, error: 'Укажите название компании или партнёра.' };

    const accountType = ACCOUNT_TYPES.includes(input.account_type as AccountType) ? input.account_type! : 'prospect';
    const priority = PRIORITIES.includes(input.priority as Priority) ? input.priority! : 'medium';
    const sourceConfidence = ['A', 'B', 'C', 'D', 'user_confirmed'].includes(input.source_confidence || '')
      ? input.source_confidence!
      : 'D';
    const sourceCheckedAt = validDate(input.source_checked_at);
    if (sourceCheckedAt && new Date(sourceCheckedAt).getTime() > Date.now()) {
      return { success: false as const, error: 'Дата проверки источника не может быть в будущем.' };
    }
    const sourceIsVerified = !!sourceCheckedAt && sourceConfidence !== 'D';
    const now = new Date().toISOString();
    const payload = {
      name,
      account_type: accountType,
      priority,
      industry: clean(input.industry, 160),
      city: clean(input.city, 120),
      website: cleanHttpUrl(input.website, 500),
      contact_name: clean(input.contact_name, 180),
      contact_role: clean(input.contact_role, 160),
      contact_phone: clean(input.contact_phone, 80),
      contact_email: clean(input.contact_email, 180),
      contact_channel: clean(input.contact_channel, 120),
      source_url: cleanHttpUrl(input.source_url, 500),
      source_confidence: sourceConfidence,
      source_checked_at: sourceCheckedAt,
      current_state: clean(input.current_state, 3000),
      hypothesis: clean(input.hypothesis, 3000),
      notes: clean(input.notes, 5000),
      next_action: clean(input.next_action, 1000),
      next_follow_up_at: validDate(input.next_follow_up_at),
      updated_by: access.actor.userId,
      updated_at: now,
    };

    if (input.id) {
      const { data: existing, error: existingError } = await supabaseAdmin
        .from('partner_crm_accounts')
        .select('stage, account_type, source_checked_at')
        .eq('id', input.id)
        .maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return { success: false as const, error: 'Карточка не найдена.' };
      if (accountType !== existing.account_type) {
        return { success: false as const, error: 'Тип отношения меняется через подтверждённое событие pipeline, а не через редактирование карточки.' };
      }

      let nextStage = existing.stage as Stage;
      if (accountType === 'partner' && existing.account_type !== 'partner') nextStage = 'partner_active';
      else if (accountType === 'client' && existing.account_type !== 'client') nextStage = 'active_client';
      else if (accountType === 'prospect' && ['partner_active', 'active_client'].includes(existing.stage)) nextStage = 'researched';
      else if (existing.stage === 'researched' && sourceIsVerified) nextStage = 'ready';
      else if (existing.stage === 'ready' && (sourceConfidence === 'D' || (existing.source_checked_at && !sourceIsVerified))) nextStage = 'researched';

      const { data, error } = await supabaseAdmin
        .from('partner_crm_accounts')
        .update({ ...payload, stage: nextStage })
        .eq('id', input.id)
        .select('*')
        .single();
      if (error) throw error;
      return { success: true as const, data };
    }

    const slugBase = name.toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'account';
    const initialStage: Stage = accountType === 'partner'
      ? 'partner_active'
      : accountType === 'client'
        ? 'active_client'
        : accountType === 'prospect' && sourceIsVerified
          ? 'ready'
          : 'researched';
    const { data, error } = await supabaseAdmin
      .from('partner_crm_accounts')
      .insert({
        ...payload,
        stage: initialStage,
        slug: slugBase + '-' + crypto.randomUUID().slice(0, 8),
        created_by: access.actor.userId,
      })
      .select('*')
      .single();
    if (error) throw error;
    return { success: true as const, data };
  } catch (error) {
    return { success: false as const, error: error instanceof Error ? error.message : 'Не удалось сохранить карточку.' };
  }
}

export async function addPartnerCrmActivity(input: ActivityInput, initData?: string) {
  try {
    const access = await requirePartnerCrmMember(initData);
    if ('error' in access) return { success: false as const, error: access.error };
    if (!input?.account_id || !clean(input.subject, 220)) {
      return { success: false as const, error: 'Укажите компанию и заголовок события.' };
    }
    if (!ACTIVITY_TYPES.includes(input.activity_type as ActivityType)) {
      return { success: false as const, error: 'Неизвестный тип активности.' };
    }
    if (input.stage_after && !STAGES.includes(input.stage_after)) {
      return { success: false as const, error: 'Недопустимый статус.' };
    }
    if (input.stage_after === 'ready' || input.stage_after === 'researched') {
      return { success: false as const, error: 'Статусы «Изучен» и «Готов к контакту» меняются через подтверждение источника в карточке.' };
    }
    if (input.stage_after === 'contacted' && (!['call', 'email', 'message', 'meeting'].includes(input.activity_type) || !['outbound', 'inbound'].includes(input.direction || ''))) {
      return { success: false as const, error: 'Статус «Контакт состоялся» требует реального исходящего или входящего звонка, письма, сообщения или встречи.' };
    }
    if (input.stage_after === 'attempted' && (!['call', 'email', 'message'].includes(input.activity_type) || input.direction !== 'outbound')) {
      return { success: false as const, error: 'Статус «Попытка контакта» требует зафиксированной исходящей попытки.' };
    }
    if (input.stage_after === 'replied' && (!['call', 'email', 'message'].includes(input.activity_type) || input.direction !== 'inbound')) {
      return { success: false as const, error: 'Статус «Ответил» требует зафиксированного входящего ответа.' };
    }
    if (input.stage_after === 'meeting' && (input.activity_type !== 'meeting' || !['inbound', 'outbound'].includes(input.direction || ''))) {
      return { success: false as const, error: 'Статус «Встреча» требует реальной встречи с другой стороной.' };
    }
    if (input.stage_after === 'proposal' && (!['email', 'message', 'meeting'].includes(input.activity_type) || input.direction !== 'outbound')) {
      return { success: false as const, error: 'Статус «Предложение» требует зафиксированной отправки или презентации предложения.' };
    }
    if (['qualified', 'won', 'lost', 'not_a_fit', 'do_not_contact'].includes(input.stage_after || '') && !clean(input.outcome, 160) && !clean(input.body, 5000)) {
      return { success: false as const, error: 'Для этого статуса добавь подтверждённый результат или причину.' };
    }
    if (input.stage_after === 'active_client' && (!['meeting', 'email', 'message'].includes(input.activity_type) || !['inbound', 'outbound'].includes(input.direction || '') || (!clean(input.outcome, 160) && !clean(input.body, 5000)))) {
      return { success: false as const, error: 'Подтверждение клиента требует реального контакта и описания договорённости.' };
    }
    if (input.stage_after === 'partner_active' && (input.activity_type !== 'meeting' || !['inbound', 'outbound'].includes(input.direction || '') || (!clean(input.outcome, 160) && !clean(input.body, 5000)))) {
      return { success: false as const, error: 'Подтверждение партнёрства требует встречи и описания договорённости.' };
    }

    const nextFollowUp = validDate(input.next_follow_up_at);
    if (input.stage_after === 'nurture' && !nextFollowUp) {
      return { success: false as const, error: 'Для статуса «Вернуться позже» назначь дату следующего контакта.' };
    }
    const { data, error } = await supabaseAdmin.rpc('partner_crm_record_activity', {
      p_account_id: input.account_id,
      p_activity_type: input.activity_type,
      p_direction: input.direction || 'internal',
      p_outcome: clean(input.outcome, 160),
      p_subject: clean(input.subject, 220)!,
      p_body: clean(input.body, 5000),
      p_next_follow_up_at: nextFollowUp,
      p_stage_after: input.stage_after || null,
      p_actor_user_id: access.actor.userId,
    });
    if (error) throw error;
    return { success: true as const, data };
  } catch (error) {
    return { success: false as const, error: error instanceof Error ? error.message : 'Не удалось записать активность.' };
  }
}

export async function createPartnerCrmTask(input: {
  account_id: string;
  title: string;
  description?: string;
  priority?: Priority;
  due_at?: string;
}, initData?: string) {
  try {
    const access = await requirePartnerCrmMember(initData);
    if ('error' in access) return { success: false as const, error: access.error };
    const title = clean(input?.title, 220);
    if (!title || !input.account_id) return { success: false as const, error: 'Укажите компанию и задачу.' };
    const priority = PRIORITIES.includes(input.priority as Priority) ? input.priority! : 'medium';
    const { data, error } = await supabaseAdmin
      .from('partner_crm_tasks')
      .insert({
        account_id: input.account_id,
        title,
        description: clean(input.description, 2000),
        priority,
        due_at: validDate(input.due_at),
        assigned_to_user_id: access.actor.userId,
        created_by: access.actor.userId,
      })
      .select('*')
      .single();
    if (error) throw error;
    return { success: true as const, data };
  } catch (error) {
    return { success: false as const, error: error instanceof Error ? error.message : 'Не удалось создать задачу.' };
  }
}

export async function setPartnerCrmTaskStatus(taskId: string, done: boolean, initData?: string) {
  try {
    const access = await requirePartnerCrmMember(initData);
    if ('error' in access) return { success: false as const, error: access.error };
    const { data, error } = await supabaseAdmin
      .from('partner_crm_tasks')
      .update({
        status: done ? 'done' : 'open',
        completed_at: done ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', taskId)
      .select('*')
      .single();
    if (error) throw error;
    return { success: true as const, data };
  } catch (error) {
    return { success: false as const, error: error instanceof Error ? error.message : 'Не удалось обновить задачу.' };
  }
}
