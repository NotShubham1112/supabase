-- 10 communications & documents
set search_path = public, extensions;

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  category public.announcement_category not null default 'general',
  priority public.announcement_priority not null default 'normal',
  status public.announcement_status not null default 'draft',
  publish_at timestamptz,
  expires_at timestamptz,
  department_id uuid references public.departments (id) on delete set null,
  author_id uuid references public.profiles (id) on delete set null,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint announcements_window check (expires_at is null or publish_at is null or expires_at > publish_at)
);

create index announcements_publish_idx on public.announcements (publish_at desc, expires_at);
create index announcements_department_idx on public.announcements (department_id);
create index announcements_status_idx on public.announcements (status);

create table public.announcement_targets (
  id uuid primary key default gen_random_uuid(),
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  is_all boolean not null default false,
  department_id uuid references public.departments (id) on delete cascade,
  course_id uuid references public.courses (id) on delete cascade,
  role_id uuid references public.roles (id) on delete cascade,
  student_id uuid references public.students (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint announcement_targets_single check (
    is_all or num_nonnulls(department_id, course_id, role_id, student_id, user_id) = 1
  )
);

create index announcement_targets_announcement_idx on public.announcement_targets (announcement_id);
create index announcement_targets_department_idx on public.announcement_targets (department_id);
create index announcement_targets_course_idx on public.announcement_targets (course_id);
create index announcement_targets_role_idx on public.announcement_targets (role_id);
create index announcement_targets_student_idx on public.announcement_targets (student_id);
create index announcement_targets_user_idx on public.announcement_targets (user_id);

create table public.announcement_reads (
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

create index announcement_reads_user_idx on public.announcement_reads (user_id);

create or replace function private.announcement_visible(p_announcement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.announcements a
    where a.id = p_announcement_id
      and a.status = 'published'
      and coalesce(a.publish_at, now()) <= now()
      and (a.expires_at is null or a.expires_at > now())
      and exists (
        select 1
        from public.announcement_targets t
        where t.announcement_id = a.id
          and (
            t.is_all
            or t.user_id = auth.uid()
            or t.role_id in (
              select ur.role_id from public.user_roles ur
              where ur.user_id = auth.uid()
                and (ur.expires_at is null or ur.expires_at > now())
            )
            or t.student_id = private.current_student_id()
            or t.department_id in (
              select s.admission_department_id from public.students s where s.user_id = auth.uid()
            )
            or t.course_id in (
              select se.course_id from public.student_enrollments se
              where se.student_id = private.current_student_id()
            )
          )
      )
  );
$$;

revoke execute on function private.announcement_visible(uuid) from public, anon;
grant execute on function private.announcement_visible(uuid) to authenticated, service_role;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  file_name text not null,
  bucket text not null default 'documents',
  storage_path text not null unique,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes > 0),
  category public.document_category not null default 'other',
  owner_type public.document_owner_type not null,
  owner_id uuid not null,
  student_id uuid references public.students (id) on delete cascade,
  faculty_id uuid references public.faculty (id) on delete cascade,
  department_id uuid references public.departments (id) on delete cascade,
  uploaded_by uuid references public.profiles (id) on delete set null,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint documents_owner_consistent check (
    (owner_type = 'student' and student_id is not null and faculty_id is null and department_id is null)
    or (owner_type = 'faculty' and faculty_id is not null and student_id is null and department_id is null)
    or (owner_type = 'department' and department_id is not null and student_id is null and faculty_id is null)
    or (owner_type = 'other' and student_id is null and faculty_id is null and department_id is null)
  )
);

create index documents_student_idx on public.documents (student_id);
create index documents_faculty_idx on public.documents (faculty_id);
create index documents_department_idx on public.documents (department_id);
create index documents_owner_idx on public.documents (owner_type, owner_id);
create index documents_uploader_idx on public.documents (uploaded_by);

create or replace function private.document_owner_sync()
returns trigger
language plpgsql
as $$
begin
  if new.owner_type = 'student' then
    new.owner_id := new.student_id;
  elsif new.owner_type = 'faculty' then
    new.owner_id := new.faculty_id;
  elsif new.owner_type = 'department' then
    new.owner_id := new.department_id;
  end if;
  if new.uploaded_by is null then
    new.uploaded_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger documents_owner_sync
  before insert or update on public.documents
  for each row execute function private.document_owner_sync();

create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

-- storage bucket (created only if the storage schema exists) -----------------
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('documents', 'documents', false, 52428800)
    on conflict (id) do nothing;
  end if;
end;
$$;
