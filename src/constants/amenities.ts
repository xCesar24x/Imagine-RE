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
  Laptop,
  Building2,
  Wifi,
  Zap,
  Lock,
  Camera,
  Shield,
  BedDouble,
} from "lucide-react";

export interface AmenityItem {
  id: string;
  es: string;
  en: string;
  icon: LucideIcon;
  /** When true, the CRUD shows a compact quantity box (#) right inside this item when checked. */
  countable?: boolean;
  /** Optional unit suffix displayed with quantity, e.g. "(2 carros)" */
  unitEs?: string;
  unitEn?: string;
}

export interface AmenityCategory {
  id: string;
  titleEs: string;
  titleEn: string;
  items: AmenityItem[];
}

export const AMENITY_CATEGORIES: AmenityCategory[] = [
  {
    id: "interior",
    titleEs: "Interior y Distribución",
    titleEn: "Interior & Layout",
    items: [
      { id: "living_room", es: "Sala / Comedor", en: "Living / Dining", icon: Sofa, countable: true },
      { id: "kitchen", es: "Cocina Equipada", en: "Equipped Kitchen", icon: UtensilsCrossed, countable: true },
      { id: "laundry", es: "Cuarto de Pilas", en: "Laundry Room", icon: WashingMachine, countable: true },
      { id: "pantry", es: "Despensa / Alacena", en: "Pantry", icon: Package },
      { id: "office", es: "Oficina / Home Office", en: "Home Office", icon: Laptop, countable: true },
      { id: "closet", es: "Walk-in Closet", en: "Walk-in Closet", icon: DoorOpen, countable: true },
      { id: "storage", es: "Bodega", en: "Storage Room", icon: Package, countable: true },
      { id: "maid_room", es: "Cuarto de Servicio", en: "Maid's Room", icon: BedDouble, countable: true },
      { id: "attic", es: "Ático / Mezzanine", en: "Attic / Mezzanine", icon: Layers },
      { id: "furnished", es: "Amueblada", en: "Furnished", icon: Sofa },
      { id: "fireplace", es: "Chimenea", en: "Fireplace", icon: Flame, countable: true },
      { id: "high_ceilings", es: "Techos Altos", en: "High Ceilings", icon: Home },
      { id: "fine_woods", es: "Maderas Finas", en: "Fine Woods", icon: Trees },
      { id: "elevator", es: "Elevador / Ascensor", en: "Elevator", icon: Building2 },
    ],
  },
  {
    id: "exterior",
    titleEs: "Exterior, Parqueo y Vistas",
    titleEn: "Outdoor, Parking & Views",
    items: [
      { id: "garage", es: "Cochera / Garaje", en: "Garage", icon: Car, countable: true, unitEs: "carros", unitEn: "cars" },
      { id: "guest_parking", es: "Parqueo Visitas", en: "Guest Parking", icon: Car, countable: true, unitEs: "espacios", unitEn: "spaces" },
      { id: "garden", es: "Jardín / Zonas Verdes", en: "Garden / Green Areas", icon: Trees },
      { id: "terrace", es: "Terraza / Deck", en: "Terrace / Deck", icon: Sun, countable: true },
      { id: "balcony", es: "Balcón", en: "Balcony", icon: Home, countable: true },
      { id: "pool", es: "Piscina", en: "Swimming Pool", icon: Waves, countable: true },
      { id: "jacuzzi", es: "Jacuzzi", en: "Jacuzzi", icon: Sparkles },
      { id: "bbq", es: "Área BBQ / Rancho", en: "BBQ Area / Rancho", icon: Flame },
      { id: "firepit", es: "Fogata / Fire Pit", en: "Fire Pit", icon: Flame },
      { id: "guesthouse", es: "Casa Huéspedes / Chalet", en: "Guest House / Chalet", icon: Home, countable: true },
      { id: "mountain_view", es: "Vista a la Montaña", en: "Mountain View", icon: Mountain },
      { id: "ocean_view", es: "Vista al Mar", en: "Ocean View", icon: Waves },
      { id: "city_view", es: "Vista a la Ciudad", en: "City View", icon: Building2 },
      { id: "fruit_trees", es: "Árboles Frutales / Bosque", en: "Fruit Trees / Private Forest", icon: Trees },
      { id: "river_creek", es: "Río / Quebrada / Naciente", en: "River / Creek / Spring", icon: Droplets },
      { id: "petfriendly", es: "Pet Friendly", en: "Pet Friendly", icon: PawPrint },
    ],
  },
  {
    id: "utilities",
    titleEs: "Servicios, Clima y Tecnología",
    titleEn: "Utilities, Climate & Tech",
    items: [
      { id: "ac", es: "Aire Acondicionado", en: "Air Conditioning", icon: Wind, countable: true, unitEs: "uds.", unitEn: "units" },
      { id: "hotwater", es: "Agua Caliente", en: "Hot Water", icon: Droplets },
      { id: "water_tank", es: "Tanque / Pozo Propio", en: "Water Tank / Private Well", icon: Droplets },
      { id: "solar", es: "Paneles Solares", en: "Solar Panels", icon: Sun },
      { id: "fiber_internet", es: "Fibra Óptica / Internet", en: "Fiber Optic Internet", icon: Wifi },
      { id: "smart_home", es: "Casa Inteligente", en: "Smart Home", icon: Zap },
      { id: "backup_gen", es: "Planta Eléctrica", en: "Backup Generator", icon: Zap },
      { id: "paved_access", es: "Calle Pavimentada", en: "Paved Road Access", icon: Compass },
    ],
  },
  {
    id: "security",
    titleEs: "Seguridad y Condominio",
    titleEn: "Security & Community",
    items: [
      { id: "security", es: "Seguridad 24/7", en: "24/7 Security", icon: ShieldCheck },
      { id: "gated", es: "Acceso Controlado / Portón", en: "Gated / Electric Gate", icon: Lock },
      { id: "cctv", es: "Cámaras de Seguridad", en: "CCTV Cameras", icon: Camera },
      { id: "perimeter_wall", es: "Tapia Perimetral / Cercado", en: "Perimeter Wall / Fenced", icon: Shield },
      { id: "clubhouse", es: "Casa Club / Condominio", en: "Clubhouse / HOA Amenities", icon: Building2 },
      { id: "playground", es: "Área Infantil", en: "Playground", icon: Sun },
    ],
  },
];

