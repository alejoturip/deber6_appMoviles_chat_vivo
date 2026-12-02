-- Al Toque - Mejoras opcionales (parte 7)
-- Ejecutar DESPUÉS de schema.sql. Se puede correr varias veces sin romper nada.

-- ---------- Mensajes leídos guardados en la base ----------
alter table public.conversations
  add column if not exists last_sender_id uuid references public.profiles(id) on delete set null,
  add column if not exists customer_last_read_at timestamptz,
  add column if not exists seller_last_read_at timestamptz;

-- El resumen de la conversación lo mantiene la base al insertar un mensaje.
-- Así no depende de que la app haga un segundo update, y quien envía ya
-- queda como "leído" hasta su propio mensaje.
create or replace function public.on_message_inserted()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.conversations c
  set last_message = new.text,
      last_message_at = new.created_at,
      last_sender_id = new.sender_id,
      customer_last_read_at = case when new.sender_id = c.customer_id then new.created_at else c.customer_last_read_at end,
      seller_last_read_at = case when new.sender_id = c.seller_id then new.created_at else c.seller_last_read_at end
  where c.id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists on_message_inserted on public.messages;
create trigger on_message_inserted
  after insert on public.messages
  for each row execute function public.on_message_inserted();

-- Marca como leída la conversación para quien llama. Cada participante solo
-- puede mover su propia columna; la otra no se toca.
create or replace function public.mark_conversation_read(conversation uuid)
returns void
language sql
security definer set search_path = public
as $$
  update public.conversations
  set customer_last_read_at = case when customer_id = auth.uid() then now() else customer_last_read_at end,
      seller_last_read_at = case when seller_id = auth.uid() then now() else seller_last_read_at end
  where id = conversation and (customer_id = auth.uid() or seller_id = auth.uid());
$$;

revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- Ya nadie actualiza conversaciones directo desde la app: lo hacen el trigger y la función.
-- Sin esta política un participante podría cambiar la fecha de lectura del otro.
drop policy if exists "conversations: participantes actualizan" on public.conversations;

-- ---------- Fotos de productos (Supabase Storage) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Solo un vendedor sube, y solo dentro de su carpeta: product-images/<su id>/archivo.jpg
drop policy if exists "product-images: el vendedor sube a su carpeta" on storage.objects;
create policy "product-images: el vendedor sube a su carpeta" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'seller')
  );

-- Para borrar, la API de Storage también necesita poder "ver" el archivo.
drop policy if exists "product-images: el dueño ve los suyos" on storage.objects;
create policy "product-images: el dueño ve los suyos" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and owner_id = auth.uid()::text);

drop policy if exists "product-images: el dueño borra" on storage.objects;
create policy "product-images: el dueño borra" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and owner_id = auth.uid()::text);

-- El indicador de "escribiendo..." usa Realtime Presence: no necesita tablas.
