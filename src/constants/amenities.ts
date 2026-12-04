import type { LucideIcon } from "lucide-react";
import {
  WashingMachine,
  Car,
  Trees,
  Package,
  UtensilsCrossed,
  Sun,
  Home,
  Waves,
  DoorOpen,
  Wind,
  ShieldCheck,
  Droplets,
  Sofa,
  Flame,
  PawPrint,
  Layers,
  Sparkles,
  Dumbbell,
  Thermometer,
  Tv,
  Gamepad2,
  Wine,
  Trophy,
  Compass,
  Mountain,
  CheckCircle2,
} from "lucide-react";

export interface AmenityItem {
  id: string;
  es: string;
  en: string;
  icon: LucideIcon;
}

export const COMMON_AMENITIES: AmenityItem[] = [
  { id: "laundry", es: "Cuarto de Pilas", en: "Laundry Room", icon: WashingMachine },
  { id: "garage", es: "Cochera / Garaje", en: "Garage", icon: Car },
  { id: "garden", es: "Jardín", en: "Garden", icon: Trees },
  { id: "storage", es: "Bodega", en: "Storage Room", icon: Package },
  { id: "kitchen", es: "Cocina Equipada", en: "Equipped Kitchen", icon: UtensilsCrossed },
  { id: "terrace", es: "Terraza", en: "Terrace", icon: Sun },
  { id: "balcony", es: "Balcón", en: "Balcony", icon: Home },
  { id: "pool", es: "Piscina Privada", en: "Private Pool", icon: Waves },
  { id: "closet", es: "Walk-in Closet", en: "Walk-in Closet", icon: DoorOpen },
  { id: "ac", es: "Aire Acondicionado", en: "Air Conditioning", icon: Wind },
  { id: "security", es: "Seguridad 24/7", en: "24/7 Security", icon: ShieldCheck },
  { id: "hotwater", es: "Agua Caliente", en: "Hot Water", icon: Droplets },
  { id: "furnished", es: "Amueblada", en: "Furnished", icon: Sofa },
  { id: "bbq", es: "Área BBQ / Rancho", en: "BBQ Area", icon: Flame },
  { id: "petfriendly", es: "Pet Friendly", en: "Pet Friendly", icon: PawPrint },
  { id: "attic", es: "Ático", en: "Attic", icon: Layers },
];

export const EXCLUSIVE_AMENITIES: AmenityItem[] = [
  { id: "jacuzzi", es: "Jacuzzi Exterior", en: "Outdoor Jacuzzi", icon: Sparkles },
  { id: "firepit", es: "Fogata / Fire Pit", en: "Fire Pit", icon: Flame },
  { id: "guesthouse", es: "Casa de Huéspedes", en: "Guest House", icon: Home },
  { id: "gym", es: "Gimnasio Privado", en: "Private Gym", icon: Dumbbell },
  { id: "sauna", es: "Spa / Sauna", en: "Sauna / Spa", icon: Thermometer },
  { id: "theater", es: "Cine en Casa", en: "Home Theater", icon: Tv },
  { id: "games", es: "Sala de Juegos", en: "Game Room", icon: Gamepad2 },
  { id: "bar", es: "Minibar / Bar Privado", en: "Home Bar", icon: Wine },
  { id: "wine", es: "Cava de Vinos", en: "Wine Cellar", icon: Wine },
  { id: "court", es: "Cancha de Tenis/Pádel", en: "Tennis/Padel Court", icon: Trophy },
  { id: "helipad", es: "Helipuerto", en: "Helipad", icon: Compass },
  { id: "funicular", es: "Funicular", en: "Funicular", icon: Mountain },
];

export const ALL_AMENITIES: AmenityItem[] = [...COMMON_AMENITIES, ...EXCLUSIVE_AMENITIES];
export const PREDEFINED_AMENITY_IDS: string[] = ALL_AMENITIES.map(a => a.id);

/**
 * Resolves a stored amenity ID or custom amenity string to its localized label + miniature icon.
 */
export function getAmenityMeta(rawId: string, lang: "en" | "es"): { label: string; icon: LucideIcon } {
  const exact = ALL_AMENITIES.find(a => a.id === rawId);
  if (exact) {
    return { label: lang === "es" ? exact.es : exact.en, icon: exact.icon };
  }

  // Smart keyword matching for custom or legacy Spanish/English amenities
  const lower = rawId.toLowerCase();
  let icon: LucideIcon = CheckCircle2;
  if (lower.includes("pila") || lower.includes("lavad") || lower.includes("laundry")) icon = WashingMachine;
  else if (lower.includes("garaj") || lower.includes("cocher") || lower.includes("parqueo") || lower.includes("parking")) icon = Car;
  else if (lower.includes("jard") || lower.includes("bosque") || lower.includes("árbol") || lower.includes("forest") || lower.includes("garden")) icon = Trees;
  else if (lower.includes("bodeg") || lower.includes("storage")) icon = Package;
  else if (lower.includes("cocin") || lower.includes("kitchen")) icon = UtensilsCrossed;
  else if (lower.includes("balc") || lower.includes("vista") || lower.includes("panor") || lower.includes("monta")) icon = Mountain;
  else if (lower.includes("terraz") || lower.includes("deck") || lower.includes("patio")) icon = Sun;
  else if (lower.includes("piscin") || lower.includes("pool")) icon = Waves;
  else if (lower.includes("segur") || lower.includes("acceso") || lower.includes("portón") || lower.includes("gate") || lower.includes("secur")) icon = ShieldCheck;
  else if (lower.includes("aire") || lower.includes("a/c") || lower.includes("clima")) icon = Wind;
  else if (lower.includes("agua") || lower.includes("jacuzzi") || lower.includes("tina")) icon = Droplets;
  else if (lower.includes("amuebl") || lower.includes("furnish") || lower.includes("sala")) icon = Sofa;
  else if (lower.includes("bbq") || lower.includes("parrill") || lower.includes("chimenea") || lower.includes("fogata") || lower.includes("rancho")) icon = Flame;
  else if (lower.includes("mascota") || lower.includes("pet")) icon = PawPrint;

  return { label: rawId, icon };
}
