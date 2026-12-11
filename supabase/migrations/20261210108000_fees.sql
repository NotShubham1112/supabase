-- 09 fees: append-oriented ledger, installments, allocations, reversals
set search_path = public, extensions;

create table public.fee_heads (
  id uuid primary key default gen_random_uuid(),
  code citext not null unique,
  name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete restrict,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  semester_id uuid not null,
  name text not null,
  due_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, semester_id, academic_year_id),
  constraint fee_structures_semester_course_fk
    foreign key (semester_id, course_id)
    references public.semesters (id, course_id) on delete restrict,
  constraint fee_structures_semester_year_fk
    foreign key (semester_id, academic_year_id)
    references public.semesters (id, academic_year_id) on delete restrict
);

create index fee_structures_year_idx on public.fee_structures (academic_year_id);
create index fee_structures_semester_idx on public.fee_structures (semester_id);

create table public.fee_structure_items (
  id uuid primary key default gen_random_uuid(),
  fee_structure_id uuid not null references public.fee_structures (id) on delete cascade,
  fee_head_id uuid not null references public.fee_heads (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (fee_structure_id, fee_head_id)
);

create index fee_structure_items_head_idx on public.fee_structure_items (fee_head_id);

create table public.concessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  name text not null,
  concession_type text not null check (concession_type in ('percentage', 'fixed')),
  value numeric(12, 2) not null check (value > 0),
  reason text,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint concessions_percentage_range check (
    concession_type <> 'percentage' or value between 0 and 100
  )
);

create index concessions_student_idx on public.concessions (student_id);
create index concessions_year_idx on public.concessions (academic_year_id);

create table public.student_fee_assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  fee_structure_id uuid not null references public.fee_structures (id) on delete restrict,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  semester_id uuid not null,
  concession_id uuid references public.concessions (id) on delete set null,
  base_amount numeric(12, 2) not null check (base_amount >= 0),
  concession_amount numeric(12, 2) not null default 0 check (concession_amount >= 0),
  final_amount numeric(12, 2) not null check (final_amount >= 0),
  due_date date,
  status public.fee_status not null default 'pending',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, fee_structure_id),
  constraint fee_assignment_amounts check (final_amount = base_amount - concession_amount),
  constraint fee_assignment_semester_fk
    foreign key (semester_id, academic_year_id)
    references public.semesters (id, academic_year_id) on delete restrict
);

create index sfa_student_idx on public.student_fee_assignments (student_id);
create index sfa_structure_idx on public.student_fee_assignments (fee_structure_id);
create index sfa_semester_idx on public.student_fee_assignments (semester_id);
create index sfa_status_idx on public.student_fee_assignments (status);

create table public.fee_installments (
  id uuid primary key default gen_random_uuid(),
  student_fee_id uuid not null references public.student_fee_assignments (id) on delete restrict,
  installment_no smallint not null check (installment_no > 0),
  amount numeric(12, 2) not null check (amount > 0),
  due_date date,
  created_at timestamptz not null default now(),
  unique (student_fee_id, installment_no)
);

create index fee_installments_assignment_idx on public.fee_installments (student_fee_id);

create table public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  receipt_no citext not null unique,
  amount numeric(12, 2) not null check (amount > 0),
  payment_date date not null default current_date,
  method public.payment_method not null,
  transaction_ref text,
  bank_name text,
  remarks text,
  status public.payment_status not null default 'posted',
  received_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index fee_payments_student_idx on public.fee_payments (student_id, payment_date desc);
create index fee_payments_date_idx on public.fee_payments (payment_date desc);

