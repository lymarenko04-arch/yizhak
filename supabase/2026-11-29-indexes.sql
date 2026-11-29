-- Індекси під часті запити, щоб стрічка й кабінети не гальмували, коли наборів і броней стане тисячі.
create index if not exists shops_owner_idx on public.shops (owner_id);                       -- «мій заклад» і всі правила доступу закладу
create index if not exists res_active_idx on public.reservations (expires_at) where status = 'reserved'; -- expire_old() на кожному відкритті
create index if not exists res_buyer_status_idx on public.reservations (buyer_id, status);   -- ліміт 3 броні в reserve_offer
create index if not exists res_offer_idx on public.reservations (offer_id);                  -- броні набору, видалення набору
create index if not exists res_created_idx on public.reservations (created_at desc);         -- аналітика власника
create index if not exists offers_created_idx on public.offers (created_at desc);            -- аналітика власника, «мої набори»
create index if not exists offers_active_idx on public.offers (pickup_to) where status = 'active'; -- стрічка й закриття старих наборів
create index if not exists complaints_shop_idx on public.complaints (shop_id);
analyze public.shops; analyze public.offers; analyze public.reservations;
select 'ok' as result;
