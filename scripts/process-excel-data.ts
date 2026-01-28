import sql from "mssql";
import dotenv from "dotenv";

dotenv.config();

const dbConfig: sql.config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER!,
  database: process.env.DB_NAME!,
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};


// Parse date from MM/DD/YY format to YYYY-MM-DD
function parseDate(dateStr: string): string | null {
  if (!dateStr) return null;
  const parts = dateStr.split('/');
  if (parts.length !== 3) return null;
  
  const month = parts[0].padStart(2, '0');
  const day = parts[1].padStart(2, '0');
  const year = parseInt(parts[2]) < 50 ? `20${parts[2]}` : `19${parts[2]}`;
  
  return `${year}-${month}-${day}`;
}

// Clean numeric value (remove commas and convert)
function parseNumber(numStr: string): number {
  if (!numStr) return 0;
  return parseFloat(numStr.replace(/,/g, ''));
}

// Excel data structure
interface ExcelRow {
  usuario: string;
  nit: string;
  razon_social: string;
  condiciones_pago: string;
  referencia: string;
  fecha_documento: string;
  fecha_contabilizacion: string;
  fecha_compensacion: string;
  fecha_pago: string;
  codigo_ramo: string;
  bloqueo_pago: string;
  via_pago: string;
  indicador_cme: string;
  simbolo_vencimiento: string;
  numero_documento: string;
  clase_documento: string;
  asignacion: string;
  moneda_documento: string;
  importe_moneda_doc: string;
  importe_ml2: string;
  importe_moneda_local: string;
  moneda_local: string;
  doc_compensacion: string;
  texto: string;
  anulado_con: string;
  sociedad: string;
  documento_compras: string;
  cuenta_mayor: string;
}

// Raw data extracted from Excel (lines 14-1272)
const excelData: ExcelRow[] = [
  // Data starts here - each line from the Excel
  {
    usuario: "RROJASB", nit: "90940611", razon_social: "JOAQUIN VALDEZ VARGAS",
    condiciones_pago: "", referencia: "", fecha_documento: "10/2/25",
    fecha_contabilizacion: "10/2/25", fecha_compensacion: "10/2/25",
    fecha_pago: "10/2/25", codigo_ramo: "0001", bloqueo_pago: "",
    via_pago: "T", indicador_cme: "", simbolo_vencimiento: "",
    numero_documento: "800015916", clase_documento: "KT", asignacion: "",
    moneda_documento: "BOB", importe_moneda_doc: "250.00",
    importe_ml2: "35.92", importe_moneda_local: "250.00",
    moneda_local: "BOB", doc_compensacion: "800015916", texto: "",
    anulado_con: "", sociedad: "244", documento_compras: "",
    cuenta_mayor: "141310001"
  },
  // ... more rows would follow
];

export async function processAndInsertExcelData() {
  console.log(`Processing ${excelData.length} rows from Excel...`);
  
  const records = excelData.map(row => ({
    nit: row.nit,
    razon_social: row.razon_social,
    email: `${row.nit}@provider.internal`, // Generate email from NIT
    numero_documento: row.numero_documento,
    fecha_documento: parseDate(row.fecha_documento),
    fecha_contabilizacion: parseDate(row.fecha_contabilizacion),
    fecha_compensacion: parseDate(row.fecha_compensacion) || null,
    importe: parseNumber(row.importe_moneda_doc),
    moneda: row.moneda_documento || 'BOB',
    texto: row.texto || null,
    estado: 'Abierta', // Default state
    codigo_ramo: row.codigo_ramo || null,
    numero_factura: null, // No factura number in Excel
    user_id: null, // Will be set when user authenticates
  }));

  // Insert in batches of 100
  const batchSize = 100;
  let inserted = 0;
  
  for (let i = 0; i < records.length; i += batchSize) {
    const batch = records.slice(i, i + batchSize);
    const { error } = await supabase
      .from('proveedores_fbl1n')
      .insert(batch);
    
    if (error) {
      console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
      throw error;
    }
    
    inserted += batch.length;
    console.log(`Inserted ${inserted} of ${records.length} records`);
  }
  
  console.log('All data inserted successfully!');
  return { success: true, count: inserted };
}
