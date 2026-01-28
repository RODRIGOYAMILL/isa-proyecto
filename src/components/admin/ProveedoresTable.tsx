import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Filter } from "lucide-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

interface Proveedor {
  id: number;
  nit: string;
  razon_social: string;
  email: string;
  codigo_ramo: string | null;
  numero_documento: string;
  fecha_documento: string;
  fecha_contabilizacion: string;
  importe: number;
  moneda: string;
  estado: string;
  texto: string | null;
}

export const ProveedoresTable = () => {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [filteredProveedores, setFilteredProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [estadoFilter, setEstadoFilter] = useState<string>("todos");
  const [ramoFilter, setRamoFilter] = useState<string>("todos");
  const { toast } = useToast();

  useEffect(() => {
    fetchProveedores();
  }, []);

  useEffect(() => {
    filterProveedores();
  }, [searchTerm, estadoFilter, ramoFilter, proveedores]);

  const fetchProveedores = async () => {
    try {
      setLoading(true);
      const res = await api.listProveedores({ page: 1, pageSize: 5000 });
      setProveedores((res.items || []) as any);
    } catch (error) {
      console.error("Error fetching proveedores:", error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los proveedores",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filterProveedores = () => {
    let filtered = [...proveedores];

    // Filtro de búsqueda (NIT, razón social, email)
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.nit?.toLowerCase().includes(term) ||
          p.razon_social?.toLowerCase().includes(term) ||
          p.email?.toLowerCase().includes(term) ||
          p.numero_documento?.toLowerCase().includes(term)
      );
    }

    // Filtro por estado
    if (estadoFilter !== "todos") {
      filtered = filtered.filter((p) => p.estado === estadoFilter);
    }

    // Filtro por ramo
    if (ramoFilter !== "todos") {
      filtered = filtered.filter((p) => p.codigo_ramo === ramoFilter);
    }

    setFilteredProveedores(filtered);
  };

  const getEstadoBadge = (estado: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      Abierta: "default",
      Cerrada: "secondary",
    };
    return <Badge variant={variants[estado] || "outline"}>{estado}</Badge>;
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
            placeholder="Buscar por NIT, razón social, email o número de documento..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select value={estadoFilter} onValueChange={setEstadoFilter}>
            <SelectTrigger className="w-[160px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="Abierta">Abierta</SelectItem>
              <SelectItem value="Cerrada">Cerrada</SelectItem>
            </SelectContent>
          </Select>
          <Select value={ramoFilter} onValueChange={setRamoFilter}>
            <SelectTrigger className="w-[160px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Ramo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="0001">0001</SelectItem>
              <SelectItem value="0002">0002</SelectItem>
              <SelectItem value="0003">0003</SelectItem>
              <SelectItem value="0004">0004</SelectItem>
              <SelectItem value="0005">0005</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabla */}
      <div className="rounded-md border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>NIT</TableHead>
                <TableHead>Razón Social</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Ramo</TableHead>
                <TableHead>N° Doc</TableHead>
                <TableHead>Fecha Doc</TableHead>
                <TableHead>Importe</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProveedores.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    No se encontraron proveedores
                  </TableCell>
                </TableRow>
              ) : (
                filteredProveedores.map((proveedor) => (
                  <TableRow key={proveedor.id}>
                    <TableCell className="font-medium">{proveedor.nit}</TableCell>
                    <TableCell>{proveedor.razon_social}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{proveedor.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{proveedor.codigo_ramo || "N/A"}</Badge>
                    </TableCell>
                    <TableCell>{proveedor.numero_documento}</TableCell>
                    <TableCell className="text-sm">
                      {format(new Date(proveedor.fecha_documento), "dd/MM/yyyy")}
                    </TableCell>
                    <TableCell className="font-medium">
                      {proveedor.moneda} {proveedor.importe.toLocaleString()}
                    </TableCell>
                    <TableCell>{getEstadoBadge(proveedor.estado)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Contador de resultados */}
      <p className="text-sm text-muted-foreground">
        Mostrando {filteredProveedores.length} de {proveedores.length} proveedores
      </p>
    </div>
  );
};
