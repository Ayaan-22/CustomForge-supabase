begin;

-- Customer instructions are separate from private staff notes.
alter table public.orders add column if not exists customer_note text
  check (char_length(customer_note) <= 180);

-- Extend the existing checkout transaction without duplicating its pricing,
-- stock, ownership or idempotency logic. Replays never amend a saved order.
create or replace function public.checkout_cart_with_note(
  p_shipping_address_id uuid,
  p_shipping_address jsonb,
  p_payment_method text,
  p_idempotency_key text,
  p_customer_note text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  result jsonb;
  note text := btrim(p_customer_note);
begin
  if note is null or char_length(note) not between 1 and 180 then
    raise exception 'Invalid order note' using errcode = '22023';
  end if;
  result := public.checkout_cart(p_shipping_address_id, p_shipping_address, p_payment_method, p_idempotency_key);
  if (result->>'reused')::boolean is false then
    update public.orders set customer_note = note
      where id = (result #>> '{order,id}')::uuid and user_id = auth.uid()
        and idempotency_key = p_idempotency_key;
    if not found then
      raise exception 'Could not save order note' using errcode = 'P0001';
    end if;
    result := jsonb_set(result, '{order,customer_note}', to_jsonb(note));
  end if;
  return result;
end;
$$;

revoke all on function public.checkout_cart_with_note(uuid,jsonb,text,text,text) from public, anon;
grant execute on function public.checkout_cart_with_note(uuid,jsonb,text,text,text) to authenticated;
notify pgrst, 'reload schema';
commit;
