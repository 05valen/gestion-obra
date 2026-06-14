"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HardHat, LogIn } from "lucide-react";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError("Correo o contraseña incorrectos.");
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="bg-yellow-500 rounded-2xl p-4 mb-4">
            <HardHat size={36} className="text-black" />
          </div>
          <h1 className="text-2xl font-bold text-white">Gestión de Obra</h1>
          <p className="text-zinc-500 text-sm mt-1">Acceso de administrador</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label className="text-zinc-300 text-sm">Correo electrónico</Label>
            <Input
              type="email"
              placeholder="admin@obra.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="bg-zinc-900 border-zinc-700 text-white placeholder:text-zinc-600 h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-zinc-300 text-sm">Contraseña</Label>
            <Input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="bg-zinc-900 border-zinc-700 text-white placeholder:text-zinc-600 h-11"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm text-center">{error}</p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold text-base"
          >
            {loading ? (
              "Ingresando..."
            ) : (
              <>
                <LogIn size={18} className="mr-2" />
                Ingresar
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
