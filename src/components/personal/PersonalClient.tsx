"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { Personal } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Pencil, Plus, Power, Users } from "lucide-react";
import { COP } from "@/lib/format";
import { toast } from "@/lib/toast";

const schema = z.object({
  nombre: z.string().min(2, "Mínimo 2 caracteres"),
  rol: z.enum(["oficial", "maestro_obra", "contratista", "otro"]),
  presupuesto_inicial: z.coerce.number().min(0).optional(),
  obra_id: z.string().min(1, "Selecciona una obra"),
});
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

const rolLabel: Record<string, string> = {
  oficial: "Oficial",
  maestro_obra: "Maestro de obra",
  contratista: "Contratista",
  otro: "Otro",
};

const rolColor: Record<string, string> = {
  oficial: "bg-blue-800 text-white",
  maestro_obra: "bg-yellow-700 text-white",
  contratista: "bg-purple-800 text-white",
  otro: "bg-zinc-700 text-white",
};

export default function PersonalClient({
  personal: initialPersonal,
  obras,
}: {
  personal: Personal[];
  obras: { id: string; nombre: string }[];
}) {
  const [personal, setPersonal] = useState<Personal[]>(initialPersonal);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Personal | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const form = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(schema) });

  function abrirEditar(p: Personal) {
    setEditing(p);
    form.reset({
      nombre: p.nombre,
      rol: (p.rol as FormOutput["rol"]) ?? "otro",
      presupuesto_inicial: p.presupuesto_inicial ?? undefined,
      obra_id: p.obra_id ?? "",
    });
    setOpen(true);
  }

  function cerrarDialog(v: boolean) {
    setOpen(v);
    if (!v) {
      setEditing(null);
      form.reset();
    }
  }

  async function onSubmit(data: FormOutput) {
    setLoading(true);
    const q = editing
      ? supabase.from("personal").update(data).eq("id", editing.id).select().single()
      : supabase.from("personal").insert(data).select().single();
    const { data: nuevo } = await q;
    if (nuevo) {
      setPersonal((prev) =>
        editing ? prev.map((x) => (x.id === editing.id ? nuevo : x)) : [...prev, nuevo]
      );
    }
    setLoading(false);
    cerrarDialog(false);
  }

  async function toggleActivo(p: Personal) {
    const { error } = await supabase.from("personal").update({ activo: !p.activo }).eq("id", p.id);
    if (error) {
      toast.error("No se pudo actualizar: " + error.message);
      return;
    }
    setPersonal((prev) => prev.map((x) => (x.id === p.id ? { ...x, activo: !p.activo } : x)));
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={cerrarDialog}>
          <DialogTrigger
            render={<Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />}
          >
            <Plus size={16} className="mr-2" /> Agregar trabajador
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar trabajador" : "Nuevo trabajador"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
              <div className="space-y-1">
                <Label className="text-zinc-300">Nombre completo</Label>
                <Input
                  placeholder="Juan García"
                  {...form.register("nombre")}
                  className="bg-zinc-800 border-zinc-700 text-white"
                />
                {form.formState.errors.nombre && (
                  <p className="text-red-400 text-xs">{form.formState.errors.nombre.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-zinc-300">Rol</Label>
                  <Select value={useWatch({ control: form.control, name: "rol" }) || null} onValueChange={(v) => form.setValue("rol", v as FormOutput["rol"])}>
                    <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                      <SelectItem value="oficial">Oficial</SelectItem>
                      <SelectItem value="maestro_obra">Maestro de obra</SelectItem>
                      <SelectItem value="contratista">Contratista</SelectItem>
                      <SelectItem value="otro">Otro</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.formState.errors.rol && (
                    <p className="text-red-400 text-xs">{form.formState.errors.rol.message}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <Label className="text-zinc-300">Presupuesto acordado ($)</Label>
                  <Input
                    type="number"
                    placeholder="2000000"
                    {...form.register("presupuesto_inicial")}
                    className="bg-zinc-800 border-zinc-700 text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-zinc-300">Obra</Label>
                <Select value={useWatch({ control: form.control, name: "obra_id" }) || null} onValueChange={(v) => form.setValue("obra_id", v as string)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                    <SelectValue placeholder="Seleccionar obra..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                    {obras.map((o) => (
                      <SelectItem key={o.id} value={o.id}>{o.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.obra_id && (
                  <p className="text-red-400 text-xs">{form.formState.errors.obra_id.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold"
              >
                {loading ? "Guardando..." : editing ? "Guardar cambios" : "Guardar trabajador"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="flex flex-row items-center gap-2">
          <Users size={18} className="text-yellow-400" />
          <CardTitle className="text-white text-base">
            {personal.length} trabajador{personal.length !== 1 ? "es" : ""} registrado{personal.length !== 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {personal.length === 0 ? (
            <p className="text-zinc-500 text-sm px-6 py-8 text-center">
              Aún no hay trabajadores. Agrega el primero.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800 hover:bg-transparent">
                  <TableHead className="text-zinc-400">Nombre</TableHead>
                  <TableHead className="text-zinc-400">Rol</TableHead>
                  <TableHead className="text-zinc-400">Presupuesto acordado</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {personal.map((p) => (
                  <TableRow key={p.id} className={`border-zinc-800 ${!p.activo ? "opacity-40" : ""}`}>
                    <TableCell className="text-white font-medium">{p.nombre}</TableCell>
                    <TableCell>
                      <Badge className={rolColor[p.rol ?? "otro"]}>{rolLabel[p.rol ?? "otro"]}</Badge>
                    </TableCell>
                    <TableCell className="text-zinc-300">
                      {p.presupuesto_inicial ? COP(p.presupuesto_inicial) : <span className="text-zinc-600">No definido</span>}
                    </TableCell>
                    <TableCell className="sticky right-0 bg-zinc-900">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => abrirEditar(p)}
                          title="Editar"
                          className="text-zinc-600 hover:text-yellow-400 transition-colors"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => toggleActivo(p)}
                          title={p.activo ? "Desactivar" : "Reactivar"}
                          className={`transition-colors ${p.activo ? "text-zinc-600 hover:text-red-400" : "text-zinc-600 hover:text-green-400"}`}
                        >
                          <Power size={15} />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
