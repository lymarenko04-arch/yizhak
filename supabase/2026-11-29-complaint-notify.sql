-- Позначка, що лист про скаргу вже надіслано (щоб не слати двічі).
alter table public.complaints add column if not exists notified_at timestamptz;
