
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "academic_years": {
                  Row: {
                    "created_at": string,"end_date": string,"id": string,"is_active": boolean,"name": string,"start_date": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_date": string,"id"?: string,"is_active"?: boolean,"name": string,"start_date": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"end_date"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"start_date"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"activity_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_roles": string | null,"after_data": Json | null,"before_data": Json | null,"created_at": string,"entity_id": string | null,"entity_type": string,"id": string,"ip_address": unknown,"user_agent": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_roles"?: string | null,"after_data"?: Json | null,"before_data"?: Json | null,"created_at"?: string,"entity_id"?: string | null,"entity_type": string,"id"?: string,"ip_address"?: unknown,"user_agent"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_roles"?: string | null,"after_data"?: Json | null,"before_data"?: Json | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string,"id"?: string,"ip_address"?: unknown,"user_agent"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"announcement_reads": {
                  Row: {
                    "announcement_id": string,"read_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "announcement_id": string,"read_at"?: string,"user_id": string
                  }
                  Update: {
                    "announcement_id"?: string,"read_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcement_reads_announcement_id_fkey"
      columns: ["announcement_id"]
isOneToOne: false
      referencedRelation: "announcements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcement_reads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"announcement_targets": {
                  Row: {
                    "announcement_id": string,"course_id": string | null,"created_at": string,"department_id": string | null,"id": string,"is_all": boolean,"role_id": string | null,"student_id": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "announcement_id": string,"course_id"?: string | null,"created_at"?: string,"department_id"?: string | null,"id"?: string,"is_all"?: boolean,"role_id"?: string | null,"student_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "announcement_id"?: string,"course_id"?: string | null,"created_at"?: string,"department_id"?: string | null,"id"?: string,"is_all"?: boolean,"role_id"?: string | null,"student_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcement_targets_announcement_id_fkey"
      columns: ["announcement_id"]
isOneToOne: false
      referencedRelation: "announcements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcement_targets_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcement_targets_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcement_targets_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcement_targets_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcement_targets_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcement_targets_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "announcement_targets_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"announcements": {
                  Row: {
                    "author_id": string | null,"body": string,"category": Database["public"]['Enums']["announcement_category"],"created_at": string,"department_id": string | null,"expires_at": string | null,"id": string,"is_pinned": boolean,"priority": Database["public"]['Enums']["announcement_priority"],"publish_at": string | null,"status": Database["public"]['Enums']["announcement_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"category"?: Database["public"]['Enums']["announcement_category"],"created_at"?: string,"department_id"?: string | null,"expires_at"?: string | null,"id"?: string,"is_pinned"?: boolean,"priority"?: Database["public"]['Enums']["announcement_priority"],"publish_at"?: string | null,"status"?: Database["public"]['Enums']["announcement_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"category"?: Database["public"]['Enums']["announcement_category"],"created_at"?: string,"department_id"?: string | null,"expires_at"?: string | null,"id"?: string,"is_pinned"?: boolean,"priority"?: Database["public"]['Enums']["announcement_priority"],"publish_at"?: string | null,"status"?: Database["public"]['Enums']["announcement_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcements_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcements_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    }
                  ]
                },"attendance_records": {
                  Row: {
                    "created_at": string,"enrollment_id": string,"id": string,"marked_at": string,"marked_by": string | null,"remarks": string | null,"section_id": string,"semester_id": string,"session_id": string,"status": Database["public"]['Enums']["attendance_status"],"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"enrollment_id": string,"id"?: string,"marked_at"?: string,"marked_by"?: string | null,"remarks"?: string | null,"section_id": string,"semester_id": string,"session_id": string,"status": Database["public"]['Enums']["attendance_status"],"student_id": string
                  }
                  Update: {
                    "created_at"?: string,"enrollment_id"?: string,"id"?: string,"marked_at"?: string,"marked_by"?: string | null,"remarks"?: string | null,"section_id"?: string,"semester_id"?: string,"session_id"?: string,"status"?: Database["public"]['Enums']["attendance_status"],"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_record_enrollment_fk"
      columns: ["enrollment_id","student_id","semester_id"]
isOneToOne: false
      referencedRelation: "student_enrollments"
      referencedColumns: ["id","student_id","semester_id"]
    },{
      foreignKeyName: "attendance_record_session_fk"
      columns: ["session_id","semester_id","section_id"]
isOneToOne: false
      referencedRelation: "attendance_sessions"
      referencedColumns: ["id","semester_id","section_id"]
    },{
      foreignKeyName: "attendance_records_marked_by_fkey"
      columns: ["marked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_records_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_records_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_records_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    }
                  ]
                },"attendance_sessions": {
                  Row: {
                    "academic_year_id": string,"course_id": string,"created_at": string,"end_time": string | null,"faculty_id": string,"id": string,"lecture_no": number,"locked_at": string | null,"marked_by": string | null,"section_id": string,"semester_id": string,"session_date": string,"start_time": string | null,"status": Database["public"]['Enums']["attendance_session_status"],"subject_offering_id": string,"submitted_at": string | null,"topic": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"course_id": string,"created_at"?: string,"end_time"?: string | null,"faculty_id": string,"id"?: string,"lecture_no": number,"locked_at"?: string | null,"marked_by"?: string | null,"section_id": string,"semester_id": string,"session_date": string,"start_time"?: string | null,"status"?: Database["public"]['Enums']["attendance_session_status"],"subject_offering_id": string,"submitted_at"?: string | null,"topic"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"course_id"?: string,"created_at"?: string,"end_time"?: string | null,"faculty_id"?: string,"id"?: string,"lecture_no"?: number,"locked_at"?: string | null,"marked_by"?: string | null,"section_id"?: string,"semester_id"?: string,"session_date"?: string,"start_time"?: string | null,"status"?: Database["public"]['Enums']["attendance_session_status"],"subject_offering_id"?: string,"submitted_at"?: string | null,"topic"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_session_offering_fk"
      columns: ["subject_offering_id","course_id","semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "subject_offerings"
      referencedColumns: ["id","course_id","semester_id","academic_year_id"]
    },{
      foreignKeyName: "attendance_session_section_fk"
      columns: ["section_id","course_id","semester_id"]
isOneToOne: false
      referencedRelation: "class_sections"
      referencedColumns: ["id","course_id","semester_id"]
    },{
      foreignKeyName: "attendance_sessions_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_sessions_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_sessions_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "faculty"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_sessions_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "v_faculty_workload"
      referencedColumns: ["faculty_id"]
    },{
      foreignKeyName: "attendance_sessions_marked_by_fkey"
      columns: ["marked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"class_sections": {
                  Row: {
                    "academic_year_id": string,"course_id": string,"created_at": string,"division": string,"id": string,"semester_id": string,"strength": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"course_id": string,"created_at"?: string,"division": string,"id"?: string,"semester_id": string,"strength"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"course_id"?: string,"created_at"?: string,"division"?: string,"id"?: string,"semester_id"?: string,"strength"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "class_sections_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_sections_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_sections_semester_course_fk"
      columns: ["semester_id","course_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","course_id"]
    },{
      foreignKeyName: "class_sections_semester_year_fk"
      columns: ["semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","academic_year_id"]
    }
                  ]
                },"classrooms": {
                  Row: {
                    "building": string | null,"capacity": number,"code": string,"created_at": string,"floor": number | null,"id": string,"name": string | null,"room_type": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "building"?: string | null,"capacity": number,"code": string,"created_at"?: string,"floor"?: number | null,"id"?: string,"name"?: string | null,"room_type"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "building"?: string | null,"capacity"?: number,"code"?: string,"created_at"?: string,"floor"?: number | null,"id"?: string,"name"?: string | null,"room_type"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"concessions": {
                  Row: {
                    "academic_year_id": string,"approved_at": string | null,"approved_by": string | null,"concession_type": string,"created_at": string,"id": string,"is_active": boolean,"name": string,"reason": string | null,"student_id": string,"updated_at": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"approved_at"?: string | null,"approved_by"?: string | null,"concession_type": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string,"reason"?: string | null,"student_id": string,"updated_at"?: string,"value": number
                  }
                  Update: {
                    "academic_year_id"?: string,"approved_at"?: string | null,"approved_by"?: string | null,"concession_type"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"reason"?: string | null,"student_id"?: string,"updated_at"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "concessions_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concessions_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concessions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concessions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concessions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    }
                  ]
                },"course_subjects": {
                  Row: {
                    "course_id": string,"created_at": string,"id": string,"is_elective": boolean,"semester_number": number,"subject_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"id"?: string,"is_elective"?: boolean,"semester_number": number,"subject_id": string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"id"?: string,"is_elective"?: boolean,"semester_number"?: number,"subject_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "course_subjects_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "course_subjects_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "code": string,"created_at": string,"degree_type": string,"department_id": string,"duration_years": number,"id": string,"intake_capacity": number | null,"name": string,"status": string,"total_semesters": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"degree_type": string,"department_id": string,"duration_years": number,"id"?: string,"intake_capacity"?: number | null,"name": string,"status"?: string,"total_semesters": number,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"degree_type"?: string,"department_id"?: string,"duration_years"?: number,"id"?: string,"intake_capacity"?: number | null,"name"?: string,"status"?: string,"total_semesters"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "courses_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    }
                  ]
                },"departments": {
                  Row: {
                    "code": string,"created_at": string,"email": string | null,"hod_faculty_id": string | null,"id": string,"name": string,"phone": string | null,"short_name": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"email"?: string | null,"hod_faculty_id"?: string | null,"id"?: string,"name": string,"phone"?: string | null,"short_name"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"email"?: string | null,"hod_faculty_id"?: string | null,"id"?: string,"name"?: string,"phone"?: string | null,"short_name"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "departments_hod_faculty_fk"
      columns: ["hod_faculty_id"]
isOneToOne: false
      referencedRelation: "faculty"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "departments_hod_faculty_fk"
      columns: ["hod_faculty_id"]
isOneToOne: false
      referencedRelation: "v_faculty_workload"
      referencedColumns: ["faculty_id"]
    }
                  ]
                },"documents": {
                  Row: {
                    "bucket": string,"category": Database["public"]['Enums']["document_category"],"created_at": string,"department_id": string | null,"faculty_id": string | null,"file_name": string,"id": string,"is_archived": boolean,"mime_type": string | null,"owner_id": string,"owner_type": Database["public"]['Enums']["document_owner_type"],"size_bytes": number | null,"storage_path": string,"student_id": string | null,"title": string,"updated_at": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket"?: string,"category"?: Database["public"]['Enums']["document_category"],"created_at"?: string,"department_id"?: string | null,"faculty_id"?: string | null,"file_name": string,"id"?: string,"is_archived"?: boolean,"mime_type"?: string | null,"owner_id": string,"owner_type": Database["public"]['Enums']["document_owner_type"],"size_bytes"?: number | null,"storage_path": string,"student_id"?: string | null,"title": string,"updated_at"?: string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "bucket"?: string,"category"?: Database["public"]['Enums']["document_category"],"created_at"?: string,"department_id"?: string | null,"faculty_id"?: string | null,"file_name"?: string,"id"?: string,"is_archived"?: boolean,"mime_type"?: string | null,"owner_id"?: string,"owner_type"?: Database["public"]['Enums']["document_owner_type"],"size_bytes"?: number | null,"storage_path"?: string,"student_id"?: string | null,"title"?: string,"updated_at"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "faculty"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "v_faculty_workload"
      referencedColumns: ["faculty_id"]
    },{
      foreignKeyName: "documents_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "documents_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"examination_result_corrections": {
                  Row: {
                    "corrected_at": string,"corrected_by": string | null,"id": string,"new_grade": string | null,"new_total": number | null,"previous_grade": string | null,"previous_total": number | null,"reason": string,"result_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "corrected_at"?: string,"corrected_by"?: string | null,"id"?: string,"new_grade"?: string | null,"new_total"?: number | null,"previous_grade"?: string | null,"previous_total"?: number | null,"reason": string,"result_id": string
                  }
                  Update: {
                    "corrected_at"?: string,"corrected_by"?: string | null,"id"?: string,"new_grade"?: string | null,"new_total"?: number | null,"previous_grade"?: string | null,"previous_total"?: number | null,"reason"?: string,"result_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "examination_result_corrections_corrected_by_fkey"
      columns: ["corrected_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_result_corrections_result_id_fkey"
      columns: ["result_id"]
isOneToOne: false
      referencedRelation: "examination_results"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_result_corrections_result_id_fkey"
      columns: ["result_id"]
isOneToOne: false
      referencedRelation: "v_exam_results"
      referencedColumns: ["id"]
    }
                  ]
                },"examination_results": {
                  Row: {
                    "correction_reason": string | null,"created_at": string,"enrollment_id": string,"entered_at": string | null,"entered_by": string | null,"examination_subject_id": string,"external_marks": number | null,"grade": string | null,"grade_point": number | null,"id": string,"internal_marks": number | null,"is_absent": boolean,"is_pass": boolean,"practical_marks": number | null,"published_at": string | null,"published_by": string | null,"remarks": string | null,"semester_id": string,"status": Database["public"]['Enums']["result_status"],"student_id": string,"total_marks": number,"updated_at": string,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "correction_reason"?: string | null,"created_at"?: string,"enrollment_id": string,"entered_at"?: string | null,"entered_by"?: string | null,"examination_subject_id": string,"external_marks"?: number | null,"grade"?: string | null,"grade_point"?: number | null,"id"?: string,"internal_marks"?: number | null,"is_absent"?: boolean,"is_pass"?: boolean,"practical_marks"?: number | null,"published_at"?: string | null,"published_by"?: string | null,"remarks"?: string | null,"semester_id": string,"status"?: Database["public"]['Enums']["result_status"],"student_id": string,"total_marks"?: number,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "correction_reason"?: string | null,"created_at"?: string,"enrollment_id"?: string,"entered_at"?: string | null,"entered_by"?: string | null,"examination_subject_id"?: string,"external_marks"?: number | null,"grade"?: string | null,"grade_point"?: number | null,"id"?: string,"internal_marks"?: number | null,"is_absent"?: boolean,"is_pass"?: boolean,"practical_marks"?: number | null,"published_at"?: string | null,"published_by"?: string | null,"remarks"?: string | null,"semester_id"?: string,"status"?: Database["public"]['Enums']["result_status"],"student_id"?: string,"total_marks"?: number,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "exam_results_enrollment_fk"
      columns: ["enrollment_id","student_id","semester_id"]
isOneToOne: false
      referencedRelation: "student_enrollments"
      referencedColumns: ["id","student_id","semester_id"]
    },{
      foreignKeyName: "exam_results_subject_fk"
      columns: ["examination_subject_id","semester_id"]
isOneToOne: false
      referencedRelation: "examination_subjects"
      referencedColumns: ["id","semester_id"]
    },{
      foreignKeyName: "examination_results_entered_by_fkey"
      columns: ["entered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_results_published_by_fkey"
      columns: ["published_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "examination_results_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"examination_subjects": {
                  Row: {
                    "academic_year_id": string,"classroom_id": string | null,"course_id": string,"created_at": string,"duration_minutes": number | null,"exam_date": string | null,"examination_id": string,"external_max": number,"id": string,"internal_max": number,"invigilator_faculty_id": string | null,"max_marks": number,"passing_marks": number,"practical_max": number,"semester_id": string,"start_time": string | null,"subject_offering_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"classroom_id"?: string | null,"course_id": string,"created_at"?: string,"duration_minutes"?: number | null,"exam_date"?: string | null,"examination_id": string,"external_max"?: number,"id"?: string,"internal_max"?: number,"invigilator_faculty_id"?: string | null,"max_marks": number,"passing_marks": number,"practical_max"?: number,"semester_id": string,"start_time"?: string | null,"subject_offering_id": string
                  }
                  Update: {
                    "academic_year_id"?: string,"classroom_id"?: string | null,"course_id"?: string,"created_at"?: string,"duration_minutes"?: number | null,"exam_date"?: string | null,"examination_id"?: string,"external_max"?: number,"id"?: string,"internal_max"?: number,"invigilator_faculty_id"?: string | null,"max_marks"?: number,"passing_marks"?: number,"practical_max"?: number,"semester_id"?: string,"start_time"?: string | null,"subject_offering_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exam_subjects_exam_fk"
      columns: ["examination_id","course_id","semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "examinations"
      referencedColumns: ["id","course_id","semester_id","academic_year_id"]
    },{
      foreignKeyName: "exam_subjects_offering_fk"
      columns: ["subject_offering_id","course_id","semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "subject_offerings"
      referencedColumns: ["id","course_id","semester_id","academic_year_id"]
    },{
      foreignKeyName: "examination_subjects_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_subjects_classroom_id_fkey"
      columns: ["classroom_id"]
isOneToOne: false
      referencedRelation: "classrooms"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_subjects_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_subjects_invigilator_faculty_id_fkey"
      columns: ["invigilator_faculty_id"]
isOneToOne: false
      referencedRelation: "faculty"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_subjects_invigilator_faculty_id_fkey"
      columns: ["invigilator_faculty_id"]
isOneToOne: false
      referencedRelation: "v_faculty_workload"
      referencedColumns: ["faculty_id"]
    }
                  ]
                },"examinations": {
                  Row: {
                    "academic_year_id": string,"course_id": string,"created_at": string,"created_by": string | null,"end_date": string,"exam_type": Database["public"]['Enums']["exam_type"],"id": string,"name": string,"published_at": string | null,"semester_id": string,"start_date": string,"status": Database["public"]['Enums']["exam_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"course_id": string,"created_at"?: string,"created_by"?: string | null,"end_date": string,"exam_type": Database["public"]['Enums']["exam_type"],"id"?: string,"name": string,"published_at"?: string | null,"semester_id": string,"start_date": string,"status"?: Database["public"]['Enums']["exam_status"],"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"course_id"?: string,"created_at"?: string,"created_by"?: string | null,"end_date"?: string,"exam_type"?: Database["public"]['Enums']["exam_type"],"id"?: string,"name"?: string,"published_at"?: string | null,"semester_id"?: string,"start_date"?: string,"status"?: Database["public"]['Enums']["exam_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "examinations_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examinations_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examinations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examinations_semester_course_fk"
      columns: ["semester_id","course_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","course_id"]
    },{
      foreignKeyName: "examinations_semester_year_fk"
      columns: ["semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","academic_year_id"]
    }
                  ]
                },"faculty": {
                  Row: {
                    "created_at": string,"date_of_birth": string | null,"department_id": string,"designation": string,"email": string | null,"employee_id": string,"employment_type": Database["public"]['Enums']["employment_type"],"first_name": string,"gender": Database["public"]['Enums']["gender_type"] | null,"id": string,"joining_date": string,"last_name": string,"middle_name": string | null,"phone": string | null,"qualification": string | null,"specialization": string | null,"status": Database["public"]['Enums']["faculty_status"],"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date_of_birth"?: string | null,"department_id": string,"designation": string,"email"?: string | null,"employee_id": string,"employment_type"?: Database["public"]['Enums']["employment_type"],"first_name": string,"gender"?: Database["public"]['Enums']["gender_type"] | null,"id"?: string,"joining_date": string,"last_name": string,"middle_name"?: string | null,"phone"?: string | null,"qualification"?: string | null,"specialization"?: string | null,"status"?: Database["public"]['Enums']["faculty_status"],"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"date_of_birth"?: string | null,"department_id"?: string,"designation"?: string,"email"?: string | null,"employee_id"?: string,"employment_type"?: Database["public"]['Enums']["employment_type"],"first_name"?: string,"gender"?: Database["public"]['Enums']["gender_type"] | null,"id"?: string,"joining_date"?: string,"last_name"?: string,"middle_name"?: string | null,"phone"?: string | null,"qualification"?: string | null,"specialization"?: string | null,"status"?: Database["public"]['Enums']["faculty_status"],"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "faculty_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faculty_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"faculty_departments": {
                  Row: {
                    "created_at": string,"department_id": string,"faculty_id": string,"id": string,"is_primary": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"department_id": string,"faculty_id": string,"id"?: string,"is_primary"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"department_id"?: string,"faculty_id"?: string,"id"?: string,"is_primary"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "faculty_departments_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faculty_departments_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "faculty"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faculty_departments_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "v_faculty_workload"
      referencedColumns: ["faculty_id"]
    }
                  ]
                },"faculty_subject_assignments": {
                  Row: {
                    "assigned_on": string,"assignment_role": string,"created_at": string,"faculty_id": string,"id": string,"subject_offering_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_on"?: string,"assignment_role"?: string,"created_at"?: string,"faculty_id": string,"id"?: string,"subject_offering_id": string
                  }
                  Update: {
                    "assigned_on"?: string,"assignment_role"?: string,"created_at"?: string,"faculty_id"?: string,"id"?: string,"subject_offering_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "faculty_subject_assignments_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "faculty"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faculty_subject_assignments_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "v_faculty_workload"
      referencedColumns: ["faculty_id"]
    },{
      foreignKeyName: "faculty_subject_assignments_subject_offering_id_fkey"
      columns: ["subject_offering_id"]
isOneToOne: false
      referencedRelation: "subject_offerings"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_heads": {
                  Row: {
                    "code": string,"created_at": string,"description": string | null,"id": string,"is_active": boolean,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fee_installments": {
                  Row: {
                    "amount": number,"created_at": string,"due_date": string | null,"id": string,"installment_no": number,"student_fee_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"due_date"?: string | null,"id"?: string,"installment_no": number,"student_fee_id": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"due_date"?: string | null,"id"?: string,"installment_no"?: number,"student_fee_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_installments_student_fee_id_fkey"
      columns: ["student_fee_id"]
isOneToOne: false
      referencedRelation: "student_fee_assignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_installments_student_fee_id_fkey"
      columns: ["student_fee_id"]
isOneToOne: false
      referencedRelation: "v_student_fee_balances"
      referencedColumns: ["student_fee_id"]
    }
                  ]
                },"fee_payment_allocations": {
                  Row: {
                    "amount": number,"created_at": string,"id": string,"installment_id": string | null,"payment_id": string,"student_fee_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"id"?: string,"installment_id"?: string | null,"payment_id": string,"student_fee_id": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"id"?: string,"installment_id"?: string | null,"payment_id"?: string,"student_fee_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_payment_allocations_installment_id_fkey"
      columns: ["installment_id"]
isOneToOne: false
      referencedRelation: "fee_installments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_payment_allocations_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "fee_payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_payment_allocations_student_fee_id_fkey"
      columns: ["student_fee_id"]
isOneToOne: false
      referencedRelation: "student_fee_assignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_payment_allocations_student_fee_id_fkey"
      columns: ["student_fee_id"]
isOneToOne: false
      referencedRelation: "v_student_fee_balances"
      referencedColumns: ["student_fee_id"]
    }
                  ]
                },"fee_payment_reversal_allocations": {
                  Row: {
                    "allocation_id": string,"amount": number,"created_at": string,"id": string,"reversal_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allocation_id": string,"amount": number,"created_at"?: string,"id"?: string,"reversal_id": string
                  }
                  Update: {
                    "allocation_id"?: string,"amount"?: number,"created_at"?: string,"id"?: string,"reversal_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_payment_reversal_allocations_allocation_id_fkey"
      columns: ["allocation_id"]
isOneToOne: false
      referencedRelation: "fee_payment_allocations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_payment_reversal_allocations_reversal_id_fkey"
      columns: ["reversal_id"]
isOneToOne: false
      referencedRelation: "fee_payment_reversals"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_payment_reversals": {
                  Row: {
                    "amount": number,"id": string,"payment_id": string,"reason": string,"reversed_at": string,"reversed_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"id"?: string,"payment_id": string,"reason": string,"reversed_at"?: string,"reversed_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"id"?: string,"payment_id"?: string,"reason"?: string,"reversed_at"?: string,"reversed_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_payment_reversals_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "fee_payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_payment_reversals_reversed_by_fkey"
      columns: ["reversed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_payments": {
                  Row: {
                    "amount": number,"bank_name": string | null,"created_at": string,"id": string,"method": Database["public"]['Enums']["payment_method"],"payment_date": string,"receipt_no": string,"received_by": string | null,"remarks": string | null,"status": Database["public"]['Enums']["payment_status"],"student_id": string,"transaction_ref": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"bank_name"?: string | null,"created_at"?: string,"id"?: string,"method": Database["public"]['Enums']["payment_method"],"payment_date"?: string,"receipt_no": string,"received_by"?: string | null,"remarks"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"student_id": string,"transaction_ref"?: string | null
                  }
                  Update: {
                    "amount"?: number,"bank_name"?: string | null,"created_at"?: string,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"payment_date"?: string,"receipt_no"?: string,"received_by"?: string | null,"remarks"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"student_id"?: string,"transaction_ref"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_payments_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_payments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_payments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_payments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    }
                  ]
                },"fee_structure_items": {
                  Row: {
                    "amount": number,"created_at": string,"fee_head_id": string,"fee_structure_id": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"fee_head_id": string,"fee_structure_id": string,"id"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"fee_head_id"?: string,"fee_structure_id"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_structure_items_fee_head_id_fkey"
      columns: ["fee_head_id"]
isOneToOne: false
      referencedRelation: "fee_heads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_structure_items_fee_structure_id_fkey"
      columns: ["fee_structure_id"]
isOneToOne: false
      referencedRelation: "fee_structures"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_structures": {
                  Row: {
                    "academic_year_id": string,"course_id": string,"created_at": string,"due_date": string | null,"id": string,"is_active": boolean,"name": string,"semester_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"course_id": string,"created_at"?: string,"due_date"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"semester_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"course_id"?: string,"created_at"?: string,"due_date"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"semester_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_structures_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_structures_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_structures_semester_course_fk"
      columns: ["semester_id","course_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","course_id"]
    },{
      foreignKeyName: "fee_structures_semester_year_fk"
      columns: ["semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","academic_year_id"]
    }
                  ]
                },"grade_bands": {
                  Row: {
                    "created_at": string,"grade": string,"grade_point": number,"id": string,"is_pass": boolean,"max_percentage": number,"min_percentage": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"grade": string,"grade_point": number,"id"?: string,"is_pass"?: boolean,"max_percentage": number,"min_percentage": number
                  }
                  Update: {
                    "created_at"?: string,"grade"?: string,"grade_point"?: number,"id"?: string,"is_pass"?: boolean,"max_percentage"?: number,"min_percentage"?: number
                  }
                  Relationships: [
                    
                  ]
                },"guardians": {
                  Row: {
                    "annual_income": number | null,"created_at": string,"email": string | null,"full_name": string,"id": string,"is_primary": boolean,"occupation": string | null,"phone": string,"relation": Database["public"]['Enums']["guardian_relation"],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "annual_income"?: number | null,"created_at"?: string,"email"?: string | null,"full_name": string,"id"?: string,"is_primary"?: boolean,"occupation"?: string | null,"phone": string,"relation": Database["public"]['Enums']["guardian_relation"],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "annual_income"?: number | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"is_primary"?: boolean,"occupation"?: string | null,"phone"?: string,"relation"?: Database["public"]['Enums']["guardian_relation"],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guardians_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guardians_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guardians_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"email": string | null,"full_name": string,"id": string,"phone": string | null,"status": Database["public"]['Enums']["user_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id": string,"phone"?: string | null,"status"?: Database["public"]['Enums']["user_status"],"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"phone"?: string | null,"status"?: Database["public"]['Enums']["user_status"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"roles": {
                  Row: {
                    "code": string,"created_at": string,"description": string | null,"id": string,"is_system": boolean,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_system"?: boolean,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_system"?: boolean,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"semesters": {
                  Row: {
                    "academic_year_id": string,"course_id": string,"created_at": string,"end_date": string,"id": string,"number": number,"start_date": string,"status": Database["public"]['Enums']["semester_status"],"term": Database["public"]['Enums']["semester_term"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"course_id": string,"created_at"?: string,"end_date": string,"id"?: string,"number": number,"start_date": string,"status"?: Database["public"]['Enums']["semester_status"],"term": Database["public"]['Enums']["semester_term"],"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"course_id"?: string,"created_at"?: string,"end_date"?: string,"id"?: string,"number"?: number,"start_date"?: string,"status"?: Database["public"]['Enums']["semester_status"],"term"?: Database["public"]['Enums']["semester_term"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "semesters_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "semesters_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"student_addresses": {
                  Row: {
                    "address_type": Database["public"]['Enums']["address_type"],"city": string,"country": string,"created_at": string,"district": string | null,"id": string,"is_primary": boolean,"line1": string,"line2": string | null,"postal_code": string | null,"state": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_type": Database["public"]['Enums']["address_type"],"city": string,"country"?: string,"created_at"?: string,"district"?: string | null,"id"?: string,"is_primary"?: boolean,"line1": string,"line2"?: string | null,"postal_code"?: string | null,"state": string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "address_type"?: Database["public"]['Enums']["address_type"],"city"?: string,"country"?: string,"created_at"?: string,"district"?: string | null,"id"?: string,"is_primary"?: boolean,"line1"?: string,"line2"?: string | null,"postal_code"?: string | null,"state"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_addresses_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_addresses_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_addresses_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    }
                  ]
                },"student_enrollments": {
                  Row: {
                    "academic_year_id": string,"course_id": string,"created_at": string,"enrolled_on": string,"id": string,"promoted_from_id": string | null,"remarks": string | null,"roll_number": string,"section_id": string,"semester_id": string,"status": Database["public"]['Enums']["enrollment_status"],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"course_id": string,"created_at"?: string,"enrolled_on"?: string,"id"?: string,"promoted_from_id"?: string | null,"remarks"?: string | null,"roll_number": string,"section_id": string,"semester_id": string,"status"?: Database["public"]['Enums']["enrollment_status"],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"course_id"?: string,"created_at"?: string,"enrolled_on"?: string,"id"?: string,"promoted_from_id"?: string | null,"remarks"?: string | null,"roll_number"?: string,"section_id"?: string,"semester_id"?: string,"status"?: Database["public"]['Enums']["enrollment_status"],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enrollments_section_fk"
      columns: ["section_id","course_id","semester_id"]
isOneToOne: false
      referencedRelation: "class_sections"
      referencedColumns: ["id","course_id","semester_id"]
    },{
      foreignKeyName: "enrollments_semester_course_fk"
      columns: ["semester_id","course_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","course_id"]
    },{
      foreignKeyName: "enrollments_semester_year_fk"
      columns: ["semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","academic_year_id"]
    },{
      foreignKeyName: "student_enrollments_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_enrollments_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_enrollments_promoted_from_id_fkey"
      columns: ["promoted_from_id"]
isOneToOne: false
      referencedRelation: "student_enrollments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_enrollments_promoted_from_id_fkey"
      columns: ["promoted_from_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["enrollment_id"]
    },{
      foreignKeyName: "student_enrollments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_enrollments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_enrollments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    }
                  ]
                },"student_fee_assignments": {
                  Row: {
                    "academic_year_id": string,"base_amount": number,"concession_amount": number,"concession_id": string | null,"created_at": string,"due_date": string | null,"fee_structure_id": string,"final_amount": number,"id": string,"notes": string | null,"semester_id": string,"status": Database["public"]['Enums']["fee_status"],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"base_amount": number,"concession_amount"?: number,"concession_id"?: string | null,"created_at"?: string,"due_date"?: string | null,"fee_structure_id": string,"final_amount": number,"id"?: string,"notes"?: string | null,"semester_id": string,"status"?: Database["public"]['Enums']["fee_status"],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"base_amount"?: number,"concession_amount"?: number,"concession_id"?: string | null,"created_at"?: string,"due_date"?: string | null,"fee_structure_id"?: string,"final_amount"?: number,"id"?: string,"notes"?: string | null,"semester_id"?: string,"status"?: Database["public"]['Enums']["fee_status"],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_assignment_semester_fk"
      columns: ["semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","academic_year_id"]
    },{
      foreignKeyName: "student_fee_assignments_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_fee_assignments_concession_id_fkey"
      columns: ["concession_id"]
isOneToOne: false
      referencedRelation: "concessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_fee_assignments_fee_structure_id_fkey"
      columns: ["fee_structure_id"]
isOneToOne: false
      referencedRelation: "fee_structures"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_fee_assignments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_fee_assignments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_fee_assignments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    }
                  ]
                },"students": {
                  Row: {
                    "admission_academic_year_id": string,"admission_course_id": string,"admission_date": string,"admission_department_id": string,"alternate_phone": string | null,"blood_group": string | null,"created_at": string,"current_status": Database["public"]['Enums']["student_status"],"date_of_birth": string | null,"email": string | null,"first_name": string,"gender": Database["public"]['Enums']["gender_type"] | null,"id": string,"last_name": string,"middle_name": string | null,"phone": string | null,"photo_url": string | null,"prn": string,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "admission_academic_year_id": string,"admission_course_id": string,"admission_date": string,"admission_department_id": string,"alternate_phone"?: string | null,"blood_group"?: string | null,"created_at"?: string,"current_status"?: Database["public"]['Enums']["student_status"],"date_of_birth"?: string | null,"email"?: string | null,"first_name": string,"gender"?: Database["public"]['Enums']["gender_type"] | null,"id"?: string,"last_name": string,"middle_name"?: string | null,"phone"?: string | null,"photo_url"?: string | null,"prn": string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "admission_academic_year_id"?: string,"admission_course_id"?: string,"admission_date"?: string,"admission_department_id"?: string,"alternate_phone"?: string | null,"blood_group"?: string | null,"created_at"?: string,"current_status"?: Database["public"]['Enums']["student_status"],"date_of_birth"?: string | null,"email"?: string | null,"first_name"?: string,"gender"?: Database["public"]['Enums']["gender_type"] | null,"id"?: string,"last_name"?: string,"middle_name"?: string | null,"phone"?: string | null,"photo_url"?: string | null,"prn"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "students_admission_academic_year_id_fkey"
      columns: ["admission_academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "students_admission_course_fk"
      columns: ["admission_course_id","admission_department_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id","department_id"]
    },{
      foreignKeyName: "students_admission_department_id_fkey"
      columns: ["admission_department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "students_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"subject_offerings": {
                  Row: {
                    "academic_year_id": string,"coordinator_faculty_id": string | null,"course_id": string,"created_at": string,"id": string,"notes": string | null,"semester_id": string,"subject_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"coordinator_faculty_id"?: string | null,"course_id": string,"created_at"?: string,"id"?: string,"notes"?: string | null,"semester_id": string,"subject_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"coordinator_faculty_id"?: string | null,"course_id"?: string,"created_at"?: string,"id"?: string,"notes"?: string | null,"semester_id"?: string,"subject_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offerings_semester_course_fk"
      columns: ["semester_id","course_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","course_id"]
    },{
      foreignKeyName: "offerings_semester_year_fk"
      columns: ["semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","academic_year_id"]
    },{
      foreignKeyName: "subject_offerings_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subject_offerings_coordinator_faculty_id_fkey"
      columns: ["coordinator_faculty_id"]
isOneToOne: false
      referencedRelation: "faculty"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subject_offerings_coordinator_faculty_id_fkey"
      columns: ["coordinator_faculty_id"]
isOneToOne: false
      referencedRelation: "v_faculty_workload"
      referencedColumns: ["faculty_id"]
    },{
      foreignKeyName: "subject_offerings_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subject_offerings_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    }
                  ]
                },"subjects": {
                  Row: {
                    "code": string,"created_at": string,"credits": number,"department_id": string | null,"id": string,"is_active": boolean,"name": string,"practical_hours": number,"subject_type": Database["public"]['Enums']["subject_type"],"theory_hours": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"credits": number,"department_id"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"practical_hours"?: number,"subject_type"?: Database["public"]['Enums']["subject_type"],"theory_hours"?: number,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"credits"?: number,"department_id"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"practical_hours"?: number,"subject_type"?: Database["public"]['Enums']["subject_type"],"theory_hours"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subjects_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    }
                  ]
                },"timetable_entries": {
                  Row: {
                    "academic_year_id": string,"classroom_id": string | null,"course_id": string,"created_at": string,"day_of_week": number,"faculty_id": string,"id": string,"is_active": boolean,"section_id": string,"semester_id": string,"slot_id": string,"subject_offering_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"classroom_id"?: string | null,"course_id": string,"created_at"?: string,"day_of_week": number,"faculty_id": string,"id"?: string,"is_active"?: boolean,"section_id": string,"semester_id": string,"slot_id": string,"subject_offering_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"classroom_id"?: string | null,"course_id"?: string,"created_at"?: string,"day_of_week"?: number,"faculty_id"?: string,"id"?: string,"is_active"?: boolean,"section_id"?: string,"semester_id"?: string,"slot_id"?: string,"subject_offering_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "timetable_entries_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timetable_entries_classroom_id_fkey"
      columns: ["classroom_id"]
isOneToOne: false
      referencedRelation: "classrooms"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timetable_entries_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timetable_entries_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "faculty"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timetable_entries_faculty_id_fkey"
      columns: ["faculty_id"]
isOneToOne: false
      referencedRelation: "v_faculty_workload"
      referencedColumns: ["faculty_id"]
    },{
      foreignKeyName: "timetable_entries_slot_id_fkey"
      columns: ["slot_id"]
isOneToOne: false
      referencedRelation: "timetable_slots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timetable_offering_fk"
      columns: ["subject_offering_id","course_id","semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "subject_offerings"
      referencedColumns: ["id","course_id","semester_id","academic_year_id"]
    },{
      foreignKeyName: "timetable_section_fk"
      columns: ["section_id","course_id","semester_id"]
isOneToOne: false
      referencedRelation: "class_sections"
      referencedColumns: ["id","course_id","semester_id"]
    },{
      foreignKeyName: "timetable_semester_course_fk"
      columns: ["semester_id","course_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","course_id"]
    }
                  ]
                },"timetable_slots": {
                  Row: {
                    "created_at": string,"end_time": string,"id": string,"label": string,"slot_order": number,"start_time": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_time": string,"id"?: string,"label": string,"slot_order": number,"start_time": string
                  }
                  Update: {
                    "created_at"?: string,"end_time"?: string,"id"?: string,"label"?: string,"slot_order"?: number,"start_time"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_roles": {
                  Row: {
                    "expires_at": string | null,"granted_at": string,"granted_by": string | null,"id": string,"role_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "expires_at"?: string | null,"granted_at"?: string,"granted_by"?: string | null,"id"?: string,"role_id": string,"user_id": string
                  }
                  Update: {
                    "expires_at"?: string | null,"granted_at"?: string,"granted_by"?: string | null,"id"?: string,"role_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_roles_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_roles_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "v_attendance_summary": {
                  Row: {
                    "absent_sessions": number | null,"attendance_percentage": number | null,"attended_sessions": number | null,"section_id": string,"student_id": string,"subject_offering_id": string,"total_sessions": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "attendance_records_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_records_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_records_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    }
                  ]
                },"v_dashboard_counts": {
                  Row: {
                    "active_academic_year": string | null,"active_academic_year_id": string | null,"active_faculty": number | null,"active_students": number | null,"courses": number | null,"departments": number | null,"published_examinations": number | null,"subject_offerings": number | null,"total_students": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_exam_results": {
                  Row: {
                    "academic_year_id": string,"exam_type": Database["public"]['Enums']["exam_type"],"examination_id": string,"examination_name": string,"external_marks": number | null,"first_name": string,"grade": string | null,"grade_point": number | null,"id": string,"internal_marks": number | null,"is_absent": boolean,"is_pass": boolean,"last_name": string,"max_marks": number,"passing_marks": number,"practical_marks": number | null,"prn": string,"published_at": string | null,"semester_id": string,"status": Database["public"]['Enums']["result_status"],"student_id": string,"subject_code": string,"subject_name": string,"total_marks": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "examination_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examination_results_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "examinations_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "examinations_semester_year_fk"
      columns: ["semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","academic_year_id"]
    }
                  ]
                },"v_exam_students": {
                  Row: {
                    "admission_year": number | null,"batch": string,"created_at": string,"current_semester": number,"current_year": number | null,"department_id": string,"dept_id": string,"email": string | null,"id": string,"name": string | null,"phone": string | null,"photo_url": string | null,"prn": string,"roll_no": string,"status": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "courses_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "courses_department_id_fkey"
      columns: ["dept_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["id"]
    }
                  ]
                },"v_faculty_workload": {
                  Row: {
                    "department_name": string,"employee_id": string,"faculty_id": string,"full_name": string | null,"offering_count": number | null,"timetable_slot_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_student_fee_balances": {
                  Row: {
                    "academic_year_id": string,"balance_amount": number | null,"base_amount": number,"concession_amount": number,"due_date": string | null,"fee_structure_name": string,"final_amount": number,"paid_amount": number | null,"payment_status": string | null,"semester_id": string,"student_fee_id": string,"student_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "fee_assignment_semester_fk"
      columns: ["semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","academic_year_id"]
    },{
      foreignKeyName: "student_fee_assignments_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_fee_assignments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_fee_assignments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_exam_students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_fee_assignments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "v_students_current"
      referencedColumns: ["student_id"]
    }
                  ]
                },"v_students_current": {
                  Row: {
                    "academic_year_id": string | null,"course_id": string | null,"course_name": string | null,"current_status": Database["public"]['Enums']["student_status"],"department_name": string | null,"division": string | null,"email": string | null,"enrollment_id": string | null,"enrollment_status": Database["public"]['Enums']["enrollment_status"] | null,"first_name": string,"full_name": string | null,"last_name": string,"middle_name": string | null,"phone": string | null,"photo_url": string | null,"prn": string,"roll_number": string | null,"section_id": string | null,"semester_id": string | null,"semester_number": number | null,"student_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "enrollments_section_fk"
      columns: ["section_id","course_id","semester_id"]
isOneToOne: false
      referencedRelation: "class_sections"
      referencedColumns: ["id","course_id","semester_id"]
    },{
      foreignKeyName: "enrollments_semester_course_fk"
      columns: ["semester_id","course_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","course_id"]
    },{
      foreignKeyName: "enrollments_semester_year_fk"
      columns: ["semester_id","academic_year_id"]
isOneToOne: false
      referencedRelation: "semesters"
      referencedColumns: ["id","academic_year_id"]
    },{
      foreignKeyName: "student_enrollments_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_enrollments_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "commit_student_import":
{ Args: { "p_batch_id": string }; Returns: {
              "created": number,"skipped": number
            }[]
                           },
"correct_exam_result":
{ Args: { "p_external_marks": number,"p_internal_marks": number,"p_practical_marks": number,"p_reason": string,"p_result_id": string }; Returns: {
              "correction_reason": string | null,
"created_at": string,
"enrollment_id": string,
"entered_at": string | null,
"entered_by": string | null,
"examination_subject_id": string,
"external_marks": number | null,
"grade": string | null,
"grade_point": number | null,
"id": string,
"internal_marks": number | null,
"is_absent": boolean,
"is_pass": boolean,
"practical_marks": number | null,
"published_at": string | null,
"published_by": string | null,
"remarks": string | null,
"semester_id": string,
"status": Database["public"]['Enums']["result_status"],
"student_id": string,
"total_marks": number,
"updated_at": string,
"verified_at": string | null,
"verified_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "examination_results"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_student_import_batch":
{ Args: { "p_academic_year_id": string,"p_file_name": string,"p_rows": Json }; Returns: string
                           },
"post_fee_payment":
{ Args: { "p_allocations"?: Json,"p_amount": number,"p_method": Database["public"]['Enums']["payment_method"],"p_payment_date"?: string,"p_receipt_no"?: string,"p_remarks"?: string,"p_student_id": string,"p_transaction_ref"?: string }; Returns: string
                           },
"publish_exam_results":
{ Args: { "p_examination_id": string }; Returns: number
                           },
"reverse_fee_payment":
{ Args: { "p_amount": number,"p_payment_id": string,"p_reason": string }; Returns: string
                           },
"submit_exam_results":
{ Args: { "p_examination_id": string }; Returns: number
                           },
"validate_student_import":
{ Args: { "p_batch_id": string }; Returns: number
                           },
"verify_exam_results":
{ Args: { "p_examination_id": string }; Returns: number
                           }
          }
          Enums: {
            "address_type": "permanent"|"current","announcement_category": "general"|"academic"|"examination"|"fee"|"event"|"emergency","announcement_priority": "low"|"normal"|"high"|"urgent","announcement_status": "draft"|"published"|"archived","attendance_session_status": "open"|"submitted"|"cancelled","attendance_status": "present"|"absent"|"late"|"excused","document_category": "identity"|"academic"|"financial"|"certificate"|"other","document_owner_type": "student"|"faculty"|"department"|"other","employment_type": "permanent"|"contract"|"visiting"|"part_time","enrollment_status": "enrolled"|"promoted"|"completed"|"withdrawn"|"discontinued","exam_status": "draft"|"scheduled"|"ongoing"|"completed"|"published"|"cancelled","exam_type": "internal"|"midterm"|"semester"|"practical"|"viva"|"supplementary","faculty_status": "active"|"inactive"|"on_leave"|"retired","fee_status": "pending"|"partially_paid"|"paid"|"waived"|"overdue","gender_type": "male"|"female"|"other","guardian_relation": "father"|"mother"|"guardian"|"other","import_status": "pending"|"validating"|"validated"|"committing"|"committed"|"failed","payment_method": "cash"|"upi"|"card"|"net_banking"|"cheque"|"dd"|"online","payment_status": "posted"|"reversed","result_status": "draft"|"submitted"|"verified"|"published"|"corrected","semester_status": "upcoming"|"ongoing"|"completed","semester_term": "odd"|"even","student_status": "active"|"inactive"|"graduated"|"withdrawn"|"discontinued","subject_type": "theory"|"practical"|"tutorial"|"project"|"elective","user_status": "active"|"inactive"|"suspended"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "address_type": ["permanent", "current"],"announcement_category": ["general", "academic", "examination", "fee", "event", "emergency"],"announcement_priority": ["low", "normal", "high", "urgent"],"announcement_status": ["draft", "published", "archived"],"attendance_session_status": ["open", "submitted", "cancelled"],"attendance_status": ["present", "absent", "late", "excused"],"document_category": ["identity", "academic", "financial", "certificate", "other"],"document_owner_type": ["student", "faculty", "department", "other"],"employment_type": ["permanent", "contract", "visiting", "part_time"],"enrollment_status": ["enrolled", "promoted", "completed", "withdrawn", "discontinued"],"exam_status": ["draft", "scheduled", "ongoing", "completed", "published", "cancelled"],"exam_type": ["internal", "midterm", "semester", "practical", "viva", "supplementary"],"faculty_status": ["active", "inactive", "on_leave", "retired"],"fee_status": ["pending", "partially_paid", "paid", "waived", "overdue"],"gender_type": ["male", "female", "other"],"guardian_relation": ["father", "mother", "guardian", "other"],"import_status": ["pending", "validating", "validated", "committing", "committed", "failed"],"payment_method": ["cash", "upi", "card", "net_banking", "cheque", "dd", "online"],"payment_status": ["posted", "reversed"],"result_status": ["draft", "submitted", "verified", "published", "corrected"],"semester_status": ["upcoming", "ongoing", "completed"],"semester_term": ["odd", "even"],"student_status": ["active", "inactive", "graduated", "withdrawn", "discontinued"],"subject_type": ["theory", "practical", "tutorial", "project", "elective"],"user_status": ["active", "inactive", "suspended"]
          }
        }
} as const