create table public.fee_payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.fee_payments (id) on delete restrict,
  student_fee_id uuid not null references public.student_fee_assignments (id) on delete restrict,
  installment_id uuid references public.fee_installments (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index fpa_payment_idx on public.fee_payment_allocations (payment_id);
create index fpa_assignment_idx on public.fee_payment_allocations (student_fee_id);
create index fpa_installment_idx on public.fee_payment_allocations (installment_id);

create table public.fee_payment_reversals (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.fee_payments (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  reason text not null,
  reversed_by uuid references public.profiles (id) on delete set null,
  reversed_at timestamptz not null default now()
);

create index fee_payment_reversals_payment_idx on public.fee_payment_reversals (payment_id);

create table public.fee_payment_reversal_allocations (
  id uuid primary key default gen_random_uuid(),
  reversal_id uuid not null references public.fee_payment_reversals (id) on delete cascade,
  allocation_id uuid not null references public.fee_payment_allocations (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index fpra_reversal_idx on public.fee_payment_reversal_allocations (reversal_id);
create index fpra_allocation_idx on public.fee_payment_reversal_allocations (allocation_id);

-- guards ---------------------------------------------------------------------
create or replace function private.fee_payment_immutable()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Posted fee payments are immutable; use reverse_fee_payment()'
    using errcode = '42501';
end;
$$;

create trigger fee_payments_immutable
  before update or delete on public.fee_payments
  for each row execute function private.fee_payment_immutable();

create or replace function private.fee_allocation_immutable()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Fee payment allocations are append-only' using errcode = '42501';
end;
$$;

create trigger fee_allocations_immutable
  before update or delete on public.fee_payment_allocations
  for each row execute function private.fee_allocation_immutable();

create or replace function private.fee_assignment_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_structure public.fee_structures%rowtype;
  v_allocated numeric;
begin
  select * into v_structure from public.fee_structures where id = new.fee_structure_id;

  if v_structure.id is null then
    raise exception 'Fee structure % not found', new.fee_structure_id;
  end if;

  if new.academic_year_id <> v_structure.academic_year_id
     or new.semester_id <> v_structure.semester_id then
    raise exception 'Fee assignment year/semester must match its fee structure';
  end if;

  if not exists (
    select 1 from public.student_enrollments se
    where se.student_id = new.student_id and se.semester_id = new.semester_id
  ) then
    raise exception 'Student % is not enrolled in semester %', new.student_id, new.semester_id;
  end if;

  if new.concession_id is not null and not exists (
    select 1 from public.concessions c
    where c.id = new.concession_id
      and c.student_id = new.student_id
      and c.academic_year_id = new.academic_year_id
  ) then
    raise exception 'Concession does not belong to this student and academic year';
  end if;

  if tg_op = 'UPDATE' then
    select coalesce(sum(amount), 0) into v_allocated
    from public.fee_payment_allocations
    where student_fee_id = new.id;
    if v_allocated > new.final_amount then
      raise exception 'Final amount cannot fall below the % already allocated', v_allocated;
    end if;
  end if;

  return new;
end;
$$;

create trigger fee_assignments_guard
  before insert or update on public.student_fee_assignments
  for each row execute function private.fee_assignment_guard();

create or replace function private.fee_installment_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_final numeric;
  v_total numeric;
begin
  select final_amount into v_final
  from public.student_fee_assignments where id = new.student_fee_id;

  select coalesce(sum(amount), 0) into v_total
  from public.fee_installments
  where student_fee_id = new.student_fee_id
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if v_total + new.amount > v_final then
    raise exception 'Installments (%) exceed the assignment amount (%)', v_total + new.amount, v_final;
  end if;

  return new;
end;
$$;

create trigger fee_installments_guard
  before insert or update on public.fee_installments
  for each row execute function private.fee_installment_guard();

create or replace function private.fee_allocation_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.fee_payments%rowtype;
  v_fee public.student_fee_assignments%rowtype;
  v_installment public.fee_installments%rowtype;
  v_payment_total numeric;
  v_fee_total numeric;
  v_installment_total numeric;
begin
  select * into v_payment from public.fee_payments where id = new.payment_id for update;
  if v_payment.id is null then
    raise exception 'Payment % not found', new.payment_id;
  end if;

  select * into v_fee from public.student_fee_assignments where id = new.student_fee_id for update;
  if v_fee.id is null then
    raise exception 'Fee assignment % not found', new.student_fee_id;
  end if;

  if v_fee.student_id <> v_payment.student_id then
    raise exception 'Allocation belongs to a different student than the payment'
      using errcode = '42501';
  end if;

  if new.installment_id is not null then
    select * into v_installment from public.fee_installments where id = new.installment_id for update;
    if v_installment.id is null or v_installment.student_fee_id <> new.student_fee_id then
      raise exception 'Installment does not belong to the allocated fee assignment';
    end if;
  end if;

  select coalesce(sum(amount), 0) into v_payment_total
  from public.fee_payment_allocations
  where payment_id = new.payment_id
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if v_payment_total + new.amount > v_payment.amount then
    raise exception 'Allocations (%) exceed the payment amount (%)', v_payment_total + new.amount, v_payment.amount;
  end if;

  select coalesce(sum(amount), 0) into v_fee_total
  from public.fee_payment_allocations
  where student_fee_id = new.student_fee_id
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if v_fee_total + new.amount > v_fee.final_amount then
    raise exception 'Allocations (%) exceed the amount due (%)', v_fee_total + new.amount, v_fee.final_amount;
  end if;

  if new.installment_id is not null then
    select coalesce(sum(amount), 0) into v_installment_total
    from public.fee_payment_allocations
    where installment_id = new.installment_id
      and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

    if v_installment_total + new.amount > v_installment.amount then
      raise exception 'Allocations (%) exceed the installment amount (%)',
        v_installment_total + new.amount, v_installment.amount;
    end if;
  end if;

  return new;
end;
$$;

create trigger fee_allocations_guard
  before insert on public.fee_payment_allocations
  for each row execute function private.fee_allocation_guard();

create or replace function private.fee_reversal_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.fee_payments%rowtype;
  v_reversed numeric;
begin
  select * into v_payment from public.fee_payments where id = new.payment_id for update;
  select coalesce(sum(amount), 0) into v_reversed
  from public.fee_payment_reversals
  where payment_id = new.payment_id and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if v_reversed + new.amount > v_payment.amount then
    raise exception 'Reversal (%) exceeds the remaining reversible amount (%)',
      v_reversed + new.amount, v_payment.amount;
  end if;

  if new.amount <= 0 then
    raise exception 'Reversal amount must be positive';
  end if;

  return new;
end;
$$;

create trigger fee_reversals_guard
  before insert on public.fee_payment_reversals
  for each row execute function private.fee_reversal_guard();

create or replace function private.fee_reversal_allocation_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_allocation public.fee_payment_allocations%rowtype;
  v_reversal public.fee_payment_reversals%rowtype;
  v_total numeric;
begin
  select * into v_allocation from public.fee_payment_allocations where id = new.allocation_id;
  select * into v_reversal from public.fee_payment_reversals where id = new.reversal_id;

  if v_allocation.payment_id <> v_reversal.payment_id then
    raise exception 'Reversal and allocation belong to different payments';
  end if;

  select coalesce(sum(amount), 0) into v_total
  from public.fee_payment_reversal_allocations
  where allocation_id = new.allocation_id;

  if v_total + new.amount > v_allocation.amount then
    raise exception 'Reversed amount exceeds the allocation amount';
  end if;

  select coalesce(sum(amount), 0) into v_total
  from public.fee_payment_reversal_allocations
  where reversal_id = new.reversal_id;

  if v_total + new.amount > v_reversal.amount then
    raise exception 'Reversal allocations exceed the reversal amount';
  end if;

  return new;
end;
$$;

create trigger fee_reversal_allocations_guard
  before insert on public.fee_payment_reversal_allocations
  for each row execute function private.fee_reversal_allocation_guard();

create or replace function private.fee_payment_defaults()
returns trigger
language plpgsql
as $$
begin
  if new.received_by is null then
    new.received_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger fee_payments_defaults
  before insert on public.fee_payments
  for each row execute function private.fee_payment_defaults();

-- posting / reversal RPCs ----------------------------------------------------
create or replace function public.post_fee_payment(
  p_student_id uuid,
  p_amount numeric,
  p_method public.payment_method,
  p_allocations jsonb default '[]'::jsonb,
  p_payment_date date default current_date,
  p_receipt_no text default null,
  p_transaction_ref text default null,
  p_remarks text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment_id uuid;
  v_receipt text;
  v_alloc jsonb;
  v_fee_id uuid;
  v_installment_id uuid;
  v_amount numeric;
  v_alloc_total numeric := 0;
begin
  if coalesce(current_setting('request.jwt.claims', true), '') <> ''
     and not private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']) then
    raise exception 'Only finance staff may post payments' using errcode = '42501';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be positive';
  end if;

  if not exists (select 1 from public.students where id = p_student_id) then
    raise exception 'Student % not found', p_student_id;
  end if;

  v_receipt := coalesce(
    p_receipt_no,
    'RCPT-' || to_char(coalesce(p_payment_date, current_date), 'YYYYMMDD') || '-'
      || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  );

  insert into public.fee_payments (
    student_id, receipt_no, amount, payment_date, method, transaction_ref, remarks, received_by
  ) values (
    p_student_id, v_receipt, p_amount, coalesce(p_payment_date, current_date),
    p_method, p_transaction_ref, p_remarks, auth.uid()
  )
  returning id into v_payment_id;

  for v_alloc in
    select value from jsonb_array_elements(coalesce(p_allocations, '[]'::jsonb))
  loop
    v_fee_id := (v_alloc ->> 'student_fee_id')::uuid;
    v_installment_id := nullif(v_alloc ->> 'installment_id', '')::uuid;
    v_amount := (v_alloc ->> 'amount')::numeric;

    if v_fee_id is null or v_amount is null or v_amount <= 0 then
      raise exception 'Each allocation needs student_fee_id and a positive amount';
    end if;

    insert into public.fee_payment_allocations (
      payment_id, student_fee_id, installment_id, amount
    ) values (
      v_payment_id, v_fee_id, v_installment_id, v_amount
    );

    v_alloc_total := v_alloc_total + v_amount;
  end loop;

  if v_alloc_total > p_amount then
    raise exception 'Allocations (%) exceed payment amount (%)', v_alloc_total, p_amount;
  end if;

  return v_payment_id;
end;
$$;

create or replace function public.reverse_fee_payment(
  p_payment_id uuid,
  p_amount numeric,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.fee_payments%rowtype;
  v_reversal_id uuid;
  v_remaining numeric;
  v_alloc public.fee_payment_allocations%rowtype;
  v_take numeric;
  v_alloc_reversed numeric;
begin
  if coalesce(current_setting('request.jwt.claims', true), '') <> ''
     and not private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']) then
    raise exception 'Only finance staff may reverse payments' using errcode = '42501';
  end if;

  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'A reversal reason is required';
  end if;

  select * into v_payment from public.fee_payments where id = p_payment_id for update;
  if not found then
    raise exception 'Payment % not found', p_payment_id;
  end if;

  select v_payment.amount - coalesce(sum(amount), 0) into v_remaining
  from public.fee_payment_reversals where payment_id = p_payment_id;

  if p_amount is null or p_amount <= 0 or p_amount > v_remaining then
    raise exception 'Reversal amount must be between 0 and %', v_remaining;
  end if;

  insert into public.fee_payment_reversals (payment_id, amount, reason, reversed_by)
  values (p_payment_id, p_amount, p_reason, auth.uid())
  returning id into v_reversal_id;

  for v_alloc in
    select * from public.fee_payment_allocations
    where payment_id = p_payment_id
    order by created_at, id
  loop
    exit when p_amount <= 0;
    select coalesce(sum(amount), 0) into v_alloc_reversed
    from public.fee_payment_reversal_allocations
    where allocation_id = v_alloc.id;

    v_take := least(p_amount, v_alloc.amount - v_alloc_reversed);
    if v_take > 0 then
      insert into public.fee_payment_reversal_allocations (reversal_id, allocation_id, amount)
      values (v_reversal_id, v_alloc.id, v_take);
      p_amount := p_amount - v_take;
    end if;
  end loop;

  return v_reversal_id;
end;
$$;

revoke execute on function public.post_fee_payment(uuid, numeric, public.payment_method, jsonb, date, text, text, text) from public, anon;
revoke execute on function public.reverse_fee_payment(uuid, numeric, text) from public, anon;
grant execute on function public.post_fee_payment(uuid, numeric, public.payment_method, jsonb, date, text, text, text) to authenticated, service_role;
grant execute on function public.reverse_fee_payment(uuid, numeric, text) to authenticated, service_role;

-- balances -------------------------------------------------------------------
create or replace view public.v_student_fee_balances
with (security_invoker = true)
as
with allocated as (
  select student_fee_id, sum(amount) as amount
  from public.fee_payment_allocations
  group by student_fee_id
),
reversed as (
  select a.student_fee_id, sum(ra.amount) as amount
  from public.fee_payment_reversal_allocations ra
  join public.fee_payment_allocations a on a.id = ra.allocation_id
  group by a.student_fee_id
)
select
  sfa.id as student_fee_id,
  sfa.student_id,
  sfa.academic_year_id,
  sfa.semester_id,
  fs.name as fee_structure_name,
  sfa.base_amount,
  sfa.concession_amount,
  sfa.final_amount,
  sfa.due_date,
  coalesce(allocated.amount, 0) - coalesce(reversed.amount, 0) as paid_amount,
  sfa.final_amount - (coalesce(allocated.amount, 0) - coalesce(reversed.amount, 0)) as balance_amount,
  case
    when sfa.status = 'waived' then 'waived'
    when coalesce(allocated.amount, 0) - coalesce(reversed.amount, 0) >= sfa.final_amount then 'paid'
    when coalesce(allocated.amount, 0) - coalesce(reversed.amount, 0) > 0 then 'partially_paid'
    when sfa.due_date is not null and sfa.due_date < current_date then 'overdue'
    else 'pending'
  end as payment_status
from public.student_fee_assignments sfa
join public.fee_structures fs on fs.id = sfa.fee_structure_id
left join allocated on allocated.student_fee_id = sfa.id
left join reversed on reversed.student_fee_id = sfa.id;

comment on view public.v_student_fee_balances is
  'Derived fee balances: allocated payments minus reversals, no mutable paid column.';

create trigger fee_structures_set_updated_at
  before update on public.fee_structures
  for each row execute function public.set_updated_at();
create trigger concessions_set_updated_at
  before update on public.concessions
  for each row execute function public.set_updated_at();
create trigger student_fee_assignments_set_updated_at
  before update on public.student_fee_assignments
  for each row execute function public.set_updated_at();
