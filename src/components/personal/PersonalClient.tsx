"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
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
import { Plus, Users } from "lucide-react";

const schema = z.object({
  nombre: z.string().min(2, "Mínimo 2 caracteres"),
  rol: z.enum(["oficial", "maestro_obra", "contratista", "otro"]),
  presupuesto_inicial: z.coerce.number().min(0).optional(),
  obra_id: z.string().min(1, "Selecciona una obra"),
});
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

const COP = (n: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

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
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const form = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormOutput) {
    setLoading(true);
    const { data: nuevo } = await supabase
      .from("personal")
      .insert(data)
      .select()
      .single();
    if (nuevo) setPersonal((prev) => [...prev, nuevo]);
    setLoading(false);
    setOpen(false);
    form.reset();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={<Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />}
          >
            <Plus size={16} className="mr-2" /> Agregar trabajador
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
            <DialogHeader>
              <DialogTitle>Nuevo trabajador</DialogTitle>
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
                  <Select onValueChange={(v) => form.setValue("rol", v as any)}>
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
                <Select onValueChange={(v) => form.setValue("obra_id", v as string)}>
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
                {loading ? "Guardando..." : "Guardar trabajador"}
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {personal.map((p) => (
                  <TableRow key={p.id} className="border-zinc-800">
                    <TableCell className="text-white font-medium">{p.nombre}</TableCell>
                    <TableCell>
                      <Badge className={rolColor[p.rol]}>{rolLabel[p.rol]}</Badge>
                    </TableCell>
                    <TableCell className="text-zinc-300">
                      {p.presupuesto_inicial ? COP(p.presupuesto_inicial) : <span className="text-zinc-600">No definido</span>}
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
