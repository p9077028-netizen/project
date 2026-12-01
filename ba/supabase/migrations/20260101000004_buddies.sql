-- Only a project administrator provisions mentors after checking training and lived experience.
alter table public.profiles add column savings_daily_net numeric, add column savings_currency text;
create table public.recovery_mentors (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  introduction text not null
);
alter table public.recovery_mentors enable row level security;
create policy mentor_directory on public.recovery_mentors for select to authenticated using (true);

create table public.buddy_threads (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mentor_id uuid not null references public.recovery_mentors(id) on delete cascade,
  unique(member_id, mentor_id), check(member_id <> mentor_id)
);
alter table public.buddy_threads enable row level security;
create policy buddy_read on public.buddy_threads for select to authenticated using (auth.uid() in (member_id, mentor_id));
create policy buddy_start on public.buddy_threads for insert to authenticated with check (member_id = auth.uid());
create policy buddy_end on public.buddy_threads for delete to authenticated using (auth.uid() in (member_id, mentor_id));

create table public.buddy_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.buddy_threads(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check(length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index buddy_messages_by_thread on public.buddy_messages(thread_id, created_at);
alter table public.buddy_messages enable row level security;
create policy buddy_message_read on public.buddy_messages for select to authenticated using
  (exists(select 1 from public.buddy_threads t where t.id = thread_id and auth.uid() in (t.member_id,t.mentor_id)));
create policy buddy_message_send on public.buddy_messages for insert to authenticated with check
  (author_id = auth.uid() and exists(select 1 from public.buddy_threads t where t.id = thread_id and auth.uid() in (t.member_id,t.mentor_id)));
