-- Apply only WHEN the new sign-in app is published: the old app stops working after this.
begin;

create or replace function public.app_role() returns text
language sql stable set search_path = ''
as $$ select auth.jwt() -> 'app_metadata' ->> 'role' $$;

drop policy if exists "rooms_all_anon" on public.rooms;
drop policy if exists "transactions_all_anon" on public.transactions;
drop policy if exists "settings_all_anon" on public.settings;
revoke all on public.rooms, public.transactions, public.settings from anon;

create policy "rooms_read" on public.rooms for select to authenticated
  using (public.app_role() in ('owner', 'staff'));
create policy "rooms_add" on public.rooms for insert to authenticated
  with check (public.app_role() in ('owner', 'staff'));
create policy "rooms_change" on public.rooms for update to authenticated
  using (public.app_role() in ('owner', 'staff'))
  with check (public.app_role() in ('owner', 'staff'));
create policy "rooms_remove" on public.rooms for delete to authenticated
  using (public.app_role() = 'owner');

create policy "txn_read" on public.transactions for select to authenticated
  using (public.app_role() in ('owner', 'staff'));
create policy "txn_add" on public.transactions for insert to authenticated
  with check (public.app_role() in ('owner', 'staff'));
create policy "txn_change" on public.transactions for update to authenticated
  using (public.app_role() in ('owner', 'staff'))
  with check (public.app_role() in ('owner', 'staff'));

create policy "settings_read" on public.settings for select to authenticated
  using (public.app_role() in ('owner', 'staff'));
create policy "settings_owner" on public.settings for all to authenticated
  using (public.app_role() = 'owner') with check (public.app_role() = 'owner');

-- Staff update room status, but cannot add rooms or change numbers and rates.
create or replace function public.guard_rooms() returns trigger
language plpgsql set search_path = '' as $$
begin
  if public.app_role() = 'staff' then
    if tg_op = 'INSERT' then
      if not exists (select 1 from public.rooms r where r.id = new.id) then
        raise exception 'Only the owner can add rooms';
      end if;
    elsif new.id <> old.id or new.number <> old.number or new.rate <> old.rate then
      raise exception 'Only the owner can change room numbers or rates';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_rooms on public.rooms;
create trigger guard_rooms before insert or update on public.rooms
  for each row execute function public.guard_rooms();

commit;
