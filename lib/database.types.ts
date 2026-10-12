export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          starts_at: string
          text: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          starts_at?: string
          text: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          starts_at?: string
          text?: string
        }
        Relationships: []
      }
      appointment_events: {
        Row: {
          action: string
          actor: string | null
          appointment_id: string | null
          appointment_number: number
          at: string
          from_status: Database["public"]["Enums"]["appointment_status"] | null
          id: number
          note: string | null
          to_status: Database["public"]["Enums"]["appointment_status"] | null
        }
        Insert: {
          action: string
          actor?: string | null
          appointment_id?: string | null
          appointment_number: number
          at?: string
          from_status?: Database["public"]["Enums"]["appointment_status"] | null
          id?: never
          note?: string | null
          to_status?: Database["public"]["Enums"]["appointment_status"] | null
        }
        Update: {
          action?: string
          actor?: string | null
          appointment_id?: string | null
          appointment_number?: number
          at?: string
          from_status?: Database["public"]["Enums"]["appointment_status"] | null
          id?: never
          note?: string | null
          to_status?: Database["public"]["Enums"]["appointment_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "appointment_events_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          access_token_hash: string | null
          admin_note: string | null
          cancel_reason: string | null
          cancelled_by: string | null
          clinic_id: string
          created_at: string
          doctor_id: string
          ends_at: string
          id: string
          number: number
          patient_id: string
          patient_note: string | null
          patient_notified_at: string | null
          previous_starts_at: string | null
          proposal_expires_at: string | null
          proposal_token_hash: string | null
          reject_reason: string | null
          reminded_at: string | null
          service_id: string
          source: Database["public"]["Enums"]["appointment_source"]
          starts_at: string
          status: Database["public"]["Enums"]["appointment_status"]
          updated_at: string
        }
        Insert: {
          access_token_hash?: string | null
          admin_note?: string | null
          cancel_reason?: string | null
          cancelled_by?: string | null
          clinic_id: string
          created_at?: string
          doctor_id: string
          ends_at: string
          id?: string
          number?: number
          patient_id: string
          patient_note?: string | null
          patient_notified_at?: string | null
          previous_starts_at?: string | null
          proposal_expires_at?: string | null
          proposal_token_hash?: string | null
          reject_reason?: string | null
          reminded_at?: string | null
          service_id: string
          source?: Database["public"]["Enums"]["appointment_source"]
          starts_at: string
          status?: Database["public"]["Enums"]["appointment_status"]
          updated_at?: string
        }
        Update: {
          access_token_hash?: string | null
          admin_note?: string | null
          cancel_reason?: string | null
          cancelled_by?: string | null
          clinic_id?: string
          created_at?: string
          doctor_id?: string
          ends_at?: string
          id?: string
          number?: number
          patient_id?: string
          patient_note?: string | null
          patient_notified_at?: string | null
          previous_starts_at?: string | null
          proposal_expires_at?: string | null
          proposal_token_hash?: string | null
          reject_reason?: string | null
          reminded_at?: string | null
          service_id?: string
          source?: Database["public"]["Enums"]["appointment_source"]
          starts_at?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_balances"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_services: {
        Row: {
          clinic_id: string
          service_id: string
        }
        Insert: {
          clinic_id: string
          service_id: string
        }
        Update: {
          clinic_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_services_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinic_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_settings: {
        Row: {
          cancel_before_hours: number
          hero_subtitle: string
          hero_title: string
          id: boolean
          max_days_ahead: number
          max_upcoming_per_phone: number
          min_notice_hours: number
          name: string
          phones: string[]
          proposal_hold_hours: number
          slot_step_minutes: number
          updated_at: string
          whatsapp: string
        }
        Insert: {
          cancel_before_hours?: number
          hero_subtitle?: string
          hero_title?: string
          id?: boolean
          max_days_ahead?: number
          max_upcoming_per_phone?: number
          min_notice_hours?: number
          name: string
          phones?: string[]
          proposal_hold_hours?: number
          slot_step_minutes?: number
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          cancel_before_hours?: number
          hero_subtitle?: string
          hero_title?: string
          id?: boolean
          max_days_ahead?: number
          max_upcoming_per_phone?: number
          min_notice_hours?: number
          name?: string
          phones?: string[]
          proposal_hold_hours?: number
          slot_step_minutes?: number
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
      clinics: {
        Row: {
          address: string | null
          area: string
          created_at: string
          id: string
          is_active: boolean
          map_url: string | null
          name: string
          phone: string | null
          slug: string
          sort: number
        }
        Insert: {
          address?: string | null
          area: string
          created_at?: string
          id?: string
          is_active?: boolean
          map_url?: string | null
          name: string
          phone?: string | null
          slug: string
          sort?: number
        }
        Update: {
          address?: string | null
          area?: string
          created_at?: string
          id?: string
          is_active?: boolean
          map_url?: string | null
          name?: string
          phone?: string | null
          slug?: string
          sort?: number
        }
        Relationships: []
      }
      doctor_services: {
        Row: {
          doctor_id: string
          service_id: string
        }
        Insert: {
          doctor_id: string
          service_id: string
        }
        Update: {
          doctor_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_services_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_sessions: {
        Row: {
          clinic_id: string
          date: string
          doctor_id: string
          ends: string
          id: string
          note: string | null
          starts: string
        }
        Insert: {
          clinic_id: string
          date: string
          doctor_id: string
          ends: string
          id?: string
          note?: string | null
          starts: string
        }
        Update: {
          clinic_id?: string
          date?: string
          doctor_id?: string
          ends?: string
          id?: string
          note?: string | null
          starts?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_sessions_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_sessions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          bio: string
          created_at: string
          id: string
          is_visible: boolean
          is_visiting: boolean
          name: string
          photo_url: string | null
          slug: string
          sort: number
          title: string
        }
        Insert: {
          bio?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          is_visiting?: boolean
          name: string
          photo_url?: string | null
          slug: string
          sort?: number
          title?: string
        }
        Update: {
          bio?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          is_visiting?: boolean
          name?: string
          photo_url?: string | null
          slug?: string
          sort?: number
          title?: string
        }
        Relationships: []
      }
      expense_bills: {
        Row: {
          amount: number
          category: string
          clinic_id: string
          created_at: string
          due_date: string
          expense_id: string | null
          id: string
          month: string
          recurring_id: string | null
          title: string
        }
        Insert: {
          amount: number
          category: string
          clinic_id: string
          created_at?: string
          due_date: string
          expense_id?: string | null
          id?: string
          month: string
          recurring_id?: string | null
          title: string
        }
        Update: {
          amount?: number
          category?: string
          clinic_id?: string
          created_at?: string
          due_date?: string
          expense_id?: string | null
          id?: string
          month?: string
          recurring_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_bills_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_bills_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: true
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_bills_recurring_id_fkey"
            columns: ["recurring_id"]
            isOneToOne: false
            referencedRelation: "recurring_expenses"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          clinic_id: string
          created_at: string
          created_by: string | null
          id: string
          kind: string
          note: string | null
          spent_at: string
        }
        Insert: {
          amount: number
          category: string
          clinic_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          note?: string | null
          spent_at?: string
        }
        Update: {
          amount?: number
          category?: string
          clinic_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          note?: string | null
          spent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      gallery_items: {
        Row: {
          after_path: string
          before_path: string
          category: string
          consent_confirmed: boolean
          consent_note: string | null
          created_at: string
          created_by: string | null
          description: string
          id: string
          is_visible: boolean
          sort: number
          title: string
          updated_at: string
        }
        Insert: {
          after_path: string
          before_path: string
          category: string
          consent_confirmed: boolean
          consent_note?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          is_visible?: boolean
          sort?: number
          title: string
          updated_at?: string
        }
        Update: {
          after_path?: string
          before_path?: string
          category?: string
          consent_confirmed?: boolean
          consent_note?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          is_visible?: boolean
          sort?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      medical_access_log: {
        Row: {
          action: string
          at: string
          id: number
          patient_id: string
          staff_id: string
        }
        Insert: {
          action: string
          at?: string
          id?: never
          patient_id: string
          staff_id: string
        }
        Update: {
          action?: string
          at?: string
          id?: never
          patient_id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_access_log_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_balances"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "medical_access_log_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_access_log_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          birth_date: string | null
          created_at: string
          debt_reminded_at: string | null
          email: string | null
          full_name: string
          general_notes: string | null
          id: string
          phone: string
          user_id: string | null
        }
        Insert: {
          birth_date?: string | null
          created_at?: string
          debt_reminded_at?: string | null
          email?: string | null
          full_name: string
          general_notes?: string | null
          id?: string
          phone: string
          user_id?: string | null
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          debt_reminded_at?: string | null
          email?: string | null
          full_name?: string
          general_notes?: string | null
          id?: string
          phone?: string
          user_id?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          clinic_id: string
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          note: string | null
          paid_at: string
          patient_id: string
          procedure_id: string | null
          received_by: string | null
        }
        Insert: {
          amount: number
          clinic_id: string
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          note?: string | null
          paid_at?: string
          patient_id: string
          procedure_id?: string | null
          received_by?: string | null
        }
        Update: {
          amount?: number
          clinic_id?: string
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          note?: string | null
          paid_at?: string
          patient_id?: string
          procedure_id?: string | null
          received_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_balances"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "payments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_procedure_id_patient_id_fkey"
            columns: ["procedure_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "procedure_costs"
            referencedColumns: ["id", "patient_id"]
          },
          {
            foreignKeyName: "payments_procedure_id_patient_id_fkey"
            columns: ["procedure_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id", "patient_id"]
          },
        ]
      }
      procedures: {
        Row: {
          cost: number
          created_at: string
          created_by: string | null
          description: string
          done_on: string | null
          id: string
          patient_id: string
          service_id: string | null
          status: Database["public"]["Enums"]["procedure_status"]
          tooth: number | null
          updated_at: string
          visit_id: string | null
        }
        Insert: {
          cost?: number
          created_at?: string
          created_by?: string | null
          description: string
          done_on?: string | null
          id?: string
          patient_id: string
          service_id?: string | null
          status?: Database["public"]["Enums"]["procedure_status"]
          tooth?: number | null
          updated_at?: string
          visit_id?: string | null
        }
        Update: {
          cost?: number
          created_at?: string
          created_by?: string | null
          description?: string
          done_on?: string | null
          id?: string
          patient_id?: string
          service_id?: string | null
          status?: Database["public"]["Enums"]["procedure_status"]
          tooth?: number | null
          updated_at?: string
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "procedures_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_balances"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "procedures_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "procedures_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "procedures_visit_id_patient_id_fkey"
            columns: ["visit_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id", "patient_id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_sent_at: string | null
          p256dh: string
          staff_id: string
          user_agent: string | null
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_sent_at?: string | null
          p256dh: string
          staff_id: string
          user_agent?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_sent_at?: string | null
          p256dh?: string
          staff_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_expenses: {
        Row: {
          amount: number
          category: string
          clinic_id: string
          created_at: string
          due_day: number
          id: string
          is_active: boolean
          title: string
        }
        Insert: {
          amount: number
          category: string
          clinic_id: string
          created_at?: string
          due_day?: number
          id?: string
          is_active?: boolean
          title: string
        }
        Update: {
          amount?: number
          category?: string
          clinic_id?: string
          created_at?: string
          due_day?: number
          id?: string
          is_active?: boolean
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_expenses_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          category: string
          created_at: string
          description: string
          duration_min: number
          icon: string | null
          id: string
          is_visible: boolean
          name: Json
          price_from: number | null
          short_description: string
          show_price: boolean
          slug: string
          sort: number
        }
        Insert: {
          category: string
          created_at?: string
          description?: string
          duration_min: number
          icon?: string | null
          id?: string
          is_visible?: boolean
          name: Json
          price_from?: number | null
          short_description?: string
          show_price?: boolean
          slug: string
          sort?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          duration_min?: number
          icon?: string | null
          id?: string
          is_visible?: boolean
          name?: Json
          price_from?: number | null
          short_description?: string
          show_price?: boolean
          slug?: string
          sort?: number
        }
        Relationships: []
      }
      site_content: {
        Row: {
          about_text: string
          about_title: string
          hero_text: string
          id: boolean
          updated_at: string
        }
        Insert: {
          about_text?: string
          about_title?: string
          hero_text?: string
          id?: boolean
          updated_at?: string
        }
        Update: {
          about_text?: string
          about_title?: string
          hero_text?: string
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      staff: {
        Row: {
          clinic_ids: string[]
          created_at: string
          doctor_id: string | null
          id: string
          is_active: boolean
          name: string
          permissions: string[]
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Insert: {
          clinic_ids?: string[]
          created_at?: string
          doctor_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          permissions?: string[]
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          clinic_ids?: string[]
          created_at?: string
          doctor_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          permissions?: string[]
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      time_off: {
        Row: {
          clinic_id: string | null
          created_at: string
          doctor_id: string | null
          ends_at: string
          id: string
          reason: string | null
          starts_at: string
        }
        Insert: {
          clinic_id?: string | null
          created_at?: string
          doctor_id?: string | null
          ends_at: string
          id?: string
          reason?: string | null
          starts_at: string
        }
        Update: {
          clinic_id?: string | null
          created_at?: string
          doctor_id?: string | null
          ends_at?: string
          id?: string
          reason?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_off_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_off_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          appointment_id: string | null
          clinic_id: string
          created_at: string
          created_by: string | null
          diagnosis: string | null
          doctor_id: string
          id: string
          medical_notes: string | null
          patient_id: string
          treatment_plan: string | null
          updated_at: string
          visit_date: string
        }
        Insert: {
          appointment_id?: string | null
          clinic_id: string
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          doctor_id: string
          id?: string
          medical_notes?: string | null
          patient_id: string
          treatment_plan?: string | null
          updated_at?: string
          visit_date?: string
        }
        Update: {
          appointment_id?: string | null
          clinic_id?: string
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          doctor_id?: string
          id?: string
          medical_notes?: string | null
          patient_id?: string
          treatment_plan?: string | null
          updated_at?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_appointment_id_patient_id_fkey"
            columns: ["appointment_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id", "patient_id"]
          },
          {
            foreignKeyName: "visits_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_balances"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      working_hours: {
        Row: {
          clinic_id: string
          doctor_id: string
          ends: string
          id: string
          span: unknown
          starts: string
          weekday: number
        }
        Insert: {
          clinic_id: string
          doctor_id: string
          ends: string
          id?: string
          span?: unknown
          starts: string
          weekday: number
        }
        Update: {
          clinic_id?: string
          doctor_id?: string
          ends?: string
          id?: string
          span?: unknown
          starts?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "working_hours_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "working_hours_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      finance_by_day: {
        Row: {
          clinic_id: string | null
          day: string | null
          expenses: number | null
          net: number | null
          revenue: number | null
        }
        Relationships: []
      }
      patient_balances: {
        Row: {
          balance: number | null
          debt_reminded_at: string | null
          first_done_on: string | null
          last_paid_at: string | null
          full_name: string | null
          patient_id: string | null
          phone: string | null
          total_cost: number | null
          total_paid: number | null
        }
        Relationships: []
      }
      procedure_costs: {
        Row: {
          cost: number | null
          description: string | null
          done_on: string | null
          id: string | null
          patient_id: string | null
          service_id: string | null
          status: Database["public"]["Enums"]["procedure_status"] | null
        }
        Insert: {
          cost?: number | null
          description?: string | null
          done_on?: string | null
          id?: string | null
          patient_id?: string | null
          service_id?: string | null
          status?: Database["public"]["Enums"]["procedure_status"] | null
        }
        Update: {
          cost?: number | null
          description?: string | null
          done_on?: string | null
          id?: string | null
          patient_id?: string | null
          service_id?: string | null
          status?: Database["public"]["Enums"]["procedure_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "procedures_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_balances"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "procedures_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "procedures_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      appointment_status_allowed: {
        Args: {
          p_from: Database["public"]["Enums"]["appointment_status"]
          p_to: Database["public"]["Enums"]["appointment_status"]
        }
        Returns: boolean
      }
      book_appointment: {
        Args: {
          p_clinic_id: string
          p_doctor_id?: string
          p_full_name: string
          p_note?: string
          p_phone: string
          p_service_id: string
          p_starts_at: string
        }
        Returns: Json
      }
      cancel_by_token: { Args: { p_token: string }; Returns: Json }
      get_my_balance: { Args: never; Returns: Json }
      mark_debt_reminded: { Args: { p_patient_id: string }; Returns: undefined }
      cancel_my_appointment: { Args: { p_id: string }; Returns: Json }
      respond_to_my_proposal: { Args: { p_id: string; p_accept: boolean }; Returns: Json }
      expire_proposals: { Args: never; Returns: number }
      get_appointment_by_token: { Args: { p_token: string }; Returns: Json }
      get_available_slots: {
        Args: {
          p_clinic_id: string
          p_date: string
          p_doctor_id?: string
          p_ignore_appointment_id?: string
          p_service_id: string
        }
        Returns: {
          doctor_id: string
          doctor_name: string
          ends_at: string
          starts_at: string
        }[]
      }
      get_open_days: {
        Args: {
          p_clinic_id: string
          p_doctor_id?: string
          p_from: string
          p_service_id: string
          p_to: string
        }
        Returns: string[]
      }
      get_proposal: { Args: { p_token: string }; Returns: Json }
      has_permission: { Args: { p: string }; Returns: boolean }
      is_owner: { Args: never; Returns: boolean }
      is_staff: { Args: never; Returns: boolean }
      log_medical_view: { Args: { p_patient_id: string }; Returns: undefined }
      propose_new_time: {
        Args: { p_doctor_id?: string; p_id: string; p_starts_at: string }
        Returns: Json
      }
      respond_to_proposal: {
        Args: { p_accept: boolean; p_token: string }
        Returns: Json
      }
      set_appointment_status: {
        Args: {
          p_id: string
          p_reason?: string
          p_status: Database["public"]["Enums"]["appointment_status"]
        }
        Returns: Json
      }
    }
    Enums: {
      appointment_source: "web" | "phone" | "walk_in"
      appointment_status:
        | "requested"
        | "proposed"
        | "confirmed"
        | "rejected"
        | "cancelled"
        | "arrived"
        | "completed"
        | "no_show"
      payment_method: "cash" | "card" | "transfer" | "other"
      procedure_status: "planned" | "done"
      staff_role: "owner" | "doctor" | "reception"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      appointment_source: ["web", "phone", "walk_in"],
      appointment_status: [
        "requested",
        "proposed",
        "confirmed",
        "rejected",
        "cancelled",
        "arrived",
        "completed",
        "no_show",
      ],
      payment_method: ["cash", "card", "transfer", "other"],
      procedure_status: ["planned", "done"],
      staff_role: ["owner", "doctor", "reception"],
    },
  },
} as const
