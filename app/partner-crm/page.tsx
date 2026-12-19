'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowUpRight, CalendarClock, Check, CheckCircle2,
  CircleAlert, Clipboard, Clock3, Filter, Handshake, Loader2,
  Mail, MessageSquare, Plus, RefreshCw, Search, Send, Sparkles, Target,
  Users, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppContext } from '@/contexts/AppContext';
import { getTelegramInitData } from '@/lib/telegram-webapp-init-data';
import {
  addPartnerCrmActivity,
  createPartnerCrmTask,
  getPartnerCrmActivities,
  getPartnerCrmData,
  savePartnerCrmAccount,
  setPartnerCrmTaskStatus,
} from './actions';

type Account = {
  id: string;
  slug: string;
  name: string;
  account_type: string;
  stage: string;
  priority: string;
  source_confidence: string;
  source_checked_at?: string | null;
  industry?: string | null;
  city?: string | null;
  website?: string | null;
  contact_name?: string | null;
  contact_role?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  contact_channel?: string | null;
  source_url?: string | null;
  current_state?: string | null;
  hypothesis?: string | null;
  notes?: string | null;
  next_action?: string | null;
  next_follow_up_at?: string | null;
  metadata?: Record<string, unknown> | null;
  updated_at: string;
};
type FullPackageStep = {
  key: string;
  title: string;
  status: 'done' | 'in_progress' | 'planned' | 'blocked';
  note?: string;
};
type FullPackageProgress = {
  version?: string;
  steps: FullPackageStep[];
};
function readFullPackageProgress(metadata?: Record<string, unknown> | null): FullPackageProgress | null {
  const value = metadata?.full_package;
  if (!value || typeof value !== 'object' || !Array.isArray((value as { steps?: unknown }).steps)) return null;
  const steps = (value as { steps: unknown[] }).steps.filter((step): step is FullPackageStep => {
    if (!step || typeof step !== 'object') return false;
    const item = step as Record<string, unknown>;
    return typeof item.key === 'string' && typeof item.title === 'string'
      && ['done', 'in_progress', 'planned', 'blocked'].includes(String(item.status));
  });
  return steps.length ? {
    version: typeof (value as { version?: unknown }).version === 'string' ? (value as { version: string }).version : undefined,
    steps,
  } : null;
}
type ActivityItem = {
  id: string;
  account_id: string;
  activity_type: string;
  direction?: string | null;
  outcome?: string | null;
  subject: string;
  body?: string | null;
  occurred_at: string;
  next_follow_up_at?: string | null;
  stage_after?: string | null;
  actor_user_id?: string | null;
};
type Task = {
  id: string;
  account_id: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  due_at?: string | null;
  assigned_to_user_id?: string | null;
};
type StageValue = (typeof STAGES)[number][0];
type CRMData = {
  accounts: Account[];
  activities: ActivityItem[];
  tasks: Task[];
  members: { user_id: string; member_role: string }[];
  viewer: { userId: string; role: string };
};

const STAGES = [
  ['researched', 'Изучен'],
  ['ready', 'Готов к контакту'],
  ['attempted', 'Попытка контакта'],
  ['contacted', 'Контакт состоялся'],
  ['replied', 'Ответил'],
  ['qualified', 'Квалифицирован'],
  ['meeting', 'Встреча'],
  ['proposal', 'Предложение'],
  ['won', 'Успех'],
  ['lost', 'Закрыт'],
  ['nurture', 'Вернуться позже'],
  ['not_a_fit', 'Не подходит'],
  ['do_not_contact', 'Не связываться'],
  ['active_client', 'Действующий клиент'],
  ['partner_active', 'Активный партнёр'],
] as const;

const STAGE_LABELS = Object.fromEntries(STAGES) as Record<string, string>;
const TYPE_LABELS: Record<string, string> = {
  prospect: 'Потенциальный клиент',
  partner: 'Партнёр',
  client: 'Клиент',
  vendor: 'Поставщик',
};
const STAGE_STYLES: Record<string, string> = {
  ready: 'border-lime-300/30 bg-lime-300/10 text-lime-200',
  contacted: 'border-cyan-300/30 bg-cyan-300/10 text-cyan-200',
  replied: 'border-sky-300/30 bg-sky-300/10 text-sky-200',
  qualified: 'border-violet-300/30 bg-violet-300/10 text-violet-200',
  meeting: 'border-violet-300/30 bg-violet-300/10 text-violet-200',
  proposal: 'border-orange-300/30 bg-orange-300/10 text-orange-200',
  won: 'border-emerald-300/30 bg-emerald-300/10 text-emerald-200',
  lost: 'border-white/10 bg-white/5 text-zinc-400',
  do_not_contact: 'border-red-300/30 bg-red-300/10 text-red-200',
  active_client: 'border-cyan-300/30 bg-cyan-300/10 text-cyan-200',
  partner_active: 'border-fuchsia-300/30 bg-fuchsia-300/10 text-fuchsia-200',
};
const PRIORITY_STYLES: Record<string, string> = {
  high: 'text-orange-200 bg-orange-300/10 border-orange-300/20',
  medium: 'text-zinc-300 bg-white/5 border-white/10',
  low: 'text-zinc-500 bg-white/[0.03] border-white/5',
};

function formatDate(value?: string | null) {
  if (!value) return 'Не назначено';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
}

