/**
 * Hand-written Supabase Database types for supabase-js.
 * Keep in sync with supabase/migrations/*.sql
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type CompletionStatus = "pending" | "approved" | "returned";
export type RedemptionStatus = "requested" | "fulfilled" | "declined";

export type Database = {
  public: {
    Tables: {
      families: {
        Row: {
          id: string;
          name: string;
          plan: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          plan?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          plan?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      parents: {
        Row: {
          id: string;
          family_id: string;
          display_name: string;
          pin_hash: string;
        };
        Insert: {
          id: string;
          family_id: string;
          display_name: string;
          pin_hash: string;
        };
        Update: {
          id?: string;
          family_id?: string;
          display_name?: string;
          pin_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parents_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
        ];
      };
      children: {
        Row: {
          id: string;
          family_id: string;
          name: string;
          age: number;
          avatar: string | null;
          coins: number;
        };
        Insert: {
          id?: string;
          family_id: string;
          name: string;
          age: number;
          avatar?: string | null;
          coins?: number;
        };
        Update: {
          id?: string;
          family_id?: string;
          name?: string;
          age?: number;
          avatar?: string | null;
          coins?: number;
        };
        Relationships: [
          {
            foreignKeyName: "children_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
        ];
      };
      pets: {
        Row: {
          id: string;
          child_id: string;
          type: string;
          name: string;
          stage: number;
          happiness: number;
          hunger: number;
          active_days: number;
          last_active: string | null;
        };
        Insert: {
          id?: string;
          child_id: string;
          type: string;
          name: string;
          stage?: number;
          happiness?: number;
          hunger?: number;
          active_days?: number;
          last_active?: string | null;
        };
        Update: {
          id?: string;
          child_id?: string;
          type?: string;
          name?: string;
          stage?: number;
          happiness?: number;
          hunger?: number;
          active_days?: number;
          last_active?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pets_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: true;
            referencedRelation: "children";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          id: string;
          family_id: string;
          title_he: string;
          title_en: string;
          icon: string | null;
          coins: number;
          is_template: boolean;
        };
        Insert: {
          id?: string;
          family_id: string;
          title_he: string;
          title_en: string;
          icon?: string | null;
          coins: number;
          is_template?: boolean;
        };
        Update: {
          id?: string;
          family_id?: string;
          title_he?: string;
          title_en?: string;
          icon?: string | null;
          coins?: number;
          is_template?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
        ];
      };
      task_assignments: {
        Row: {
          id: string;
          task_id: string;
          child_id: string;
          days_of_week: number[] | null;
        };
        Insert: {
          id?: string;
          task_id: string;
          child_id: string;
          days_of_week?: number[] | null;
        };
        Update: {
          id?: string;
          task_id?: string;
          child_id?: string;
          days_of_week?: number[] | null;
        };
        Relationships: [
          {
            foreignKeyName: "task_assignments_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "task_assignments_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: false;
            referencedRelation: "children";
            referencedColumns: ["id"];
          },
        ];
      };
      completions: {
        Row: {
          id: string;
          assignment_id: string;
          date: string;
          status: CompletionStatus;
          photo_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          assignment_id: string;
          date: string;
          status?: CompletionStatus;
          photo_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          assignment_id?: string;
          date?: string;
          status?: CompletionStatus;
          photo_url?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "completions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "task_assignments";
            referencedColumns: ["id"];
          },
        ];
      };
      rewards: {
        Row: {
          id: string;
          family_id: string;
          title: string;
          icon: string | null;
          cost: number;
        };
        Insert: {
          id?: string;
          family_id: string;
          title: string;
          icon?: string | null;
          cost: number;
        };
        Update: {
          id?: string;
          family_id?: string;
          title?: string;
          icon?: string | null;
          cost?: number;
        };
        Relationships: [
          {
            foreignKeyName: "rewards_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
        ];
      };
      redemptions: {
        Row: {
          id: string;
          reward_id: string;
          child_id: string;
          status: RedemptionStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          reward_id: string;
          child_id: string;
          status?: RedemptionStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          reward_id?: string;
          child_id?: string;
          status?: RedemptionStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "redemptions_reward_id_fkey";
            columns: ["reward_id"];
            isOneToOne: false;
            referencedRelation: "rewards";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "redemptions_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: false;
            referencedRelation: "children";
            referencedColumns: ["id"];
          },
        ];
      };
      push_tokens: {
        Row: {
          id: string;
          parent_id: string;
          family_id: string;
          token: string;
          device_role: "parent" | "kid";
          child_id: string | null;
          platform: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parent_id: string;
          family_id: string;
          token: string;
          device_role: "parent" | "kid";
          child_id?: string | null;
          platform?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          parent_id?: string;
          family_id?: string;
          token?: string;
          device_role?: "parent" | "kid";
          child_id?: string | null;
          platform?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "push_tokens_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "parents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "push_tokens_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "push_tokens_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: false;
            referencedRelation: "children";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_family_id: {
        Args: Record<string, never>;
        Returns: string;
      };
      create_family: {
        Args: {
          family_name: string;
          display_name: string;
          pin_hash: string;
        };
        Returns: string;
      };
      create_child_with_pet: {
        Args: {
          name: string;
          age: number;
          avatar: string;
          pet_type: string;
          pet_name: string;
        };
        Returns: string;
      };
      verify_pin: {
        Args: {
          candidate_hash: string;
        };
        Returns: boolean;
      };
      set_pin: {
        Args: {
          new_pin_hash: string;
        };
        Returns: undefined;
      };
      approve_completion: {
        Args: {
          completion_id: string;
        };
        Returns: undefined;
      };
      return_completion: {
        Args: {
          completion_id: string;
        };
        Returns: undefined;
      };
      request_redemption: {
        Args: {
          reward_id: string;
          child_id: string;
        };
        Returns: string;
      };
      resolve_redemption: {
        Args: {
          redemption_id: string;
          fulfil: boolean;
        };
        Returns: undefined;
      };
      daily_decay: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      register_push_token: {
        Args: {
          p_token: string;
          p_device_role: string;
          p_child_id?: string | null;
          p_platform?: string | null;
        };
        Returns: string;
      };
      unregister_push_token: {
        Args: {
          p_token: string;
        };
        Returns: undefined;
      };
      dispatch_push_notification: {
        Args: {
          p_family_id: string;
          p_device_role: string;
          p_child_id: string | null;
          p_title: string;
          p_body: string;
          p_data?: Record<string, unknown>;
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

export type Functions<T extends keyof Database["public"]["Functions"]> =
  Database["public"]["Functions"][T];
