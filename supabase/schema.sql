-- Deber 6 - Chat en tiempo real cliente/vendedor
-- Pegar completo en Supabase > SQL Editor > Run
-- Antes: Authentication > Providers > Email > desactivar "Confirm email"

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  role text not null check (role in ('seller', 'customer')),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  seller_name text not null,
  name text not null,
  description text not null,
  price numeric(10,2) not null check (price > 0),
  image_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  product_name text not null,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  customer_name text not null,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  seller_name text not null,
  last_message text,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_id, customer_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null,
  sender_role text not null check (sender_role in ('seller', 'customer')),
  text text not null check (char_length(text) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

-- Crea el perfil automáticamente al registrarse (nombre y rol vienen en los metadatos)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data->>'role' = 'seller' then 'seller' else 'customer' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "profiles: lectura autenticada" on public.profiles
  for select to authenticated using (true);

create policy "products: lectura autenticada" on public.products
  for select to authenticated using (true);
create policy "products: el vendedor publica los suyos" on public.products
  for insert to authenticated
  with check (
    seller_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'seller')
  );

create policy "conversations: participantes leen" on public.conversations
  for select to authenticated
  using (customer_id = auth.uid() or seller_id = auth.uid());
create policy "conversations: el cliente crea" on public.conversations
  for insert to authenticated with check (customer_id = auth.uid());
create policy "conversations: participantes actualizan" on public.conversations
  for update to authenticated
  using (customer_id = auth.uid() or seller_id = auth.uid());

create policy "messages: participantes leen" on public.messages
  for select to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = conversation_id and (c.customer_id = auth.uid() or c.seller_id = auth.uid())
  ));
create policy "messages: participantes escriben" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and (c.customer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- ---------- Realtime ----------
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.conversations;