export const COMMON_AMENITIES: AmenityItem[] = AMENITY_CATEGORIES.flatMap(c => c.items);

export const EXCLUSIVE_AMENITIES: AmenityItem[] = [
  { id: "gym", es: "Gimnasio Privado", en: "Private Gym", icon: Dumbbell },
  { id: "sauna", es: "Spa / Sauna", en: "Sauna / Spa", icon: Thermometer },
  { id: "theater", es: "Cine en Casa", en: "Home Theater", icon: Tv },
  { id: "games", es: "Sala de Juegos", en: "Game Room", icon: Gamepad2 },
  { id: "bar", es: "Minibar / Bar Privado", en: "Home Bar", icon: Wine },
  { id: "wine", es: "Cava de Vinos", en: "Wine Cellar", icon: Wine },
  { id: "court", es: "Cancha de Tenis / Pádel", en: "Tennis / Padel Court", icon: Trophy },
  { id: "helipad", es: "Helipuerto", en: "Helipad", icon: Compass },
  { id: "funicular", es: "Funicular", en: "Funicular", icon: Mountain },
];

export const ALL_AMENITIES: AmenityItem[] = [...COMMON_AMENITIES, ...EXCLUSIVE_AMENITIES];
export const PREDEFINED_AMENITY_IDS: string[] = ALL_AMENITIES.map(a => a.id);

/**
 * Resolves a stored amenity ID or custom amenity string to its localized label + miniature icon.
 */
export function getAmenityMeta(
  rawId: string,
  lang: "en" | "es",
  quantity?: number
): { label: string; icon: LucideIcon } {
  const exact = ALL_AMENITIES.find(a => a.id === rawId);
  if (exact) {
    const base = lang === "es" ? exact.es : exact.en;
    if (quantity && quantity > 0) {
      if (exact.unitEs || exact.unitEn) {
        const unit = lang === "es" ? exact.unitEs : exact.unitEn;
        return { label: `${base} (${quantity} ${unit})`, icon: exact.icon };
      }
      if (quantity > 1) {
        return { label: `${quantity} × ${base}`, icon: exact.icon };
      }
    }
    return { label: base, icon: exact.icon };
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
  else if (lower.includes("oficin") || lower.includes("office")) icon = Laptop;
  else if (lower.includes("solar") || lower.includes("eléctr") || lower.includes("planta")) icon = Zap;

  return { label: quantity && quantity > 1 ? `${quantity} × ${rawId}` : rawId, icon };
}
