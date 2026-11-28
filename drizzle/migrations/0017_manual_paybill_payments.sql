alter table public.store_settings add column if not exists paybill_number text, add column if not exists paybill_account text;
alter table public.orders add column if not exists mpesa_code text;
do $$ declare d text; begin
  select pg_get_functiondef('public.place_order(jsonb)'::regprocedure) into d;
  d := replace(d, $q$pm not in ('mpesa','card','cash')$q$, $q$pm not in ('mpesa','card','cash','paybill')$q$);
  execute d;
end $$;
create or replace function public.submit_paybill_code(_order_id uuid, _code text) returns void
language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(coalesce(_code,''), '\s', '', 'g'));
begin
  if c !~ '^[A-Z0-9]{10}$' then raise exception 'Enter the 10-character M-Pesa confirmation code'; end if;
  update public.orders set mpesa_code = c, payment_status = 'verifying', updated_at = now()
   where id = _order_id and user_id = auth.uid() and payment_method = 'paybill' and payment_status in ('awaiting_payment','verifying','failed');
  if not found then raise exception 'This order is not waiting for a Paybill payment'; end if;
end $$;
revoke all on function public.submit_paybill_code(uuid, text) from public, anon;
grant execute on function public.submit_paybill_code(uuid, text) to authenticated;