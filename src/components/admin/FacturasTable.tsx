import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Calendar } from "lucide-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

interface Factura {
  id: string;
  numero_factura: string;
  nit: string;
  razon_social: string | null;
  codigo_ramo: string | null;
  fecha_emision: string;
  fecha_vencimiento: string | null;
  monto_total: number;
  moneda: string;
  estado: string;
  descripcion: string | null;
}

export const FacturasTable = () => {
  const [facturas, setFacturas] = useState<Factura[]>([]);
  const [filteredFacturas, setFilteredFacturas] = useState<Factura[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [estadoFilter, setEstadoFilter] = useState<string>("todos");
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const { toast } = useToast();

  useEffect(() => {
    fetchFacturas();
  }, []);

  useEffect(() => {
    filterFacturas();
  }, [searchTerm, estadoFilter, dateFrom, dateTo, facturas]);

  const fetchFacturas = async () => {
    try {
      setLoading(true);
      const data = await api.listFacturas({ page: 1, pageSize: 1000 });
      setFacturas((data.items as any[]) || []);
    } catch (error) {
      console.error("Error fetching facturas:", error);
      toast({
        title: "Error",
        description: "No se pudieron cargar las facturas",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filterFacturas = () => {
    let filtered = [...facturas];

    // Filtro de búsqueda
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (f) =>
          f.numero_factura?.toLowerCase().includes(term) ||
          f.nit?.toLowerCase().includes(term) ||
          f.razon_social?.toLowerCase().includes(term)
      );
    }

    // Filtro por estado
    if (estadoFilter !== "todos") {
      filtered = filtered.filter((f) => f.estado === estadoFilter);
    }

    // Filtro por rango de fechas
    if (dateFrom) {
      filtered = filtered.filter((f) => new Date(f.fecha_emision) >= dateFrom);
    }
    if (dateTo) {
      filtered = filtered.filter((f) => new Date(f.fecha_emision) <= dateTo);
    }

    setFilteredFacturas(filtered);
  };

  const getEstadoBadge = (estado: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", className?: string }> = {
      emitida: { variant: "outline" },
      "aprobado recepcion": { variant: "default" },
      contabilizada: { variant: "secondary" },
      rechazada: { variant: "destructive" },
      pendiente: { variant: "outline" },
    };
    const config = variants[estado] || { variant: "outline" };
    return <Badge variant={config.variant} className={config.className}>{estado}</Badge>;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-48" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por número, NIT o razón social..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select value={estadoFilter} onValueChange={setEstadoFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="emitida">Emitida</SelectItem>
              <SelectItem value="aprobado recepcion">Aprobado Recepción</SelectItem>
              <SelectItem value="contabilizada">Contabilizada</SelectItem>
              <SelectItem value="rechazada">Rechazada</SelectItem>
              <SelectItem value="pendiente">Pendiente</SelectItem>
            </SelectContent>
          </Select>
          
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("w-[140px]", !dateFrom && "text-muted-foreground")}>
                <Calendar className="mr-2 h-4 w-4" />
                {dateFrom ? format(dateFrom, "dd/MM/yyyy") : "Desde"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={dateFrom}
                onSelect={setDateFrom}
                initialFocus
                className="pointer-events-auto"
              />
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("w-[140px]", !dateTo && "text-muted-foreground")}>
                <Calendar className="mr-2 h-4 w-4" />
                {dateTo ? format(dateTo, "dd/MM/yyyy") : "Hasta"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={dateTo}
                onSelect={setDateTo}
                initialFocus
                className="pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Tabla */}
      <div className="rounded-md border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N° Factura</TableHead>
                <TableHead>NIT</TableHead>
                <TableHead>Razón Social</TableHead>
                <TableHead>Ramo</TableHead>
                <TableHead>Fecha Emisión</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredFacturas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    No se encontraron facturas
                  </TableCell>
                </TableRow>
              ) : (
                filteredFacturas.map((factura) => (
                  <TableRow key={factura.id}>
                    <TableCell className="font-medium">{factura.numero_factura}</TableCell>
                    <TableCell>{factura.nit}</TableCell>
                    <TableCell>{factura.razon_social || "N/A"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{factura.codigo_ramo || "N/A"}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {format(new Date(factura.fecha_emision), "dd/MM/yyyy")}
                    </TableCell>
                    <TableCell className="text-sm">
                      {factura.fecha_vencimiento
                        ? format(new Date(factura.fecha_vencimiento), "dd/MM/yyyy")
                        : "N/A"}
                    </TableCell>
                    <TableCell className="font-medium">
                      {factura.moneda} {factura.monto_total.toLocaleString()}
                    </TableCell>
                    <TableCell>{getEstadoBadge(factura.estado)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Contador de resultados */}
      <p className="text-sm text-muted-foreground">
        Mostrando {filteredFacturas.length} de {facturas.length} facturas
      </p>
    </div>
  );
};
