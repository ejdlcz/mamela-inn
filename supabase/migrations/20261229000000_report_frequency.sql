alter table public.settings
  add column if not exists report_frequency text not null default 'weekly'
    check (report_frequency in ('off', 'daily', 'weekly', 'biweekly', 'monthly')),
  add column if not exists report_last_sent_at timestamptz;
