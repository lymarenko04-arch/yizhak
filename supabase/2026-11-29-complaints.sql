-- Скарги покупців на набір або заклад. Бачить лише автор і власник Їжака.
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  reason text not null check (reason in ('spoiled', 'mismatch', 'price', 'closed', 'rude', 'other')),
  details text check (char_length(details) <= 600),
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists complaints_created on public.complaints (created_at desc);
create index if not exists complaints_reporter on public.complaints (reporter_id, created_at);
alter table public.complaints enable row level security;

drop policy if exists complaints_insert on public.complaints;
create policy complaints_insert on public.complaints for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'new');
drop policy if exists complaints_read on public.complaints;
create policy complaints_read on public.complaints for select to authenticated
  using (reporter_id = auth.uid() or is_owner());
drop policy if exists complaints_update on public.complaints;
create policy complaints_update on public.complaints for update to authenticated
  using (is_owner()) with check (is_owner());

-- Захист від спаму: до 5 скарг на добу, одна скарга на набір, набір має бути з цього закладу.
create or replace function public.guard_complaint() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from complaints where reporter_id = new.reporter_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Забагато скарг за добу. Напишіть нам: yizhak.ukraine@gmail.com'; end if;
  if new.offer_id is not null and not exists (select 1 from offers where id = new.offer_id and shop_id = new.shop_id) then
    raise exception 'Цей набір не з цього закладу.'; end if;
  if new.offer_id is not null and exists (select 1 from complaints where reporter_id = new.reporter_id and offer_id = new.offer_id) then
    raise exception 'Ви вже поскаржилися на цей набір. Ми розглянемо скаргу.'; end if;
  new.created_at := now(); new.status := 'new';
  return new;
end $$;
drop trigger if exists complaints_guard on public.complaints;
create trigger complaints_guard before insert on public.complaints for each row execute function public.guard_complaint();

select 'ok' as result;
