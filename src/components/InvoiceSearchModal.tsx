import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Search, X, Filter, FileText, Calendar, DollarSign, Loader2, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { useInvoiceSearch, SearchFilters, InvoiceResult } from "@/hooks/useInvoiceSearch";

interface InvoiceSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  userNit: string;
  onSelectInvoice?: (invoice: InvoiceResult) => void;
}

export function InvoiceSearchModal({ isOpen, onClose, userNit, onSelectInvoice }: InvoiceSearchModalProps) {
  const { results, isLoading, error, totalCount, search, clearResults } = useInvoiceSearch(userNit);
  
  const [filters, setFilters] = useState<SearchFilters>({
    numero_factura: "",
    estado: "",
    fecha_desde: "",
    fecha_hasta: "",
    monto_min: undefined,
    monto_max: undefined,
  });

  const [showFilters, setShowFilters] = useState(false);

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setFilters({
        numero_factura: "",
        estado: "",
        fecha_desde: "",
        fecha_hasta: "",
        monto_min: undefined,
        monto_max: undefined,
      });
      clearResults();
      setShowFilters(false);
    }
  }, [isOpen, clearResults]);

  // Auto-search on open
  useEffect(() => {
    if (isOpen && userNit) {
      search({});
    }
  }, [isOpen, userNit, search]);

  const handleSearch = () => {
    search(filters);
  };

  const handleClearFilters = () => {
    setFilters({
      numero_factura: "",
      estado: "",
      fecha_desde: "",
      fecha_hasta: "",
      monto_min: undefined,
      monto_max: undefined,
    });
    search({});
  };

  const getStatusConfig = (status: string | null) => {
    switch (status?.toLowerCase()) {
      case "emitida":
        return { color: "bg-blue-500/10 text-blue-500 border-blue-500/20", icon: FileText, label: "Emitida" };
      case "aprobado recepcion":
        return { color: "bg-warning/10 text-warning border-warning/20", icon: Clock, label: "Aprobado" };
      case "contabilizada":
        return { color: "bg-success/10 text-success border-success/20", icon: CheckCircle, label: "Contabilizada" };
      case "rechazada":
        return { color: "bg-error/10 text-error border-error/20", icon: AlertCircle, label: "Rechazada" };
      default:
        return { color: "bg-muted text-muted-foreground", icon: FileText, label: status || "Abierta" };
    }
  };

  const formatCurrency = (amount: number, currency: string | null) => {
    const symbol = currency === "PEN" ? "S/" : "Bs";
    return `${symbol} ${amount.toLocaleString("es-BO", { minimumFractionDigits: 2 })}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("es-BO", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const activeFiltersCount = Object.values(filters).filter(v => v !== "" && v !== undefined).length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <Search className="w-5 h-5 text-primary" />
            Búsqueda Avanzada de Facturas
          </DialogTitle>
        </DialogHeader>

        <div className="px-4 space-y-3">
          {/* Quick search */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por número..."
                value={filters.numero_factura}
                onChange={(e) => setFilters(prev => ({ ...prev, numero_factura: e.target.value }))}
                className="pl-9"
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowFilters(!showFilters)}
              className={activeFiltersCount > 0 ? "border-primary text-primary" : ""}
            >
              <Filter className="w-4 h-4" />
              {activeFiltersCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </Button>
            <Button onClick={handleSearch} disabled={isLoading}>
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Buscar"}
            </Button>
          </div>

          {/* Advanced filters */}
          {showFilters && (
            <div className="p-3 bg-muted/50 rounded-lg space-y-3 animate-in slide-in-from-top-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Estado</Label>
                  <Select
                    value={filters.estado}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, estado: value as SearchFilters["estado"] }))}
                  >
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Todos</SelectItem>
                      <SelectItem value="emitida">Emitida</SelectItem>
                      <SelectItem value="aprobado recepcion">Aprobado Recepción</SelectItem>
                      <SelectItem value="contabilizada">Contabilizada</SelectItem>
                      <SelectItem value="rechazada">Rechazada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Desde
                  </Label>
                  <Input
                    type="date"
                    value={filters.fecha_desde}
                    onChange={(e) => setFilters(prev => ({ ...prev, fecha_desde: e.target.value }))}
                    className="h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Hasta
                  </Label>
                  <Input
                    type="date"
                    value={filters.fecha_hasta}
                    onChange={(e) => setFilters(prev => ({ ...prev, fecha_hasta: e.target.value }))}
                    className="h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs flex items-center gap-1">
                    <DollarSign className="w-3 h-3" /> Monto mín.
                  </Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={filters.monto_min ?? ""}
                    onChange={(e) => setFilters(prev => ({ ...prev, monto_min: e.target.value ? Number(e.target.value) : undefined }))}
                    className="h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs flex items-center gap-1">
                    <DollarSign className="w-3 h-3" /> Monto máx.
                  </Label>
                  <Input
                    type="number"
                    placeholder="Sin límite"
                    value={filters.monto_max ?? ""}
                    onChange={(e) => setFilters(prev => ({ ...prev, monto_max: e.target.value ? Number(e.target.value) : undefined }))}
                    className="h-9"
                  />
                </div>
              </div>

              <Button variant="ghost" size="sm" onClick={handleClearFilters} className="w-full">
                <X className="w-3 h-3 mr-1" /> Limpiar filtros
              </Button>
            </div>
          )}
        </div>

        <Separator className="my-2" />

        {/* Results */}
        <div className="flex-1 min-h-0 px-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-error/10 text-error rounded-lg mb-3">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin mb-2" />
              <p className="text-sm">Buscando facturas...</p>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <FileText className="w-12 h-12 mb-3 opacity-50" />
              <p className="font-medium">No se encontraron facturas</p>
              <p className="text-sm">Intenta ajustar los filtros de búsqueda</p>
            </div>
          ) : (
            <>
              <p className="text-xs text-muted-foreground mb-2">
                {totalCount} resultado{totalCount !== 1 ? "s" : ""} encontrado{totalCount !== 1 ? "s" : ""}
              </p>
              <ScrollArea className="h-[300px]">
                <div className="space-y-2 pr-2">
                  {results.map((invoice) => {
                    const statusConfig = getStatusConfig(invoice.estado);
                    const StatusIcon = statusConfig.icon;
                    
                    return (
                      <button
                        key={invoice.id}
                        onClick={() => onSelectInvoice?.(invoice)}
                        className="w-full p-3 bg-card border rounded-lg hover:border-primary/50 hover:shadow-sm transition-all text-left group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-foreground">
                                #{invoice.numero_factura || invoice.numero_documento}
                              </span>
                              <Badge className={`${statusConfig.color} text-xs px-1.5 py-0`}>
                                <StatusIcon className="w-3 h-3 mr-1" />
                                {statusConfig.label}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {invoice.texto || "Sin descripción"}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {formatDate(invoice.fecha_documento)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-foreground">
                              {formatCurrency(invoice.importe, invoice.moneda)}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </>
          )}
        </div>

        <div className="p-4 pt-2 border-t">
          <Button variant="outline" onClick={onClose} className="w-full">
            Cerrar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
