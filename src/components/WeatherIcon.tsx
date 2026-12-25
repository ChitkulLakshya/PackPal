import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Snowflake, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { describeWeather } from "@/lib/weather";

const ICONS = {
  sun: [Sun, "text-amber-500"],
  partly: [CloudSun, "text-amber-500"],
  cloud: [Cloud, "text-slate-400"],
  fog: [CloudFog, "text-slate-400"],
  rain: [CloudRain, "text-sky-500"],
  snow: [Snowflake, "text-sky-400"],
  storm: [CloudLightning, "text-violet-500"],
} as const;

const WeatherIcon = ({ code, className }: { code: number; className?: string }) => {
  const { label, icon } = describeWeather(code);
  const [Icon, color] = ICONS[icon];
  return <Icon className={cn(color, className)} aria-label={label} role="img" />;
};

export default WeatherIcon;
