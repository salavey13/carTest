-- Store an optional budget band and exact amount for SLY13 qualified leads.
alter table public.salavey13_qualification_leads
  add column if not exists budget_tier text,
  add column if not exists budget_amount_rub bigint;

alter table public.salavey13_qualification_leads
  add constraint salavey13_qualification_leads_budget_amount_range
  check (budget_amount_rub is null or budget_amount_rub between 1000 and 100000000);
