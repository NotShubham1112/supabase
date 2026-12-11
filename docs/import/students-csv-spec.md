# Student CSV import specification

The import pipeline is **staged, validated and idempotent**. A file is never written
straight into `students`. Data lands in `staging.student_import_rows`, is validated,
and only then is committed in a single transaction.

## 1. Required CSV columns

| Column | Type | Required | Rules |
|---|---|---|---|
| `prn` | text | yes | Unique permanent registration number. Existing PRNs are rejected (never overwritten). |
| `first_name` | text | yes | |
| `middle_name` | text | no | |
| `last_name` | text | yes | |
| `date_of_birth` | date | no | `YYYY-MM-DD`. |
| `gender` | enum | no | `male`, `female`, `other`. |
| `email` | text | no | Lower-cased by `citext`. |
| `phone` | text | no | |
| `department_code` | text | yes | Must exist in `departments.code` (e.g. `CSE`). |
| `course_code` | text | yes | Must exist in `courses.code` and belong to the department. |
| `semester_number` | integer | yes | 1–8; must have a `semesters` row for the batch's academic year + course. |
| `division` | text | yes | `A`–`E`; a `class_sections` row must already exist for the course + semester + division. |
| `roll_number` | text | yes | Unique within the target section. |

Unknown columns are ignored; the full row is retained in `raw_data` JSONB for audit.

Sample:

```csv
prn,first_name,middle_name,last_name,date_of_birth,gender,email,phone,department_code,course_code,semester_number,division,roll_number
YBIT20260001,Aarav,,Sharma,2005-04-12,male,aarav@student.ybit.edu,9876543210,CSE,BT-CSE,1,A,BT-CSE-0001
```

A ready-to-validate three-row example lives at `docs/import/sample-students.csv`.

## 2. Workflow

All RPCs require an authenticated `SUPER_ADMIN` or `ADMINISTRATOR`:

1. **Create batch** — send the parsed rows as a JSON array:
   ```sql
   select public.create_student_import_batch(
     'admissions-2026.csv',
     (select id from public.academic_years where is_active),
     '[{"prn":"YBIT20260002","first_name":"Diya","last_name":"Patel",
        "department_code":"CSE","course_code":"BT-CSE","semester_number":1,
        "division":"A","roll_number":"BT-CSE-0002"}]'::jsonb
   );
   ```
2. **Validate** — returns the number of errors and sets batch status to
   `validated` or `failed`:
   ```sql
   select public.validate_student_import('<batch-uuid>');
   ```
   Inspect problems:
   ```sql
   select r.row_number, e.field_name, e.message
   from staging.import_errors e
   join staging.student_import_rows r on r.id = e.row_id
   where e.batch_id = '<batch-uuid>'
   order by r.row_number;
   ```
3. **Commit** — only a `validated` batch can commit. Returns `(created, skipped)`:
   ```sql
   select * from public.commit_student_import('<batch-uuid>');
   ```

## 3. Guarantees

- **No duplicates**: `students.prn` is unique; rows use
  `insert ... on conflict (prn) do nothing`, so re-running a committed batch is a
  no-op that reports all rows as skipped.
- **Concurrency-safe**: validation and commit take an advisory transaction lock on the
  batch plus `select ... for update`, so two admins cannot commit the same batch
  simultaneously.
- **Atomic**: a failure during commit rolls back every student and enrollment created by
  that batch; the batch stays `validated` and can be retried.
- **No orphan academics**: the enrollment is created in the same transaction as the
  student, with course/semester/section validated by composite foreign keys.
- **No silent status corruption**: batch status transitions are
  `pending → validating → validated|failed → committing → committed`.

## 4. Preparing a file

Any spreadsheet export works. Before calling the RPC:

- Trim whitespace from codes, names and PRNs.
- Normalise dates to `YYYY-MM-DD`.
- Reject rows whose `course_code` does not belong to `department_code`.
- Make sure class sections exist for every `semester_number` + `division` pair (sections
  are created by administrators, not by the importer).

The importer is intentionally strict: it fails validation instead of guessing.
