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
    PostgrestVersion: "12.2.3"
  }
  public: {
    Tables: {
      actions: {
        Row: {
          action_type: string
          created_at: string | null
          id: number
          performed_by: string
          target_username: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string | null
          id?: number
          performed_by: string
          target_username: string
        }
        Update: {
          action_type?: string
          created_at?: string | null
          id?: number
          performed_by?: string
          target_username?: string
        }
        Relationships: [
          {
            foreignKeyName: "actions_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "actions_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "actions_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ai_requests: {
        Row: {
          created_at: string
          error_message: string | null
          generation_config: Json | null
          id: string
          model_name: string | null
          prompt: string
          response: string | null
          safety_settings: Json | null
          status: Database["public"]["Enums"]["ai_request_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          generation_config?: Json | null
          id?: string
          model_name?: string | null
          prompt: string
          response?: string | null
          safety_settings?: Json | null
          status?: Database["public"]["Enums"]["ai_request_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          generation_config?: Json | null
          id?: string
          model_name?: string | null
          prompt?: string
          response?: string | null
          safety_settings?: Json | null
          status?: Database["public"]["Enums"]["ai_request_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "ai_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ai_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      analytics_passwords: {
        Row: {
          created_at: string
          created_by: string
          crew_id: string
          crew_owner_id: string
          expires_at: string
          id: string
          password: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          crew_id: string
          crew_owner_id: string
          expires_at: string
          id?: string
          password: string
          slug: string
        }
        Update: {
          created_at?: string
          created_by?: string
          crew_id?: string
          crew_owner_id?: string
          expires_at?: string
          id?: string
          password?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_passwords_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      answers: {
        Row: {
          id: number
          next_question: number | null
          question_id: number | null
          text: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          next_question?: number | null
          question_id?: number | null
          text: string
        }
        Update: {
          id?: number
          next_question?: number | null
          question_id?: number | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      arbitrage_user_settings: {
        Row: {
          last_updated: string
          settings: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_updated?: string
          settings: NonNullable<Json>
          user_id: string
        }
        Update: {
          last_updated?: string
          settings?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "arbitrage_user_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "arbitrage_user_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "arbitrage_user_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      article_sections: {
        Row: {
          article_id: string
          content: string
          created_at: string
          id: string
          section_order: number
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          content: string
          created_at?: string
          id?: string
          section_order: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          article_id?: string
          content?: string
          created_at?: string
          id?: string
          section_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_sections_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          created_at: string
          description: string | null
          id: string
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_progress: {
        Row: {
          answers_snapshot: Json | null
          current_step: number | null
          estimated_completion: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers_snapshot?: Json | null
          current_step?: number | null
          estimated_completion?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          answers_snapshot?: Json | null
          current_step?: number | null
          estimated_completion?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      audit_reports: {
        Row: {
          answers: NonNullable<Json>
          calculation: NonNullable<Json>
          created_at: string | null
          efficiency: number | null
          id: string
          recommendations: Json | null
          roadmap: Json | null
          total_losses: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          calculation: NonNullable<Json>
          created_at?: string | null
          efficiency?: number | null
          id?: string
          recommendations?: Json | null
          roadmap?: Json | null
          total_losses?: number | null
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          calculation?: NonNullable<Json>
          created_at?: string | null
          efficiency?: number | null
          id?: string
          recommendations?: Json | null
          roadmap?: Json | null
          total_losses?: number | null
          user_id?: string
        }
        Relationships: []
      }
      bots: {
        Row: {
          account_id: number | null
          active_ts: number | null
          confirmed: boolean | null
          create_time: string | null
          creation_ts: number | null
          full_name: string | null
          id: number
          last_active_time: string | null
          last_updated: string | null
          submitted_by: string
          user_id: string | null
          user_name: string
        }
        ComputedFields: never
        Insert: {
          account_id?: number | null
          active_ts?: number | null
          confirmed?: boolean | null
          create_time?: string | null
          creation_ts?: number | null
          full_name?: string | null
          id?: number
          last_active_time?: string | null
          last_updated?: string | null
          submitted_by?: string
          user_id?: string | null
          user_name: string
        }
        Update: {
          account_id?: number | null
          active_ts?: number | null
          confirmed?: boolean | null
          create_time?: string | null
          creation_ts?: number | null
          full_name?: string | null
          id?: number
          last_active_time?: string | null
          last_updated?: string | null
          submitted_by?: string
          user_id?: string | null
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "bots_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "bots_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "bots_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      car_sizes: {
        Row: {
          id: number
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          name: string
        }
        Update: {
          id?: number
          name?: string
        }
        Relationships: []
      }
      cars: {
        Row: {
          availability_rules: Json | null
          crew_id: string | null
          daily_price: number | null
          description: string
          embedding: string | null
          id: string
          image_url: string
          is_test_result: boolean | null
          make: string
          model: string
          owner_id: string | null
          quantity: number | null
          rent_link: string | null
          specs: Json | null
          type: string
        }
        ComputedFields: never
        Insert: {
          availability_rules?: Json | null
          crew_id?: string | null
          daily_price?: number | null
          description: string
          embedding?: string | null
          id: string
          image_url: string
          is_test_result?: boolean | null
          make: string
          model: string
          owner_id?: string | null
          quantity?: number | null
          rent_link?: string | null
          specs?: Json | null
          type?: string
        }
        Update: {
          availability_rules?: Json | null
          crew_id?: string | null
          daily_price?: number | null
          description?: string
          embedding?: string | null
          id?: string
          image_url?: string
          is_test_result?: boolean | null
          make?: string
          model?: string
          owner_id?: string | null
          quantity?: number | null
          rent_link?: string | null
          specs?: Json | null
          type?: string
        }
        Relationships: []
      }
      cash_transactions: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          created_by: string | null
          crew_id: string
          description: string | null
          equipment_rental_id: string | null
          flow_direction: string
          from_user_id: string | null
          id: string
          metadata: Json | null
          payment_method: string | null
          rental_id: string | null
          salary_calc_id: string | null
          sale_contract_id: string | null
          to_user_id: string | null
          transaction_date: string
          transaction_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string
          created_by?: string | null
          crew_id: string
          description?: string | null
          equipment_rental_id?: string | null
          flow_direction: string
          from_user_id?: string | null
          id?: string
          metadata?: Json | null
          payment_method?: string | null
          rental_id?: string | null
          salary_calc_id?: string | null
          sale_contract_id?: string | null
          to_user_id?: string | null
          transaction_date?: string
          transaction_type: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          created_by?: string | null
          crew_id?: string
          description?: string | null
          equipment_rental_id?: string | null
          flow_direction?: string
          from_user_id?: string | null
          id?: string
          metadata?: Json | null
          payment_method?: string | null
          rental_id?: string | null
          salary_calc_id?: string | null
          sale_contract_id?: string | null
          to_user_id?: string | null
          transaction_date?: string
          transaction_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_transactions_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_transactions_equipment_rental_id_fkey"
            columns: ["equipment_rental_id"]
            isOneToOne: false
            referencedRelation: "equipment_rentals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_transactions_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "cash_transactions_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "cash_transactions_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "cash_transactions_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
          {
            foreignKeyName: "cash_transactions_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "cash_transactions_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "cash_transactions_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_cash_transactions_salary_calc"
            columns: ["salary_calc_id"]
            isOneToOne: false
            referencedRelation: "salary_calculations"
            referencedColumns: ["id"]
          },
        ]
      }
      characters: {
        Row: {
          description: string | null
          id: number
          image_url: string | null
          name: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: number
          image_url?: string | null
          name: string
          video_url?: string | null
        }
        Update: {
          description?: string | null
          id?: number
          image_url?: string | null
          name?: string
          video_url?: string | null
        }
        Relationships: []
      }
      checklist_state: {
        Row: {
          items: NonNullable<Json>
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          items?: NonNullable<Json>
          type: string
          updated_at?: string
        }
        Update: {
          items?: NonNullable<Json>
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      chemicals: {
        Row: {
          id: number
          name: string
          quantity: number
          unit: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          name: string
          quantity?: number
          unit?: string | null
        }
        Update: {
          id?: number
          name?: string
          quantity?: number
          unit?: string | null
        }
        Relationships: []
      }
      commission_rates: {
        Row: {
          commission_type: string
          commission_value: number
          created_at: string
          crew_id: string
          id: string
          is_active: boolean
          operation_type: string
          priority: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_type: string
          commission_value: number
          created_at?: string
          crew_id: string
          id?: string
          is_active?: boolean
          operation_type: string
          priority?: number
          updated_at?: string
        }
        Update: {
          commission_type?: string
          commission_value?: number
          created_at?: string
          crew_id?: string
          id?: string
          is_active?: boolean
          operation_type?: string
          priority?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_rates_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      config: {
        Row: {
          key: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          value?: string | null
        }
        Update: {
          key?: string
          value?: string | null
        }
        Relationships: []
      }
      consumption_rates: {
        Row: {
          amount: number
          car_size_id: number | null
          chemical_id: number | null
          id: number
          service_type_id: number | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          car_size_id?: number | null
          chemical_id?: number | null
          id?: number
          service_type_id?: number | null
        }
        Update: {
          amount?: number
          car_size_id?: number | null
          chemical_id?: number | null
          id?: number
          service_type_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consumption_rates_car_size_id_fkey"
            columns: ["car_size_id"]
            isOneToOne: false
            referencedRelation: "car_sizes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumption_rates_chemical_id_fkey"
            columns: ["chemical_id"]
            isOneToOne: false
            referencedRelation: "chemicals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumption_rates_service_type_id_fkey"
            columns: ["service_type_id"]
            isOneToOne: false
            referencedRelation: "service_types"
            referencedColumns: ["id"]
          },
        ]
      }
      coze_responses: {
        Row: {
          bot_id: string
          content: string
          created_at: string | null
          id: string
          metadata: Json | null
          response: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          content: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          response: NonNullable<Json>
          user_id: string
        }
        Update: {
          bot_id?: string
          content?: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          response?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      crew_member_shifts: {
        Row: {
          actions: Json | null
          checkpoint: Json | null
          clock_in_time: string
          clock_out_time: string | null
          crew_id: string
          duration_minutes: number | null
          hourly_rate: number | null
          id: string
          member_id: string
          notes: string | null
          salary_amount: number | null
          shift_type: string
        }
        ComputedFields: never
        Insert: {
          actions?: Json | null
          checkpoint?: Json | null
          clock_in_time?: string
          clock_out_time?: string | null
          crew_id: string
          duration_minutes?: never
          hourly_rate?: number | null
          id?: string
          member_id: string
          notes?: string | null
          salary_amount?: number | null
          shift_type?: string
        }
        Update: {
          actions?: Json | null
          checkpoint?: Json | null
          clock_in_time?: string
          clock_out_time?: string | null
          crew_id?: string
          duration_minutes?: never
          hourly_rate?: number | null
          id?: string
          member_id?: string
          notes?: string | null
          salary_amount?: number | null
          shift_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_member_shifts_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_member_shifts_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "crew_member_shifts_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_member_shifts_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      crew_members: {
        Row: {
          crew_id: string
          id: string
          joined_at: string | null
          last_location: unknown
          live_status: string
          membership_status: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          crew_id: string
          id?: string
          joined_at?: string | null
          last_location?: unknown
          live_status?: string
          membership_status?: string
          role?: string
          user_id: string
        }
        Update: {
          crew_id?: string
          id?: string
          joined_at?: string | null
          last_location?: unknown
          live_status?: string
          membership_status?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_members_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "crew_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      crew_post_bikes: {
        Row: {
          bike_id: string
          created_at: string
          crew_id: string
          position: number
          post_id: string
        }
        ComputedFields: never
        Insert: {
          bike_id: string
          created_at?: string
          crew_id: string
          position?: number
          post_id: string
        }
        Update: {
          bike_id?: string
          created_at?: string
          crew_id?: string
          position?: number
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_post_bikes_bike_id_fkey"
            columns: ["bike_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_post_bikes_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_post_bikes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "crew_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_post_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          crew_id: string
          id: string
          is_hidden: boolean
          post_id: string
          reply_to_id: string | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          crew_id: string
          id?: string
          is_hidden?: boolean
          post_id: string
          reply_to_id?: string | null
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          crew_id?: string
          id?: string
          is_hidden?: boolean
          post_id?: string
          reply_to_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crew_post_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "crew_post_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_post_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_post_comments_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "crew_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_post_comments_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "crew_post_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_post_notify_log: {
        Row: {
          created_at: string
          key: string
          kind: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          kind: string
          post_id: string
        }
        Update: {
          created_at?: string
          key?: string
          kind?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_post_notify_log_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "crew_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_post_photos: {
        Row: {
          byte_size: number | null
          created_at: string
          crew_id: string
          height: number | null
          id: string
          position: number
          post_id: string
          storage_path: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          byte_size?: number | null
          created_at?: string
          crew_id: string
          height?: number | null
          id?: string
          position?: number
          post_id: string
          storage_path: string
          width?: number | null
        }
        Update: {
          byte_size?: number | null
          created_at?: string
          crew_id?: string
          height?: number | null
          id?: string
          position?: number
          post_id?: string
          storage_path?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "crew_post_photos_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_post_photos_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "crew_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_post_reactions: {
        Row: {
          created_at: string
          emoji: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "crew_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_post_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "crew_post_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_post_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      crew_post_tags: {
        Row: {
          created_at: string
          crew_id: string
          post_id: string
          tag: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crew_id: string
          post_id: string
          tag: string
        }
        Update: {
          created_at?: string
          crew_id?: string
          post_id?: string
          tag?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_post_tags_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_post_tags_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "crew_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_posts: {
        Row: {
          author_id: string
          author_scope: string
          body: string
          comment_count: number
          created_at: string
          crew_id: string
          geo_label: string | null
          geo_lat: number | null
          geo_lng: number | null
          hidden_at: string | null
          hidden_by: string | null
          id: string
          is_hidden: boolean
          is_pinned: boolean
          kind: string
          like_count: number
          metadata: Json | null
          reaction_counts: NonNullable<Json>
          rental_id: string | null
          search_tsv: unknown
          stats: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_scope?: string
          body?: string
          comment_count?: number
          created_at?: string
          crew_id: string
          geo_label?: string | null
          geo_lat?: number | null
          geo_lng?: number | null
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          is_hidden?: boolean
          is_pinned?: boolean
          kind?: string
          like_count?: number
          metadata?: Json | null
          reaction_counts?: NonNullable<Json>
          rental_id?: string | null
          search_tsv?: never
          stats?: Json | null
          updated_at?: string
        }
        Update: {
          author_id?: string
          author_scope?: string
          body?: string
          comment_count?: number
          created_at?: string
          crew_id?: string
          geo_label?: string | null
          geo_lat?: number | null
          geo_lng?: number | null
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          is_hidden?: boolean
          is_pinned?: boolean
          kind?: string
          like_count?: number
          metadata?: Json | null
          reaction_counts?: NonNullable<Json>
          rental_id?: string | null
          search_tsv?: never
          stats?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "crew_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_posts_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_posts_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "crew_posts_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_posts_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_posts_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
        ]
      }
      crew_todos: {
        Row: {
          assigned_to: string | null
          category: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          crew_id: string
          description: string | null
          due_date: string | null
          id: string
          lead_id: string | null
          phone: string | null
          priority: string
          rental_id: string | null
          status: string
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          crew_id: string
          description?: string | null
          due_date?: string | null
          id: string
          lead_id?: string | null
          phone?: string | null
          priority?: string
          rental_id?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          category?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          crew_id?: string
          description?: string | null
          due_date?: string | null
          id?: string
          lead_id?: string | null
          phone?: string | null
          priority?: string
          rental_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crew_todos_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "crew_todos_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_todos_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_todos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "crew_todos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_todos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crew_todos_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
        ]
      }
      crews: {
        Row: {
          created_at: string | null
          description: string | null
          hq_location: string | null
          id: string
          logo_url: string | null
          metadata: Json | null
          name: string
          owner_id: string
          slug: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          hq_location?: string | null
          id?: string
          logo_url?: string | null
          metadata?: Json | null
          name: string
          owner_id: string
          slug?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          hq_location?: string | null
          id?: string
          logo_url?: string | null
          metadata?: Json | null
          name?: string
          owner_id?: string
          slug?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crews_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "crews_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crews_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      deposit_entries: {
        Row: {
          amount: number
          created_at: string
          destination: string
          direction: string
          entry_type: string
          id: string
          notes: string | null
          operator_chat_id: string | null
          rental_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          destination: string
          direction: string
          entry_type: string
          id?: string
          notes?: string | null
          operator_chat_id?: string | null
          rental_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          destination?: string
          direction?: string
          entry_type?: string
          id?: string
          notes?: string | null
          operator_chat_id?: string | null
          rental_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposit_entries_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
        ]
      }
      deposit_log: {
        Row: {
          action: string
          amount: number | null
          created_at: string
          id: string
          method: string | null
          notes: string | null
          operator_chat_id: string | null
          rental_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          amount?: number | null
          created_at?: string
          id?: string
          method?: string | null
          notes?: string | null
          operator_chat_id?: string | null
          rental_id: string
        }
        Update: {
          action?: string
          amount?: number | null
          created_at?: string
          id?: string
          method?: string | null
          notes?: string | null
          operator_chat_id?: string | null
          rental_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposit_log_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
        ]
      }
      doc_verifier_records: {
        Row: {
          created_at: string
          document_key: string
          id: string
          integration_scope: string
          original_sha256: string
          original_storage_path: string
          source_file_name: string
          updated_at: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_key: string
          id?: string
          integration_scope?: string
          original_sha256: string
          original_storage_path: string
          source_file_name: string
          updated_at?: string
          uploaded_by?: string
        }
        Update: {
          created_at?: string
          document_key?: string
          id?: string
          integration_scope?: string
          original_sha256?: string
          original_storage_path?: string
          source_file_name?: string
          updated_at?: string
          uploaded_by?: string
        }
        Relationships: []
      }
      equipment_rentals: {
        Row: {
          condition_notes: string | null
          created_at: string
          created_by: string | null
          crew_id: string
          daily_price: number
          end_date: string | null
          equipment_id: string
          expected_return_date: string | null
          id: string
          issued_at: string | null
          issued_by: string | null
          primary_rental_id: string | null
          received_by: string | null
          renter_user_id: string | null
          returned_at: string | null
          start_date: string
          status: string
          total_cost: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          condition_notes?: string | null
          created_at?: string
          created_by?: string | null
          crew_id: string
          daily_price?: number
          end_date?: string | null
          equipment_id: string
          expected_return_date?: string | null
          id?: string
          issued_at?: string | null
          issued_by?: string | null
          primary_rental_id?: string | null
          received_by?: string | null
          renter_user_id?: string | null
          returned_at?: string | null
          start_date?: string
          status?: string
          total_cost?: number
          updated_at?: string
        }
        Update: {
          condition_notes?: string | null
          created_at?: string
          created_by?: string | null
          crew_id?: string
          daily_price?: number
          end_date?: string | null
          equipment_id?: string
          expected_return_date?: string | null
          id?: string
          issued_at?: string | null
          issued_by?: string | null
          primary_rental_id?: string | null
          received_by?: string | null
          renter_user_id?: string | null
          returned_at?: string | null
          start_date?: string
          status?: string
          total_cost?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipment_rentals_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipment_rentals_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipment_rentals_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "equipment_rentals_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "equipment_rentals_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "equipment_rentals_primary_rental_id_fkey"
            columns: ["primary_rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
          {
            foreignKeyName: "equipment_rentals_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "equipment_rentals_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "equipment_rentals_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "equipment_rentals_renter_user_id_fkey"
            columns: ["renter_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "equipment_rentals_renter_user_id_fkey"
            columns: ["renter_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "equipment_rentals_renter_user_id_fkey"
            columns: ["renter_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string | null
          created_by: string
          id: string
          payload: Json | null
          rental_id: string
          status: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by: string
          id?: string
          payload?: Json | null
          rental_id: string
          status?: string
          type: string
        }
        Update: {
          created_at?: string | null
          created_by?: string
          id?: string
          payload?: Json | null
          rental_id?: string
          status?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "events_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
        ]
      }
      franchize_intents: {
        Row: {
          bike_id: string | null
          contact_channel: string | null
          created_at: string
          id: string
          intent_type: string
          last_seen_at: string
          metadata: NonNullable<Json>
          phone: string | null
          slug: string
          source_route: string | null
          stage: string
          telegram_user_id: string | null
          updated_at: string
          urgency_score: number
        }
        ComputedFields: never
        Insert: {
          bike_id?: string | null
          contact_channel?: string | null
          created_at?: string
          id?: string
          intent_type: string
          last_seen_at?: string
          metadata?: NonNullable<Json>
          phone?: string | null
          slug: string
          source_route?: string | null
          stage: string
          telegram_user_id?: string | null
          updated_at?: string
          urgency_score?: number
        }
        Update: {
          bike_id?: string | null
          contact_channel?: string | null
          created_at?: string
          id?: string
          intent_type?: string
          last_seen_at?: string
          metadata?: NonNullable<Json>
          phone?: string | null
          slug?: string
          source_route?: string | null
          stage?: string
          telegram_user_id?: string | null
          updated_at?: string
          urgency_score?: number
        }
        Relationships: []
      }
      franchize_order_notifications: {
        Row: {
          attempts: number
          created_at: string
          doc_file_name: string | null
          id: string
          last_error: string | null
          order_id: string
          payload: NonNullable<Json>
          rendered_markdown: string | null
          send_status: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          doc_file_name?: string | null
          id?: string
          last_error?: string | null
          order_id: string
          payload: NonNullable<Json>
          rendered_markdown?: string | null
          send_status?: string
          slug: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          doc_file_name?: string | null
          id?: string
          last_error?: string | null
          order_id?: string
          payload?: NonNullable<Json>
          rendered_markdown?: string | null
          send_status?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      god_mode_simulations: {
        Row: {
          created_at: string
          id: string
          is_viewed: boolean
          simulation_result: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_viewed?: boolean
          simulation_result: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_viewed?: boolean
          simulation_result?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      greenbox_irrigation_queue: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          intensity: string
          requested_at: string
          source: string | null
          status: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          intensity: string
          requested_at?: string
          source?: string | null
          status?: string
          zone: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          intensity?: string
          requested_at?: string
          source?: string | null
          status?: string
          zone?: string
        }
        Relationships: []
      }
      greenbox_plants: {
        Row: {
          created_at: string
          ec: number
          fruit_count: number
          health: string
          hydration: number
          id: string
          is_demo: boolean
          name: string
          note: string | null
          ph: number
          progress: number
          slug: string
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ec?: number
          fruit_count?: number
          health: string
          hydration?: number
          id?: string
          is_demo?: boolean
          name: string
          note?: string | null
          ph?: number
          progress?: number
          slug: string
          stage: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ec?: number
          fruit_count?: number
          health?: string
          hydration?: number
          id?: string
          is_demo?: boolean
          name?: string
          note?: string | null
          ph?: number
          progress?: number
          slug?: string
          stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      homework_daily_solutions: {
        Row: {
          answer: string
          created_at: string
          full_solution_rich: string | null
          given: string
          homework_date: string
          id: string
          rewrite_for_notebook: string | null
          screenshot_url: string | null
          solution_key: string
          solution_markdown: string | null
          source_hints: NonNullable<Json>
          steps: NonNullable<Json>
          subject: string | null
          topic: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          full_solution_rich?: string | null
          given: string
          homework_date?: string
          id?: string
          rewrite_for_notebook?: string | null
          screenshot_url?: string | null
          solution_key: string
          solution_markdown?: string | null
          source_hints?: NonNullable<Json>
          steps?: NonNullable<Json>
          subject?: string | null
          topic: string
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          full_solution_rich?: string | null
          given?: string
          homework_date?: string
          id?: string
          rewrite_for_notebook?: string | null
          screenshot_url?: string | null
          solution_key?: string
          solution_markdown?: string | null
          source_hints?: NonNullable<Json>
          steps?: NonNullable<Json>
          subject?: string | null
          topic?: string
          updated_at?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number
          created_at: string | null
          currency: string | null
          id: string
          metadata: Json | null
          status: string | null
          subscription_id: string
          type: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string | null
          id: string
          metadata?: Json | null
          status?: string | null
          subscription_id: string
          type?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string | null
          id?: string
          metadata?: Json | null
          status?: string | null
          subscription_id?: string
          type?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "invoices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "invoices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      lead_events: {
        Row: {
          actor: string | null
          actor_name: string | null
          created_at: string
          crew_slug: string
          detail: string | null
          id: number
          label: string
          lead_id: string
          points: number
          type: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          actor_name?: string | null
          created_at?: string
          crew_slug: string
          detail?: string | null
          id?: number
          label: string
          lead_id: string
          points?: number
          type: string
        }
        Update: {
          actor?: string | null
          actor_name?: string | null
          created_at?: string
          crew_slug?: string
          detail?: string | null
          id?: number
          label?: string
          lead_id?: string
          points?: number
          type?: string
        }
        Relationships: []
      }
      lead_notes: {
        Row: {
          created_at: string
          created_by: string | null
          crew_id: string
          id: string
          lead_id: string
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          crew_id: string
          id?: string
          lead_id: string
          text: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          crew_id?: string
          id?: string
          lead_id?: string
          text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_notes_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          assigned_to_carry: string | null
          assigned_to_support: string | null
          assigned_to_tank: string | null
          budget_range: string | null
          client_name: string | null
          created_at: string | null
          generated_offer: string | null
          github_issue_links: Json | null
          id: string
          identified_tweaks: Json | null
          lead_url: string | null
          missing_features: Json | null
          notes: string | null
          posted_at: string | null
          project_description: string
          project_type_guess: string | null
          raw_html_description: string | null
          similarity_score: number | null
          source: string
          status: string | null
          supervibe_studio_links: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to_carry?: string | null
          assigned_to_support?: string | null
          assigned_to_tank?: string | null
          budget_range?: string | null
          client_name?: string | null
          created_at?: string | null
          generated_offer?: string | null
          github_issue_links?: Json | null
          id?: string
          identified_tweaks?: Json | null
          lead_url?: string | null
          missing_features?: Json | null
          notes?: string | null
          posted_at?: string | null
          project_description: string
          project_type_guess?: string | null
          raw_html_description?: string | null
          similarity_score?: number | null
          source?: string
          status?: string | null
          supervibe_studio_links?: Json | null
          updated_at?: string | null
        }
        Update: {
          assigned_to_carry?: string | null
          assigned_to_support?: string | null
          assigned_to_tank?: string | null
          budget_range?: string | null
          client_name?: string | null
          created_at?: string | null
          generated_offer?: string | null
          github_issue_links?: Json | null
          id?: string
          identified_tweaks?: Json | null
          lead_url?: string | null
          missing_features?: Json | null
          notes?: string | null
          posted_at?: string | null
          project_description?: string
          project_type_guess?: string | null
          raw_html_description?: string | null
          similarity_score?: number | null
          source?: string
          status?: string | null
          supervibe_studio_links?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_assigned_to_carry_fkey"
            columns: ["assigned_to_carry"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "leads_assigned_to_carry_fkey"
            columns: ["assigned_to_carry"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "leads_assigned_to_carry_fkey"
            columns: ["assigned_to_carry"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "leads_assigned_to_support_fkey"
            columns: ["assigned_to_support"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "leads_assigned_to_support_fkey"
            columns: ["assigned_to_support"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "leads_assigned_to_support_fkey"
            columns: ["assigned_to_support"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "leads_assigned_to_tank_fkey"
            columns: ["assigned_to_tank"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "leads_assigned_to_tank_fkey"
            columns: ["assigned_to_tank"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "leads_assigned_to_tank_fkey"
            columns: ["assigned_to_tank"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      leads_optima: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          message: string | null
          metadata: Json | null
          name: string | null
          notified: boolean | null
          phone: string | null
          source: string | null
          status: string | null
          telegram_user_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          message?: string | null
          metadata?: Json | null
          name?: string | null
          notified?: boolean | null
          phone?: string | null
          source?: string | null
          status?: string | null
          telegram_user_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          message?: string | null
          metadata?: Json | null
          name?: string | null
          notified?: boolean | null
          phone?: string | null
          source?: string | null
          status?: string | null
          telegram_user_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      live_locations: {
        Row: {
          crew_slug: string | null
          heading: number | null
          id: string
          is_riding: boolean | null
          lat: number
          lng: number
          location: unknown
          speed_kmh: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          crew_slug?: string | null
          heading?: number | null
          id?: string
          is_riding?: boolean | null
          lat: number
          lng: number
          location?: never
          speed_kmh?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          crew_slug?: string | null
          heading?: number | null
          id?: string
          is_riding?: boolean | null
          lat?: number
          lng?: number
          location?: never
          speed_kmh?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_locations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "live_locations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "live_locations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      lobbies: {
        Row: {
          created_at: string | null
          crew_id: string | null
          field_id: string | null
          id: string
          is_public: boolean | null
          max_players: number | null
          metadata: Json | null
          mode: string | null
          name: string
          owner_id: string
          provider_id: string | null
          qr_code_hash: string | null
          start_at: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          crew_id?: string | null
          field_id?: string | null
          id?: string
          is_public?: boolean | null
          max_players?: number | null
          metadata?: Json | null
          mode?: string | null
          name: string
          owner_id: string
          provider_id?: string | null
          qr_code_hash?: string | null
          start_at?: string | null
          status?: string | null
        }
        Update: {
          created_at?: string | null
          crew_id?: string | null
          field_id?: string | null
          id?: string
          is_public?: boolean | null
          max_players?: number | null
          metadata?: Json | null
          mode?: string | null
          name?: string
          owner_id?: string
          provider_id?: string | null
          qr_code_hash?: string | null
          start_at?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lobbies_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      lobby_checkpoints: {
        Row: {
          captured_at: string | null
          captured_by: string | null
          created_at: string | null
          id: string
          lobby_id: string | null
          name: string
          owner_team: string | null
        }
        ComputedFields: never
        Insert: {
          captured_at?: string | null
          captured_by?: string | null
          created_at?: string | null
          id?: string
          lobby_id?: string | null
          name: string
          owner_team?: string | null
        }
        Update: {
          captured_at?: string | null
          captured_by?: string | null
          created_at?: string | null
          id?: string
          lobby_id?: string | null
          name?: string
          owner_team?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lobby_checkpoints_lobby_id_fkey"
            columns: ["lobby_id"]
            isOneToOne: false
            referencedRelation: "lobbies"
            referencedColumns: ["id"]
          },
        ]
      }
      lobby_geo_pings: {
        Row: {
          coords: unknown
          id: string
          lat: number
          lng: number
          lobby_id: string | null
          timestamp: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          coords?: unknown
          id?: string
          lat: number
          lng: number
          lobby_id?: string | null
          timestamp?: string | null
          user_id?: string | null
        }
        Update: {
          coords?: unknown
          id?: string
          lat?: number
          lng?: number
          lobby_id?: string | null
          timestamp?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lobby_geo_pings_lobby_id_fkey"
            columns: ["lobby_id"]
            isOneToOne: false
            referencedRelation: "lobbies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lobby_geo_pings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "lobby_geo_pings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "lobby_geo_pings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      lobby_members: {
        Row: {
          id: string
          is_bot: boolean | null
          joined_at: string | null
          lobby_id: string | null
          metadata: Json | null
          role: string | null
          status: string | null
          team: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_bot?: boolean | null
          joined_at?: string | null
          lobby_id?: string | null
          metadata?: Json | null
          role?: string | null
          status?: string | null
          team?: string | null
          user_id: string
        }
        Update: {
          id?: string
          is_bot?: boolean | null
          joined_at?: string | null
          lobby_id?: string | null
          metadata?: Json | null
          role?: string | null
          status?: string | null
          team?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lobby_members_lobby_id_fkey"
            columns: ["lobby_id"]
            isOneToOne: false
            referencedRelation: "lobbies"
            referencedColumns: ["id"]
          },
        ]
      }
      map_rider_meetups: {
        Row: {
          comment: string | null
          created_at: string
          created_by_user_id: string
          crew_slug: string
          id: string
          lat: number
          lon: number
          photo_url: string | null
          scheduled_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          created_by_user_id: string
          crew_slug: string
          id?: string
          lat: number
          lon: number
          photo_url?: string | null
          scheduled_at?: string | null
          title: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          created_by_user_id?: string
          crew_slug?: string
          id?: string
          lat?: number
          lon?: number
          photo_url?: string | null
          scheduled_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "map_rider_meetups_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "map_rider_meetups_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "map_rider_meetups_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      map_rider_points: {
        Row: {
          accuracy_meters: number | null
          captured_at: string
          crew_slug: string
          heading_deg: number | null
          id: number
          lat: number
          lon: number
          session_id: string
          speed_kmh: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy_meters?: number | null
          captured_at?: string
          crew_slug: string
          heading_deg?: number | null
          id?: number
          lat: number
          lon: number
          session_id: string
          speed_kmh?: number
          user_id: string
        }
        Update: {
          accuracy_meters?: number | null
          captured_at?: string
          crew_slug?: string
          heading_deg?: number | null
          id?: number
          lat?: number
          lon?: number
          session_id?: string
          speed_kmh?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "map_rider_points_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "map_rider_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "map_rider_points_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "map_rider_points_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "map_rider_points_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      map_rider_sessions: {
        Row: {
          avg_speed_kmh: number
          created_at: string
          crew_slug: string
          duration_seconds: number
          ended_at: string | null
          id: string
          last_ping_at: string | null
          latest_lat: number | null
          latest_lon: number | null
          latest_speed_kmh: number
          max_speed_kmh: number
          ride_mode: string
          ride_name: string | null
          route_bounds: NonNullable<Json>
          sharing_enabled: boolean
          started_at: string
          stats: NonNullable<Json>
          status: string
          total_distance_km: number
          updated_at: string
          user_id: string
          vehicle_label: string | null
          visibility: string
        }
        ComputedFields: never
        Insert: {
          avg_speed_kmh?: number
          created_at?: string
          crew_slug: string
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          last_ping_at?: string | null
          latest_lat?: number | null
          latest_lon?: number | null
          latest_speed_kmh?: number
          max_speed_kmh?: number
          ride_mode?: string
          ride_name?: string | null
          route_bounds?: NonNullable<Json>
          sharing_enabled?: boolean
          started_at?: string
          stats?: NonNullable<Json>
          status?: string
          total_distance_km?: number
          updated_at?: string
          user_id: string
          vehicle_label?: string | null
          visibility?: string
        }
        Update: {
          avg_speed_kmh?: number
          created_at?: string
          crew_slug?: string
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          last_ping_at?: string | null
          latest_lat?: number | null
          latest_lon?: number | null
          latest_speed_kmh?: number
          max_speed_kmh?: number
          ride_mode?: string
          ride_name?: string | null
          route_bounds?: NonNullable<Json>
          sharing_enabled?: boolean
          started_at?: string
          stats?: NonNullable<Json>
          status?: string
          total_distance_km?: number
          updated_at?: string
          user_id?: string
          vehicle_label?: string | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "map_rider_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "map_rider_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "map_rider_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      maps: {
        Row: {
          bounds: NonNullable<Json>
          created_at: string | null
          id: string
          is_default: boolean | null
          map_image_url: string
          metadata: NonNullable<Json>
          name: string
          owner_id: string | null
          points_of_interest: Json | null
        }
        ComputedFields: never
        Insert: {
          bounds: NonNullable<Json>
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          map_image_url: string
          metadata?: NonNullable<Json>
          name: string
          owner_id?: string | null
          points_of_interest?: Json | null
        }
        Update: {
          bounds?: NonNullable<Json>
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          map_image_url?: string
          metadata?: NonNullable<Json>
          name?: string
          owner_id?: string | null
          points_of_interest?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "maps_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "maps_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "maps_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      market_data: {
        Row: {
          ask_price: number
          bid_price: number
          exchange: string
          id: number
          is_simulated: boolean
          last_price: number
          symbol: string
          timestamp: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          ask_price: number
          bid_price: number
          exchange: string
          id?: never
          is_simulated?: boolean
          last_price: number
          symbol: string
          timestamp?: string
          volume: number
        }
        Update: {
          ask_price?: number
          bid_price?: number
          exchange?: string
          id?: never
          is_simulated?: boolean
          last_price?: number
          symbol?: string
          timestamp?: string
          volume?: number
        }
        Relationships: []
      }
      message_templates: {
        Row: {
          body: string
          channel: string
          created_at: string
          crew_id: string | null
          id: string
          is_active: boolean | null
          language: string
          name: string
          subject: string | null
          template_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          channel?: string
          created_at?: string
          crew_id?: string | null
          id?: string
          is_active?: boolean | null
          language?: string
          name: string
          subject?: string | null
          template_key: string
          updated_at?: string
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          crew_id?: string | null
          id?: string
          is_active?: boolean | null
          language?: string
          name?: string
          subject?: string | null
          template_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_templates_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      notified_opportunities: {
        Row: {
          cooldown_expires_at: string
          id: number
          last_notified_at: string
          opportunity_signature: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cooldown_expires_at: string
          id?: never
          last_notified_at?: string
          opportunity_signature: string
          user_id: string
        }
        Update: {
          cooldown_expires_at?: string
          id?: never
          last_notified_at?: string
          opportunity_signature?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      orders: {
        Row: {
          car_size: string
          completed_at: string
          crm_name: string
          id: number
          processed: boolean | null
          service_id: string
          service_type: string
        }
        ComputedFields: never
        Insert: {
          car_size: string
          completed_at: string
          crm_name: string
          id?: number
          processed?: boolean | null
          service_id: string
          service_type: string
        }
        Update: {
          car_size?: string
          completed_at?: string
          crm_name?: string
          id?: number
          processed?: boolean | null
          service_id?: string
          service_type?: string
        }
        Relationships: []
      }
      owner_cash_entries: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          crew_id: string
          direction: string
          entry_date: string
          id: string
          kind: string
          metadata: NonNullable<Json>
          owner_user_id: string | null
          person: string | null
          source: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          crew_id: string
          direction: string
          entry_date?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          owner_user_id?: string | null
          person?: string | null
          source?: string
          title: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          crew_id?: string
          direction?: string
          entry_date?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          owner_user_id?: string | null
          person?: string | null
          source?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "owner_cash_entries_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_crm_accounts: {
        Row: {
          account_type: string
          city: string | null
          contact_channel: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          contact_role: string | null
          created_at: string
          created_by: string | null
          current_state: string | null
          hypothesis: string | null
          id: string
          industry: string | null
          metadata: NonNullable<Json>
          name: string
          next_action: string | null
          next_follow_up_at: string | null
          notes: string | null
          owner_user_id: string | null
          priority: string
          slug: string
          source_checked_at: string | null
          source_confidence: string
          source_url: string | null
          stage: string
          updated_at: string
          updated_by: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          city?: string | null
          contact_channel?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_role?: string | null
          created_at?: string
          created_by?: string | null
          current_state?: string | null
          hypothesis?: string | null
          id?: string
          industry?: string | null
          metadata?: NonNullable<Json>
          name: string
          next_action?: string | null
          next_follow_up_at?: string | null
          notes?: string | null
          owner_user_id?: string | null
          priority?: string
          slug: string
          source_checked_at?: string | null
          source_confidence?: string
          source_url?: string | null
          stage?: string
          updated_at?: string
          updated_by?: string | null
          website?: string | null
        }
        Update: {
          account_type?: string
          city?: string | null
          contact_channel?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_role?: string | null
          created_at?: string
          created_by?: string | null
          current_state?: string | null
          hypothesis?: string | null
          id?: string
          industry?: string | null
          metadata?: NonNullable<Json>
          name?: string
          next_action?: string | null
          next_follow_up_at?: string | null
          notes?: string | null
          owner_user_id?: string | null
          priority?: string
          slug?: string
          source_checked_at?: string | null
          source_confidence?: string
          source_url?: string | null
          stage?: string
          updated_at?: string
          updated_by?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_crm_accounts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "partner_crm_accounts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_accounts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_accounts_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "partner_crm_accounts_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_accounts_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_accounts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "partner_crm_accounts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_accounts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      partner_crm_activities: {
        Row: {
          account_id: string
          activity_type: string
          actor_user_id: string | null
          body: string | null
          created_at: string
          direction: string | null
          id: string
          next_follow_up_at: string | null
          occurred_at: string
          outcome: string | null
          stage_after: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          activity_type: string
          actor_user_id?: string | null
          body?: string | null
          created_at?: string
          direction?: string | null
          id?: string
          next_follow_up_at?: string | null
          occurred_at?: string
          outcome?: string | null
          stage_after?: string | null
          subject: string
        }
        Update: {
          account_id?: string
          activity_type?: string
          actor_user_id?: string | null
          body?: string | null
          created_at?: string
          direction?: string | null
          id?: string
          next_follow_up_at?: string | null
          occurred_at?: string
          outcome?: string | null
          stage_after?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_crm_activities_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "partner_crm_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_crm_activities_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "partner_crm_activities_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_activities_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      partner_crm_members: {
        Row: {
          created_at: string
          is_active: boolean
          member_role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_active?: boolean
          member_role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          is_active?: boolean
          member_role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_crm_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "partner_crm_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      partner_crm_tasks: {
        Row: {
          account_id: string
          assigned_to_user_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_at: string | null
          id: string
          priority: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          assigned_to_user_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          priority?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          assigned_to_user_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          priority?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_crm_tasks_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "partner_crm_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_crm_tasks_assigned_to_user_id_fkey"
            columns: ["assigned_to_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "partner_crm_tasks_assigned_to_user_id_fkey"
            columns: ["assigned_to_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_tasks_assigned_to_user_id_fkey"
            columns: ["assigned_to_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "partner_crm_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_crm_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      processed_orders: {
        Row: {
          items: Json | null
          order_id: string
          platform: string
          processed_at: string | null
        }
        ComputedFields: never
        Insert: {
          items?: Json | null
          order_id: string
          platform: string
          processed_at?: string | null
        }
        Update: {
          items?: Json | null
          order_id?: string
          platform?: string
          processed_at?: string | null
        }
        Relationships: []
      }
      processed_services: {
        Row: {
          id: number
          order_id: number | null
          processed_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          order_id?: number | null
          processed_at?: string | null
        }
        Update: {
          id?: number
          order_id?: number | null
          processed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processed_services_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          id: number
          position: number
          text: string
          theme: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          position: number
          text: string
          theme: string
        }
        Update: {
          id?: number
          position?: number
          text?: string
          theme?: string
        }
        Relationships: []
      }
      referral_activities: {
        Row: {
          activity_data: Json | null
          activity_type: string
          created_at: string | null
          id: string
          points_earned: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_data?: Json | null
          activity_type: string
          created_at?: string | null
          id?: string
          points_earned?: number | null
          user_id: string
        }
        Update: {
          activity_data?: Json | null
          activity_type?: string
          created_at?: string | null
          id?: string
          points_earned?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "referral_activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "referral_activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "referral_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "referral_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      referral_commissions: {
        Row: {
          commission_amount: number
          commission_level: number
          created_at: string | null
          id: string
          order_amount: number
          order_id: string
          processed_at: string | null
          referred_id: string
          referrer_id: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          commission_amount: number
          commission_level: number
          created_at?: string | null
          id?: string
          order_amount: number
          order_id: string
          processed_at?: string | null
          referred_id: string
          referrer_id: string
          status?: string | null
        }
        Update: {
          commission_amount?: number
          commission_level?: number
          created_at?: string | null
          id?: string
          order_amount?: number
          order_id?: string
          processed_at?: string | null
          referred_id?: string
          referrer_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_commissions_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "referral_commissions_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "referral_commissions_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "referral_commissions_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "referral_commissions_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "referral_commissions_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      referral_relationships: {
        Row: {
          created_at: string | null
          id: string
          referral_level: number
          referred_id: string
          referrer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          referral_level: number
          referred_id: string
          referrer_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          referral_level?: number
          referred_id?: string
          referrer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_relationships_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "referral_relationships_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "referral_relationships_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "referral_relationships_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "referral_relationships_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "referral_relationships_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      rental_handoffs: {
        Row: {
          bag_issued: boolean | null
          battery_level_end: number | null
          battery_level_start: number | null
          camera_mount_issued: boolean | null
          charger_included: boolean | null
          completed_at: string | null
          completed_by: string | null
          condition_checked: boolean | null
          created_at: string
          damage_notes: string | null
          deposit_collected: boolean | null
          deposit_returned: boolean | null
          ebike_charger_issued: boolean | null
          equipment_condition_return: string | null
          fuel_level_end: number | null
          fuel_level_start: number | null
          handout_notes: string | null
          helmet_issued: boolean | null
          helmet_returned: boolean | null
          id: string
          instructions_given: boolean | null
          jacket_issued: boolean | null
          keys_count: number | null
          keys_issued: boolean | null
          keys_returned: boolean | null
          license_checked: boolean | null
          lock_cable_included: boolean | null
          moto_cover_issued: boolean | null
          net_issued: boolean | null
          no_damages_confirmed: boolean | null
          odometer_end: number | null
          odometer_start: number | null
          other_equipment: string | null
          passport_checked: boolean | null
          phase: string
          photos_taken: boolean | null
          rental_id: string
          return_notes: string | null
          second_helmet_issued: boolean | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bag_issued?: boolean | null
          battery_level_end?: number | null
          battery_level_start?: number | null
          camera_mount_issued?: boolean | null
          charger_included?: boolean | null
          completed_at?: string | null
          completed_by?: string | null
          condition_checked?: boolean | null
          created_at?: string
          damage_notes?: string | null
          deposit_collected?: boolean | null
          deposit_returned?: boolean | null
          ebike_charger_issued?: boolean | null
          equipment_condition_return?: string | null
          fuel_level_end?: number | null
          fuel_level_start?: number | null
          handout_notes?: string | null
          helmet_issued?: boolean | null
          helmet_returned?: boolean | null
          id?: string
          instructions_given?: boolean | null
          jacket_issued?: boolean | null
          keys_count?: number | null
          keys_issued?: boolean | null
          keys_returned?: boolean | null
          license_checked?: boolean | null
          lock_cable_included?: boolean | null
          moto_cover_issued?: boolean | null
          net_issued?: boolean | null
          no_damages_confirmed?: boolean | null
          odometer_end?: number | null
          odometer_start?: number | null
          other_equipment?: string | null
          passport_checked?: boolean | null
          phase: string
          photos_taken?: boolean | null
          rental_id: string
          return_notes?: string | null
          second_helmet_issued?: boolean | null
          updated_at?: string
        }
        Update: {
          bag_issued?: boolean | null
          battery_level_end?: number | null
          battery_level_start?: number | null
          camera_mount_issued?: boolean | null
          charger_included?: boolean | null
          completed_at?: string | null
          completed_by?: string | null
          condition_checked?: boolean | null
          created_at?: string
          damage_notes?: string | null
          deposit_collected?: boolean | null
          deposit_returned?: boolean | null
          ebike_charger_issued?: boolean | null
          equipment_condition_return?: string | null
          fuel_level_end?: number | null
          fuel_level_start?: number | null
          handout_notes?: string | null
          helmet_issued?: boolean | null
          helmet_returned?: boolean | null
          id?: string
          instructions_given?: boolean | null
          jacket_issued?: boolean | null
          keys_count?: number | null
          keys_issued?: boolean | null
          keys_returned?: boolean | null
          license_checked?: boolean | null
          lock_cable_included?: boolean | null
          moto_cover_issued?: boolean | null
          net_issued?: boolean | null
          no_damages_confirmed?: boolean | null
          odometer_end?: number | null
          odometer_start?: number | null
          other_equipment?: string | null
          passport_checked?: boolean | null
          phase?: string
          photos_taken?: boolean | null
          rental_id?: string
          return_notes?: string | null
          second_helmet_issued?: boolean | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_handoffs_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
        ]
      }
      rental_photos: {
        Row: {
          archived_at: string | null
          created_at: string
          deleted_at: string | null
          file_size_bytes: number
          height: number | null
          id: string
          metadata: Json | null
          mime_type: string
          photo_type: string
          rental_id: string
          sha256_hash: string
          source: string
          storage_path: string
          uploaded_by: string
          uploader_role: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          deleted_at?: string | null
          file_size_bytes: number
          height?: number | null
          id?: string
          metadata?: Json | null
          mime_type?: string
          photo_type: string
          rental_id: string
          sha256_hash: string
          source?: string
          storage_path: string
          uploaded_by: string
          uploader_role: string
          width?: number | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          deleted_at?: string | null
          file_size_bytes?: number
          height?: number | null
          id?: string
          metadata?: Json | null
          mime_type?: string
          photo_type?: string
          rental_id?: string
          sha256_hash?: string
          source?: string
          storage_path?: string
          uploaded_by?: string
          uploader_role?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rental_photos_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
          {
            foreignKeyName: "rental_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "rental_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rental_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      rental_reviews: {
        Row: {
          bike_id: string
          created_at: string
          crew_id: string
          hidden_at: string | null
          id: string
          moderated_by: string | null
          rating: number
          rental_id: string
          text: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bike_id: string
          created_at?: string
          crew_id: string
          hidden_at?: string | null
          id?: string
          moderated_by?: string | null
          rating: number
          rental_id: string
          text?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bike_id?: string
          created_at?: string
          crew_id?: string
          hidden_at?: string | null
          id?: string
          moderated_by?: string | null
          rating?: number
          rental_id?: string
          text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_reviews_bike_id_fkey"
            columns: ["bike_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_reviews_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_reviews_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "rental_reviews_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rental_reviews_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rental_reviews_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: true
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
          {
            foreignKeyName: "rental_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "rental_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rental_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      rental_verification_docs: {
        Row: {
          created_at: string | null
          driver_license: string | null
          expires_at: string | null
          id: string
          passport: string | null
          rental_id: string
          renter_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          driver_license?: string | null
          expires_at?: string | null
          id?: string
          passport?: string | null
          rental_id: string
          renter_user_id: string
        }
        Update: {
          created_at?: string | null
          driver_license?: string | null
          expires_at?: string | null
          id?: string
          passport?: string | null
          rental_id?: string
          renter_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_verification_docs_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: true
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
          {
            foreignKeyName: "rental_verification_docs_renter_user_id_fkey"
            columns: ["renter_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "rental_verification_docs_renter_user_id_fkey"
            columns: ["renter_user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rental_verification_docs_renter_user_id_fkey"
            columns: ["renter_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      rental_verifications: {
        Row: {
          created_at: string
          crew_id: string | null
          crew_slug: string | null
          dispute_reason: string | null
          disputed_by: string | null
          id: string
          negotiation: NonNullable<Json>
          operator_chat_id: string | null
          operator_confirmed_at: string | null
          owner_chat_id: string | null
          owner_confirmed_at: string | null
          payout: Json | null
          rental_id: string
          requested_at: string
          requested_by: string | null
          snapshot: NonNullable<Json>
          source: string | null
          status: string
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crew_id?: string | null
          crew_slug?: string | null
          dispute_reason?: string | null
          disputed_by?: string | null
          id?: string
          negotiation?: NonNullable<Json>
          operator_chat_id?: string | null
          operator_confirmed_at?: string | null
          owner_chat_id?: string | null
          owner_confirmed_at?: string | null
          payout?: Json | null
          rental_id: string
          requested_at?: string
          requested_by?: string | null
          snapshot?: NonNullable<Json>
          source?: string | null
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          crew_id?: string | null
          crew_slug?: string | null
          dispute_reason?: string | null
          disputed_by?: string | null
          id?: string
          negotiation?: NonNullable<Json>
          operator_chat_id?: string | null
          operator_confirmed_at?: string | null
          owner_chat_id?: string | null
          owner_confirmed_at?: string | null
          payout?: Json | null
          rental_id?: string
          requested_at?: string
          requested_by?: string | null
          snapshot?: NonNullable<Json>
          source?: string | null
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rental_verifications_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: true
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
        ]
      }
      rentals: {
        Row: {
          agreed_end_date: string | null
          agreed_start_date: string | null
          created_at: string | null
          created_by_operator_chat_id: string | null
          crew_id: string | null
          delivery_address: string | null
          deposit_amount: number | null
          deposit_collected_at: string | null
          deposit_collected_by: string | null
          deposit_method: string | null
          deposit_notes: string | null
          deposit_returned: boolean | null
          deposit_returned_at: string | null
          deposit_returned_by: string | null
          drivers_licence_frontal_photo: string | null
          end_photo_count: number
          interest_amount: number | null
          metadata: Json | null
          owner_id: string
          passport_mainpage_photo: string | null
          passport_registration_photo: string | null
          payment_status: string
          rental_id: string
          requested_end_date: string | null
          requested_start_date: string | null
          start_photo_count: number
          status: string
          total_cost: number | null
          updated_at: string | null
          user_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          agreed_end_date?: string | null
          agreed_start_date?: string | null
          created_at?: string | null
          created_by_operator_chat_id?: string | null
          crew_id?: string | null
          delivery_address?: string | null
          deposit_amount?: number | null
          deposit_collected_at?: string | null
          deposit_collected_by?: string | null
          deposit_method?: string | null
          deposit_notes?: string | null
          deposit_returned?: boolean | null
          deposit_returned_at?: string | null
          deposit_returned_by?: string | null
          drivers_licence_frontal_photo?: string | null
          end_photo_count?: number
          interest_amount?: number | null
          metadata?: Json | null
          owner_id: string
          passport_mainpage_photo?: string | null
          passport_registration_photo?: string | null
          payment_status?: string
          rental_id?: string
          requested_end_date?: string | null
          requested_start_date?: string | null
          start_photo_count?: number
          status?: string
          total_cost?: number | null
          updated_at?: string | null
          user_id: string
          vehicle_id: string
        }
        Update: {
          agreed_end_date?: string | null
          agreed_start_date?: string | null
          created_at?: string | null
          created_by_operator_chat_id?: string | null
          crew_id?: string | null
          delivery_address?: string | null
          deposit_amount?: number | null
          deposit_collected_at?: string | null
          deposit_collected_by?: string | null
          deposit_method?: string | null
          deposit_notes?: string | null
          deposit_returned?: boolean | null
          deposit_returned_at?: string | null
          deposit_returned_by?: string | null
          drivers_licence_frontal_photo?: string | null
          end_photo_count?: number
          interest_amount?: number | null
          metadata?: Json | null
          owner_id?: string
          passport_mainpage_photo?: string | null
          passport_registration_photo?: string | null
          payment_status?: string
          rental_id?: string
          requested_end_date?: string | null
          requested_start_date?: string | null
          start_photo_count?: number
          status?: string
          total_cost?: number | null
          updated_at?: string | null
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentals_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "rentals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rentals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rentals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "rentals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rentals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rentals_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_calc: {
        Row: {
          date: string
          decreased_qty: number | null
          item_id: string
          platform: string
        }
        ComputedFields: never
        Insert: {
          date: string
          decreased_qty?: number | null
          item_id: string
          platform: string
        }
        Update: {
          date?: string
          decreased_qty?: number | null
          item_id?: string
          platform?: string
        }
        Relationships: []
      }
      salary_calculations: {
        Row: {
          bonus_income: number
          cash_transaction_id: string | null
          commission_income: number
          created_at: string
          id: string
          paid_at: string | null
          payout_date: string
          payout_status: string
          period_end: string
          period_start: string
          salary_plan_id: string
          shift_income: number
          total_income: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bonus_income?: number
          cash_transaction_id?: string | null
          commission_income?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          payout_date: string
          payout_status?: string
          period_end: string
          period_start: string
          salary_plan_id: string
          shift_income?: number
          total_income?: number
          updated_at?: string
        }
        Update: {
          bonus_income?: number
          cash_transaction_id?: string | null
          commission_income?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          payout_date?: string
          payout_status?: string
          period_end?: string
          period_start?: string
          salary_plan_id?: string
          shift_income?: number
          total_income?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_salary_calculations_cash_transaction"
            columns: ["cash_transaction_id"]
            isOneToOne: false
            referencedRelation: "cash_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_calculations_salary_plan_id_fkey"
            columns: ["salary_plan_id"]
            isOneToOne: false
            referencedRelation: "salary_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_plans: {
        Row: {
          balance_due: number
          base_salary: number
          created_at: string
          crew_id: string
          id: string
          last_payout_date: string | null
          member_id: string
          notes: string | null
          payout_schedule: string[]
          period_end: string
          period_start: string
          total_accrued: number
          total_paid: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          balance_due?: number
          base_salary?: number
          created_at?: string
          crew_id: string
          id?: string
          last_payout_date?: string | null
          member_id: string
          notes?: string | null
          payout_schedule?: string[]
          period_end: string
          period_start: string
          total_accrued?: number
          total_paid?: number
          updated_at?: string
        }
        Update: {
          balance_due?: number
          base_salary?: number
          created_at?: string
          crew_id?: string
          id?: string
          last_payout_date?: string | null
          member_id?: string
          notes?: string | null
          payout_schedule?: string[]
          period_end?: string
          period_start?: string
          total_accrued?: number
          total_paid?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "salary_plans_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_plans_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "salary_plans_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "salary_plans_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      service_types: {
        Row: {
          id: number
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          name: string
        }
        Update: {
          id?: number
          name?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          background_color: string
          case_sensitive: boolean
          character_set: string
          distortion: number
          font_size: number
          id: number
          noise_level: number
          string_length: number
          text_color: string
        }
        ComputedFields: never
        Insert: {
          background_color?: string
          case_sensitive?: boolean
          character_set?: string
          distortion?: number
          font_size?: number
          id: number
          noise_level?: number
          string_length?: number
          text_color?: string
        }
        Update: {
          background_color?: string
          case_sensitive?: boolean
          character_set?: string
          distortion?: number
          font_size?: number
          id?: number
          noise_level?: number
          string_length?: number
          text_color?: string
        }
        Relationships: []
      }
      storage_bike_events: {
        Row: {
          actor: string
          actor_name: string
          bike_id: string
          created_at: string
          id: number
          message: string
          photo_paths: NonNullable<Json>
          status: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          actor_name?: string
          bike_id: string
          created_at?: string
          id?: number
          message?: string
          photo_paths?: NonNullable<Json>
          status?: string | null
          type?: string
        }
        Update: {
          actor?: string
          actor_name?: string
          bike_id?: string
          created_at?: string
          id?: number
          message?: string
          photo_paths?: NonNullable<Json>
          status?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "storage_bike_events_bike_id_fkey"
            columns: ["bike_id"]
            isOneToOne: false
            referencedRelation: "storage_bikes"
            referencedColumns: ["id"]
          },
        ]
      }
      storage_bikes: {
        Row: {
          accessories: string
          bike_year: number | null
          color: string
          created_at: string
          crew_slug: string
          doc_path: string | null
          estimated_value_rub: number
          id: string
          make: string
          mileage_km: number | null
          model: string
          monthly_price_rub: number
          notes: string
          notice_address: string
          order_id: string | null
          owner_name: string
          owner_phone: string
          owner_user_id: string | null
          paid_until: string | null
          pep_signed: boolean
          reg_number: string
          season_end: string | null
          season_start: string | null
          source: string
          status: string
          storage_address: string
          total_price_rub: number
          updated_at: string
          vin: string
        }
        ComputedFields: never
        Insert: {
          accessories?: string
          bike_year?: number | null
          color?: string
          created_at?: string
          crew_slug: string
          doc_path?: string | null
          estimated_value_rub?: number
          id?: string
          make?: string
          mileage_km?: number | null
          model?: string
          monthly_price_rub?: number
          notes?: string
          notice_address?: string
          order_id?: string | null
          owner_name?: string
          owner_phone?: string
          owner_user_id?: string | null
          paid_until?: string | null
          pep_signed?: boolean
          reg_number?: string
          season_end?: string | null
          season_start?: string | null
          source?: string
          status?: string
          storage_address?: string
          total_price_rub?: number
          updated_at?: string
          vin?: string
        }
        Update: {
          accessories?: string
          bike_year?: number | null
          color?: string
          created_at?: string
          crew_slug?: string
          doc_path?: string | null
          estimated_value_rub?: number
          id?: string
          make?: string
          mileage_km?: number | null
          model?: string
          monthly_price_rub?: number
          notes?: string
          notice_address?: string
          order_id?: string | null
          owner_name?: string
          owner_phone?: string
          owner_user_id?: string | null
          paid_until?: string | null
          pep_signed?: boolean
          reg_number?: string
          season_end?: string | null
          season_start?: string | null
          source?: string
          status?: string
          storage_address?: string
          total_price_rub?: number
          updated_at?: string
          vin?: string
        }
        Relationships: []
      }
      subjects: {
        Row: {
          created_at: string | null
          description: string | null
          grade_level: number
          id: number
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          grade_level?: number
          id?: number
          name: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          grade_level?: number
          id?: number
          name?: string
        }
        Relationships: []
      }
      supaplan_agents: {
        Row: {
          capabilities: string[] | null
          id: string
          last_seen: string | null
          metadata: Json | null
        }
        ComputedFields: never
        Insert: {
          capabilities?: string[] | null
          id: string
          last_seen?: string | null
          metadata?: Json | null
        }
        Update: {
          capabilities?: string[] | null
          id?: string
          last_seen?: string | null
          metadata?: Json | null
        }
        Relationships: []
      }
      supaplan_claims: {
        Row: {
          agent_id: string
          claim_token: string
          claimed_at: string | null
          id: string
          last_heartbeat: string | null
          status: string
          task_id: string | null
          ttl_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          claim_token: string
          claimed_at?: string | null
          id?: string
          last_heartbeat?: string | null
          status?: string
          task_id?: string | null
          ttl_seconds?: number | null
        }
        Update: {
          agent_id?: string
          claim_token?: string
          claimed_at?: string | null
          id?: string
          last_heartbeat?: string | null
          status?: string
          task_id?: string | null
          ttl_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "supaplan_claims_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "supaplan_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      supaplan_events: {
        Row: {
          created_at: string | null
          id: number
          payload: Json | null
          source: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: number
          payload?: Json | null
          source?: string | null
          type?: string | null
        }
        Update: {
          created_at?: string | null
          id?: number
          payload?: Json | null
          source?: string | null
          type?: string | null
        }
        Relationships: []
      }
      supaplan_tasks: {
        Row: {
          body: string | null
          capability: string | null
          created_at: string | null
          created_by: string | null
          id: string
          metadata: Json | null
          plugin: string | null
          pr_url: string | null
          status: string
          title: string
          todo_path: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          capability?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          metadata?: Json | null
          plugin?: string | null
          pr_url?: string | null
          status?: string
          title: string
          todo_path?: string | null
          updated_at?: string | null
        }
        Update: {
          body?: string | null
          capability?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          metadata?: Json | null
          plugin?: string | null
          pr_url?: string | null
          status?: string
          title?: string
          todo_path?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assigned_to: string | null
          created_at: string | null
          deadline: string | null
          description: string | null
          id: number
          status: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string | null
          deadline?: string | null
          description?: string | null
          id?: number
          status?: string | null
          title: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string | null
          deadline?: string | null
          description?: string | null
          id?: number
          status?: string | null
          title?: string
        }
        Relationships: []
      }
      temp_franchize_carts: {
        Row: {
          cart_by_slug: NonNullable<Json>
          cart_id: string
          consumed_at: string | null
          consumed_by_user_id: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cart_by_slug?: NonNullable<Json>
          cart_id: string
          consumed_at?: string | null
          consumed_by_user_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          cart_by_slug?: NonNullable<Json>
          cart_id?: string
          consumed_at?: string | null
          consumed_by_user_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          avatar_url: string | null
          content: string
          created_at: string | null
          id: string
          is_approved: boolean | null
          rating: number | null
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          content: string
          created_at?: string | null
          id?: string
          is_approved?: boolean | null
          rating?: number | null
          user_id: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          content?: string
          created_at?: string | null
          id?: string
          is_approved?: boolean | null
          rating?: number | null
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      todos: {
        Row: {
          created_at: string
          date: string
          done: boolean
          id: string
          source: string
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          done?: boolean
          id?: string
          source?: string
          text: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          done?: boolean
          id?: string
          source?: string
          text?: string
          updated_at?: string
        }
        Relationships: []
      }
      tournament_matches: {
        Row: {
          crew1_id: string | null
          crew2_id: string | null
          id: string
          lobby_id: string | null
          match_order: number
          next_match_id: string | null
          next_match_slot: number | null
          round: number
          status: string | null
          tournament_id: string | null
          winner_crew_id: string | null
        }
        ComputedFields: never
        Insert: {
          crew1_id?: string | null
          crew2_id?: string | null
          id?: string
          lobby_id?: string | null
          match_order: number
          next_match_id?: string | null
          next_match_slot?: number | null
          round: number
          status?: string | null
          tournament_id?: string | null
          winner_crew_id?: string | null
        }
        Update: {
          crew1_id?: string | null
          crew2_id?: string | null
          id?: string
          lobby_id?: string | null
          match_order?: number
          next_match_id?: string | null
          next_match_slot?: number | null
          round?: number
          status?: string | null
          tournament_id?: string | null
          winner_crew_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tournament_matches_crew1_id_fkey"
            columns: ["crew1_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_crew2_id_fkey"
            columns: ["crew2_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_lobby_id_fkey"
            columns: ["lobby_id"]
            isOneToOne: false
            referencedRelation: "lobbies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_winner_crew_id_fkey"
            columns: ["winner_crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          created_at: string | null
          created_by: string
          format: string | null
          id: string
          metadata: Json | null
          name: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by: string
          format?: string | null
          id?: string
          metadata?: Json | null
          name: string
          status?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string
          format?: string | null
          id?: string
          metadata?: Json | null
          name?: string
          status?: string | null
        }
        Relationships: []
      }
      user_purchases: {
        Row: {
          created_at: string | null
          id: string
          item_id: string
          metadata: Json | null
          quantity: number | null
          status: string | null
          total_price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          item_id: string
          metadata?: Json | null
          quantity?: number | null
          status?: string | null
          total_price: number
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          item_id?: string
          metadata?: Json | null
          quantity?: number | null
          status?: string | null
          total_price?: number
          user_id?: string
        }
        Relationships: []
      }
      user_referral_balances: {
        Row: {
          balance: number | null
          lifetime_earnings: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number | null
          lifetime_earnings?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          balance?: number | null
          lifetime_earnings?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_referral_balances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "user_referral_balances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_referral_balances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_results: {
        Row: {
          car_id: string | null
          created_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          car_id?: string | null
          created_at?: string | null
          user_id?: string | null
        }
        Update: {
          car_id?: string | null
          created_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_results_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "user_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_states: {
        Row: {
          context: Json | null
          corrected_steps: number[] | null
          created_at: string | null
          current_step: number | null
          expires_at: string | null
          state: string
          total_steps: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          context?: Json | null
          corrected_steps?: number[] | null
          created_at?: string | null
          current_step?: number | null
          expires_at?: string | null
          state: string
          total_steps?: number | null
          user_id: string
        }
        Update: {
          context?: Json | null
          corrected_steps?: number[] | null
          created_at?: string | null
          current_step?: number | null
          expires_at?: string | null
          state?: string
          total_steps?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_states_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "user_states_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_states_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_survey_state: {
        Row: {
          answers: NonNullable<Json>
          current_step: number
          last_updated_at: string
          message_id: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          current_step?: number
          last_updated_at?: string
          message_id?: number | null
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          current_step?: number
          last_updated_at?: string
          message_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_surveys: {
        Row: {
          completed_at: string
          id: string
          survey_data: NonNullable<Json>
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          id?: string
          survey_data: NonNullable<Json>
          user_id: string
          username?: string | null
        }
        Update: {
          completed_at?: string
          id?: string
          survey_data?: NonNullable<Json>
          user_id?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      users: {
        Row: {
          active_organizer_id: string | null
          avatar_url: string | null
          badges: Json | null
          created_at: string | null
          description: string | null
          full_name: string | null
          has_script_access: boolean | null
          language_code: string | null
          metadata: NonNullable<Json>
          project_type_guess: string | null
          role: string | null
          status: string | null
          subscription_id: string | null
          test_progress: Json | null
          updated_at: string | null
          user_id: string
          username: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          active_organizer_id?: string | null
          avatar_url?: string | null
          badges?: Json | null
          created_at?: string | null
          description?: string | null
          full_name?: string | null
          has_script_access?: boolean | null
          language_code?: string | null
          metadata?: NonNullable<Json>
          project_type_guess?: string | null
          role?: string | null
          status?: string | null
          subscription_id?: string | null
          test_progress?: Json | null
          updated_at?: string | null
          user_id: string
          username?: string | null
          website?: string | null
        }
        Update: {
          active_organizer_id?: string | null
          avatar_url?: string | null
          badges?: Json | null
          created_at?: string | null
          description?: string | null
          full_name?: string | null
          has_script_access?: boolean | null
          language_code?: string | null
          metadata?: NonNullable<Json>
          project_type_guess?: string | null
          role?: string | null
          status?: string | null
          subscription_id?: string | null
          test_progress?: Json | null
          updated_at?: string | null
          user_id?: string
          username?: string | null
          website?: string | null
        }
        Relationships: []
      }
      vpr_answers: {
        Row: {
          created_at: string | null
          id: number
          is_correct: boolean
          question_id: number
          text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: number
          is_correct?: boolean
          question_id: number
          text: string
        }
        Update: {
          created_at?: string | null
          id?: number
          is_correct?: boolean
          question_id?: number
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "vpr_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "vpr_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      vpr_attempt_answers: {
        Row: {
          answered_at: string | null
          attempt_id: string
          id: number
          question_id: number
          selected_answer_id: number | null
          was_correct: boolean
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          attempt_id: string
          id?: number
          question_id: number
          selected_answer_id?: number | null
          was_correct: boolean
        }
        Update: {
          answered_at?: string | null
          attempt_id?: string
          id?: number
          question_id?: number
          selected_answer_id?: number | null
          was_correct?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "vpr_attempt_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "vpr_test_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vpr_attempt_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "vpr_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vpr_attempt_answers_selected_answer_id_fkey"
            columns: ["selected_answer_id"]
            isOneToOne: false
            referencedRelation: "vpr_answers"
            referencedColumns: ["id"]
          },
        ]
      }
      vpr_questions: {
        Row: {
          created_at: string | null
          explanation: string | null
          id: number
          position: number
          subject_id: number
          text: string
          variant_number: number
          visual_data: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          explanation?: string | null
          id?: number
          position: number
          subject_id: number
          text: string
          variant_number?: number
          visual_data?: Json | null
        }
        Update: {
          created_at?: string | null
          explanation?: string | null
          id?: number
          position?: number
          subject_id?: number
          text?: string
          variant_number?: number
          visual_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "vpr_questions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      vpr_test_attempts: {
        Row: {
          completed_at: string | null
          created_at: string | null
          id: string
          last_question_index: number | null
          metadata: Json | null
          score: number | null
          started_at: string | null
          status: string | null
          subject_id: number
          total_questions: number | null
          updated_at: string | null
          user_id: string
          variant_number: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          last_question_index?: number | null
          metadata?: Json | null
          score?: number | null
          started_at?: string | null
          status?: string | null
          subject_id: number
          total_questions?: number | null
          updated_at?: string | null
          user_id: string
          variant_number?: number
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          last_question_index?: number | null
          metadata?: Json | null
          score?: number | null
          started_at?: string | null
          status?: string | null
          subject_id?: number
          total_questions?: number | null
          updated_at?: string | null
          user_id?: string
          variant_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "vpr_test_attempts_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vpr_test_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "vpr_test_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "vpr_test_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      arbitrage_opportunities: {
        Row: {
          ask_price_a: number | null
          ask_price_b: number | null
          bid_price_a: number | null
          bid_price_b: number | null
          exchange_a: string | null
          exchange_b: string | null
          potential_profit_pct_a_to_b: number | null
          potential_profit_pct_b_to_a: number | null
          symbol: string | null
          timestamp_a: string | null
          timestamp_b: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      daily_cash_flow: {
        Row: {
          crew_id: string | null
          date: string | null
          net_flow: number | null
          total_in: number | null
          total_out: number | null
          transaction_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cash_transactions_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_deposit_summary: {
        Row: {
          destination: string | null
          entry_count: number | null
          entry_type: string | null
          flow_date: string | null
          net: number | null
          total_in: number | null
          total_out: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mv_map_riders_weekly_leaderboard: {
        Row: {
          avg_speed_kmh: number | null
          crew_slug: string | null
          distance_km: number | null
          max_speed_kmh: number | null
          rank: number | null
          rider_name: string | null
          sessions: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "map_rider_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "map_rider_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "referral_statistics"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "map_rider_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      prepayment_summary: {
        Row: {
          crew_id: string | null
          date: string | null
          prepayment_count: number | null
          total_prepayments: number | null
          unique_rentals_reserved: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cash_transactions_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_statistics: {
        Row: {
          level1_count: number | null
          level1_earnings: number | null
          level2_count: number | null
          level2_earnings: number | null
          level3_count: number | null
          level3_earnings: number | null
          paid_earnings: number | null
          pending_earnings: number | null
          referrer_id: string | null
          total_earnings: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_crew_member_salary_ledger: {
        Row: {
          amount: number | null
          crew_id: string | null
          description: string | null
          member_id: string | null
          paid_at: string | null
          ref_id: string | null
          source: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      adjust_kilovibes: {
        Args: { p_kv_adjustment: number; p_user_id: string }
        Returns: {
          message: string
          new_balance: number
          success: boolean
        }[]
      }
      backup_users_to_csv: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      can_access_rental_photo: {
        Args: { object_path: string; p_user_id: string }
        Returns: boolean
      }
      capture_vip_bike_callback_intent: {
        Args: {
          p_bike_id: string
          p_intent_id: string
          p_ip_hash: string
          p_metadata: Json
          p_notification_attempt_id: string
          p_phone: string
          p_source_route: string
        }
        Returns: {
          intent_id: string
          intent_metadata: Json
          result_status: string
          retry_after_seconds: number
        }[]
      }
      claim_rental_by_qr: {
        Args: { p_doc_sha256: string; p_renter_chat_id: string }
        Returns: Record<string, unknown>
      }
      cleanup_expired_user_states: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_invoice:
        | {
            Args: {
              p_amount: number
              p_id: string
              p_metadata?: Json
              p_subscription_id: number
              p_user_id: string
            }
            Returns: {
              amount: number
              created_at: string | null
              currency: string | null
              id: string
              metadata: Json | null
              status: string | null
              subscription_id: string
              type: string | null
              updated_at: string | null
              user_id: string
            }
            SetofOptions: {
              from: "*"
              to: "invoices"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: {
              p_amount: number
              p_id: string
              p_metadata?: Json
              p_subscription_id: number
              p_type: string
              p_user_id: string
            }
            Returns: {
              amount: number
              created_at: string | null
              currency: string | null
              id: string
              metadata: Json | null
              status: string | null
              subscription_id: string
              type: string | null
              updated_at: string | null
              user_id: string
            }
            SetofOptions: {
              from: "*"
              to: "invoices"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: { p_amount: number; p_metadata?: Json; p_user_id: string }
            Returns: {
              amount: number
              created_at: string | null
              currency: string | null
              id: string
              metadata: Json | null
              status: string | null
              subscription_id: string
              type: string | null
              updated_at: string | null
              user_id: string
            }
            SetofOptions: {
              from: "*"
              to: "invoices"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: {
              p_amount: number
              p_metadata?: Json
              p_subscription_id: number
              p_user_id: string
            }
            Returns: {
              amount: number
              created_at: string | null
              currency: string | null
              id: string
              metadata: Json | null
              status: string | null
              subscription_id: string
              type: string | null
              updated_at: string | null
              user_id: string
            }
            SetofOptions: {
              from: "*"
              to: "invoices"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      create_public_bucket: {
        Args: { bucket_name: string }
        Returns: undefined
      }
      crew_reaction_bump: {
        Args: { counts: Json; delta: number; emoji: string }
        Returns: Json
      }
      finalize_vip_bike_callback_notification: {
        Args: {
          p_intent_id: string
          p_notification_attempt_id: string
          p_notification_status: string
        }
        Returns: boolean
      }
      generate_analytics_password: {
        Args: { p_created_by: string; p_crew_id: string; p_slug: string }
        Returns: {
          expires_at: string
          password: string
        }[]
      }
      get_all_provider_activities: {
        Args: Record<PropertyKey, never>
        Returns: {
          activity_id: string
          activity_name: string
        }[]
      }
      get_crew_for_invite: {
        Args: { p_slug: string }
        Returns: {
          description: string
          hq_location: string
          id: string
          logo_url: string
          name: string
          owner_id: string
          owner_username: string
        }[]
      }
      get_crew_live_details: {
        Args: { p_slug: string }
        Returns: {
          description: string
          hq_location: string
          id: string
          logo_url: string
          members: Json
          name: string
          owner: Json
          vehicles: Json
        }[]
      }
      get_current_chat_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_public_crews: {
        Args: Record<PropertyKey, never>
        Returns: {
          description: string
          id: string
          logo_url: string
          member_count: number
          name: string
          owner_username: string
          slug: string
          vehicle_count: number
        }[]
      }
      get_rental_handoff_summary: {
        Args: { p_rental_id: string }
        Returns: Json
      }
      get_top_crews: {
        Args: Record<PropertyKey, never>
        Returns: {
          crew_id: string
          crew_name: string
          debug_info: Json
          logo_url: string
          owner_avatar_url: string
          owner_id: string
          owner_username: string
          slug: string
          total_fleet_value: number
          total_members: number
        }[]
      }
      get_top_fleets: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          debug_info: Json
          owner_id: string
          total_revenue: number
          total_vehicles: number
          username: string
        }[]
      }
      get_user_crew_command_deck: {
        Args: { p_user_id: string }
        Returns: {
          crew_id: string
          crew_logo_url: string
          crew_name: string
          crew_slug: string
          photo_completeness_percentage: number
          total_vehicles: number
          vehicles_needing_gallery: number
          vehicles_with_primary_photo: number
        }[]
      }
      get_user_fleet_with_stats: {
        Args: { p_user_id: string }
        Returns: {
          active_rentals: number
          crew_id: string
          crew_logo_url: string
          crew_name: string
          crew_slug: string
          daily_price: number
          description: string
          id: string
          image_url: string
          make: string
          model: string
          owner_id: string
          rent_link: string
          rental_count: number
          specs: Json
          total_revenue: number
          type: string
        }[]
      }
      get_user_invoices: {
        Args: { p_user_id: string }
        Returns: {
          amount: number
          created_at: string | null
          currency: string | null
          id: string
          metadata: Json | null
          status: string | null
          subscription_id: string
          type: string | null
          updated_at: string | null
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "invoices"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_user_rentals_dashboard: {
        Args: {
          p_minimal?: boolean
          p_owned_crew_ids: string[]
          p_user_id: string
        }
        Returns: {
          agreed_end_date: string
          agreed_start_date: string
          created_at: string
          delivery_address: string
          interest_amount: number
          metadata: Json
          owner_id: string
          payment_status: string
          rental_id: string
          requested_end_date: string
          requested_start_date: string
          status: string
          total_cost: number
          updated_at: string
          user_id: string
          user_role: string
          vehicle_id: string
          vehicle_image_url: string
          vehicle_make: string
          vehicle_model: string
        }[]
      }
      get_user_rentals_dashboard_new: {
        Args: { p_minimal?: boolean; p_user_id: string }
        Returns: {
          agreed_end_date: string
          agreed_start_date: string
          created_at: string
          delivery_address: string
          interest_amount: number
          metadata: Json
          owner_id: string
          payment_status: string
          rental_id: string
          requested_end_date: string
          requested_start_date: string
          status: string
          total_cost: number
          updated_at: string
          user_id: string
          vehicle_id: string
        }[]
      }
      get_vehicle_calendar: {
        Args: { p_vehicle_id: string }
        Returns: {
          end_date: string
          start_date: string
        }[]
      }
      get_vehicles_with_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_booking_end: string
          active_booking_start: string
          availability: string
          crew_id: string
          crew_logo_url: string
          crew_name: string
          daily_price: number
          description: string
          embedding: string
          id: string
          image_url: string
          is_test_result: boolean
          make: string
          model: string
          owner_id: string
          rent_link: string
          specs: Json
          type: string
        }[]
      }
      get_vpr_leaderboard: {
        Args: { limit_count: number }
        Returns: {
          avatar_url: string
          total_score: number
          user_id: string
          username: string
        }[]
      }
      get_weekly_leaderboard: {
        Args: { p_crew_slug: string }
        Returns: {
          avg_speed_kmh: number
          distance_km: number
          max_speed_kmh: number
          rider_name: string
          session_count: number
          user_id: string
        }[]
      }
      grant_protocard_access: {
        Args: { p_card_details: Json; p_card_id: string; p_user_id: string }
        Returns: undefined
      }
      has_commission_rates: { Args: { p_crew_id: string }; Returns: boolean }
      increment_photo_count: {
        Args: { p_column: string; p_delta?: number; p_rental_id: string }
        Returns: undefined
      }
      increment_vpr_score: {
        Args: { attempt_uuid: string; increment_value: number }
        Returns: undefined
      }
      link_artifact_rental_id_by_sha256: {
        Args: { p_doc_sha256: string; p_rental_id: string }
        Returns: string
      }
      refresh_map_riders_weekly_leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      refresh_referral_stats: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      render_template: {
        Args: { p_template_id: string; p_variables?: Json }
        Returns: string
      }
      search_cars: {
        Args: { match_count: number; query_embedding: string }
        Returns: {
          description: string
          id: string
          image_url: string
          make: string
          model: string
          owner: string
          rent_link: string
          similarity: number
        }[]
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      similar_cars: {
        Args: { car_id: string; match_count?: number }
        Returns: {
          availability_rules: Json | null
          crew_id: string | null
          daily_price: number | null
          description: string
          embedding: string | null
          id: string
          image_url: string
          is_test_result: boolean | null
          make: string
          model: string
          owner_id: string | null
          quantity: number | null
          rent_link: string | null
          specs: Json | null
          type: string
        }[]
        SetofOptions: {
          from: "*"
          to: "cars"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      supaplan_claim_task: {
        Args: { p_agent: string; p_capability: string }
        Returns: Json
      }
      toggle_post_reaction: {
        Args: { p_emoji: string; p_post_id: string; p_user_id: string }
        Returns: Json
      }
      update_invoice_status: {
        Args: { p_invoice_id: string; p_status: string }
        Returns: {
          amount: number
          created_at: string | null
          currency: string | null
          id: string
          metadata: Json | null
          status: string | null
          subscription_id: string
          type: string | null
          updated_at: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "invoices"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_user_cyber_stats: {
        Args: {
          p_feature_key?: string
          p_feature_val?: Json
          p_gv_delta?: number
          p_kv_delta?: number
          p_new_achievement?: string
          p_user_id: string
        }
        Returns: Json
      }
      validate_analytics_password: {
        Args: { p_password: string }
        Returns: {
          crew_id: string
          crew_owner_id: string
          is_valid: boolean
          slug: string
        }[]
      }
    }
    Enums: {
      ai_request_status: "pending" | "processing" | "completed" | "failed"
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
      ai_request_status: ["pending", "processing", "completed", "failed"],
    },
  },
} as const
