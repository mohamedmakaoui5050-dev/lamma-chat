-- LAMMA initial database schema
create extension if not exists pgcrypto;

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  description text not null default '',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'عضو',
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.rooms enable row level security;
alter table public.messages enable row level security;

create policy "Authenticated users can read rooms" on public.rooms
for select to authenticated using (true);
create policy "Authenticated users can create rooms" on public.rooms
for insert to authenticated with check (auth.uid() = created_by);
create policy "Room creators can delete their rooms" on public.rooms
for delete to authenticated using (auth.uid() = created_by);

create policy "Authenticated users can read messages" on public.messages
for select to authenticated using (true);
create policy "Users can send their own messages" on public.messages
for insert to authenticated with check (auth.uid() = user_id);

alter publication supabase_realtime add table public.messages;

insert into public.rooms (name, description, created_by)
select 'الغرفة العامة', 'مساحة للجميع للحديث والتعارف', id
from auth.users
where false
on conflict do nothing;