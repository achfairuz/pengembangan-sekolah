// Tipe skema database Supabase (kompatibel dengan format `supabase gen types typescript`).
// Ditulis ringkas dengan helper; bisa diganti hasil generate: npm run db:types

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Enums = Database['public']['Enums'];

/** Tabel: kolom wajib saat insert disebut di `Required`, sisanya opsional. */
type Table<Row extends Record<string, unknown>, Required extends keyof Row, Rels extends unknown[] = []> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: Rels;
};

/** Relasi foreign key satu kolom ke `id` tabel lain. */
type Fk<Name extends string, Column extends string, Ref extends string> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: false;
  referencedRelation: Ref;
  referencedColumns: ['id'];
};

type NoArgs = Record<PropertyKey, never>;

// Kolom teks dengan CHECK constraint (bukan enum Postgres).
type CashFlowType = 'income' | 'expense';
type BillingCycle = 'monthly' | 'semester' | 'yearly' | 'once';
type InvoiceStatus = 'unpaid' | 'partial' | 'paid';
type PaymentMethod = 'cash' | 'transfer' | 'qris' | 'other';
type PayrollStatus = 'draft' | 'paid';
type TicketCategory = 'account' | 'data' | 'bug' | 'request' | 'other';
type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
type LedgerSource = 'payment' | 'payroll' | 'manual';

