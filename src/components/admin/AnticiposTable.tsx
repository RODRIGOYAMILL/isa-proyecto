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

interface Anticipo {
  id: string;
  numero_anticipo: string;
  nit: string;
  razon_social: string | null;
  codigo_ramo: string | null;
  fecha_anticipo: string;
  monto: number;
  moneda: string;
  estado: string;
  descripcion: string | null;
}

export const AnticiposTable = () => {
  const [anticipos, setAnticipos] = useState<Anticipo[]>([]);
  const [filteredAnticipos, setFilteredAnticipos] = useState<Anticipo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [estadoFilter, setEstadoFilter] = useState<string>("todos");
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const { toast } = useToast();

  useEffect(() => {
    fetchAnticipos();
  }, []);

  useEffect(() => {
    filterAnticipos();
  }, [searchTerm, estadoFilter, dateFrom, dateTo, anticipos]);

  const fetchAnticipos = async () => {
    try {
      setLoading(true);
      const res = await api.listAnticipos({ page: 1, pageSize: 5000 });
      setAnticipos((res.items || []) as any);
    } catch (error) {
      console.error("Error fetching anticipos:", error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los anticipos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filterAnticipos = () => {
    let filtered = [...anticipos];

    // Filtro de búsqueda
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.numero_anticipo?.toLowerCase().includes(term) ||
          a.nit?.toLowerCase().includes(term) ||
          a.razon_social?.toLowerCase().includes(term)
      );
    }

    // Filtro por estado
    if (estadoFilter !== "todos") {
      filtered = filtered.filter((a) => a.estado === estadoFilter);
    }

    // Filtro por rango de fechas
    if (dateFrom) {
      filtered = filtered.filter((a) => new Date(a.fecha_anticipo) >= dateFrom);
    }
    if (dateTo) {
      filtered = filtered.filter((a) => new Date(a.fecha_anticipo) <= dateTo);
    }

    setFilteredAnticipos(filtered);
  };

  const getEstadoBadge = (estado: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline" }> = {
      emitida: { variant: "outline" },
      "aprobado recepcion": { variant: "default" },
      contabilizada: { variant: "secondary" },
      rechazada: { variant: "destructive" },
      aplicado: { variant: "secondary" },
    };
    const config = variants[estado] || { variant: "outline" };
    return <Badge variant={config.variant}>{estado}</Badge>;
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
              <SelectItem value="aplicado">Aplicado</SelectItem>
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
                <TableHead>N° Anticipo</TableHead>
                <TableHead>NIT</TableHead>
                <TableHead>Razón Social</TableHead>
                <TableHead>Ramo</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Descripción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAnticipos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    No se encontraron anticipos
                  </TableCell>
                </TableRow>
              ) : (
                filteredAnticipos.map((anticipo) => (
                  <TableRow key={anticipo.id}>
                    <TableCell className="font-medium">{anticipo.numero_anticipo}</TableCell>
                    <TableCell>{anticipo.nit}</TableCell>
                    <TableCell>{anticipo.razon_social || "N/A"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{anticipo.codigo_ramo || "N/A"}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {format(new Date(anticipo.fecha_anticipo), "dd/MM/yyyy")}
                    </TableCell>
                    <TableCell className="font-medium">
                      {anticipo.moneda} {anticipo.monto.toLocaleString()}
                    </TableCell>
                    <TableCell>{getEstadoBadge(anticipo.estado)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                      {anticipo.descripcion || "N/A"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Contador de resultados */}
      <p className="text-sm text-muted-foreground">
        Mostrando {filteredAnticipos.length} de {anticipos.length} anticipos
      </p>
    </div>
  );
};
