-- Jira clone schema: run in Supabase SQL Editor (or supabase db push)
-- Requires: extensions pgcrypto for gen_random_uuid()

create extension if not exists "pgcrypto";

-- Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_insert_self"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'User'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_key_format check (key ~ '^[A-Z][A-Z0-9]{1,9}$')
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table if not exists public.project_issue_counters (
  project_id uuid primary key references public.projects (id) on delete cascade,
  next_number int not null default 0
);

alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_issue_counters enable row level security;

create or replace function public.is_project_member(p_project uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.project_members m
    where m.project_id = p_project and m.user_id = p_user
  );
$$;

create policy "projects_select_member"
  on public.projects for select
  to authenticated
  using (public.is_project_member(id, auth.uid()));

create policy "project_members_select_self"
  on public.project_members for select
  to authenticated
  using (user_id = auth.uid() or public.is_project_member(project_id, auth.uid()));

create policy "issue_counters_select_member"
  on public.project_issue_counters for select
  to authenticated
  using (public.is_project_member(project_id, auth.uid()));

-- Sprints
create table if not exists public.sprints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  goal text,
  start_date date,
  end_date date,
  state text not null default 'planned' check (state in ('planned', 'active', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sprints enable row level security;

create policy "sprints_select_member"
  on public.sprints for select
  to authenticated
  using (public.is_project_member(project_id, auth.uid()));

-- Issues
create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  number int not null,
  summary text not null,
  description text,
  type text not null default 'task' check (type in ('epic', 'story', 'task', 'bug', 'subtask')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('lowest', 'low', 'medium', 'high', 'highest')),
  reporter_id uuid not null references public.profiles (id) on delete restrict,
  assignee_id uuid references public.profiles (id) on delete set null,
  epic_id uuid references public.issues (id) on delete set null,
  sprint_id uuid references public.sprints (id) on delete set null,
  story_points numeric(6,2),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, number)
);

create index if not exists issues_project_sprint_idx on public.issues (project_id, sprint_id);
create index if not exists issues_project_status_idx on public.issues (project_id, status);

alter table public.issues enable row level security;

create policy "issues_select_member"
  on public.issues for select
  to authenticated
  using (public.is_project_member(project_id, auth.uid()));

-- Comments
create table if not exists public.issue_comments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.issue_comments enable row level security;

create policy "comments_select_member"
  on public.issue_comments for select
  to authenticated
  using (
    exists (
      select 1 from public.issues i
      where i.id = issue_id and public.is_project_member(i.project_id, auth.uid())
    )
  );

create or replace function public.allocate_issue_number(p_project uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare v_next int;
begin
  insert into public.project_issue_counters (project_id, next_number)
  values (p_project, 0)
  on conflict (project_id) do nothing;

  update public.project_issue_counters
  set next_number = next_number + 1
  where project_id = p_project
  returning next_number into v_next;

  return v_next;
end;
$$;

grant usage on schema public to postgres, authenticated, service_role;
grant all on all tables in schema public to postgres, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;

grant execute on function public.allocate_issue_number(uuid) to service_role;
grant execute on function public.is_project_member(uuid, uuid) to authenticated;
