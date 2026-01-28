import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Shield, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ProveedoresTable } from "@/components/admin/ProveedoresTable";
import { FacturasTable } from "@/components/admin/FacturasTable";
import { AnticiposTable } from "@/components/admin/AnticiposTable";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";

const Admin = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("proveedores");
  const [nitInput, setNitInput] = useState("");
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const { toast } = useToast();

  // In the SQL Server version, admin access is validated by NIT (ADMIN_NITS in backend .env)
  useEffect(() => {
    setIsCheckingAuth(false);
  }, []);

  const handleNitSubmit = async () => {
    if (!nitInput.trim()) {
      toast({
        title: "Error",
        description: "Por favor ingresa un NIT",
        variant: "destructive",
      });
      return;
    }

    setIsVerifying(true);

    try {
      const data = await api.adminVerify(nitInput);
      if (data?.isAdmin) {
        setIsAuthorized(true);
        toast({
          title: "Acceso autorizado",
          description: "Bienvenido al panel de administración",
        });
      } else {
        toast({
          title: "Acceso denegado",
          description: "NIT de administrador inválido (revisa ADMIN_NITS en el backend)",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Admin verification failed');
      toast({
        title: "Error",
        description: "No se pudo verificar el NIT. Intenta nuevamente.",
        variant: "destructive",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-border">
          <CardContent className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-border">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle>Panel de Administración</CardTitle>
                <CardDescription>Ingresa el NIT de administrador</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Input
                type="text"
                placeholder="Ingresa el NIT de administrador"
                value={nitInput}
                onChange={(e) => setNitInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleNitSubmit()}
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => navigate("/")}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver
              </Button>
              <Button
                className="flex-1"
                onClick={handleNitSubmit}
                disabled={!nitInput.trim() || isVerifying}
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Verificando...
                  </>
                ) : (
                  "Ingresar"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-6 px-4 max-w-7xl">
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="hover:bg-accent"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Panel de Administración</h1>
            <p className="text-muted-foreground">Gestiona proveedores, facturas y anticipos</p>
          </div>
        </div>

        <Card className="border-border">
          <CardHeader>
            <CardTitle>Gestión de Datos</CardTitle>
            <CardDescription>
              Visualiza y filtra la información de tu sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="proveedores">Proveedores</TabsTrigger>
                <TabsTrigger value="facturas">Facturas</TabsTrigger>
                <TabsTrigger value="anticipos">Anticipos</TabsTrigger>
              </TabsList>

              <TabsContent value="proveedores" className="mt-0">
                <ProveedoresTable />
              </TabsContent>

              <TabsContent value="facturas" className="mt-0">
                <FacturasTable />
              </TabsContent>

              <TabsContent value="anticipos" className="mt-0">
                <AnticiposTable />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Admin;
