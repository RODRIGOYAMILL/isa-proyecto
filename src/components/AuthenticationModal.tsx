import { useState, useEffect } from "react";
import { Shield, Mail, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useTheme } from "next-themes";
import logoLight from "@/assets/logo-light.jpg";
import logoDark from "@/assets/logo-dark.png";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface AuthenticationModalProps {
  onAuthSuccess: (nit: string) => void;
  onGenerateTicket: () => void;
}

export function AuthenticationModal({ onAuthSuccess, onGenerateTicket }: AuthenticationModalProps) {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<"nit" | "pin">("nit");
  const [nit, setNit] = useState("");
  const [pin, setPin] = useState("");
  const [pinAttempts, setPinAttempts] = useState(0);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    if (secondsRemaining > 0) {
      const timer = setInterval(() => {
        setSecondsRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [secondsRemaining]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentLogo = !mounted ? logoLight : theme === "dark" ? logoDark : logoLight;

  const handleNitSubmit = async () => {
    if (!nit.trim()) {
      setError("Por favor ingresa tu NIT");
      return;
    }
    
    if (nit.length < 8 || !/^\d+$/.test(nit)) {
      setError("Formato de NIT inválido");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const data = await api.sendPin(nit);

      if (data?.error === "PIN_ALREADY_SENT") {
        setSecondsRemaining(data.secondsRemaining || 0);
        const minutes = Math.floor(data.secondsRemaining / 60);
        const seconds = data.secondsRemaining % 60;
        setError(`Ya se envió un PIN. Podrás solicitar uno nuevo en ${minutes}:${seconds.toString().padStart(2, '0')}`);
        toast({
          title: "PIN ya enviado",
          description: `Ya se ha enviado un código. Espera ${minutes}:${seconds.toString().padStart(2, '0')} minutos para solicitar uno nuevo.`,
          variant: "destructive"
        });
        return;
      }

      if (data?.error) {
        setError(data.error);
        toast({
          title: "Error",
          description: data.error,
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "PIN enviado",
        description: `Se ha enviado un código al correo ${data.email}`,
      });
      
      setStep("pin");
    } catch (error: any) {
      console.log("Authentication request failed");
      setError("Error al enviar el PIN. Por favor intenta nuevamente.");
      toast({
        title: "Error",
        description: "No se pudo enviar el PIN. Verifica tu conexión.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePinSubmit = async () => {
    if (!pin.trim()) {
      setError("Por favor ingresa el PIN");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const data = await api.validatePin(nit, pin);

      if (!data?.success) {
        const newAttempts = pinAttempts + 1;
        setPinAttempts(newAttempts);
        
        if (newAttempts >= 3) {
          onGenerateTicket();
          toast({
            title: "Demasiados intentos",
            description: "Se ha generado un ticket de soporte",
            variant: "destructive"
          });
          setTimeout(() => {
            setStep("nit");
            setNit("");
            setPin("");
            setPinAttempts(0);
            setError("");
          }, 3000);
          return;
        }
        
        setError(`PIN incorrecto. Intentos restantes: ${3 - newAttempts}`);
        setPin("");
        toast({
          title: "PIN incorrecto",
          description: `Intentos restantes: ${3 - newAttempts}`,
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Autenticación exitosa",
        description: "Bienvenido al sistema",
      });
      onAuthSuccess(nit);
    } catch (error: any) {
      console.error("Error al validar PIN:", error);
      setError("Error al validar el PIN. Por favor intenta nuevamente.");
      toast({
        title: "Error",
        description: "No se pudo validar el PIN. Verifica tu conexión.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto shadow-2xl relative overflow-hidden border-0">
      <CardHeader className="text-center relative z-10 bg-card/98 backdrop-blur-md pb-4">
        <div className="flex items-center justify-center mx-auto mb-4">
          <img 
            src={currentLogo} 
            alt="IASA - Industrias de Aceite S.A." 
            className="h-16 w-auto object-contain animate-fade-in"
            style={{ animationDuration: '0.6s' }}
          />
        </div>
        <CardTitle className="text-lg">Verificación de Identidad</CardTitle>
        <p className="text-sm text-muted-foreground">
          {step === "nit" 
            ? "Ingresa tu NIT para acceder al sistema"
            : "Ingresa el PIN enviado a tu correo electrónico"
          }
        </p>
      </CardHeader>
      
      <CardContent className="space-y-4 relative z-10 bg-card/98 backdrop-blur-md">
        {step === "nit" ? (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="nit">Número de Identificación Tributaria (NIT)</Label>
              <Input
                id="nit"
                type="text"
                placeholder="Ej: 123456789"
                value={nit}
                onChange={(e) => setNit(e.target.value)}
                className="text-center text-lg tracking-wider"
              />
              <p className="text-xs text-muted-foreground text-center">
                Ejemplo: 123456789 o 987654321
              </p>
            </div>
            
            {error && (
              <div className="flex items-center gap-2 p-3 bg-chat-error border border-chat-error-border rounded-lg">
                <AlertCircle className="w-4 h-4 text-destructive" />
                <span className="text-sm text-destructive">{error}</span>
              </div>
            )}

            {secondsRemaining > 0 && (
              <div className="flex items-center justify-center gap-2 p-3 bg-muted border border-muted-foreground/20 rounded-lg">
                <Loader2 className="w-4 h-4 text-primary animate-spin" />
                <span className="text-sm font-medium">
                  Próximo PIN disponible en: {Math.floor(secondsRemaining / 60)}:{(secondsRemaining % 60).toString().padStart(2, '0')}
                </span>
              </div>
            )}
            
            <Button 
              onClick={handleNitSubmit}
              className="w-full"
              size="lg"
              disabled={isLoading || secondsRemaining > 0}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enviando PIN...
                </>
              ) : (
                "Continuar"
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <Mail className="w-4 h-4 text-primary" />
              <span className="text-sm">PIN enviado a tu correo registrado</span>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="pin">Código PIN (6 dígitos)</Label>
              <Input
                id="pin"
                type="text"
                placeholder="• • • • • •"
                value={pin}
                onChange={(e) => setPin(e.target.value.slice(0, 6))}
                className="text-center text-xl tracking-[0.5rem]"
                maxLength={6}
              />
              <p className="text-xs text-muted-foreground text-center">
                Revisa tu correo electrónico
              </p>
            </div>
            
            {error && (
              <div className="flex items-center gap-2 p-3 bg-chat-error border border-chat-error-border rounded-lg">
                <AlertCircle className="w-4 h-4 text-destructive" />
                <span className="text-sm text-destructive">{error}</span>
              </div>
            )}
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setStep("nit")}
                className="flex-1"
                disabled={isLoading}
              >
                Atrás
              </Button>
              <Button 
                onClick={handlePinSubmit}
                className="flex-1"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Validando...
                  </>
                ) : (
                  "Verificar"
                )}
              </Button>
            </div>
            
            <p className="text-xs text-center text-muted-foreground">
              Intentos restantes: {3 - pinAttempts}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}