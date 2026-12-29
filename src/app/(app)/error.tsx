"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="bg-zinc-900 border-zinc-800 max-w-md mx-auto mt-16">
      <CardContent className="py-8 text-center space-y-4">
        <AlertTriangle size={28} className="text-red-400 mx-auto" />
        <p className="text-red-400 text-sm">No se pudo cargar la página.</p>
        <Button
          variant="outline"
          size="sm"
          onClick={reset}
          className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
        >
          Reintentar
        </Button>
      </CardContent>
    </Card>
  );
}
