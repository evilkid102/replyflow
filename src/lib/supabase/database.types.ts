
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
            "activity_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"entity_id": string | null,"entity_type": string | null,"id": number,"metadata": NonNullable<Json>,"workspace_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: never,"metadata"?: NonNullable<Json>,"workspace_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: never,"metadata"?: NonNullable<Json>,"workspace_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_log_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "assignee_id": string | null,"category": string | null,"channel": Database["public"]['Enums']["conversation_channel"],"created_at": string,"csat_score": number | null,"customer_id": string,"first_response_at": string | null,"id": string,"last_message_at": string,"number": number,"priority": Database["public"]['Enums']["conversation_priority"],"resolved_at": string | null,"sentiment": Database["public"]['Enums']["sentiment"] | null,"status": Database["public"]['Enums']["conversation_status"],"subject": string,"summary": string | null,"tags": (string)[],"updated_at": string,"visitor_token_hash": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignee_id"?: string | null,"category"?: string | null,"channel"?: Database["public"]['Enums']["conversation_channel"],"created_at"?: string,"csat_score"?: number | null,"customer_id": string,"first_response_at"?: string | null,"id"?: string,"last_message_at"?: string,"number"?: number,"priority"?: Database["public"]['Enums']["conversation_priority"],"resolved_at"?: string | null,"sentiment"?: Database["public"]['Enums']["sentiment"] | null,"status"?: Database["public"]['Enums']["conversation_status"],"subject": string,"summary"?: string | null,"tags"?: (string)[],"updated_at"?: string,"visitor_token_hash"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "assignee_id"?: string | null,"category"?: string | null,"channel"?: Database["public"]['Enums']["conversation_channel"],"created_at"?: string,"csat_score"?: number | null,"customer_id"?: string,"first_response_at"?: string | null,"id"?: string,"last_message_at"?: string,"number"?: number,"priority"?: Database["public"]['Enums']["conversation_priority"],"resolved_at"?: string | null,"sentiment"?: Database["public"]['Enums']["sentiment"] | null,"status"?: Database["public"]['Enums']["conversation_status"],"subject"?: string,"summary"?: string | null,"tags"?: (string)[],"updated_at"?: string,"visitor_token_hash"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_assignee_profiles_fkey"
      columns: ["assignee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "company": string,"created_at": string,"email": string,"id": string,"name": string,"notes": string,"phone": string,"tags": (string)[],"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company"?: string,"created_at"?: string,"email": string,"id"?: string,"name"?: string,"notes"?: string,"phone"?: string,"tags"?: (string)[],"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "company"?: string,"created_at"?: string,"email"?: string,"id"?: string,"name"?: string,"notes"?: string,"phone"?: string,"tags"?: (string)[],"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"role": Database["public"]['Enums']["member_role"],"token": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"token"?: string,"workspace_id": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"token"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"knowledge_articles": {
                  Row: {
                    "body": string,"created_at": string,"created_by": string | null,"id": string,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "knowledge_articles_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "created_at": string,"role": Database["public"]['Enums']["member_role"],"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["member_role"],"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["member_role"],"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_user_id_profiles_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "author_id": string | null,"author_type": Database["public"]['Enums']["author_type"],"body": string,"conversation_id": string,"created_at": string,"delivery_status": Database["public"]['Enums']["delivery_status"],"id": string,"is_internal": boolean,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"author_type": Database["public"]['Enums']["author_type"],"body": string,"conversation_id": string,"created_at"?: string,"delivery_status"?: Database["public"]['Enums']["delivery_status"],"id"?: string,"is_internal"?: boolean,"workspace_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"author_type"?: Database["public"]['Enums']["author_type"],"body"?: string,"conversation_id"?: string,"created_at"?: string,"delivery_status"?: Database["public"]['Enums']["delivery_status"],"id"?: string,"is_internal"?: boolean,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"plan_limits": {
                  Row: {
                    "ai_actions_per_month": number | null,"conversations_per_month": number | null,"has_admin_role": boolean,"has_agent_reports": boolean,"has_full_reports": boolean,"knowledge_articles": number | null,"plan": Database["public"]['Enums']["plan_tier"],"price_monthly_cents": number,"seats": number | null,"workspaces_per_owner": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_actions_per_month"?: number | null,"conversations_per_month"?: number | null,"has_admin_role"?: boolean,"has_agent_reports"?: boolean,"has_full_reports"?: boolean,"knowledge_articles"?: number | null,"plan": Database["public"]['Enums']["plan_tier"],"price_monthly_cents": number,"seats"?: number | null,"workspaces_per_owner"?: number | null
                  }
                  Update: {
                    "ai_actions_per_month"?: number | null,"conversations_per_month"?: number | null,"has_admin_role"?: boolean,"has_agent_reports"?: boolean,"has_full_reports"?: boolean,"knowledge_articles"?: number | null,"plan"?: Database["public"]['Enums']["plan_tier"],"price_monthly_cents"?: number,"seats"?: number | null,"workspaces_per_owner"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"is_platform_admin": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string,"id": string,"is_platform_admin"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"is_platform_admin"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subscriptions": {
                  Row: {
                    "cancel_at_period_end": boolean,"current_period_end": string | null,"price_id": string | null,"status": string,"stripe_customer_id": string | null,"stripe_subscription_id": string | null,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_at_period_end"?: boolean,"current_period_end"?: string | null,"price_id"?: string | null,"status"?: string,"stripe_customer_id"?: string | null,"stripe_subscription_id"?: string | null,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "cancel_at_period_end"?: boolean,"current_period_end"?: string | null,"price_id"?: string | null,"status"?: string,"stripe_customer_id"?: string | null,"stripe_subscription_id"?: string | null,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: true
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"usage_counters": {
                  Row: {
                    "ai_actions": number,"period": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_actions"?: number,"period": string,"workspace_id": string
                  }
                  Update: {
                    "ai_actions"?: number,"period"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "usage_counters_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "ai_tone": string,"created_at": string,"id": string,"inbound_token": string,"is_demo": boolean,"name": string,"next_conversation_number": number,"owner_id": string,"plan": Database["public"]['Enums']["plan_tier"],"slug": string,"status": Database["public"]['Enums']["workspace_status"],"updated_at": string,"widget_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_tone"?: string,"created_at"?: string,"id"?: string,"inbound_token"?: string,"is_demo"?: boolean,"name": string,"next_conversation_number"?: number,"owner_id": string,"plan"?: Database["public"]['Enums']["plan_tier"],"slug": string,"status"?: Database["public"]['Enums']["workspace_status"],"updated_at"?: string,"widget_key"?: string
                  }
                  Update: {
                    "ai_tone"?: string,"created_at"?: string,"id"?: string,"inbound_token"?: string,"is_demo"?: boolean,"name"?: string,"next_conversation_number"?: number,"owner_id"?: string,"plan"?: Database["public"]['Enums']["plan_tier"],"slug"?: string,"status"?: Database["public"]['Enums']["workspace_status"],"updated_at"?: string,"widget_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspaces_plan_fkey"
      columns: ["plan"]
isOneToOne: false
      referencedRelation: "plan_limits"
      referencedColumns: ["plan"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invitation":
{ Args: { "p_token": string }; Returns: string
                           },
"agent_performance":
{ Args: { "from_ts": string,"to_ts": string,"ws": string }; Returns: {
              "assigned": number,"avg_first_response_seconds": number,"csat_avg": number,"email": string,"full_name": string,"resolved": number,"role": Database["public"]['Enums']["member_role"],"user_id": string
            }[]
                           },
"category_breakdown":
{ Args: { "from_ts": string,"to_ts": string,"ws": string }; Returns: {
              "category": string,"total": number
            }[]
                           },
"consume_ai_action":
{ Args: { "ws": string }; Returns: {
              "allowed": boolean,"cap": number,"used": number
            }[]
                           },
"conversation_volume":
{ Args: { "from_ts": string,"to_ts": string,"ws": string }; Returns: {
              "created": number,"day": string,"resolved": number
            }[]
                           },
"create_workspace":
{ Args: { "p_name": string,"p_slug": string }; Returns: {
              "ai_tone": string,
"created_at": string,
"id": string,
"inbound_token": string,
"is_demo": boolean,
"name": string,
"next_conversation_number": number,
"owner_id": string,
"plan": Database["public"]['Enums']["plan_tier"],
"slug": string,
"status": Database["public"]['Enums']["workspace_status"],
"updated_at": string,
"widget_key": string
            }
                          SetofOptions: {
        from: "*"
        to: "workspaces"
        isOneToOne: true
        isSetofReturn: false
      } },
"get_invitation":
{ Args: { "p_token": string }; Returns: {
              "email": string,"expired": boolean,"role": Database["public"]['Enums']["member_role"],"workspace_name": string
            }[]
                           },
"has_workspace_role":
{ Args: { "roles": (Database["public"]['Enums']["member_role"])[],"ws": string }; Returns: boolean
                           },
"is_platform_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_workspace_member":
{ Args: { "ws": string }; Returns: boolean
                           },
"rotate_inbound_token":
{ Args: { "ws": string }; Returns: string
                           },
"search_conversations":
{ Args: { "max_results"?: number,"q": string,"ws": string }; Returns: string[]
                           },
"seed_demo_workspace":
{ Args: { "p_agents"?: (string)[],"p_owner": string }; Returns: string
                           },
"shares_workspace_with":
{ Args: { "other": string }; Returns: boolean
                           },
"workspace_overview":
{ Args: { "from_ts": string,"to_ts": string,"ws": string }; Returns: Json
                           }
          }
          Enums: {
            "author_type": "customer"|"agent"|"system","conversation_channel": "email"|"chat"|"manual","conversation_priority": "low"|"normal"|"high"|"urgent","conversation_status": "open"|"pending"|"resolved","delivery_status": "not_applicable"|"sent"|"failed"|"not_configured","member_role": "owner"|"admin"|"agent","plan_tier": "free"|"pro"|"business","sentiment": "positive"|"neutral"|"negative","workspace_status": "active"|"suspended"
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
            "author_type": ["customer", "agent", "system"],"conversation_channel": ["email", "chat", "manual"],"conversation_priority": ["low", "normal", "high", "urgent"],"conversation_status": ["open", "pending", "resolved"],"delivery_status": ["not_applicable", "sent", "failed", "not_configured"],"member_role": ["owner", "admin", "agent"],"plan_tier": ["free", "pro", "business"],"sentiment": ["positive", "neutral", "negative"],"workspace_status": ["active", "suspended"]
          }
        }
} as const
