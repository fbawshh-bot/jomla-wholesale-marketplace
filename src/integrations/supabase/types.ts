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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      brands: {
        Row: {
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          icon: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          icon?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      ledger_entries: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          description: string
          entry_type: string
          id: string
          order_id: string | null
          reference: string
          retailer_id: string
          source_id: string
          source_type: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after?: number
          created_at?: string
          description: string
          entry_type: string
          id?: string
          order_id?: string | null
          reference: string
          retailer_id: string
          source_id: string
          source_type: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          description?: string
          entry_type?: string
          id?: string
          order_id?: string | null
          reference?: string
          retailer_id?: string
          source_id?: string
          source_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_retailer_id_fkey"
            columns: ["retailer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          kind: string
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          title: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          product_id: string | null
          product_name: string
          quantity: number
          sub_order_id: string
          unit: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          product_id?: string | null
          product_name: string
          quantity: number
          sub_order_id: string
          unit: string
          unit_price: number
        }
        Update: {
          id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          sub_order_id?: string
          unit?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_sub_order_id_fkey"
            columns: ["sub_order_id"]
            isOneToOne: false
            referencedRelation: "sub_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address_id: string
          created_at: string
          id: string
          notes: string
          order_number: string
          payment_method: string
          retailer_id: string
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          address_id: string
          created_at?: string
          id?: string
          notes?: string
          order_number: string
          payment_method: string
          retailer_id: string
          total_amount?: number
        }
        Update: {
          address_id?: string
          created_at?: string
          id?: string
          notes?: string
          order_number?: string
          payment_method?: string
          retailer_id?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "shipping_addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_retailer_id_fkey"
            columns: ["retailer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand_id: string
          category_id: string
          created_at: string
          description: string
          featured: boolean
          id: string
          image_key: string
          is_active: boolean
          name: string
          original_price: number | null
          pack_size: string
          price: number
          stock: number
          supplier_id: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          category_id: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          image_key?: string
          is_active?: boolean
          name: string
          original_price?: number | null
          pack_size: string
          price: number
          stock?: number
          supplier_id: string
          unit: string
        }
        Update: {
          brand_id?: string
          category_id?: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          image_key?: string
          is_active?: boolean
          name?: string
          original_price?: number | null
          pack_size?: string
          price?: number
          stock?: number
          supplier_id?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          business_activity: string
          city: string
          contact_email: string | null
          created_at: string
          credit_limit: number
          district: string
          full_name: string
          governorate: string
          id: string
          phone: string
          status: string
          street: string
        }
        ComputedFields: never
        Insert: {
          business_activity?: string
          city?: string
          contact_email?: string | null
          created_at?: string
          credit_limit?: number
          district?: string
          full_name: string
          governorate?: string
          id: string
          phone: string
          status?: string
          street?: string
        }
        Update: {
          business_activity?: string
          city?: string
          contact_email?: string | null
          created_at?: string
          credit_limit?: number
          district?: string
          full_name?: string
          governorate?: string
          id?: string
          phone?: string
          status?: string
          street?: string
        }
        Relationships: []
      }
      receipt_vouchers: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          notes: string
          retailer_id: string
          source_id: string
          source_type: string
          voucher_number: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method?: string
          notes?: string
          retailer_id: string
          source_id: string
          source_type: string
          voucher_number: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          notes?: string
          retailer_id?: string
          source_id?: string
          source_type?: string
          voucher_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "receipt_vouchers_retailer_id_fkey"
            columns: ["retailer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      return_items: {
        Row: {
          amount: number
          id: string
          order_item_id: string
          quantity: number
          return_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: string
          order_item_id: string
          quantity: number
          return_id: string
        }
        Update: {
          amount?: number
          id?: string
          order_item_id?: string
          quantity?: number
          return_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "return_items_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "return_items_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "returns"
            referencedColumns: ["id"]
          },
        ]
      }
      returns: {
        Row: {
          created_at: string
          id: string
          order_id: string
          reason: string
          retailer_id: string
          return_number: string
          status: string
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          reason: string
          retailer_id: string
          return_number: string
          status?: string
          total_amount?: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          reason?: string
          retailer_id?: string
          return_number?: string
          status?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "returns_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "returns_retailer_id_fkey"
            columns: ["retailer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_addresses: {
        Row: {
          branch_name: string
          city: string
          country: string
          created_at: string
          detailed_address: string
          district: string
          governorate: string
          id: string
          is_active: boolean
          is_default: boolean
          latitude: number | null
          longitude: number | null
          phone: string
          recipient_name: string
          retailer_id: string
        }
        ComputedFields: never
        Insert: {
          branch_name: string
          city: string
          country?: string
          created_at?: string
          detailed_address: string
          district?: string
          governorate: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          latitude?: number | null
          longitude?: number | null
          phone: string
          recipient_name: string
          retailer_id: string
        }
        Update: {
          branch_name?: string
          city?: string
          country?: string
          created_at?: string
          detailed_address?: string
          district?: string
          governorate?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          latitude?: number | null
          longitude?: number | null
          phone?: string
          recipient_name?: string
          retailer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipping_addresses_retailer_id_fkey"
            columns: ["retailer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sub_orders: {
        Row: {
          cash_collected: number
          created_at: string
          delivered_at: string | null
          delivery_agent_id: string | null
          id: string
          order_id: string
          status: string
          supplier_id: string
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          cash_collected?: number
          created_at?: string
          delivered_at?: string | null
          delivery_agent_id?: string | null
          id?: string
          order_id: string
          status?: string
          supplier_id: string
          total_amount: number
        }
        Update: {
          cash_collected?: number
          created_at?: string
          delivered_at?: string | null
          delivery_agent_id?: string | null
          id?: string
          order_id?: string
          status?: string
          supplier_id?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "sub_orders_delivery_agent_id_fkey"
            columns: ["delivery_agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sub_orders_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sub_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          created_at: string
          description: string
          governorate: string
          id: string
          is_active: boolean
          name: string
          owner_id: string | null
          phone: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          governorate?: string
          id?: string
          is_active?: boolean
          name: string
          owner_id?: string | null
          phone?: string
          rating?: number
        }
        Update: {
          created_at?: string
          description?: string
          governorate?: string
          id?: string
          is_active?: boolean
          name?: string
          owner_id?: string | null
          phone?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          admin_reply: string | null
          created_at: string
          id: string
          is_active: boolean
          message: string
          replied_at: string | null
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_reply?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          message: string
          replied_at?: string | null
          subject: string
          user_id: string
        }
        Update: {
          admin_reply?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          message?: string
          replied_at?: string | null
          subject?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_marketplace_order: {
        Args: {
          p_address_id: string
          p_items: Json
          p_notes?: string
          p_payment_method: string
        }
        Returns: string
      }
      create_return_request: {
        Args: { p_items: Json; p_order_id: string; p_reason: string }
        Returns: string
      }
      get_admin_metrics: { Args: Record<PropertyKey, never>; Returns: Json }
      get_delivery_assignments: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "retailer"
        | "supplier"
        | "family_producer"
        | "delivery"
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
      app_role: [
        "admin",
        "retailer",
        "supplier",
        "family_producer",
        "delivery",
      ],
    },
  },
} as const
