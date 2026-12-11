-- 11 audit: append-only activity log
set search_path = public, extensions;

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_roles text,
  action text not null check (action in ('insert', 'update', 'delete')),
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index activity_logs_entity_idx on public.activity_logs (entity_type, entity_id);
create index activity_logs_created_idx on public.activity_logs (created_at desc);
create index activity_logs_actor_idx on public.activity_logs (actor_id);

create or replace function private.activity_logs_immutable()
returns trigger
language plpgsql
as $$
begin
  raise exception 'activity_logs is append-only' using errcode = '42501';
end;
$$;

create trigger activity_logs_immutable
  before update or delete on public.activity_logs
  for each row execute function private.activity_logs_immutable();

create or replace function private.log_activity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_roles text;
  v_before jsonb;
  v_after jsonb;
  v_entity uuid;
  v_headers jsonb;
begin
  if tg_op = 'DELETE' then
    v_before := to_jsonb(old);
    v_entity := (v_before ->> 'id')::uuid;
  elsif tg_op = 'UPDATE' then
    v_before := to_jsonb(old);
    v_after := to_jsonb(new);
    v_entity := (v_after ->> 'id')::uuid;
  else
    v_after := to_jsonb(new);
    v_entity := (v_after ->> 'id')::uuid;
  end if;

  select string_agg(r.code, ',' order by r.code) into v_roles
  from public.user_roles ur
  join public.roles r on r.id = ur.role_id
  where ur.user_id = v_actor;

  begin
    v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    v_headers := null;
  end;

  insert into public.activity_logs (
    actor_id, actor_roles, action, entity_type, entity_id,
    before_data, after_data, ip_address, user_agent
  ) values (
    v_actor,
    v_roles,
    lower(tg_op),
    tg_table_name,
    v_entity,
    v_before,
    v_after,
    case
      when coalesce(v_headers ->> 'x-forwarded-for', '') ~ '^[0-9a-fA-F:.]+$'
        then (v_headers ->> 'x-forwarded-for')::inet
      else null
    end,
    v_headers ->> 'user-agent'
  );

  return coalesce(new, old);
end;
$$;

-- audited tables -------------------------------------------------------------
create trigger audit_students
  after insert or update or delete on public.students
  for each row execute function private.log_activity();

create trigger audit_student_enrollments
  after insert or update or delete on public.student_enrollments
  for each row execute function private.log_activity();

create trigger audit_faculty
  after insert or update or delete on public.faculty
  for each row execute function private.log_activity();

create trigger audit_attendance_sessions
  after insert or update or delete on public.attendance_sessions
  for each row execute function private.log_activity();

create trigger audit_attendance_records
  after insert or update or delete on public.attendance_records
  for each row execute function private.log_activity();

create trigger audit_examination_results
  after insert or update or delete on public.examination_results
  for each row execute function private.log_activity();

create trigger audit_fee_payments
  after insert or update or delete on public.fee_payments
  for each row execute function private.log_activity();

create trigger audit_fee_allocations
  after insert or update or delete on public.fee_payment_allocations
  for each row execute function private.log_activity();

create trigger audit_student_fee_assignments
  after insert or update or delete on public.student_fee_assignments
  for each row execute function private.log_activity();

create trigger audit_user_roles
  after insert or update or delete on public.user_roles
  for each row execute function private.log_activity();

create trigger audit_documents
  after insert or update or delete on public.documents
  for each row execute function private.log_activity();
