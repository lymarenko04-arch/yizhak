-- «Допоможіть Їжаку»: ідеї, пропозиції допомоги, волонтерство. Бачить лише власник.
create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  kind text not null check (kind in ('idea','volunteer','money','partner','other')),
  text text not null check (char_length(text) between 1 and 1000),
  contact text check (contact is null or char_length(contact) <= 120),
  status text not null default 'new' check (status in ('new','done')),
  created_at timestamptz not null default now()
);
create index if not exists ideas_created on public.ideas (created_at desc);
alter table public.ideas enable row level security;
drop policy if exists ideas_insert on public.ideas;
create policy ideas_insert on public.ideas for insert to authenticated with check (author_id = auth.uid() and status = 'new');
drop policy if exists ideas_read on public.ideas;
create policy ideas_read on public.ideas for select to authenticated using (author_id = auth.uid() or is_owner());
drop policy if exists ideas_update on public.ideas;
create policy ideas_update on public.ideas for update to authenticated using (is_owner()) with check (is_owner());

create or replace function public.guard_idea() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from ideas where author_id = new.author_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Забагато повідомлень за добу. Напишіть нам: yizhak.ukraine@gmail.com'; end if;
  new.created_at := now(); new.status := 'new';
  return new;
end $$;
drop trigger if exists ideas_guard on public.ideas;
create trigger ideas_guard before insert on public.ideas for each row execute function public.guard_idea();
