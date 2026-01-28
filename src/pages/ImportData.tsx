import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { toast } from "sonner";
import * as XLSX from 'xlsx';
import { Upload, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

interface ExcelRow {
  usuario: string;
  nit: string;
  razon_social: string;
  fecha_documento: string;
  fecha_contabilizacion: string;
  fecha_compensacion: string;
  numero_documento: string;
  importe_moneda_doc: string;
  moneda_documento: string;
  texto: string;
  codigo_ramo: string;
}

function parseDate(dateStr: string | number): string | null {
  if (!dateStr) return null;
  
  // If it's an Excel serial date
  if (typeof dateStr === 'number') {
    const date = XLSX.SSF.parse_date_code(dateStr);
    return `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
  }
  
  // If it's a string in MM/DD/YY format
  const parts = String(dateStr).split('/');
  if (parts.length !== 3) return null;
  
  const month = parts[0].padStart(2, '0');
  const day = parts[1].padStart(2, '0');
  const year = parseInt(parts[2]) < 50 ? `20${parts[2]}` : `19${parts[2]}`;
  
  return `${year}-${month}-${day}`;
}

function parseNumber(numStr: string | number): number {
  if (typeof numStr === 'number') return numStr;
  if (!numStr) return 0;
  return parseFloat(String(numStr).replace(/,/g, ''));
}

export default function ImportData() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<{
    total: number;
    processed: number;
    errors: number;
  }>({ total: 0, processed: 0, errors: 0 });

  // In SQL Server version, access is controlled from the backend (ADMIN_NITS) or by network.
  useEffect(() => {
    // Keep this page available; you can still route-guard it if you want.
  }, [navigate]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setStatus({ total: 0, processed: 0, errors: 0 });
    }
  };

  const processExcel = async () => {
    if (!file) {
      toast.error("Por favor selecciona un archivo Excel");
      return;
    }

    setIsLoading(true);
    
    try {
      // Read file
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

      // Find header row (contains "Acreedor", "Nombre 1", etc.)
      let headerRowIndex = -1;
      for (let i = 0; i < jsonData.length; i++) {
        const row = jsonData[i] as any[];
        if (row.some((cell: any) => String(cell).includes('Acreedor') || String(cell).includes('Nombre del usuario'))) {
          headerRowIndex = i;
          break;
        }
      }

      if (headerRowIndex === -1) {
        toast.error("No se encontró la fila de encabezados en el Excel");
        setIsLoading(false);
        return;
      }

      const headers = jsonData[headerRowIndex] as string[];
      const dataRows = jsonData.slice(headerRowIndex + 1) as any[][];

      // Map column indices
      const colMap = {
        nit: headers.findIndex(h => String(h).includes('Acreedor')),
        razon_social: headers.findIndex(h => String(h).includes('Nombre 1')),
        fecha_documento: headers.findIndex(h => String(h).includes('Fecha de documento')),
        fecha_contabilizacion: headers.findIndex(h => String(h).includes('Fe.contabilización')),
        fecha_compensacion: headers.findIndex(h => String(h).includes('Fecha compensación')),
        numero_documento: headers.findIndex(h => String(h).includes('Nº documento')),
        importe: headers.findIndex(h => String(h).includes('Importe en moneda doc')),
        moneda: headers.findIndex(h => String(h).includes('Moneda del documento')),
        texto: headers.findIndex(h => String(h).includes('Texto')),
        codigo_ramo: headers.findIndex(h => String(h).includes('Ramo')),
      };

      // Process rows - prepare data for edge function
      const validRows = dataRows
        .filter(row => {
          const nit = row[colMap.nit];
          const numeroDoc = row[colMap.numero_documento];
          return nit && String(nit).trim() !== '' && numeroDoc && String(numeroDoc).trim() !== '';
        })
        .map(row => {
          const nit = String(row[colMap.nit] || '').trim();
          return {
            nit,
            razon_social: String(row[colMap.razon_social] || '').trim() || undefined,
            numero_documento: String(row[colMap.numero_documento] || '').trim(),
            fecha_documento: String(row[colMap.fecha_documento] || ''),
            fecha_contabilizacion: String(row[colMap.fecha_contabilizacion] || ''),
            fecha_compensacion: String(row[colMap.fecha_compensacion] || ''),
            importe_moneda_doc: String(row[colMap.importe] || '0'),
            moneda_documento: String(row[colMap.moneda] || 'BOB').trim(),
            texto: row[colMap.texto] ? String(row[colMap.texto]).trim() : undefined,
            codigo_ramo: row[colMap.codigo_ramo] ? String(row[colMap.codigo_ramo]).trim() : undefined,
          };
        });

      if (validRows.length === 0) {
        toast.error('No se encontraron registros válidos en el archivo');
        setIsLoading(false);
        return;
      }

      setStatus({ total: validRows.length, processed: 0, errors: 0 });

      const result = await api.importExcelData(validRows.map(r => ({
        ...r,
        fecha_documento: parseDate(r.fecha_documento),
        fecha_contabilizacion: parseDate(r.fecha_contabilizacion),
        fecha_compensacion: parseDate(r.fecha_compensacion),
        importe: parseNumber(r.importe_moneda_doc),
        estado: 'Abierta'
      })));

      if (result.success) {
        toast.success(`¡Importación exitosa! ${result.count || 0} registros importados`);
        setStatus({ total: validRows.length, processed: result.count || 0, errors: 0 });
      } else {
        toast.warning('Importación completada con advertencias');
        setStatus({ total: validRows.length, processed: result.count || 0, errors: result.errors?.length || 0 });
      }

    } catch (error) {
      console.log("Excel processing failed");
      toast.error("Error al procesar el archivo Excel");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 p-8">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-6 w-6" />
              Importar Datos desde Excel
            </CardTitle>
            <CardDescription>
              Carga el archivo Excel con los datos de proveedores para importarlos a la base de datos
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                  id="excel-upload"
                  disabled={isLoading}
                />
                <label
                  htmlFor="excel-upload"
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  <Upload className="h-12 w-12 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    {file ? file.name : 'Haz clic para seleccionar un archivo Excel'}
                  </p>
                </label>
              </div>

              {file && (
                <Button
                  onClick={processExcel}
                  disabled={isLoading}
                  className="w-full"
                  size="lg"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Procesando...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Importar Datos
                    </>
                  )}
                </Button>
              )}
            </div>

            {status.total > 0 && (
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Total de registros:</span>
                      <span className="text-sm">{status.total}</span>
                    </div>
                    <div className="flex justify-between items-center text-green-600">
                      <span className="text-sm font-medium flex items-center gap-1">
                        <CheckCircle className="h-4 w-4" />
                        Procesados:
                      </span>
                      <span className="text-sm">{status.processed}</span>
                    </div>
                    {status.errors > 0 && (
                      <div className="flex justify-between items-center text-red-600">
                        <span className="text-sm font-medium flex items-center gap-1">
                          <AlertCircle className="h-4 w-4" />
                          Errores:
                        </span>
                        <span className="text-sm">{status.errors}</span>
                      </div>
                    )}
                    <div className="mt-4">
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all duration-300"
                          style={{
                            width: `${(status.processed / status.total) * 100}%`
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
