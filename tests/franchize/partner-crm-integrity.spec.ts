import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('Partner CRM history integrity', () => {
  const actions = read('app/partner-crm/actions.ts');
  const page = read('app/partner-crm/page.tsx');
  const migration = read('supabase/migrations/20261209174446_partner_crm_atomic_activity_v1.sql');

  it('loads activity history by account with bounded pagination', () => {
    expect(actions).toContain(".eq('account_id', accountId)");
    expect(actions).toContain(".range(safeOffset, safeOffset + pageSize - 1)");
    expect(actions).toContain("pageSize = 50");
    expect(actions).not.toContain(".from('partner_crm_activities').select('*').order('occurred_at', { ascending: false }).limit(150)");
  });

  it('commits activity and account state in one database function', () => {
    expect(actions).toContain(".rpc('partner_crm_record_activity'");
    expect(migration).toContain('security invoker');
    expect(migration).toContain('insert into public.partner_crm_activities');
    expect(migration).toContain('update public.partner_crm_accounts');
    expect(migration).toContain('return v_activity;');
  });

  it('keeps the transactional RPC unavailable to public API roles', () => {
    expect(migration).toContain('from public, anon, authenticated');
    expect(migration).toContain('to service_role');
  });

  it('offers older history without silently truncating the visible list', () => {
    expect(page).toContain('getPartnerCrmActivities(selectedId, 0');
    expect(page).toContain('Показать ещё');
    expect(page).toContain('selectedActivities.map((item)');
    expect(page).toContain('setActivities((current) => [...current, ...(result.data.items as ActivityItem[])]);');
  });
});
