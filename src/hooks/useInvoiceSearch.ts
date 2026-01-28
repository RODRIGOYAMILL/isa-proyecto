import { useState, useCallback } from "react";
import { api } from "@/lib/api";
import { z } from "zod";

// Validation schemas
const searchFiltersSchema = z.object({
  numero_factura: z.string().optional(),
  estado: z.enum(["emitida", "aprobado recepcion", "contabilizada", "rechazada", ""]).optional(),
  fecha_desde: z.string().optional(),
  fecha_hasta: z.string().optional(),
  monto_min: z.number().min(0).optional(),
  monto_max: z.number().min(0).optional(),
});

export type SearchFilters = z.infer<typeof searchFiltersSchema>;

export interface InvoiceResult {
  id: number;
  numero_documento: string;
  numero_factura: number | null;
  nit: string;
  razon_social: string;
  importe: number;
  moneda: string | null;
  estado: string | null;
  fecha_documento: string;
  fecha_contabilizacion: string;
  fecha_compensacion: string | null;
  texto: string | null;
}

export function useInvoiceSearch(userNit: string) {
  const [results, setResults] = useState<InvoiceResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);

  const search = useCallback(async (filters: SearchFilters) => {
    // Validate filters
    const validation = searchFiltersSchema.safeParse(filters);
    if (!validation.success) {
      setError("Filtros inválidos");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      if (!userNit) throw new Error('NIT requerido');
      const res = await api.searchProveedores({
        nit: userNit,
        numero_factura: filters.numero_factura,
        estado: filters.estado,
        fecha_desde: filters.fecha_desde,
        fecha_hasta: filters.fecha_hasta,
        monto_min: filters.monto_min,
        monto_max: filters.monto_max,
      });
      setResults((res.items || []) as any);
      setTotalCount(res.total || 0);
    } catch (err) {
      setError("Error al buscar facturas");
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, [userNit]);

  const clearResults = useCallback(() => {
    setResults([]);
    setError(null);
    setTotalCount(0);
  }, []);

  return {
    results,
    isLoading,
    error,
    totalCount,
    search,
    clearResults,
  };
}
