export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      abonos_deuda: {
        Row: {
          created_at: string
          deuda_id: string
          fecha: string
          id: string
          monto: number
          nota: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          deuda_id: string
          fecha?: string
          id?: string
          monto: number
          nota?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          deuda_id?: string
          fecha?: string
          id?: string
          monto?: number
          nota?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "abonos_deuda_deuda_id_fkey"
            columns: ["deuda_id"]
            isOneToOne: false
            referencedRelation: "deudas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abonos_deuda_deuda_id_fkey"
            columns: ["deuda_id"]
            isOneToOne: false
            referencedRelation: "v_deudas_saldos"
            referencedColumns: ["id"]
          },
        ]
      }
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
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avance_obra_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      creditos: {
        Row: {
          created_at: string
          cuota_mensual: number
          descripcion: string
          entidad: string | null
          estado: string
          fecha_inicio: string
          id: string
          monto: number
          tasa_anual: number
          titular: string
          total_cuotas: number
          user_id: string
        }
        Insert: {
          created_at?: string
          cuota_mensual: number
          descripcion: string
          entidad?: string | null
          estado?: string
          fecha_inicio?: string
          id?: string
          monto: number
          tasa_anual: number
          titular?: string
          total_cuotas: number
          user_id?: string
        }
        Update: {
          created_at?: string
          cuota_mensual?: number
          descripcion?: string
          entidad?: string | null
          estado?: string
          fecha_inicio?: string
          id?: string
          monto?: number
          tasa_anual?: number
          titular?: string
          total_cuotas?: number
          user_id?: string
        }
        Relationships: []
      }
      deudas: {
        Row: {
          created_at: string
          descripcion: string
          estado: string
          fecha: string
          id: string
          monto: number
          persona: string
          tipo: string
          user_id: string
        }
        Insert: {
          created_at?: string
          descripcion: string
          estado?: string
          fecha?: string
          id?: string
          monto: number
          persona?: string
          tipo: string
          user_id?: string
        }
        Update: {
          created_at?: string
          descripcion?: string
          estado?: string
          fecha?: string
          id?: string
          monto?: number
          persona?: string
          tipo?: string
          user_id?: string
        }
        Relationships: []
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
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gastos_admin_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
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
          pagado_por: string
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
          pagado_por?: string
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
          pagado_por?: string
          recurrente_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gastos_hogar_recurrente_id_fkey"
            columns: ["recurrente_id"]
            isOneToOne: false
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
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ingresos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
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
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiales_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "materiales_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiales_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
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
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nomina_pagos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "nomina_pagos_personal_id_fkey"
            columns: ["personal_id"]
            isOneToOne: false
            referencedRelation: "personal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nomina_pagos_personal_id_fkey"
            columns: ["personal_id"]
            isOneToOne: false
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
      pagos_credito: {
        Row: {
          created_at: string
          credito_id: string
          fecha: string
          id: string
          monto: number
          nota: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          credito_id: string
          fecha?: string
          id?: string
          monto: number
          nota?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          credito_id?: string
          fecha?: string
          id?: string
          monto?: number
          nota?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pagos_credito_credito_id_fkey"
            columns: ["credito_id"]
            isOneToOne: false
            referencedRelation: "creditos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_credito_credito_id_fkey"
            columns: ["credito_id"]
            isOneToOne: false
            referencedRelation: "v_creditos_resumen"
            referencedColumns: ["id"]
          },
        ]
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
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_proveedor_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "pagos_proveedor_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_proveedor_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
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
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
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
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_internas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "v_resumen_obra"
            referencedColumns: ["obra_id"]
          },
        ]
      }
    }
    Views: {
      v_creditos_resumen: {
        Row: {
          created_at: string | null
          cuota_mensual: number | null
          cuotas_pagadas: number | null
          descripcion: string | null
          entidad: string | null
          estado: string | null
          fecha_inicio: string | null
          id: string | null
          monto: number | null
          tasa_anual: number | null
          titular: string | null
          total_cuotas: number | null
          total_pagado: number | null
          user_id: string | null
        }
        Relationships: []
      }
      v_deudas_saldos: {
        Row: {
          created_at: string | null
          descripcion: string | null
          estado: string | null
          fecha: string | null
          id: string | null
          monto: number | null
          persona: string | null
          saldo_pendiente: number | null
          tipo: string | null
          total_abonado: number | null
          user_id: string | null
        }
        Relationships: []
      }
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
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