export type Database = {
  public: {
    Tables: {
      audit_logs: Table<
        {
          id: number;
          actor_id: string | null;
          action: string;
          target_type: string;
          target_id: string | null;
          summary: string | null;
          details: Json;
          created_at: string;
        },
        'action' | 'target_type',
        [Fk<'audit_logs_actor_id_fkey', 'actor_id', 'profiles'>]
      >;
      cash_transactions: Table<
        {
          id: string;
          type: CashFlowType;
          category: string;
          amount: number;
          transaction_date: string;
          description: string;
          reference: string | null;
          created_by: string | null;
          created_at: string;
        },
        'type' | 'category' | 'amount' | 'description',
        [Fk<'cash_transactions_created_by_fkey', 'created_by', 'profiles'>]
      >;
      fee_types: Table<
        {
          id: string;
          code: string;
          name: string;
          billing_cycle: BillingCycle;
          default_amount: number;
          description: string | null;
          is_active: boolean;
          created_at: string;
        },
        'code' | 'name'
      >;
      invoices: Table<
        {
          id: string;
          student_id: string;
          fee_type_id: string;
          period: string;
          title: string;
          amount: number;
          discount: number;
          paid_amount: number;
          status: InvoiceStatus;
          due_date: string | null;
          note: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        'student_id' | 'fee_type_id' | 'title' | 'amount',
        [
          Fk<'invoices_student_id_fkey', 'student_id', 'profiles'>,
          Fk<'invoices_fee_type_id_fkey', 'fee_type_id', 'fee_types'>,
          Fk<'invoices_created_by_fkey', 'created_by', 'profiles'>,
        ]
      >;
      payments: Table<
        {
          id: string;
          invoice_id: string;
          amount: number;
          paid_at: string;
          method: PaymentMethod;
          receipt_no: string;
          note: string | null;
          received_by: string | null;
          created_at: string;
        },
        'invoice_id' | 'amount',
        [
          Fk<'payments_invoice_id_fkey', 'invoice_id', 'invoices'>,
          Fk<'payments_received_by_fkey', 'received_by', 'profiles'>,
        ]
      >;
      payrolls: Table<
        {
          id: string;
          employee_id: string;
          period: string;
          base_salary: number;
          allowance: number;
          bonus: number;
          deduction: number;
          net_amount: number;
          status: PayrollStatus;
          paid_at: string | null;
          note: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        'employee_id' | 'period',
        [
          Fk<'payrolls_employee_id_fkey', 'employee_id', 'profiles'>,
          Fk<'payrolls_created_by_fkey', 'created_by', 'profiles'>,
        ]
      >;
      salary_profiles: {
        Row: {
          employee_id: string;
          base_salary: number;
          allowance: number;
          bank_name: string | null;
          bank_account: string | null;
          updated_at: string;
        };
        Insert: { employee_id: string; base_salary?: number; allowance?: number; bank_name?: string | null; bank_account?: string | null; updated_at?: string };
        Update: Partial<{ employee_id: string; base_salary: number; allowance: number; bank_name: string | null; bank_account: string | null; updated_at: string }>;
        Relationships: [
          { foreignKeyName: 'salary_profiles_employee_id_fkey'; columns: ['employee_id']; isOneToOne: true; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ];
      };
      support_tickets: Table<
        {
          id: string;
          reporter_id: string;
          category: TicketCategory;
          subject: string;
          description: string;
          status: TicketStatus;
          response: string | null;
          handled_by: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        },
        'subject' | 'description',
        [
          Fk<'support_tickets_reporter_id_fkey', 'reporter_id', 'profiles'>,
          Fk<'support_tickets_handled_by_fkey', 'handled_by', 'profiles'>,
        ]
      >;
      announcements: Table<
        {
          id: string;
          title: string;
          content: string;
          audience: Enums['announcement_audience'];
          category: Enums['announcement_category'];
          is_pinned: boolean;
          author_id: string | null;
          event_id: string | null;
          created_at: string;
          updated_at: string;
        },
        'title' | 'content',
        [
          Fk<'announcements_author_id_fkey', 'author_id', 'profiles'>,
          Fk<'announcements_event_id_fkey', 'event_id', 'calendar_events'>,
        ]
      >;
      attempt_answers: Table<
        {
          attempt_id: string;
          question_id: string;
          answer: Json;
          is_correct: boolean | null;
          points_awarded: number | null;
          updated_at: string;
        },
        'attempt_id' | 'question_id',
        [
          Fk<'attempt_answers_attempt_id_fkey', 'attempt_id', 'exam_attempts'>,
          Fk<'attempt_answers_question_id_fkey', 'question_id', 'questions'>,
        ]
      >;
      exam_attempts: Table<
        {
          id: string;
          assessment_id: string;
          student_id: string;
          status: Enums['attempt_status'];
          started_at: string;
          deadline_at: string;
          submitted_at: string | null;
          question_ids: string[];
          option_orders: Json;
          violations: number;
          violation_log: Json;
          total_points: number;
          earned_points: number | null;
          score: number | null;
          needs_review: boolean;
        },
        'assessment_id' | 'student_id' | 'deadline_at' | 'question_ids',
        [
          Fk<'exam_attempts_assessment_id_fkey', 'assessment_id', 'online_assessments'>,
          Fk<'exam_attempts_student_id_fkey', 'student_id', 'profiles'>,
        ]
      >;
      online_assessments: Table<
        {
          id: string;
          kind: Enums['assessment_kind'];
          status: Enums['assessment_status'];
          title: string;
          instructions: string | null;
          class_id: string;
          subject_id: string;
          author_id: string | null;
          created_by: string | null;
          assessment_type_id: string | null;
          academic_year: string;
          semester: number;
          start_at: string;
          end_at: string;
          duration_minutes: number;
          questions_per_attempt: number | null;
          shuffle_questions: boolean;
          shuffle_options: boolean;
          max_violations: number;
          show_score: boolean;
          created_at: string;
          updated_at: string;
        },
        'kind' | 'title' | 'class_id' | 'subject_id' | 'academic_year' | 'semester' | 'start_at' | 'end_at' | 'duration_minutes',
        [
          Fk<'online_assessments_assessment_type_id_fkey', 'assessment_type_id', 'assessment_types'>,
          Fk<'online_assessments_author_id_fkey', 'author_id', 'profiles'>,
          Fk<'online_assessments_class_id_fkey', 'class_id', 'classes'>,
          Fk<'online_assessments_created_by_fkey', 'created_by', 'profiles'>,
          Fk<'online_assessments_subject_id_fkey', 'subject_id', 'subjects'>,
        ]
      >;
      question_keys: Table<
        { question_id: string; answer: Json; explanation: string | null },
        'question_id',
        [Fk<'question_keys_question_id_fkey', 'question_id', 'questions'>]
      >;
      questions: Table<
        {
          id: string;
          assessment_id: string;
          type: Enums['question_type'];
          prompt: string;
          options: Json;
          points: number;
          sort_order: number;
          created_at: string;
        },
        'assessment_id' | 'type' | 'prompt',
        [Fk<'questions_assessment_id_fkey', 'assessment_id', 'online_assessments'>]
      >;      assessment_types: Table<
        { id: string; code: string; name: string; weight: number; sort_order: number; created_at: string },
        'code' | 'name'
      >;
      assignments: Table<
        {
          id: string;
          class_id: string;
          subject_id: string;
          teacher_id: string | null;
          title: string;
          description: string | null;
          due_at: string;
          created_at: string;
          updated_at: string;
        },
        'class_id' | 'subject_id' | 'title' | 'due_at',
        [
          Fk<'assignments_class_id_fkey', 'class_id', 'classes'>,
          Fk<'assignments_subject_id_fkey', 'subject_id', 'subjects'>,
          Fk<'assignments_teacher_id_fkey', 'teacher_id', 'profiles'>,
        ]
      >;
      attendances: Table<
        {
          id: string;
          student_id: string;
          class_id: string;
          date: string;
          status: Enums['attendance_status'];
          note: string | null;
          recorded_by: string | null;
          created_at: string;
          updated_at: string;
        },
        'student_id' | 'class_id',
        [
          Fk<'attendances_class_id_fkey', 'class_id', 'classes'>,
          Fk<'attendances_recorded_by_fkey', 'recorded_by', 'profiles'>,
          Fk<'attendances_student_id_fkey', 'student_id', 'profiles'>,
        ]
      >;
      calendar_events: Table<
        {
          id: string;
          title: string;
          description: string | null;
          type: Enums['calendar_event_type'];
          start_date: string;
          end_date: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        'title' | 'start_date' | 'end_date',
        [Fk<'calendar_events_created_by_fkey', 'created_by', 'profiles'>]
      >;
      classes: Table<
        {
          id: string;
          name: string;
          grade_level: number;
          academic_year: string;
          homeroom_teacher_id: string | null;
          created_at: string;
        },
        'name' | 'grade_level' | 'academic_year',
        [Fk<'classes_homeroom_teacher_id_fkey', 'homeroom_teacher_id', 'profiles'>]
      >;
      grade_predicates: Table<{ letter: string; min_score: number; description: string }, 'letter' | 'min_score' | 'description'>;
      grades: Table<
        {
          id: string;
          student_id: string;
          subject_id: string;
          teacher_id: string | null;
          assessment_type_id: string;
          online_assessment_id: string | null;
          score: number;
          semester: number;
          academic_year: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        },
        'student_id' | 'subject_id' | 'assessment_type_id' | 'score' | 'semester' | 'academic_year',
        [
          Fk<'grades_assessment_type_id_fkey', 'assessment_type_id', 'assessment_types'>,
          Fk<'grades_online_assessment_id_fkey', 'online_assessment_id', 'online_assessments'>,
          Fk<'grades_student_id_fkey', 'student_id', 'profiles'>,
          Fk<'grades_subject_id_fkey', 'subject_id', 'subjects'>,
          Fk<'grades_teacher_id_fkey', 'teacher_id', 'profiles'>,
        ]
      >;
      parent_students: Table<
        { parent_id: string; student_id: string },
        'parent_id' | 'student_id',
        [
          Fk<'parent_students_parent_id_fkey', 'parent_id', 'profiles'>,
          Fk<'parent_students_student_id_fkey', 'student_id', 'profiles'>,
        ]
      >;
      positions: Table<
        {
          id: string;
          name: string;
          parent_id: string | null;
          holder_id: string | null;
          sort_order: number;
          created_at: string;
        },
        'name',
        [
          Fk<'positions_holder_id_fkey', 'holder_id', 'profiles'>,
          Fk<'positions_parent_id_fkey', 'parent_id', 'positions'>,
        ]
      >;
      profiles: Table<
        {
          id: string;
          full_name: string;
          role: Enums['user_role'];
          identity_number: string | null;
          phone: string | null;
          avatar_url: string | null;
          class_id: string | null;
          blocked_at: string | null;
          blocked_reason: string | null;
          created_at: string;
          updated_at: string;
        },
        'id' | 'full_name',
        [Fk<'profiles_class_id_fkey', 'class_id', 'classes'>]
      >;
      report_cards: Table<
        {
          id: string;
          student_id: string;
          academic_year: string;
          semester: number;
          homeroom_note: string | null;
          published_at: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        },
        'student_id' | 'academic_year' | 'semester',
        [
          Fk<'report_cards_student_id_fkey', 'student_id', 'profiles'>,
          Fk<'report_cards_updated_by_fkey', 'updated_by', 'profiles'>,
        ]
      >;
      schedules: Table<
        {
          id: string;
          class_id: string;
          subject_id: string;
          teacher_id: string | null;
          day_of_week: number;
          start_time: string;
          end_time: string;
          room: string | null;
          created_at: string;
        },
        'class_id' | 'subject_id' | 'day_of_week' | 'start_time' | 'end_time',
        [
          Fk<'schedules_class_id_fkey', 'class_id', 'classes'>,
          Fk<'schedules_subject_id_fkey', 'subject_id', 'subjects'>,
          Fk<'schedules_teacher_id_fkey', 'teacher_id', 'profiles'>,
        ]
      >;
      school_settings: Table<
        {
          id: boolean;
          app_name: string;
          school_name: string;
          address: string | null;
          phone: string | null;
          email: string | null;
          academic_year: string;
          semester: number;
          payment_info: string | null;
          updated_at: string;
        },
        'app_name' | 'school_name' | 'academic_year' | 'semester'
      >;
      subjects: Table<
        { id: string; code: string; name: string; category: string; kkm: number; created_at: string },
        'code' | 'name'
      >;
      teacher_subjects: Table<
        { teacher_id: string; subject_id: string },
        'teacher_id' | 'subject_id',
        [
          Fk<'teacher_subjects_subject_id_fkey', 'subject_id', 'subjects'>,
          Fk<'teacher_subjects_teacher_id_fkey', 'teacher_id', 'profiles'>,
        ]
      >;
    };
    Views: {
      finance_ledger: {
        Row: {
          id: string;
          type: CashFlowType;
          category: string;
          amount: number;
          transaction_date: string;
          description: string;
          reference: string | null;
          source: LedgerSource;
        };
        Relationships: [];
      };
    };
    Functions: {
      admin_create_user: {
        Args: {
          p_email: string;
          p_password: string;
          p_full_name: string;
          p_role: Enums['user_role'];
          p_identity_number?: string | null;
          p_class_id?: string | null;
          p_phone?: string | null;
        };
        Returns: string;
      };
      admin_delete_user: { Args: { p_user_id: string }; Returns: undefined };
      admin_list_accounts: {
        Args: NoArgs;
        Returns: { id: string; email: string; last_sign_in_at: string | null; created_at: string }[];
      };
      admin_set_password: { Args: { p_user_id: string; p_password: string }; Returns: undefined };
      close_expired_attempts: { Args: { p_assessment_id: string }; Returns: number };
      get_attempt_questions: {
        Args: { p_attempt_id: string };
        Returns: {
          question_no: number;
          question_id: string;
          question_type: Enums['question_type'];
          prompt: string;
          options: Json;
          points: number;
          answer: Json;
        }[];
      };
      grade_essay: { Args: { p_attempt_id: string; p_question_id: string; p_points: number }; Returns: undefined };
      record_violation: { Args: { p_attempt_id: string; p_reason: string }; Returns: Json };
      save_answer: { Args: { p_attempt_id: string; p_question_id: string; p_answer: Json }; Returns: undefined };
      start_exam: { Args: { p_assessment_id: string }; Returns: Database['public']['Tables']['exam_attempts']['Row'] };
      submit_exam: { Args: { p_attempt_id: string }; Returns: Database['public']['Tables']['exam_attempts']['Row'] };      can_view_class: { Args: { p_class_id: string }; Returns: boolean };
      can_view_student: { Args: { p_student_id: string }; Returns: boolean };
      current_user_role: { Args: NoArgs; Returns: Enums['user_role'] };
      is_admin: { Args: NoArgs; Returns: boolean };
      is_superadmin: { Args: NoArgs; Returns: boolean };
      superadmin_set_blocked: { Args: { p_user_id: string; p_blocked: boolean; p_reason?: string | null }; Returns: undefined };
      superadmin_set_role: { Args: { p_user_id: string; p_role: Enums['user_role'] }; Returns: undefined };
      superadmin_sign_out_user: { Args: { p_user_id: string }; Returns: undefined };
      is_parent_of: { Args: { p_student_id: string }; Returns: boolean };
      is_staff: { Args: NoArgs; Returns: boolean };
    };
    Enums: {
      assessment_kind: 'quiz' | 'daily_test' | 'exam';
      assessment_status: 'draft' | 'published' | 'closed';
      attempt_status: 'in_progress' | 'submitted';
      question_type: 'single_choice' | 'multiple_choice' | 'true_false' | 'short_answer' | 'essay';
      announcement_audience: 'all' | 'teacher' | 'student' | 'parent';
      announcement_category: 'general' | 'academic' | 'holiday' | 'event' | 'urgent';
      attendance_status: 'present' | 'permit' | 'sick' | 'absent';
      calendar_event_type: 'holiday' | 'exam' | 'event' | 'other';
      user_role: 'superadmin' | 'admin' | 'teacher' | 'student' | 'parent';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
