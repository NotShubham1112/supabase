-- 02 identity: profiles, roles, user_roles, RBAC helpers
set search_path = public, extensions;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email citext unique,
  full_name text not null default '',
  phone text,
  avatar_url text,
  status public.user_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_system boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete restrict,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (user_id, role_id),
  check (expires_at is null or expires_at > granted_at)
);

create index user_roles_user_idx on public.user_roles (user_id);
create index user_roles_role_idx on public.user_roles (role_id);
create index profiles_status_idx on public.profiles (status);

insert into public.roles (code, name, description) values
  ('SUPER_ADMIN', 'Super Administrator', 'Full control including role management'),
  ('PRINCIPAL', 'Principal', 'Institutional oversight and read access'),
  ('ADMINISTRATOR', 'Administrator', 'Day-to-day institutional administration'),
  ('FACULTY', 'Faculty', 'Teaching staff'),
  ('ACCOUNTANT', 'Accountant', 'Fee and finance management'),
  ('EXAMINATION_OFFICER', 'Examination Officer', 'Examination and result management'),
  ('STUDENT', 'Student', 'Student self-service')
on conflict (code) do nothing;

-- helpers --------------------------------------------------------------------
create or replace function private.has_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.code = any (p_roles)
      and (ur.expires_at is null or ur.expires_at > now())
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR']);
$$;

create or replace function private.has_any_staff_role()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select private.has_role(array['SUPER_ADMIN', 'PRINCIPAL', 'ADMINISTRATOR', 'FACULTY', 'ACCOUNTANT', 'EXAMINATION_OFFICER']);
$$;

revoke execute on function private.has_role(text[]) from public, anon;
revoke execute on function private.is_admin() from public, anon;
revoke execute on function private.has_any_staff_role() from public, anon;
grant execute on function private.has_role(text[]) to authenticated, service_role;
grant execute on function private.is_admin() to authenticated, service_role;
grant execute on function private.has_any_staff_role() to authenticated, service_role;

-- new auth user -> profile + STUDENT role ------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_student_role uuid;
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'user'), '@', 1)),
    new.phone
  )
  on conflict (id) do nothing;

  select id into v_student_role from public.roles where code = 'STUDENT';
  if v_student_role is not null then
    insert into public.user_roles (user_id, role_id)
    values (new.id, v_student_role)
    on conflict (user_id, role_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_erp on auth.users;
create trigger on_auth_user_created_erp
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- role assignment guard: only SUPER_ADMIN (or the database owner) may change --
create or replace function private.guard_user_roles()
returns trigger
language plpgsql
as $$
declare
  v_claims text := current_setting('request.jwt.claims', true);
begin
  -- database owner / service role / no JWT context (internal triggers, seed)
  if current_user in ('postgres', 'supabase_admin', 'service_role')
     or v_claims is null or v_claims = '' then
    return coalesce(new, old);
  end if;

  if not private.has_role(array['SUPER_ADMIN']) then
    raise exception 'Only SUPER_ADMIN may modify role assignments'
      using errcode = '42501';
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists guard_user_roles_ins on public.user_roles;
create trigger guard_user_roles_ins
  before insert on public.user_roles
  for each row execute function private.guard_user_roles();

drop trigger if exists guard_user_roles_upd on public.user_roles;
create trigger guard_user_roles_upd
  before update on public.user_roles
  for each row execute function private.guard_user_roles();

drop trigger if exists guard_user_roles_del on public.user_roles;
create trigger guard_user_roles_del
  before delete on public.user_roles
  for each row execute function private.guard_user_roles();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger roles_set_updated_at
  before update on public.roles
  for each row execute function public.set_updated_at();
