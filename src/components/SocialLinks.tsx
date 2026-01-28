import { Card, CardContent } from "@/components/ui/card";
import { AtSign, Briefcase, ExternalLink, Music2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface SocialLinksProps {
  className?: string;
}

export function SocialLinks({ className }: SocialLinksProps) {
  const { t } = useLanguage();
  
  const socialLinks = [
    {
      name: "TikTok",
      icon: Music2,
      url: "https://www.tiktok.com/@industriasdeaceitesa",
      color: "hover:bg-gradient-to-br hover:from-pink-500 hover:to-violet-500"
    },
    {
      name: "LinkedIn",
      icon: Briefcase,
      url: "https://www.linkedin.com/company/industriasdeaceite-sa/posts/?feedView=all",
      color: "hover:bg-[#0A66C2]"
    },
    {
      name: "Correo",
      icon: AtSign,
      url: "mailto:contacto@iasa.sa.com",
      color: "hover:bg-primary"
    },
    {
      name: "Web",
      icon: ExternalLink,
      url: "https://www.iasa-sa.com",
      color: "hover:bg-primary"
    }
  ];

  return (
    <Card className={`w-full border-2 border-primary/20 shadow-lg ${className}`}>
      <CardContent className="p-5">
        <h3 className="font-semibold text-lg mb-5 text-center text-primary">
          {t("socialLinks.title")}
        </h3>
        <div className="grid grid-cols-2 gap-4">
          {socialLinks.map((social) => {
            const Icon = social.icon;
            return (
              <a
                key={social.name}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`group flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 border-primary/30 bg-gradient-to-br from-background to-primary/5 hover:border-primary hover:scale-110 transition-all duration-300 shadow-md hover:shadow-xl ${social.color} hover:text-white`}
              >
                <Icon className="w-8 h-8 text-primary group-hover:text-white transition-colors duration-300" />
                <span className="text-xs font-medium text-center group-hover:text-white transition-colors duration-300">
                  {social.name}
                </span>
              </a>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
