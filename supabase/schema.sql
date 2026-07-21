-- Barcode Inventory schema
-- Run this once in your Supabase project's SQL editor.

create extension if not exists pgcrypto;

create table if not exists batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists batch_items (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references batches (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  barcode text not null,
  product_name text,
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  unique (batch_id, barcode)
);

create table if not exists stock_movements (
  id uuid primary key default gen_random_uuid(),
  batch_item_id uuid not null references batch_items (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  barcode text not null,
  change integer not null,
  created_at timestamptz not null default now()
);

create index if not exists batch_items_batch_id_idx on batch_items (batch_id);
create index if not exists stock_movements_batch_item_id_idx on stock_movements (batch_item_id);

alter table batches enable row level security;
alter table batch_items enable row level security;
alter table stock_movements enable row level security;

create policy "Users manage their own batches" on batches
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users manage their own batch items" on batch_items
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users manage their own stock movements" on stock_movements
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Atomically add or remove stock for a barcode within a batch, and record
-- the movement. Positive p_delta adds stock, negative removes it. Runs as
-- the calling user (security invoker) so RLS policies above still apply.
create or replace function adjust_stock(
  p_batch_id uuid,
  p_barcode text,
  p_product_name text,
  p_delta integer
) returns batch_items
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_item batch_items;
  v_new_qty integer;
begin
  if not exists (
    select 1 from batches where id = p_batch_id and user_id = auth.uid()
  ) then
    raise exception 'Batch not found';
  end if;

  select * into v_item
    from batch_items
    where batch_id = p_batch_id and barcode = p_barcode
    for update;

  if not found then
    if p_delta < 0 then
      raise exception 'Item with barcode % not found in this batch', p_barcode;
    end if;

    insert into batch_items (batch_id, user_id, barcode, product_name, quantity)
    values (p_batch_id, auth.uid(), p_barcode, nullif(p_product_name, ''), p_delta)
    returning * into v_item;
  else
    v_new_qty := v_item.quantity + p_delta;
    if v_new_qty < 0 then
      raise exception 'Not enough stock: only % left', v_item.quantity;
    end if;

    update batch_items
      set quantity = v_new_qty,
          product_name = coalesce(nullif(p_product_name, ''), product_name),
          updated_at = now()
      where id = v_item.id
      returning * into v_item;
  end if;

  insert into stock_movements (batch_item_id, user_id, barcode, change)
  values (v_item.id, auth.uid(), p_barcode, p_delta);

  return v_item;
end;
$$;
