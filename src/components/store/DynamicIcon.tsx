import {
  BatteryCharging,
  Cable,
  Camera,
  Gamepad2,
  Headphones,
  Laptop,
  ShieldCheck,
  Smartphone,
  Speaker,
  Tablet,
  Watch,
  Zap,
} from 'lucide-react';

export function DynamicIcon({ name, className = 'w-5 h-5' }: { name?: string; className?: string }) {
  switch (name) {
    case 'Smartphone':
      return <Smartphone className={className} />;
    case 'Headphones':
      return <Headphones className={className} />;
    case 'Watch':
      return <Watch className={className} />;
    case 'BatteryCharging':
      return <BatteryCharging className={className} />;
    case 'Laptop':
      return <Laptop className={className} />;
    case 'ShieldCheck':
      return <ShieldCheck className={className} />;
    case 'Gamepad2':
      return <Gamepad2 className={className} />;
    case 'Camera':
      return <Camera className={className} />;
    case 'Speaker':
      return <Speaker className={className} />;
    case 'Tablet':
      return <Tablet className={className} />;
    case 'Cable':
      return <Cable className={className} />;
    default:
      return <Zap className={className} />;
  }
}
