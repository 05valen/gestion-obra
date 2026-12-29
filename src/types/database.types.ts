export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  net: {
    Tables: {
      _http_response: {
        Row: {
          content: string | null
          content_type: string | null
          created: string
          error_msg: string | null
          headers: Json | null
          id: number | null
          status_code: number | null
          timed_out: boolean | null
        }
        Insert: {
          content?: string | null
          content_type?: string | null
          created?: string
          error_msg?: string | null
          headers?: Json | null
          id?: number | null
          status_code?: number | null
          timed_out?: boolean | null
        }
        Update: {
          content?: string | null
          content_type?: string | null
          created?: string
          error_msg?: string | null
          headers?: Json | null
          id?: number | null
          status_code?: number | null
          timed_out?: boolean | null
        }
        Relationships: []
      }
      http_request_queue: {
        Row: {
          body: string | null
          headers: Json | null
          id: number
          method: string
          timeout_milliseconds: number
          url: string
        }
        Insert: {
          body?: string | null
          headers?: Json | null
          id?: number
          method: string
          timeout_milliseconds: number
          url: string
        }
        Update: {
          body?: string | null
          headers?: Json | null
          id?: number
          method?: string
          timeout_milliseconds?: number
          url?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _await_response: { Args: { request_id: number }; Returns: boolean }
      _encode_url_with_params_array: {
        Args: { params_array: string[]; url: string }
        Returns: string
      }
      _http_collect_response: {
        Args: { async?: boolean; request_id: number }
        Returns: Database["net"]["CompositeTypes"]["http_response_result"]
        SetofOptions: {
          from: "*"
          to: "http_response_result"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _urlencode_string: { Args: { string: string }; Returns: string }
      check_worker_is_up: { Args: never; Returns: undefined }
      http_collect_response: {
        Args: { async?: boolean; request_id: number }
        Returns: Database["net"]["CompositeTypes"]["http_response_result"]
        SetofOptions: {
          from: "*"
          to: "http_response_result"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      http_delete: {
        Args: {
          body?: Json
          headers?: Json
          params?: Json
          timeout_milliseconds?: number
          url: string
        }
        Returns: number
      }
      http_get: {
        Args: {
          headers?: Json
          params?: Json
          timeout_milliseconds?: number
          url: string
        }
        Returns: number
      }
      http_post: {
        Args: {
          body?: Json
          headers?: Json
          params?: Json
          timeout_milliseconds?: number
          url: string
        }
        Returns: number
      }
      wait_until_running: { Args: never; Returns: undefined }
      wake: { Args: never; Returns: undefined }
      worker_restart: { Args: never; Returns: boolean }
    }
    Enums: {
      request_status: "PENDING" | "SUCCESS" | "ERROR"
    }
    CompositeTypes: {
      http_response: {
        status_code: number | null
        headers: Json | null
        body: string | null
      }
      http_response_result: {
        status: Database["net"]["Enums"]["request_status"] | null
        message: string | null
        response: Database["net"]["CompositeTypes"]["http_response"] | null
      }
    }
  }
  public: {
    Tables: {
      avance_obra: {
        Row: {
          created_at: string | null
          descripcion: string | null
          fecha: string
          fotos: string[] | null
          id: string
          obra_id: string | null
          porcentaje_avance: number | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          descripcion?: string | null
          fecha: string
          fotos?: string[] | null
          id?: string
          obra_id?: string | null
          porcentaje_avance?: number | null
          user_id?: string
        }
        Update: {
          created_at?: string | null
          descripcion?: string | null
          fecha?: string
          fotos?: string[] | null
          id?: string
          obra_id?: string | null
          porcentaje_avance?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avance_obra_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avance_obra_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      gastos_admin: {
        Row: {
          categoria: string | null
          created_at: string | null
          descripcion: string
          fecha: string | null
          id: string
          monto: number | null
          obra_id: string | null
          user_id: string
        }
        Insert: {
          categoria?: string | null
          created_at?: string | null
          descripcion: string
          fecha?: string | null
          id?: string
          monto?: number | null
          obra_id?: string | null
          user_id?: string
        }
        Update: {
          categoria?: string | null
          created_at?: string | null
          descripcion?: string
          fecha?: string | null
          id?: string
          monto?: number | null
          obra_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gastos_admin_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gastos_admin_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      gastos_hogar: {
        Row: {
          categoria: string
          comprobante_url: string | null
          created_at: string | null
          descripcion: string
          fecha: string
          id: string
          metodo_pago: string
          monto: number
          recurrente_id: string | null
          user_id: string
        }
        Insert: {
          categoria: string
          comprobante_url?: string | null
          created_at?: string | null
          descripcion: string
          fecha?: string
          id?: string
          metodo_pago?: string
          monto: number
          recurrente_id?: string | null
          user_id?: string
        }
        Update: {
          categoria?: string
          comprobante_url?: string | null
          created_at?: string | null
          descripcion?: string
          fecha?: string
          id?: string
          metodo_pago?: string
          monto?: number
          recurrente_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gastos_hogar_recurrente_id_fkey"
            columns: ["recurrente_id"]
            referencedRelation: "gastos_recurrentes"
            referencedColumns: ["id"]
          },
        ]
      }
      gastos_recurrentes: {
        Row: {
          activo: boolean
          categoria: string
          created_at: string | null
          dia_pago: number | null
          id: string
          monto_estimado: number | null
          nombre: string
          user_id: string
        }
        Insert: {
          activo?: boolean
          categoria: string
          created_at?: string | null
          dia_pago?: number | null
          id?: string
          monto_estimado?: number | null
          nombre: string
          user_id?: string
        }
        Update: {
          activo?: boolean
          categoria?: string
          created_at?: string | null
          dia_pago?: number | null
          id?: string
          monto_estimado?: number | null
          nombre?: string
          user_id?: string
        }
        Relationships: []
      }
      ingresos: {
        Row: {
          contexto: string
          created_at: string | null
          descripcion: string
          fecha: string
          id: string
          metodo_pago: string
          monto: number
          obra_id: string | null
          user_id: string
        }
        Insert: {
          contexto: string
          created_at?: string | null
          descripcion: string
          fecha: string
          id?: string
          metodo_pago?: string
          monto: number
          obra_id?: string | null
          user_id?: string
        }
        Update: {
          contexto?: string
          created_at?: string | null
          descripcion?: string
          fecha?: string
          id?: string
          metodo_pago?: string
          monto?: number
          obra_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ingresos_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ingresos_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      materiales: {
        Row: {
          cantidad: number | null
          created_at: string | null
          factura_a: string | null
          fecha_compra: string | null
          id: string
          nombre: string
          obra_id: string | null
          precio_unitario: number | null
          proveedor_id: string | null
          user_id: string
        }
        Insert: {
          cantidad?: number | null
          created_at?: string | null
          factura_a?: string | null
          fecha_compra?: string | null
          id?: string
          nombre: string
          obra_id?: string | null
          precio_unitario?: number | null
          proveedor_id?: string | null
          user_id?: string
        }
        Update: {
          cantidad?: number | null
          created_at?: string | null
          factura_a?: string | null
          fecha_compra?: string | null
          id?: string
          nombre?: string
          obra_id?: string | null
          precio_unitario?: number | null
          proveedor_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "materiales_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiales_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "materiales_proveedor_id_fkey"
            columns: ["proveedor_id"]
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiales_proveedor_id_fkey"
            columns: ["proveedor_id"]
            referencedRelation: "v_proveedor_saldos"
            referencedColumns: ["proveedor_id"]
          },
        ]
      }
      nomina_pagos: {
        Row: {
          created_at: string | null
          fecha_pago: string
          id: string
          monto: number
          obra_id: string | null
          periodo_desde: string | null
          periodo_hasta: string | null
          personal_id: string | null
          trabajo_realizado: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          fecha_pago: string
          id?: string
          monto: number
          obra_id?: string | null
          periodo_desde?: string | null
          periodo_hasta?: string | null
          personal_id?: string | null
          trabajo_realizado?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string | null
          fecha_pago?: string
          id?: string
          monto?: number
          obra_id?: string | null
          periodo_desde?: string | null
          periodo_hasta?: string | null
          personal_id?: string | null
          trabajo_realizado?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nomina_pagos_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nomina_pagos_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "nomina_pagos_personal_id_fkey"
            columns: ["personal_id"]
            referencedRelation: "personal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nomina_pagos_personal_id_fkey"
            columns: ["personal_id"]
            referencedRelation: "v_personal_saldos"
            referencedColumns: ["personal_id"]
          },
        ]
      }
      obras: {
        Row: {
          created_at: string | null
          direccion: string | null
          fecha_inicio: string | null
          id: string
          nombre: string
          presupuesto_total: number | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          direccion?: string | null
          fecha_inicio?: string | null
          id?: string
          nombre: string
          presupuesto_total?: number | null
          user_id?: string
        }
        Update: {
          created_at?: string | null
          direccion?: string | null
          fecha_inicio?: string | null
          id?: string
          nombre?: string
          presupuesto_total?: number | null
          user_id?: string
        }
        Relationships: []
      }
      pagos_proveedor: {
        Row: {
          created_at: string | null
          fecha_pago: string
          id: string
          metodo_pago: string
          monto: number
          notas: string | null
          obra_id: string
          proveedor_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          fecha_pago: string
          id?: string
          metodo_pago?: string
          monto: number
          notas?: string | null
          obra_id: string
          proveedor_id: string
          user_id?: string
        }
        Update: {
          created_at?: string | null
          fecha_pago?: string
          id?: string
          metodo_pago?: string
          monto?: number
          notas?: string | null
          obra_id?: string
          proveedor_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pagos_proveedor_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_proveedor_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "pagos_proveedor_proveedor_id_fkey"
            columns: ["proveedor_id"]
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_proveedor_proveedor_id_fkey"
            columns: ["proveedor_id"]
            referencedRelation: "v_proveedor_saldos"
            referencedColumns: ["proveedor_id"]
          },
        ]
      }
      personal: {
        Row: {
          activo: boolean
          created_at: string | null
          id: string
          nombre: string
          obra_id: string | null
          presupuesto_inicial: number | null
          rol: string | null
          user_id: string
        }
        Insert: {
          activo?: boolean
          created_at?: string | null
          id?: string
          nombre: string
          obra_id?: string | null
          presupuesto_inicial?: number | null
          rol?: string | null
          user_id?: string
        }
        Update: {
          activo?: boolean
          created_at?: string | null
          id?: string
          nombre?: string
          obra_id?: string | null
          presupuesto_inicial?: number | null
          rol?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      presupuestos_hogar: {
        Row: {
          anio: number
          categoria: string | null
          created_at: string | null
          id: string
          mes: number
          monto: number
          user_id: string
        }
        Insert: {
          anio: number
          categoria?: string | null
          created_at?: string | null
          id?: string
          mes: number
          monto: number
          user_id?: string
        }
        Update: {
          anio?: number
          categoria?: string | null
          created_at?: string | null
          id?: string
          mes?: number
          monto?: number
          user_id?: string
        }
        Relationships: []
      }
      proveedores: {
        Row: {
          activo: boolean
          ciudad: string | null
          contacto: string | null
          created_at: string | null
          id: string
          nombre: string
          user_id: string
        }
        Insert: {
          activo?: boolean
          ciudad?: string | null
          contacto?: string | null
          created_at?: string | null
          id?: string
          nombre: string
          user_id?: string
        }
        Update: {
          activo?: boolean
          ciudad?: string | null
          contacto?: string | null
          created_at?: string | null
          id?: string
          nombre?: string
          user_id?: string
        }
        Relationships: []
      }
      transferencias_internas: {
        Row: {
          created_at: string | null
          descripcion: string | null
          direccion: string
          fecha: string
          id: string
          monto: number
          obra_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          descripcion?: string | null
          direccion: string
          fecha: string
          id?: string
          monto: number
          obra_id: string
          user_id?: string
        }
        Update: {
          created_at?: string | null
          descripcion?: string | null
          direccion?: string
          fecha?: string
          id?: string
          monto?: number
          obra_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transferencias_internas_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_internas_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
        ]
      }
    }
    Views: {
      v_personal_saldos: {
        Row: {
          activo: boolean | null
          nombre: string | null
          obra_id: string | null
          personal_id: string | null
          presupuesto_inicial: number | null
          rol: string | null
          saldo_pendiente: number | null
          total_pagado: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "personal_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_obra_id_fkey"
            columns: ["obra_id"]
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      v_proveedor_saldos: {
        Row: {
          activo: boolean | null
          nombre: string | null
          proveedor_id: string | null
          saldo_pendiente: number | null
          total_comprado: number | null
          total_pagado: number | null
          user_id: string | null
        }
        Relationships: []
      }
      v_resumen_obra: {
        Row: {
          avance_fisico: number | null
          nombre: string | null
          obra_id: string | null
          pct_ejecucion: number | null
          presupuesto_total: number | null
          total_gastado: number | null
          total_gastos_admin: number | null
          total_ingresos: number | null
          total_materiales: number | null
          total_nomina: number | null
          total_retiros_a_hogar: number | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  net: {
    Enums: {
      request_status: ["PENDING", "SUCCESS", "ERROR"],
    },
  },
  public: {
    Enums: {},
  },
} as const
