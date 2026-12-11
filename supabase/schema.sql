-- TenantEase database. Paste this whole file into Supabase > SQL Editor > New query > Run.

create type public.user_role as enum ('tenant', 'manager', 'maintenance');

/* ---------- Profiles (one row per login) ---------- */
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  role public.user_role not null default 'tenant',
  unit text,
  phone text,
  created_at timestamptz not null default now()
);

create function public.current_user_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

-- New sign-ups become tenants. Only the server (app_metadata) can create other roles.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email, role, unit)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_app_meta_data->>'role')::public.user_role, 'tenant'),
    new.raw_user_meta_data->>'unit'
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Signed-in users can never change their own role or email.
create function public.protect_profile() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null then
    new.id := old.id; new.role := old.role; new.email := old.email;
  end if;
  return new;
end $$;
create trigger protect_profile before update on public.profiles
  for each row execute function public.protect_profile();

alter table public.profiles enable row level security;
create policy "read own profile, staff, or everyone if manager" on public.profiles
  for select to authenticated
  using (id = auth.uid() or role in ('manager', 'maintenance') or public.current_user_role() = 'manager');
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

/* ---------- Complaints ---------- */
create table public.complaints (
  id bigint generated always as identity (start with 1001) primary key,
  title text not null check (char_length(title) between 1 and 100),
  description text not null,
  unit text not null,
  category text not null default 'General',
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  status text not null default 'Pending' check (status in ('Pending', 'Assigned', 'In Progress', 'Resolved', 'Closed')),
  tenant_id uuid constraint complaints_tenant_id_fkey references public.profiles(id) on delete set null,
  tenant_name text not null,
  tenant_email text not null,
  assigned_to uuid constraint complaints_assigned_to_fkey references public.profiles(id) on delete set null,
  photos text[] not null default '{}',
  ai_summary text,
  suggested_action text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table public.complaint_activity (
  id bigint generated always as identity primary key,
  complaint_id bigint not null references public.complaints(id) on delete cascade,
  actor_name text not null,
  text text not null,
  created_at timestamptz not null default now()
);

create table public.complaint_comments (
  id bigint generated always as identity primary key,
  complaint_id bigint not null references public.complaints(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null default '',
  author_role text not null default '',
  text text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- Rules for who may change what on a complaint, plus automatic status/timestamps.
create function public.guard_complaint_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.user_role;
begin
  if auth.uid() is not null and pg_trigger_depth() = 1 then
    r := public.current_user_role();
    if r is distinct from 'manager' then
      new.title := old.title; new.description := old.description; new.unit := old.unit;
      new.category := old.category; new.priority := old.priority;
      new.tenant_id := old.tenant_id; new.tenant_name := old.tenant_name; new.tenant_email := old.tenant_email;
      new.assigned_to := old.assigned_to; new.photos := old.photos;
      new.ai_summary := old.ai_summary; new.suggested_action := old.suggested_action;
      if r = 'maintenance' and not (
        (old.status = 'Assigned' and new.status = 'In Progress') or
        (old.status = 'In Progress' and new.status = 'Resolved')
      ) then new.status := old.status; end if;
      if r = 'tenant' and not (old.status = 'Resolved' and new.status in ('Closed', 'Assigned', 'Pending')) then
        new.status := old.status;
      end if;
    end if;
  end if;

  if new.assigned_to is distinct from old.assigned_to then
    if new.assigned_to is not null and new.status = 'Pending' then new.status := 'Assigned'; end if;
    if new.assigned_to is null and new.status = 'Assigned' then new.status := 'Pending'; end if;
  end if;

  if new.status = 'Resolved' and old.status <> 'Resolved' then new.resolved_at := now();
  elsif new.status in ('Pending', 'Assigned', 'In Progress') then new.resolved_at := null; end if;

  new.updated_at := now();
  return new;
end $$;
create trigger guard_complaint_update before update on public.complaints
  for each row execute function public.guard_complaint_update();

-- History entries are written by the database so they can't be faked.
create function public.log_complaint_activity() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor text; assignee text;
begin
  select name into actor from public.profiles where id = auth.uid();
  actor := coalesce(actor, 'System');

  if tg_op = 'INSERT' then
    insert into public.complaint_activity (complaint_id, actor_name, text) values (new.id, actor, 'Complaint submitted');
    return new;
  end if;

  if new.assigned_to is distinct from old.assigned_to then
    if new.assigned_to is null then
      insert into public.complaint_activity (complaint_id, actor_name, text) values (new.id, actor, 'Unassigned');
    else
      select name into assignee from public.profiles where id = new.assigned_to;
      insert into public.complaint_activity (complaint_id, actor_name, text)
        values (new.id, actor, 'Assigned to ' || coalesce(assignee, 'staff'));
    end if;
  end if;

  if new.status is distinct from old.status then
    insert into public.complaint_activity (complaint_id, actor_name, text) values (new.id, actor,
      case new.status when 'In Progress' then 'Work started' when 'Resolved' then 'Work completed'
        when 'Closed' then 'Ticket closed' else 'Status changed to ' || new.status end);
  end if;
  return new;
end $$;
create trigger log_complaint_activity after insert or update on public.complaints
  for each row execute function public.log_complaint_activity();

create function public.fill_comment_author() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  select name, role into p from public.profiles where id = auth.uid();
  new.author_id := auth.uid();
  new.author_name := coalesce(p.name, 'Unknown');
  new.author_role := coalesce(p.role::text, '');
  return new;
end $$;
create trigger fill_comment_author before insert on public.complaint_comments
  for each row execute function public.fill_comment_author();

-- Keep the tenant's name on their complaints up to date after a rename.
create function public.sync_tenant_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.name is distinct from old.name then
    update public.complaints set tenant_name = new.name where tenant_id = new.id;
  end if;
  return new;
end $$;
create trigger sync_tenant_name after update on public.profiles
  for each row execute function public.sync_tenant_name();

/* ---------- Row level security ---------- */
alter table public.complaints enable row level security;
alter table public.complaint_activity enable row level security;
alter table public.complaint_comments enable row level security;

create policy "view complaints" on public.complaints for select to authenticated using (
  public.current_user_role() = 'manager' or tenant_id = auth.uid() or assigned_to = auth.uid());

create policy "tenants file complaints" on public.complaints for insert to authenticated with check (
  tenant_id = auth.uid() and public.current_user_role() = 'tenant' and status = 'Pending' and assigned_to is null);

create policy "update complaints" on public.complaints for update to authenticated
  using (public.current_user_role() = 'manager' or tenant_id = auth.uid() or assigned_to = auth.uid())
  with check (public.current_user_role() = 'manager' or tenant_id = auth.uid() or assigned_to = auth.uid());

create policy "view activity" on public.complaint_activity for select to authenticated
  using (exists (select 1 from public.complaints c where c.id = complaint_id));

create policy "view comments" on public.complaint_comments for select to authenticated
  using (exists (select 1 from public.complaints c where c.id = complaint_id));

create policy "add comments" on public.complaint_comments for insert to authenticated
  with check (author_id = auth.uid() and exists (select 1 from public.complaints c where c.id = complaint_id));

/* ---------- Access, realtime and photo storage ---------- */
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.complaints to authenticated;
grant select on public.complaint_activity to authenticated;
grant select, insert on public.complaint_comments to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter publication supabase_realtime add table public.complaints, public.complaint_activity, public.complaint_comments;

insert into storage.buckets (id, name, public) values ('complaint-photos', 'complaint-photos', true)
  on conflict (id) do nothing;
create policy "upload own complaint photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'complaint-photos' and (storage.foldername(name))[1] = auth.uid()::text);
