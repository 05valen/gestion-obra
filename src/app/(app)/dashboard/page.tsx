import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Receipt, Users, Banknote, TrendingUp } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-zinc-400 text-sm mt-1">Resumen general de la obra</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm text-zinc-400">Total Materiales</CardTitle>
            <Package size={18} className="text-yellow-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">$0</p>
            <p className="text-xs text-zinc-500 mt-1">0 compras registradas</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm text-zinc-400">Gastos Admin.</CardTitle>
            <Receipt size={18} className="text-blue-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">$0</p>
            <p className="text-xs text-zinc-500 mt-1">0 gastos registrados</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm text-zinc-400">Total Nómina</CardTitle>
            <Banknote size={18} className="text-green-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">$0</p>
            <p className="text-xs text-zinc-500 mt-1">0 pagos realizados</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm text-zinc-400">Avance Físico</CardTitle>
            <TrendingUp size={18} className="text-purple-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">0%</p>
            <p className="text-xs text-zinc-500 mt-1">Sin registros aún</p>
          </CardContent>
        </Card>
      </div>

      {/* Personal summary */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="flex flex-row items-center gap-2">
          <Users size={18} className="text-yellow-400" />
          <CardTitle className="text-white text-base">Personal en Obra</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-zinc-500 text-sm">No hay personal registrado aún.</p>
        </CardContent>
      </Card>
    </div>
  );
}