function toDateTimeLocal(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function toIso(value: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function isOverdue(value?: string | null) {
  return !!value && new Date(value).getTime() < Date.now();
}

function activityIcon(type: string) {
  if (type === 'call') return <ArrowUpRight className="h-4 w-4" />;
  if (type === 'email') return <Mail className="h-4 w-4" />;
  if (type === 'message') return <MessageSquare className="h-4 w-4" />;
  if (type === 'meeting') return <Users className="h-4 w-4" />;
  return <Activity className="h-4 w-4" />;
}

export default function PartnerCrmPage() {
  const { isLoading: appLoading } = useAppContext();
  const [data, setData] = useState<CRMData | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [activityOffset, setActivityOffset] = useState(0);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityHasMore, setActivityHasMore] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const activityRequestId = useRef(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showNewAccount, setShowNewAccount] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState('');
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [accountName, setAccountName] = useState('');
  const [accountType, setAccountType] = useState('prospect');
  const [accountPriority, setAccountPriority] = useState('medium');
  const [accountCity, setAccountCity] = useState('');
  const [accountIndustry, setAccountIndustry] = useState('');
  const [accountContactName, setAccountContactName] = useState('');
  const [accountContactRole, setAccountContactRole] = useState('');
  const [accountContactChannel, setAccountContactChannel] = useState('');
  const [accountCurrentState, setAccountCurrentState] = useState('');
  const [accountNotes, setAccountNotes] = useState('');
  const [accountSourceConfidence, setAccountSourceConfidence] = useState('D');
  const [accountSourceCheckedAt, setAccountSourceCheckedAt] = useState('');
  const [accountNextAction, setAccountNextAction] = useState('');
  const [accountNextFollowUp, setAccountNextFollowUp] = useState('');
  const [accountWebsite, setAccountWebsite] = useState('');
  const [accountPhone, setAccountPhone] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [accountSource, setAccountSource] = useState('');
  const [accountHypothesis, setAccountHypothesis] = useState('');
  const [activityType, setActivityType] = useState('call');
  const [activityDirection, setActivityDirection] = useState('outbound');
  const [activitySubject, setActivitySubject] = useState('');
  const [activityBody, setActivityBody] = useState('');
  const [activityOutcome, setActivityOutcome] = useState('');
  const [activityStage, setActivityStage] = useState<StageValue | ''>('');
  const [activityFollowUp, setActivityFollowUp] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('');

  const refresh = useCallback(async (keepSelection = true) => {
    setLoading(true);
    const result = await getPartnerCrmData(getTelegramInitData() || undefined);
    if (!result.success) {
      setData(null);
      toast.error(result.error || 'Нет доступа к CRM');
    } else {
      const next = result.data as CRMData;
      setData(next);
      setSelectedId((current) => {
        if (keepSelection && current && next.accounts.some((item) => item.id === current)) return current;
        return next.accounts[0]?.id || '';
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!appLoading) void refresh(false);
  }, [appLoading, refresh]);

  useEffect(() => {
    const requestId = ++activityRequestId.current;
    if (!selectedId || appLoading) {
      setActivities([]);
      setActivityOffset(0);
      setActivityTotal(0);
      setActivityHasMore(false);
      setActivityLoading(false);
      return;
    }
    let cancelled = false;
    setActivityLoading(true);
    void getPartnerCrmActivities(selectedId, 0, getTelegramInitData() || undefined).then((result) => {
      if (cancelled || requestId !== activityRequestId.current) return;
      if (!result.success) {
        setActivities([]);
        setActivityOffset(0);
        setActivityTotal(0);
        setActivityHasMore(false);
        toast.error(result.error || 'Не удалось загрузить историю');
        return;
      }
      setActivities(result.data.items as ActivityItem[]);
      setActivityOffset(result.data.nextOffset);
      setActivityTotal(result.data.total);
      setActivityHasMore(result.data.hasMore);
    }).finally(() => {
      if (!cancelled && requestId === activityRequestId.current) setActivityLoading(false);
    });
    return () => { cancelled = true; };
  }, [selectedId, appLoading]);

  const accounts = data?.accounts ?? [];
  const tasks = data?.tasks ?? [];
  const selected = accounts.find((item) => item.id === selectedId) ?? null;
  const selectedActivities = activities.filter((item) => item.account_id === selectedId);
  const selectedTasks = tasks.filter((item) => item.account_id === selectedId);
  const selectedFullPackage = readFullPackageProgress(selected?.metadata);

  const visibleAccounts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return accounts
      .filter((item) => typeFilter === 'all' || item.account_type === typeFilter)
      .filter((item) => stageFilter === 'all' || item.stage === stageFilter)
      .filter((item) => !query || [
        item.name, item.industry, item.city, item.contact_name, item.contact_phone, item.contact_email,
      ].some((value) => String(value || '').toLowerCase().includes(query)))
      .sort((a, b) => {
        const priority = { high: 0, medium: 1, low: 2 } as Record<string, number>;
        return (priority[a.priority] ?? 1) - (priority[b.priority] ?? 1)
          || new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      });
  }, [accounts, search, stageFilter, typeFilter]);

  const stats = useMemo(() => ({
    prospects: accounts.filter((item) => item.account_type === 'prospect').length,
    ready: accounts.filter((item) => item.account_type === 'prospect' && item.stage === 'ready').length,
    researched: accounts.filter((item) => item.account_type === 'prospect' && item.stage === 'researched').length,
    partners: accounts.filter((item) => item.stage === 'partner_active').length,
    followups: accounts.filter((item) => isOverdue(item.next_follow_up_at)).length,
    tasks: tasks.filter((item) => item.status === 'open').length,
  }), [accounts, tasks]);

  function resetAccountForm() {
    setEditingAccountId('');
    setAccountName('');
    setAccountType('prospect');
    setAccountPriority('medium');
    setAccountCity('');
    setAccountIndustry('');
    setAccountContactName('');
    setAccountContactRole('');
    setAccountContactChannel('');
    setAccountWebsite('');
    setAccountPhone('');
    setAccountEmail('');
    setAccountSource('');
    setAccountHypothesis('');
    setAccountCurrentState('');
    setAccountNotes('');
    setAccountSourceConfidence('D');
    setAccountSourceCheckedAt('');
    setAccountNextAction('');
    setAccountNextFollowUp('');
  }

  function startEditingAccount() {
    if (!selected) return;
    setEditingAccountId(selected.id);
    setAccountName(selected.name);
    setAccountType(selected.account_type);
    setAccountPriority(selected.priority || 'medium');
    setAccountCity(selected.city || '');
    setAccountIndustry(selected.industry || '');
    setAccountContactName(selected.contact_name || '');
    setAccountContactRole(selected.contact_role || '');
    setAccountContactChannel(selected.contact_channel || '');
    setAccountWebsite(selected.website || '');
    setAccountPhone(selected.contact_phone || '');
    setAccountEmail(selected.contact_email || '');
    setAccountSource(selected.source_url || '');
    setAccountHypothesis(selected.hypothesis || '');
    setAccountCurrentState(selected.current_state || '');
    setAccountNotes(selected.notes || '');
    setAccountSourceConfidence(selected.source_confidence || 'D');
    setAccountSourceCheckedAt(toDateTimeLocal(selected.source_checked_at));
    setAccountNextAction(selected.next_action || '');
    setAccountNextFollowUp(toDateTimeLocal(selected.next_follow_up_at));
    setShowNewAccount(true);
    setShowActivityForm(false);
    setShowTaskForm(false);
  }

  async function handleCreateAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accountName.trim()) return;
    setSaving(true);
    const isEditing = !!editingAccountId;
    const result = await savePartnerCrmAccount({
      id: editingAccountId || undefined,
      name: accountName,
      account_type: accountType as 'prospect' | 'partner' | 'client' | 'vendor',
      priority: accountPriority as 'low' | 'medium' | 'high',
      city: accountCity,
      industry: accountIndustry,
      contact_name: accountContactName,
      contact_role: accountContactRole,
      contact_channel: accountContactChannel,
      website: accountWebsite,
      contact_phone: accountPhone,
      contact_email: accountEmail,
      source_url: accountSource,
      source_confidence: accountSourceConfidence as 'A' | 'B' | 'C' | 'D' | 'user_confirmed',
      source_checked_at: toIso(accountSourceCheckedAt),
      hypothesis: accountHypothesis,
      current_state: accountCurrentState,
      notes: accountNotes,
      next_action: accountNextAction,
      next_follow_up_at: toIso(accountNextFollowUp),
      stage: isEditing && selected ? selected.stage as StageValue : 'researched',
    }, getTelegramInitData() || undefined);
    setSaving(false);
    if (!result.success) return toast.error(result.error || 'Не удалось создать карточку');
    toast.success(isEditing ? 'Карточка обновлена' : 'Карточка добавлена');
    setShowNewAccount(false);
    resetAccountForm();
    if (isEditing) {
      await refresh();
    } else {
      await refresh(false);
      if (result.data?.id) setSelectedId(result.data.id);
    }
  }

  async function handleAddActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !activitySubject.trim()) return;
    setSaving(true);
    const result = await addPartnerCrmActivity({
      account_id: selected.id,
      activity_type: activityType as 'call' | 'email' | 'message' | 'meeting' | 'note',
      direction: activityDirection as 'outbound' | 'inbound' | 'internal',
      subject: activitySubject,
      body: activityBody,
      outcome: activityOutcome,
      stage_after: activityStage,
      next_follow_up_at: toIso(activityFollowUp) || '',
    }, getTelegramInitData() || undefined);
    setSaving(false);
    if (!result.success) return toast.error(result.error || 'Не удалось записать активность');
    toast.success('Активность записана');
    if (result.data) {
      setActivities((current) => [result.data as ActivityItem, ...current]);
      setActivityOffset((current) => current + 1);
      setActivityTotal((current) => current + 1);
    }
    setActivitySubject('');
    setActivityBody('');
    setActivityOutcome('');
    setActivityStage('');
    setActivityFollowUp('');
    setShowActivityForm(false);
    await refresh();
  }

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !taskTitle.trim()) return;
    setSaving(true);
    const result = await createPartnerCrmTask({
      account_id: selected.id,
      title: taskTitle,
      due_at: toIso(taskDue),
    }, getTelegramInitData() || undefined);
    setSaving(false);
    if (!result.success) return toast.error(result.error || 'Не удалось создать задачу');
    toast.success('Задача добавлена');
    setTaskTitle('');
    setTaskDue('');
    setShowTaskForm(false);
    await refresh();
  }

  async function toggleTask(task: Task) {
    const result = await setPartnerCrmTaskStatus(task.id, task.status !== 'done', getTelegramInitData() || undefined);
    if (!result.success) return toast.error(result.error || 'Не удалось обновить задачу');
    await refresh();
  }

  const copyPromptToClipboard = async (prompt: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success(successMessage);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = prompt;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      if (copied) toast.success(successMessage);
      else toast.error('Не удалось скопировать. Разреши доступ к буферу обмена.');
    }
  };

  const copyAccountResearchPrompt = async (account: Account) => {
    if (account.account_type !== 'prospect') return;
    const field = (value?: string | null) => value?.trim() || 'не указано';
    const prompt = [
      'Подготовь актуальное исследование компании для следующего персонального шага в oneSitePlsBot Partner CRM.',
      '',
      'КОМПАНИЯ И КОНТЕКСТ ИЗ CRM',
      `Название: ${account.name}`,
      `Тип / этап: ${account.account_type} / ${STAGE_LABELS[account.stage] || account.stage}`,
      `Приоритет: ${account.priority}`,
      `Город: ${field(account.city)}`,
      `Отрасль: ${field(account.industry)}`,
      `Официальный сайт из CRM: ${field(account.website)}`,
      `Контактное лицо: ${field(account.contact_name)}`,
      `Роль контакта: ${field(account.contact_role)}`,
      `Канал контакта: ${field(account.contact_channel)}`,
      `Телефон: ${field(account.contact_phone)}`,
      `Email: ${field(account.contact_email)}`,
      `Источник: ${field(account.source_url)}`,
      `Уверенность источника: ${account.source_confidence}`,
      `Последняя проверка источника: ${field(account.source_checked_at)}`,
      `Что уже известно: ${field(account.current_state)}`,
      `Наша гипотеза: ${field(account.hypothesis)}`,
      `Заметки: ${field(account.notes)}`,
      `Следующее действие в CRM: ${field(account.next_action)}`,
      '',
      'ЗАДАЧА ИССЛЕДОВАНИЯ',
      '1. Проверь, что это именно нужная компания и нужный город. Не смешивай одноимённые организации и филиалы.',
      '2. Изучи актуальный официальный сайт, публичные страницы услуг/каталога/бронирования, публичные соцсети и надёжные справочники. Для каждого важного факта дай прямую ссылку и дату проверки.',
      '3. Составь короткий профиль: чем компания реально занимается, для кого работает, география, ключевые продукты/услуги, как клиент сейчас оставляет заявку/бронирует/покупает.',
      '4. Разбери клиентский путь и видимые операционные процессы: расписание/слоты, парк или ассортимент, заявки из разных каналов, предоплата, договоры, выдача/возврат, сертификаты, повторные обращения — только то, что относится к этой компании и подтверждается источниками.',
      '5. Найди возможные точки улучшения, но отделяй наблюдаемую проблему от гипотезы. Не утверждай, что у компании хаос, потери, ручной учёт или неудобная CRM, если это не подтверждено.',
      '6. Сопоставь выявленные потребности с реальными возможностями oneSitePlsBot. Перед обещанием функции проверь текущий main и фактический код платформы; демо-страница не означает действующее внедрение или клиента.',
      '7. Определи вероятную роль лица, принимающего решение, и лучший публично подтверждённый канал первого обращения. Если имя, телефон или email не опубликованы или не подтверждены — прямо так и напиши, не угадывай и не генерируй контакты.',
      '8. Дай персональный повод для первого касания: конкретное наблюдение о компании + осторожная гипотеза пользы + один лёгкий вопрос. Подготовь короткий вариант для подходящего канала и альтернативный opening для звонка.',
      '9. Заверши рекомендуемым следующим действием, что нужно перепроверить перед отправкой, уровнем уверенности и списком источников.',
      '',
      'ФОРМАТ ОТВЕТА',
      '- Краткий executive brief (до 8 строк).',
      '- Подтверждённые факты / неподтверждённые гипотезы / пробелы.',
      '- Карта клиентского пути и 2–4 конкретные точки потенциальной пользы.',
      '- Контакты и канал: только опубликованные/проверенные сведения.',
      '- Персональный draft первого сообщения и сценарий первого звонка.',
      '- Рекомендуемый next step и что надо проверить перед ним.',
      '- Источники с URL, датой проверки и краткой оценкой надёжности.',
      '',
      'ОГРАНИЧЕНИЯ CRM И ДОСТОВЕРНОСТИ',
      '- Не отправляй сообщения и не имитируй отправку. Подготовленный текст — только draft, не касание.',
      '- Не меняй CRM, pipeline, задачи, follow-up или историю событий. Не создавай activity и не считай research контактом.',
      '- Не превращай prospect в partner/client и не путай компанию с нашим demo crew.',
      '- Не выдумывай контакты, оборот, размер команды, стек, проблемы, бюджет, отзывы или договорённости.',
      '- Если источник недоступен, устарел или противоречит другому — обозначь это явно.',
      '- Не предлагай массовую рассылку. Нужен один аккуратный, персональный и проверяемый следующий шаг.',
    ].join('\n');
    await copyPromptToClipboard(prompt, `Бриф для исследования «${account.name}» скопирован`);
  };

  const copyMorePrompt = async () => {
    const selectedName = selected?.name || 'не выбрана';
    const prompt = [
      'Продолжи итеративную разработку oneSitePlsBot в репозитории salavey13/carTest. Работай как инженерный партнёр: изучай текущее состояние, реализуй полезные изменения, проверяй их и оставляй воспроизводимый отчёт.',
      '',
      'СНАЧАЛА — АКТУАЛЬНОЕ СОСТОЯНИЕ',
      '- Начинай с актуального main, открытых/недавних PR, статусов GitHub Actions и реальных Vercel deployments. Не предполагай, что ветки, PR или квоты из старых инструкций всё ещё актуальны.',
      '- PR #1403 (Partner CRM) и #1404 (Technoliga) уже были объединены в main. Не продолжай работу в закрытых ветках этих PR; создай свежую ветку от актуального main.',
      '- Проверь текущие файлы, tests, docs и production Supabase schema/migration history перед любым изменением БД. Не повторяй уже применённые миграции и не дублируй schema.',
      '- Не объявляй route smoke/build/deployment проверенным, если нет реального успешного результата. Если Vercel preview quota/деплой недоступен, честно зафиксируй ограничение и используй доступные CI/static checks.',
      '',
      'ПРИОРИТЕТЫ ЭТОЙ ИТЕРАЦИИ',
      '1. /technoliga: развивать содержательную техническую историю о трибологии и ГТМ, объяснять контекст, механизм как гипотезу/описание литературы, область применимости, диагностику и критерии контроля. Разделяй общие научные сведения, гипотезы отдельных публикаций и подтверждённые документы конкретного производителя. Не усиливай рекламные обещания без доказательств.',
      '2. /partner-crm: довести ежедневный UX для Павла и Djorudjov; развивать персональные account research briefs, follow-up, задачи, фильтры, историю и next steps только на проверяемых данных.',
      '3. Общий layout: standalone-страницы должны явно отключать ненужные платформенные Header/Footer/BottomNav/StickyChat через ClientLayout, а не маскировать их CSS.',
      '4. Исправлять найденные regressions и миграционные edge cases, обновлять профильные docs и тесты.',
      '',
      'НЕ НАРУШАТЬ ГАРАНТИИ PARTNER CRM',
      '- Production migrations 20261209031015_partner_crm_v1 и 20261209174446_partner_crm_atomic_activity_v1 уже применены. Сначала сверяй фактическую историю и схему.',
      '- История касаний грузится для выбранной компании страницами по 50; сохраняй пагинацию и отсутствие глобального обрезания.',
      '- partner_crm_record_activity атомарно пишет событие и изменяет pipeline/follow-up. Не разделяй эту транзакцию.',
      '- Сохраняй Telegram initData freshness, signed actor cookie, server-side allowlist обоих участников и точную модель доступа/RLS. Не делай массовых RLS изменений.',
      '- Статус меняется только при явной фиксации реального события. Draft сообщения не считается отправленным; подготовка research не создаёт activity.',
      '- prospect, partner, client и demo crew — разные сущности. Не превращай prospect/demo в клиента и не придумывай контакты.',
      '- Существующие записи и роли должны быть перечитаны из production перед выводами; не полагайся на статические цифры из этого prompt.',
      '',
      'ТЕКУЩИЙ UI SNAPSHOT (может устареть — перепроверь)',
      `Маршрут: /partner-crm. Выбранная карточка: ${selectedName}.`,
      `Prospects: ${stats.prospects} (ready: ${stats.ready}, researched: ${stats.researched}); активных партнёров: ${stats.partners}; просроченных follow-up: ${stats.followups}; открытых задач: ${stats.tasks}.`,
      '',
      'КАЧЕСТВО И ОТЧЁТ',
      '- Проверяй мобильный и desktop UX, доступы обоих партнёров, auth/cookie/initData, RLS и server actions.',
      '- Запускай целевые тесты, ESLint, Vitest и build, если среда позволяет. Добавляй regression tests для найденных edge cases.',
      '- Не изменяй production данные без необходимости и без проверки результата; не выполняй destructive SQL.',
      '- В конце обнови документацию и перечисли: изменения, тесты с результатами, фактически проверенные deployments, что осталось неподтверждённым и найденные риски.',
    ].join('\n');
    await copyPromptToClipboard(prompt, 'Актуальный план следующей итерации скопирован ✨');
  };

  if (appLoading || loading) {
    return (
      <main className="min-h-screen bg-[#07090d] text-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-lime-200"><Loader2 className="h-5 w-5 animate-spin" />Подключаем партнёрскую CRM…</div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-[#07090d] text-white px-5 py-20">
        <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-center">
          <CircleAlert className="mx-auto mb-4 h-9 w-9 text-orange-300" />
          <h1 className="text-2xl font-semibold">Доступ закрыт</h1>
          <p className="mt-2 text-sm text-zinc-400">Для входа нужна подтверждённая Telegram-сессия и активное членство в partner CRM.</p>
          <button onClick={() => void refresh(false)} className="mt-5 rounded-xl bg-lime-300 px-5 py-3 font-semibold text-black">Повторить проверку</button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#07090d] px-3 pb-12 pt-20 text-white sm:px-6">
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-lime-400/[0.07] blur-[120px]" />
        <div className="absolute -left-40 top-[35rem] h-[28rem] w-[28rem] rounded-full bg-cyan-400/[0.05] blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.8) 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
      </div>

      <div className="relative z-10 mx-auto max-w-[1500px]">
        <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-lime-200">
              <Sparkles className="h-4 w-4" /> oneSitePlsBot · SLY13
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Partner CRM<span className="text-lime-300">.</span></h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">Общий рабочий контур Павла и Djorudjov: компании, партнёрства, касания, задачи и следующие шаги.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-lime-300/20 bg-lime-300/10 px-3 py-2 text-xs text-lime-100"><span className="h-2 w-2 rounded-full bg-lime-300" /> {data.viewer.role === 'owner' ? 'Owner' : 'Partner access'}</span>
            <button onClick={() => void refresh()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"><RefreshCw className="h-4 w-4" /> Обновить</button>
            <button onClick={() => { resetAccountForm(); setShowNewAccount(true); }} className="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-4 py-2 text-sm font-bold text-black hover:bg-lime-200"><Plus className="h-4 w-4" /> Новая карточка</button>
          </div>
        </header>

        <section className="mb-5 rounded-2xl border border-fuchsia-300/20 bg-gradient-to-r from-[#211027] to-[#10151d] p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-200">
                <Sparkles className="h-4 w-4" /> REELS LEAGUE · OPERATIONS
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-300/40 bg-orange-400/15 px-2 py-0.5 text-[10px] font-black tracking-[0.16em] text-orange-200 shadow-[0_0_18px_rgba(251,146,60,0.12)]">🔥 HOT</span>
              </div>
              <h2 className="mt-1 text-lg font-bold">Reels Boss · штаб лиги</h2>
              <p className="mt-1 max-w-2xl text-sm text-zinc-300">Единая инструкция, быстрые ссылки на факультеты и волны, динамическая постановка ежедневных задач.</p>
            </div>
            <a href="https://github.com/salavey13/carTest/blob/main/docs/REELS_BOSS_PLAYBOOK_RU.md" target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-fuchsia-200/30 bg-fuchsia-300/10 px-4 py-2.5 text-sm font-semibold text-fuchsia-100 hover:bg-fuchsia-300/20">
              Плейбук Reels Boss <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { slug: 'reels-league', name: 'REELS LEAGUE', href: '/franchize/reels-league/landing', wall: '/franchize/reels-league/community' },
              { slug: 'reels-ugc', name: 'UGC лига', href: '/franchize/reels-ugc/landing', wall: '/franchize/reels-ugc/community' },
              { slug: 'reels-ai-factory', name: 'НЕЙРО · AI Factory', href: '/franchize/reels-ai-factory/landing', wall: '/franchize/reels-ai-factory/community' },
              { slug: 'reels-mama', name: 'МАМА лига', href: '/franchize/reels-mama/landing', wall: '/franchize/reels-mama/community' },
            ].map((crew) => (
              <div key={crew.slug} className="rounded-xl border border-white/10 bg-black/20 p-3">
                <div className="text-sm font-semibold text-white">{crew.name}</div>
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  <a href={crew.href} className="inline-flex items-center gap-1 text-fuchsia-200 hover:text-white">Страница <ArrowUpRight className="h-3 w-3" /></a>
                  <a href={crew.wall} className="inline-flex items-center gap-1 text-lime-200 hover:text-white">Волна <ArrowUpRight className="h-3 w-3" /></a>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: 'Потенциальные клиенты', value: stats.prospects, icon: <Target className="h-4 w-4" />, hint: 'в базе' },
            { label: 'Готовы к контакту', value: stats.ready, icon: <Send className="h-4 w-4" />, hint: 'не значит отправлено' },
            { label: 'Активные партнёры', value: stats.partners, icon: <Handshake className="h-4 w-4" />, hint: 'подтверждённые' },
            { label: 'Просроченные follow-up', value: stats.followups, icon: <CalendarClock className="h-4 w-4" />, hint: 'нужен разбор' },
            { label: 'Открытые задачи', value: stats.tasks, icon: <CheckCircle2 className="h-4 w-4" />, hint: 'в работе' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-white/10 bg-[#10151d]/90 p-4">
              <div className="flex items-center justify-between text-zinc-500"><span className="text-[11px] uppercase tracking-wider">{stat.label}</span><span className="text-lime-200">{stat.icon}</span></div>
              <div className="mt-2 text-3xl font-bold tabular-nums">{stat.value}</div>
              <div className="mt-1 text-[11px] text-zinc-500">{stat.hint}</div>
            </div>
          ))}
        </section>

        {showNewAccount && (
          <form onSubmit={handleCreateAccount} className="mb-5 rounded-2xl border border-lime-300/20 bg-[#111820] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">{editingAccountId ? 'Редактировать карточку' : 'Новая карточка'}</h2><button type="button" onClick={() => { setShowNewAccount(false); setEditingAccountId(''); }} className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"><X className="h-4 w-4" /></button></div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs text-zinc-400">Название *<input required value={accountName} onChange={(e) => setAccountName(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-lime-300/50" placeholder="Компания / партнёр" /></label>
              <label className="text-xs text-zinc-400">Тип<select value={accountType} onChange={(e) => setAccountType(e.target.value)} disabled={!!editingAccountId} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090d12] px-3 py-2.5 text-sm text-white disabled:opacity-50"><option value="prospect">Потенциальный клиент</option><option value="partner">Партнёр</option><option value="client">Клиент</option><option value="vendor">Поставщик</option></select></label>
              <label className="text-xs text-zinc-400">Приоритет<select value={accountPriority} onChange={(e) => setAccountPriority(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090d12] px-3 py-2.5 text-sm text-white"><option value="high">Высокий</option><option value="medium">Средний</option><option value="low">Низкий</option></select></label>
              <label className="text-xs text-zinc-400">Город<input value={accountCity} onChange={(e) => setAccountCity(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Город" /></label>
              <label className="text-xs text-zinc-400">Ниша<input value={accountIndustry} onChange={(e) => setAccountIndustry(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Например, мотопрокат" /></label>
              <label className="text-xs text-zinc-400">Контактное лицо<input value={accountContactName} onChange={(e) => setAccountContactName(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Имя" /></label>
              <label className="text-xs text-zinc-400">Роль<input value={accountContactRole} onChange={(e) => setAccountContactRole(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Владелец / управляющий" /></label>
              <label className="text-xs text-zinc-400">Канал связи<input value={accountContactChannel} onChange={(e) => setAccountContactChannel(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Звонок / email / форма" /></label>
              <label className="text-xs text-zinc-400">Официальный сайт<input value={accountWebsite} onChange={(e) => setAccountWebsite(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="https://" /></label>
              <label className="text-xs text-zinc-400">Телефон<input value={accountPhone} onChange={(e) => setAccountPhone(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="+7 ..." /></label>
              <label className="text-xs text-zinc-400">Email<input value={accountEmail} onChange={(e) => setAccountEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="name@company.ru" /></label>
              <label className="text-xs text-zinc-400">Источник<input value={accountSource} onChange={(e) => setAccountSource(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Ссылка на источник" /></label>
              <label className="text-xs text-zinc-400">Уверенность источника<select value={accountSourceConfidence} onChange={(e) => setAccountSourceConfidence(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090d12] px-3 py-2.5 text-sm text-white"><option value="A">A · официальный</option><option value="B">B · каталог / карты</option><option value="C">C · внутренняя metadata</option><option value="D">D · гипотеза / рекомендация</option><option value="user_confirmed">Подтверждено пользователем</option></select></label>
              <label className="text-xs text-zinc-400">Источник проверен<input type="datetime-local" value={accountSourceCheckedAt} onChange={(e) => setAccountSourceCheckedAt(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" /></label>
              <label className="text-xs text-zinc-400 sm:col-span-2 lg:col-span-1">Гипотеза<input value={accountHypothesis} onChange={(e) => setAccountHypothesis(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Что можно улучшить?" /></label>
              <label className="text-xs text-zinc-400 sm:col-span-2">Что уже известно<textarea value={accountCurrentState} onChange={(e) => setAccountCurrentState(e.target.value)} rows={2} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Факты из источников / разговора" /></label>
              <label className="text-xs text-zinc-400 sm:col-span-2">Заметки<textarea value={accountNotes} onChange={(e) => setAccountNotes(e.target.value)} rows={2} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Внутренние заметки" /></label>
              <label className="text-xs text-zinc-400 sm:col-span-2">Следующее действие<input value={accountNextAction} onChange={(e) => setAccountNextAction(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Например, проверить владельца и позвонить" /></label>
              <label className="text-xs text-zinc-400 sm:col-span-2">Следующий контакт<input type="datetime-local" value={accountNextFollowUp} onChange={(e) => setAccountNextFollowUp(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" /></label>
            </div>
            <div className="mt-4 flex justify-end"><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-5 py-2.5 text-sm font-bold text-black disabled:opacity-50">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {editingAccountId ? 'Сохранить изменения' : 'Сохранить карточку'}</button></div>
          </form>
        )}

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.55fr)]">
          <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#10151d]/95">
            <div className="border-b border-white/10 p-4">
              <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Компании и партнёры <span className="ml-1 text-xs font-normal text-zinc-500">{visibleAccounts.length}</span></h2><Filter className="h-4 w-4 text-zinc-500" /></div>
              <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск по названию, городу, контакту…" className="w-full rounded-xl border border-white/10 bg-black/30 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-lime-300/40" /></div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="min-w-0 rounded-lg border border-white/10 bg-[#090d12] px-2 py-2 text-xs text-zinc-300"><option value="all">Все типы</option><option value="prospect">Prospects</option><option value="partner">Партнёры</option><option value="client">Клиенты</option><option value="vendor">Поставщики</option></select>
                <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="min-w-0 rounded-lg border border-white/10 bg-[#090d12] px-2 py-2 text-xs text-zinc-300"><option value="all">Все статусы</option>{STAGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              </div>
            </div>
            <div className="max-h-[720px] space-y-1 overflow-y-auto p-2">
              {visibleAccounts.map((item) => (
                <div key={item.id} className={'rounded-xl border p-2 transition ' + (selectedId === item.id ? 'border-lime-300/30 bg-lime-300/[0.08]' : 'border-transparent hover:border-white/10 hover:bg-white/[0.04]')}>
                  <button type="button" onClick={() => { setSelectedId(item.id); setShowActivityForm(false); setShowTaskForm(false); }} aria-pressed={selectedId === item.id} className="w-full rounded-lg p-1 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime-300">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><div className="truncate text-sm font-semibold text-white">{item.name}</div><div className="mt-1 truncate text-xs text-zinc-500">{item.city || 'Город не указан'}{item.industry ? ' · ' + item.industry : ''}</div></div>
                      <span className={'shrink-0 rounded-md border px-2 py-1 text-[10px] ' + (PRIORITY_STYLES[item.priority] || PRIORITY_STYLES.medium)}>{item.priority === 'high' ? 'HIGH' : item.priority === 'low' ? 'LOW' : 'MID'}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className={'rounded-md border px-2 py-1 text-[10px] ' + (STAGE_STYLES[item.stage] || 'border-white/10 bg-white/5 text-zinc-300')}>{STAGE_LABELS[item.stage] || item.stage}</span>
                      <span className="text-[10px] text-zinc-500">{TYPE_LABELS[item.account_type] || item.account_type}</span>
                      {item.next_follow_up_at && <span className={'ml-auto inline-flex items-center gap-1 text-[10px] ' + (isOverdue(item.next_follow_up_at) ? 'text-red-300' : 'text-zinc-500')}><Clock3 className="h-3 w-3" />{formatDate(item.next_follow_up_at)}</span>}
                    </div>
                  </button>
                  {item.account_type === 'prospect' && (
                    <button type="button" onClick={() => void copyAccountResearchPrompt(item)} className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-cyan-300/20 bg-cyan-300/[0.06] px-3 py-2 text-[11px] font-semibold text-cyan-100 transition hover:bg-cyan-300/[0.12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
                      <Clipboard className="h-3.5 w-3.5" /> Подготовить исследование
                    </button>
                  )}
                </div>
              ))}
              {!visibleAccounts.length && <div className="px-4 py-10 text-center text-sm text-zinc-500">Ничего не найдено. Добавь карточку или измени фильтр.</div>}
            </div>
          </section>

          <section className="min-w-0 space-y-4">
            {selected ? (
              <>
                <div className="rounded-2xl border border-white/10 bg-[#10151d]/95 p-4 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2"><span className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] uppercase tracking-wider text-zinc-400">{TYPE_LABELS[selected.account_type]}</span><span className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-zinc-400">Источник: {selected.source_confidence === 'user_confirmed' ? 'подтверждён' : selected.source_confidence}{selected.source_checked_at ? ' · ' + formatDate(selected.source_checked_at) : ' · не перепроверен'}</span></div>
                      <h2 className="break-words text-2xl font-bold">{selected.name}</h2>
                      <p className="mt-1 text-sm text-zinc-400">{[selected.industry, selected.city].filter(Boolean).join(' · ') || 'Описание пока не добавлено'}</p>
                    </div>
                    <span className={'self-start rounded-lg border px-3 py-2 text-xs ' + (STAGE_STYLES[selected.stage] || 'border-white/10 bg-white/5 text-zinc-300')}>{STAGE_LABELS[selected.stage] || selected.stage}</span>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-black/25 p-3"><div className="text-[10px] uppercase tracking-wider text-zinc-500">Контакт</div><div className="mt-1 text-sm">{selected.contact_name || 'Не указан'}{selected.contact_role ? ' · ' + selected.contact_role : ''}</div><div className="mt-1 break-all text-xs text-zinc-400">{selected.contact_phone || selected.contact_email || selected.contact_channel || 'Канал не подтверждён'}</div></div>
                    <div className="rounded-xl bg-black/25 p-3"><div className="text-[10px] uppercase tracking-wider text-zinc-500">Следующий шаг</div><div className="mt-1 text-sm">{selected.next_action || 'Не назначен'}</div><div className={'mt-1 text-xs ' + (isOverdue(selected.next_follow_up_at) ? 'text-red-300' : 'text-zinc-400')}>{formatDate(selected.next_follow_up_at)}</div></div>
                  </div>
                  {selected.current_state && <div className="mt-4"><div className="text-[10px] uppercase tracking-wider text-zinc-500">Что уже известно</div><p className="mt-1 text-sm leading-relaxed text-zinc-300">{selected.current_state}</p></div>}
                  {selectedFullPackage && (() => {
                    const completed = selectedFullPackage.steps.filter((step) => step.status === 'done').length;
                    const percent = Math.round((completed / selectedFullPackage.steps.length) * 100);
                    const statusLabel: Record<FullPackageStep['status'], string> = { done: 'Готово', in_progress: 'В работе', planned: 'План', blocked: 'Блокер' };
                    const statusStyle: Record<FullPackageStep['status'], string> = {
                      done: 'border-emerald-300/20 bg-emerald-300/10 text-emerald-200',
                      in_progress: 'border-lime-300/20 bg-lime-300/10 text-lime-100',
                      planned: 'border-white/10 bg-white/[0.03] text-zinc-400',
                      blocked: 'border-red-300/20 bg-red-300/10 text-red-200',
                    };
                    return (
                      <section className="mt-5 rounded-2xl border border-lime-300/15 bg-gradient-to-br from-lime-300/[0.06] via-black/20 to-cyan-300/[0.04] p-4" aria-label="Прогресс Full Package">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div><div className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime-200/80">Delivery progress</div><h3 className="mt-1 text-base font-bold text-white">Full Package</h3><p className="mt-1 text-xs text-zinc-400">Прогресс поставки — отдельно от этапа отношений в CRM.</p></div>
                          <div className="text-right"><div className="text-2xl font-bold tabular-nums text-lime-100">{percent}%</div><div className="text-[10px] text-zinc-500">{completed} из {selectedFullPackage.steps.length} завершено</div></div>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Готовность Full Package" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                          <div className="h-full rounded-full bg-lime-300 transition-[width]" style={{ width: `${percent}%` }} />
                        </div>
                        <ol className="mt-4 grid gap-2 sm:grid-cols-2">
                          {selectedFullPackage.steps.map((step, index) => (
                            <li key={step.key} className="flex min-w-0 items-start gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-2.5">
                              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/[0.06] text-[10px] text-zinc-400">{index + 1}</span>
                              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-zinc-100">{step.title}</span><span className={'rounded-md border px-1.5 py-0.5 text-[9px] ' + statusStyle[step.status]}>{statusLabel[step.status]}</span></div>{step.note && <p className="mt-1 text-[10px] leading-relaxed text-zinc-500">{step.note}</p>}</div>
                            </li>
                          ))}
                        </ol>
                      </section>
                    );
                  })()}
                  {selected.hypothesis && <div className="mt-4"><div className="text-[10px] uppercase tracking-wider text-lime-200/70">Гипотеза / повод</div><p className="mt-1 text-sm leading-relaxed text-zinc-300">{selected.hypothesis}</p></div>}
                  {selected.notes && <p className="mt-4 whitespace-pre-wrap text-xs leading-relaxed text-zinc-500">{selected.notes}</p>}
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button onClick={() => setShowActivityForm((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-4 py-2.5 text-sm font-bold text-black"><Plus className="h-4 w-4" /> Записать касание</button>
                    <button onClick={startEditingAccount} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-zinc-200 hover:bg-white/10"><Clipboard className="h-4 w-4" /> Изменить карточку</button>
                    <button onClick={() => setShowTaskForm((value) => !value)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white hover:bg-white/10"><CalendarClock className="h-4 w-4" /> Добавить задачу</button>
                    {selected.website && <a href={selected.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/10">Сайт <ArrowUpRight className="h-3 w-3" /></a>}
                    {typeof selected.metadata?.our_landing === 'string' && <a href={selected.metadata.our_landing} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-lime-300/20 bg-lime-300/5 px-4 py-2.5 text-sm text-lime-100 hover:bg-lime-300/10">Наша страница <ArrowUpRight className="h-3 w-3" /></a>}
                    {typeof selected.metadata?.our_demo_landing === 'string' && <a href={selected.metadata.our_demo_landing} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/5 px-4 py-2.5 text-sm text-cyan-100 hover:bg-cyan-300/10">Наше демо <ArrowUpRight className="h-3 w-3" /></a>}
                    {selected.contact_email && <a href={'mailto:' + selected.contact_email} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/10"><Mail className="h-4 w-4" /> Email</a>}
                    {selected.source_url && <a href={selected.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/10">Источник <ArrowUpRight className="h-3 w-3" /></a>}
                  </div>
                </div>

                {showActivityForm && (
                  <form onSubmit={handleAddActivity} className="rounded-2xl border border-lime-300/20 bg-[#111820] p-4">
                    <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Новое касание / событие</h3><button type="button" onClick={() => setShowActivityForm(false)} className="text-zinc-500"><X className="h-4 w-4" /></button></div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs text-zinc-400">Тип<select value={activityType} onChange={(e) => setActivityType(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090d12] px-3 py-2.5 text-sm text-white"><option value="call">Звонок</option><option value="email">Email</option><option value="message">Сообщение</option><option value="meeting">Встреча</option><option value="note">Заметка</option></select></label>
                      <label className="text-xs text-zinc-400">Направление<select value={activityDirection} onChange={(e) => setActivityDirection(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090d12] px-3 py-2.5 text-sm text-white"><option value="outbound">Исходящее</option><option value="inbound">Входящее</option><option value="internal">Внутреннее</option></select></label>
                      <label className="text-xs text-zinc-400 sm:col-span-2">Заголовок *<input required value={activitySubject} onChange={(e) => setActivitySubject(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Например: позвонили, ответил владелец" /></label>
                      <label className="text-xs text-zinc-400 sm:col-span-2">Результат / заметка<textarea value={activityBody} onChange={(e) => setActivityBody(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Что реально произошло? Что подтвердил собеседник?" /></label>
                      <label className="text-xs text-zinc-400">Результат контакта<input value={activityOutcome} onChange={(e) => setActivityOutcome(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Ответил / не дозвонились / попросил..." /></label>
                      <label className="text-xs text-zinc-400">Статус после события<select value={activityStage} onChange={(e) => setActivityStage(e.target.value as StageValue | '')} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090d12] px-3 py-2.5 text-sm text-white"><option value="">Не менять статус</option>{STAGES.filter(([value]) => value !== 'researched' && value !== 'ready').map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                      <label className="text-xs text-zinc-400 sm:col-span-2">Следующий контакт<input type="datetime-local" value={activityFollowUp} onChange={(e) => setActivityFollowUp(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" /></label>
                    </div>
                    <p className="mt-3 text-[11px] text-zinc-500">«Контакт состоялся» выбирай только после реального исходящего/входящего звонка, письма, сообщения или встречи. Подготовленный текст не считается касанием.</p>
                    <div className="mt-4 flex justify-end"><button disabled={saving} className="rounded-xl bg-lime-300 px-5 py-2.5 text-sm font-bold text-black disabled:opacity-50">{saving ? 'Сохраняем…' : 'Сохранить событие'}</button></div>
                  </form>
                )}

                {showTaskForm && (
                  <form onSubmit={handleCreateTask} className="rounded-2xl border border-white/10 bg-[#111820] p-4">
                    <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Новая задача</h3><button type="button" onClick={() => setShowTaskForm(false)} className="text-zinc-500"><X className="h-4 w-4" /></button></div>
                    <div className="grid gap-3 sm:grid-cols-[1fr_220px]"><input required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" placeholder="Что нужно сделать?" /><input type="datetime-local" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white" /></div>
                    <div className="mt-3 flex justify-end"><button disabled={saving} className="rounded-xl bg-lime-300 px-5 py-2.5 text-sm font-bold text-black disabled:opacity-50">Добавить задачу</button></div>
                  </form>
                )}

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-[#10151d]/95 p-4">
                    <div className="mb-3 flex items-center justify-between"><h3 className="flex items-center gap-2 font-semibold"><Activity className="h-4 w-4 text-cyan-200" /> История</h3><span className="text-xs text-zinc-500">{activityTotal}</span></div>
                    <div className="space-y-3">
                      {selectedActivities.map((item) => (
                        <div key={item.id} className="flex gap-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-cyan-200">{activityIcon(item.activity_type)}</div>
                          <div className="min-w-0 flex-1 border-b border-white/[0.06] pb-3">
                            <div className="flex flex-wrap items-center justify-between gap-1"><div className="text-sm font-medium">{item.subject}</div><time className="text-[10px] text-zinc-500">{formatDate(item.occurred_at)}</time></div>
                            {item.body && <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-zinc-400">{item.body}</p>}
                            {item.stage_after && <span className="mt-2 inline-block rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-zinc-300">→ {STAGE_LABELS[item.stage_after] || item.stage_after}</span>}
                          </div>
                        </div>
                      ))}
                      {!selectedActivities.length && !activityLoading && <p className="py-6 text-center text-xs text-zinc-500">История пока пустая. Запиши первое реальное касание или заметку.</p>}
                      {activityLoading && <p className="py-3 text-center text-xs text-zinc-500">Загружаем историю…</p>}
                      {activityHasMore && <div className="pt-2 text-center"><button type="button" disabled={activityLoading} onClick={async () => {
                        if (!selectedId || activityLoading) return;
                        setActivityLoading(true);
                        const requestId = activityRequestId.current;
                        const requestedAccountId = selectedId;
                        const result = await getPartnerCrmActivities(requestedAccountId, activityOffset, getTelegramInitData() || undefined);
                        if (requestId !== activityRequestId.current) return;
                        if (!result.success) toast.error(result.error || 'Не удалось загрузить историю');
                        else {
                          setActivities((current) => [...current, ...(result.data.items as ActivityItem[])]);
                          setActivityOffset(result.data.nextOffset);
                          setActivityTotal(result.data.total);
                          setActivityHasMore(result.data.hasMore);
                        }
                        if (requestId === activityRequestId.current) setActivityLoading(false);
                      }} className="rounded-lg border border-white/10 px-4 py-2 text-xs text-zinc-300 hover:bg-white/5 disabled:opacity-50">{activityLoading ? 'Загружаем…' : 'Показать ещё'}</button></div>}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#10151d]/95 p-4">
                    <div className="mb-3 flex items-center justify-between"><h3 className="flex items-center gap-2 font-semibold"><CalendarClock className="h-4 w-4 text-orange-200" /> Задачи</h3><span className="text-xs text-zinc-500">{selectedTasks.filter((item) => item.status === 'open').length} открыто</span></div>
                    <div className="space-y-2">
                      {selectedTasks.map((task) => (
                        <div key={task.id} className="flex items-start gap-3 rounded-xl bg-black/20 p-3">
                          <button onClick={() => void toggleTask(task)} aria-label={task.status === 'done' ? 'Вернуть задачу' : 'Завершить задачу'} className={'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ' + (task.status === 'done' ? 'border-lime-300 bg-lime-300 text-black' : 'border-white/20 text-transparent hover:border-lime-300')}><Check className="h-3 w-3" /></button>
                          <div className="min-w-0 flex-1"><div className={'text-sm ' + (task.status === 'done' ? 'text-zinc-500 line-through' : 'text-zinc-200')}>{task.title}</div>{task.description && <div className="mt-1 text-xs text-zinc-500">{task.description}</div>}<div className={'mt-1 text-[10px] ' + (isOverdue(task.due_at) && task.status === 'open' ? 'text-red-300' : 'text-zinc-500')}>{formatDate(task.due_at)}</div></div>
                        </div>
                      ))}
                      {!selectedTasks.length && <p className="py-6 text-center text-xs text-zinc-500">Задач пока нет. Добавь следующий конкретный шаг.</p>}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-12 text-center text-sm text-zinc-500">Выбери карточку слева, чтобы увидеть детали и историю.</div>
            )}
          </section>
        </div>

        <footer className="mt-8 rounded-2xl border border-white/10 bg-gradient-to-r from-[#111820] to-[#0b1118] p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div><div className="flex items-center gap-2 text-sm font-semibold text-white"><Sparkles className="h-4 w-4 text-lime-200" /> План следующего хода</div><p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-400">Актуальный handoff для следующего AI-агента: сначала проверить main, production-схему и реальные deployment-статусы, затем продолжить продуктовую работу без нарушения CRM-гарантий.</p></div>
            <button onClick={() => void copyMorePrompt()} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-lime-300/30 bg-lime-300/10 px-5 py-3 text-sm font-bold text-lime-100 transition hover:bg-lime-300/20"><Clipboard className="h-4 w-4" /> Скопировать план</button>
          </div>
        </footer>
      </div>
    </main>
  );
}
