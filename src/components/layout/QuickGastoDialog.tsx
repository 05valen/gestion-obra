"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { categoriaHogarEnum, categoriaHogarLabel, metodoPagoEnum, metodoPagoLabel, pagadorHogarEnum, parseForInsert } from "@/lib/schemas";
import { gastoHogarSchema } from "@/lib/schemas";
import { hoyLocal } from "@/lib/format";
import { uploadDocumento } from "@/lib/storage";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Camera } from "lucide-react";

const quickSchema = z.object({
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  categoria: categoriaHogarEnum,
  metodo_pago: metodoPagoEnum,
  pagado_por: pagadorHogarEnum,
  descripcion: z.string().optional(),
  fecha: z.string().optional(),
});
type QuickInput = z.input<typeof quickSchema>;
type QuickOutput = z.output<typeof quickSchema>;

export default function QuickGastoDialog({ onSaved }: { onSaved?: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [foto, setFoto] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  const form = useForm<QuickInput, unknown, QuickOutput>({
    resolver: zodResolver(quickSchema),
    defaultValues: { pagado_por: "Valentina" },
  });

  async function onSubmit(data: QuickOutput) {
    setLoading(true);
    try {
      let comprobante_url: string | null = null;
      if (foto) comprobante_url = await uploadDocumento(foto, "hogar");
      const row = parseForInsert(gastoHogarSchema, {
        ...data,
        descripcion: data.descripcion?.trim() || categoriaHogarLabel[data.categoria],
        fecha: data.fecha || hoyLocal(),
        comprobante_url,
      });
      const { error } = await supabase.from("gastos_hogar").insert(row);
      if (error) throw error;
      toast.success("Gasto registrado");
      setOpen(false);
      setFoto(null);
      form.reset();
      onSaved?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            aria-label="Registrar gasto del hogar"
            className="flex items-center justify-center w-14 h-14 rounded-full bg-yellow-500 hover:bg-yellow-400 text-black shadow-lg shadow-black/40"
          />
        }
      >
        <Plus size={26} />
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white max-w-sm">
        <DialogHeader>
          <DialogTitle>Gasto del hogar</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3 mt-2">
          <div className="space-y-1">
            <Label className="text-zinc-300">Monto ($)</Label>
            <Input
              type="number" inputMode="numeric" autoFocus placeholder="50000"
              {...form.register("monto")}
              className="bg-zinc-800 border-zinc-700 text-white text-lg h-12"
            />
            {form.formState.errors.monto && (
              <p className="text-red-400 text-xs">{form.formState.errors.monto.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label className="text-zinc-300">Categoría</Label>
            <Select onValueChange={(v) => form.setValue("categoria", v as z.infer<typeof categoriaHogarEnum>)}>
              <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white h-11">
                <SelectValue placeholder="Seleccionar..." />
              </SelectTrigger>
              <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                {Object.entries(categoriaHogarLabel).map(([k, l]) => (
                  <SelectItem key={k} value={k}>{l}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.categoria && (
              <p className="text-red-400 text-xs">{form.formState.errors.categoria.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-zinc-300">Método de pago</Label>
              <Select onValueChange={(v) => form.setValue("metodo_pago", v as z.infer<typeof metodoPagoEnum>)}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white h-11">
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                  {Object.entries(metodoPagoLabel).map(([k, l]) => (
                    <SelectItem key={k} value={k}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.metodo_pago && (
                <p className="text-red-400 text-xs">{form.formState.errors.metodo_pago.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">¿Quién pagó?</Label>
              <Select defaultValue="Valentina" onValueChange={(v) => form.setValue("pagado_por", v as z.infer<typeof pagadorHogarEnum>)}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white h-11">
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectItem value="Valentina">Valentina</SelectItem>
                  <SelectItem value="Daniel">Daniel</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-zinc-300">Descripción (opcional)</Label>
              <Input
                placeholder="Mercado del sábado"
                {...form.register("descripcion")}
                className="bg-zinc-800 border-zinc-700 text-white h-11"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Fecha</Label>
              <Input
                type="date" defaultValue={hoyLocal()}
                {...form.register("fecha")}
                className="bg-zinc-800 border-zinc-700 text-white h-11"
              />
            </div>
          </div>

          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              capture="environment"
              className="hidden"
              onChange={(e) => setFoto(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 text-sm text-zinc-400 hover:text-yellow-400 transition-colors"
            >
              <Camera size={16} />
              {foto ? `Foto: ${foto.name}` : "Adjuntar foto o recibo (opcional)"}
            </button>
          </div>

          <Button
            type="submit" disabled={loading}
            className="w-full h-12 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold text-base"
          >
            {loading ? "Guardando..." : "Guardar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
