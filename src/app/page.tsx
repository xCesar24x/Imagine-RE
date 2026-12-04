"use client";

// Imagine Luxury Real Estate & Property Management SPA
import Image from "next/image";
import { memo, useState, useMemo, useEffect, useRef, type FormEvent } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring, useMotionTemplate } from "framer-motion";
import { PROPERTIES, Property, PROVINCE_REGIONS, PropertyType, DEFAULT_PROPERTY_TYPES, Region, DEFAULT_REGIONS, PMProperty, DEMO_PM_PROPERTIES, GlobalSiteSettings, DEFAULT_SITE_SETTINGS } from "@/constants/properties";
import { getPersistentItem, setPersistentItem } from "@/utils/storage";
import { getPropertiesFromFirebase, savePropertyToFirebase, deletePropertyFromFirebase, resolvePropertyMedia, isFsMediaRef, propertyHasFsMedia } from "@/utils/firebase";
import PropertyCard from "@/components/PropertyCard";
import Three360Viewer from "@/components/Three360Viewer";
import AirbnbCalculator from "@/components/AirbnbCalculator";
import ToursCalendar from "@/components/ToursCalendar";
import { 
  Heart, 
  Send, 
  X, 
  ChevronRight, 
  Camera, 
  Share2, 
  Mail, 
  MessageCircle, 
  Sparkles, 
  Compass,
  Menu,
  ChevronDown,
  Trash2,
  Globe,
  MapPin,
  Play,
  ArrowRight,
  ArrowLeft,
  Shield,
  Home as HomeIcon,
  Building2,
  RefreshCw,
  BedDouble,
  Bath,
  Car,
  Ruler,
  Trees,
  Layers
} from "lucide-react";
import { TRANSLATIONS } from "@/constants/translations";
import { getAmenityMeta } from "@/constants/amenities";
import { getAssetPath } from "@/utils/paths";
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from "@/utils/youtube";
import AdminDashboard from "@/components/AdminDashboard";
import { formatCognitivePrice, formatDualPrice } from "@/utils/price";

interface AEAnimatedTextProps {
  text: string;
  className?: string;
  delay?: number;
  effect?: "spring" | "blur" | "fadeUp";
}

function AEAnimatedText({ 
  text, 
  className = "", 
  delay = 0,
  effect = "spring"
}: AEAnimatedTextProps) {
  const words = text.split(" ");
  
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.02,
        delayChildren: delay,
      }
    }
  };

  const getVariants = (): any => {
    switch (effect) {
      case "blur":
        return {
          hidden: { filter: "blur(10px)", opacity: 0, y: 10 },
          visible: { 
            filter: "blur(0px)", opacity: 1, y: 0,
            transition: { duration: 0.5, ease: "easeOut" }
          }
        };
      case "fadeUp":
        return {
          hidden: { opacity: 0, y: 20 },
          visible: { 
            opacity: 1, y: 0,
            transition: { duration: 0.4, ease: "easeOut" }
          }
        };
      case "spring":
      default:
        return {
          hidden: { y: "110%", rotateX: 60, opacity: 0 },
          visible: { 
            y: 0, rotateX: 0, opacity: 1,
            transition: { type: "spring" as const, damping: 18, stiffness: 90 }
          }
        };
    }
  };

  const letterVariants = getVariants();

  return (
    <motion.span
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={`${className} inline-flex flex-wrap justify-center`}
      style={{ perspective: "1000px", transformStyle: "preserve-3d" }}
    >
      {words.map((word, wordIdx) => (
        <span 
          key={wordIdx} 
          className="inline-block whitespace-nowrap mr-[0.25em] overflow-hidden py-[0.1em]"
        >
          {Array.from(word).map((char, charIdx) => (
            <motion.span
              key={charIdx}
              variants={letterVariants}
              className="inline-block origin-bottom transform-gpu"
              style={{ display: "inline-block" }}
            >
              {char}
            </motion.span>
          ))}
        </span>
      ))}
    </motion.span>
  );
}

function TiltCard({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  const background = useMotionTemplate`
    radial-gradient(
      800px circle at ${mouseX}px ${mouseY}px,
      rgba(212, 175, 55, 0.22),
      transparent 80%
    )
  `;

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      className={`relative overflow-hidden group rounded-[2.5rem] ${className}`}
      whileHover={{ scale: 1.005 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
    >
      {/* Liquid Ripple Overlay */}
      <motion.div
        className="pointer-events-none absolute -inset-px rounded-[2.5rem] opacity-0 transition duration-500 group-hover:opacity-100 z-10 mix-blend-screen"
        style={{ background }}
      />
      <div className="w-full h-full relative z-20">
        {children}
      </div>
    </motion.div>
  );
}

/**
 * Self-contained rotating background so the 7-second timer NEVER re-renders the
 * 3,000-line Home tree (AdminDashboard, InventoryCRUD, PropertyCards, Three360Viewer).
 */
const RotatingBackgroundLayer = memo(function RotatingBackgroundLayer({
  images,
  paused,
  opacityClass = "opacity-75"
}: {
  images: string[];
  paused: boolean;
  opacityClass?: string;
}) {
  const [idx, setIdx] = useState(0);
  const safeImages = images.length > 0 ? images : ["/images/hero-cover.jpg"];
  const currentIdx = idx % safeImages.length;

  useEffect(() => {
    if (paused || safeImages.length <= 1) return;
    const interval = setInterval(() => {
      if (!document.hidden) {
        setIdx(prev => (prev + 1) % safeImages.length);
      }
    }, 7000);
    return () => clearInterval(interval);
  }, [paused, safeImages.length]);

  return (
    <>
      {safeImages.map((bgSrc, i) => (
        <div
          key={`${bgSrc.slice(0, 64)}-${i}`}
          className={`absolute inset-0 transition-opacity duration-[1600ms] ease-in-out ${
            i === currentIdx ? opacityClass : "opacity-0"
          }`}
        >
          <Image
            src={getAssetPath(bgSrc)}
            alt="Immersive Background"
            fill
            className="object-cover"
            priority={i === 0}
          />
        </div>
      ))}
    </>
  );
});

export default function Home() {
  const [lang, setLang] = useState<"en" | "es">("en");
  const t = TRANSLATIONS[lang];

  // Dynamic Exchange Rates State (with static fallbacks)
  const [rates, setRates] = useState({
    CRC: 520,
    EUR: 0.92,
    JPY: 158,
    USD: 1
  });
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<Date | null>(null);
  const [ratesLoading, setRatesLoading] = useState(false);

  const fetchRates = async () => {
    setRatesLoading(true);
    try {
      const res = await fetch("https://open.er-api.com/v6/latest/USD");
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const data = await res.json();
      if (data && data.rates) {
        setRates({
          CRC: data.rates.CRC || 520,
          EUR: data.rates.EUR || 0.92,
          JPY: data.rates.JPY || 158,
          USD: 1
        });
        setRatesUpdatedAt(new Date());
      }
    } catch (err) {
      console.warn("Could not fetch live rates, using local fallback rates. Error:", err);
    } finally {
      setRatesLoading(false);
    }
  };

  // Fetch on mount and then auto-refresh every 30 minutes
  useEffect(() => {
    fetchRates();
    const interval = setInterval(fetchRates, 30 * 60 * 1000);
    return () => clearInterval(interval);
   
  }, []);

  const [isMobile, setIsMobile] = useState(false);
  const [properties, setProperties] = useState<Property[]>(PROPERTIES);
  // Always-current mirror of `properties` so async handlers never read a stale list
  // (reading the list out of a setState updater is unreliable: React may run it later,
  // which previously caused an EMPTY list to be persisted and the whole catalog wiped).
  const propertiesRef = useRef<Property[]>(PROPERTIES);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  const commitProperties = (list: Property[]): Promise<void> => {
    propertiesRef.current = list;
    setProperties(list);
    if (list.length > 0) {
      return setPersistentItem("imagine_properties", list);
    }
    return Promise.resolve();
  };

  const replaceProperty = (prop: Property): Promise<void> => {
    return commitProperties(propertiesRef.current.map(p => (p.id === prop.id ? prop : p)));
  };

  const cleanUnsplash = (p: Property): Property => {
    const fix = (img?: string) => (img && img.includes("unsplash.com") ? "/images/premium1.png" : img);
    return {
      ...p,
      image: fix(p.image) || "",
      gallery: Array.isArray(p.gallery) ? p.gallery.map(img => fix(img) || img) : p.gallery
    };
  };

  const cloudFailureText = (reason: string, message: string) => {
    if (lang === "es") {
      const why =
        reason === "not-authenticated" ? "No hay sesión activa en Firebase. Cierre sesión del portal y vuelva a entrar con la contraseña de Firebase." :
        reason === "permission-denied" ? "Firebase rechazó el permiso (reglas de seguridad / sesión expirada)." :
        reason === "upload-failed" ? "Falló la subida de fotos a Firebase Storage." :
        reason === "too-large" ? "La publicación es demasiado pesada para la base de datos." :
        reason === "no-firebase" ? "Firebase no está configurado." : "Error desconocido.";
      return `⚠️ NO SE PUBLICÓ EN LA NUBE.\n\nLa propiedad quedó guardada SOLO en este navegador (marcada como "Pendiente"); los clientes NO la verán todavía.\n\nMotivo: ${why}\nDetalle: ${message}`;
    }
    return `⚠️ NOT PUBLISHED TO THE CLOUD.\n\nThe property was saved ONLY in this browser (marked "Pending"); clients will NOT see it yet.\n\nReason: ${reason}\nDetails: ${message}`;
  };

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);

    let cancelled = false;

    const hydrate = async () => {
      // 1. Local cache (IndexedDB first, localStorage fallback) for an instant first paint
      let local: Property[] = [];
      try {
        const idb = await getPersistentItem<Property[]>("imagine_properties", []);
        if (Array.isArray(idb) && idb.length > 0) local = idb;
      } catch (err) {}

      if (local.length > 0 && !cancelled) {
        commitProperties(local.map(cleanUnsplash));
      }

      // 2. Firestore is the source of truth for what clients see
      const cloud = await getPropertiesFromFirebase();
      if (cancelled || !cloud) return;

      const cloudMap = new Map(cloud.map(p => [p.id, cleanUnsplash({ ...p, syncPending: false })]));
      const defaultIds = new Set(PROPERTIES.map(p => p.id));
      const merged = new Map<string, Property>();

      cloudMap.forEach((p, id) => merged.set(id, p));
      propertiesRef.current.forEach(localProp => {
        const cloudProp = cloudMap.get(localProp.id);
        if (cloudProp) {
          // Keep the local copy only if it is a newer edit that hasn't reached the cloud yet
          if (localProp.syncPending && (localProp.updatedAt || 0) > (cloudProp.updatedAt || 0)) {
            merged.set(localProp.id, localProp);
          }
        } else if (localProp.syncPending || (cloud.length === 0 && defaultIds.has(localProp.id))) {
          // Unsynced local listing (or built-in seed when Firestore is empty) — keep it so work is never lost
          merged.set(localProp.id, localProp);
        }
        // else: it was deleted from the cloud on another device → drop it
      });

      commitProperties(
        Array.from(merged.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      );
    };

    hydrate();

    return () => {
      cancelled = true;
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  const saveAndSync = async (prop: Property, isNew: boolean) => {
    // 1. Instant local update (state + IndexedDB), flagged as pending until the cloud confirms
    const stamped: Property = { ...prop, updatedAt: Date.now(), syncPending: true };
    if (isNew) {
      await commitProperties([stamped, ...propertiesRef.current.filter(p => p.id !== stamped.id)]);
    } else if (propertiesRef.current.some(p => p.id === stamped.id)) {
      await replaceProperty(stamped);
    } else {
      await commitProperties([stamped, ...propertiesRef.current]);
    }

    // 2. Upload photos + write to Firestore
    try {
      const result = await savePropertyToFirebase(stamped);
      if (result.ok) {
        // Swap heavy base64 images for cloud URLs / lightweight references locally too (keeps the app light)
        await replaceProperty({ ...result.data, syncPending: false });
        const baseMsg = lang === "es"
          ? (isNew ? "✓ Propiedad publicada en la nube. Ya es visible para los clientes." : "✓ Cambios publicados en la nube.")
          : (isNew ? "✓ Property published to the cloud. It is now visible to clients." : "✓ Changes published to the cloud.");
        alert(result.note ? `${baseMsg}\n\nℹ️ ${result.note}` : baseMsg);
      } else {
        alert(cloudFailureText(result.reason, result.message));
      }
    } catch (err: any) {
      console.warn("Firebase sync error:", err);
      alert(cloudFailureText("unknown", err?.message || String(err)));
    }
  };

  const handleAddProperty = (newProp: Property) => {
    // Switch client view to the new property's segment and clear filters so it is immediately visible when closing Admin
    const segments = Array.isArray(newProp.segment) ? newProp.segment : [newProp.segment];
    if (segments.length > 0 && !segments.includes(activeSegment)) {
      setActiveSegment(segments[0] as "Luxury" | "Standard" | "Commercial");
    }
    setPriceFilter("all");
    setSizeFilter("all");
    setProvinceFilter("all");
    setLocationFilter("all");
    setTypeFilter("all");
    setLifestyleFilter("all");
    setTransactionTypeFilter("all");
    setSelectedAmenityGroups([]);
    return saveAndSync(newProp, true);
  };

  const handleUpdateProperty = (updatedProp: Property) => saveAndSync(updatedProp, false);

  const handleDeleteProperty = async (id: string) => {
    const previous = propertiesRef.current;
    commitProperties(previous.filter(p => p.id !== id));
    if (previous.length === 1) {
      // commitProperties skips persisting empty lists as a safety guard; persist explicit deletion
      setPersistentItem("imagine_properties", []);
    }

    try {
      const result = await deletePropertyFromFirebase(id);
      if (result.ok) {
        alert(lang === "es" ? "✓ Propiedad eliminada de la nube." : "✓ Property deleted from the cloud.");
      } else {
        alert(
          lang === "es"
            ? `⚠️ Se quitó de este navegador, pero NO se pudo borrar de la nube (seguirá visible para clientes).\nDetalle: ${result.message}`
            : `⚠️ Removed locally, but could NOT delete it from the cloud (clients will still see it).\nDetails: ${result.message}`
        );
      }
    } catch (err) {
      console.warn("Firebase sync error:", err);
    }
  };

  // Dynamic Property Types state
  const [propertyTypes, setPropertyTypes] = useState<PropertyType[]>(DEFAULT_PROPERTY_TYPES);

  useEffect(() => {
    getPersistentItem<PropertyType[]>("imagine_property_types", DEFAULT_PROPERTY_TYPES).then(data => {
      if (Array.isArray(data) && data.length > 0) setPropertyTypes(data);
    });
  }, []);

  const handleUpdatePropertyTypes = (updatedTypes: PropertyType[]) => {
    setPropertyTypes(updatedTypes);
    setPersistentItem("imagine_property_types", updatedTypes);
  };

  // Dynamic Regions state
  const [regions, setRegions] = useState<Region[]>(DEFAULT_REGIONS);

  useEffect(() => {
    getPersistentItem<Region[]>("imagine_regions", DEFAULT_REGIONS).then(data => {
      if (Array.isArray(data) && data.length > 0) setRegions(data);
    });
  }, []);

  const handleUpdateRegions = (updatedRegions: Region[]) => {
    setRegions(updatedRegions);
    setPersistentItem("imagine_regions", updatedRegions);
  };

  // Dynamic PM Properties state
  const [pmProperties, setPmProperties] = useState<PMProperty[]>(DEMO_PM_PROPERTIES);

  useEffect(() => {
    getPersistentItem<PMProperty[]>("imagine_pm_properties", DEMO_PM_PROPERTIES).then(data => {
      if (Array.isArray(data) && data.length > 0) setPmProperties(data);
    });
  }, []);

  const handleAddPMProperty = (newProp: PMProperty) => {
    const updated = [newProp, ...pmProperties];
    setPmProperties(updated);
    setPersistentItem("imagine_pm_properties", updated);
  };

  const handleUpdatePMProperty = (updatedProp: PMProperty) => {
    const updated = pmProperties.map(p => p.id === updatedProp.id ? updatedProp : p);
    setPmProperties(updated);
    setPersistentItem("imagine_pm_properties", updated);
  };

  const handleDeletePMProperty = (id: string) => {
    const updated = pmProperties.filter(p => p.id !== id);
    setPmProperties(updated);
    setPersistentItem("imagine_pm_properties", updated);
  };

  // Dynamic Site Settings state
  const [siteSettings, setSiteSettings] = useState<GlobalSiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    getPersistentItem<GlobalSiteSettings>("imagine_site_settings", DEFAULT_SITE_SETTINGS).then(data => {
      if (data) setSiteSettings(data);
    });
  }, []);

  const handleUpdateSiteSettings = (updated: GlobalSiteSettings) => {
    setSiteSettings(updated);
    setPersistentItem("imagine_site_settings", updated);
  };

  // Routing State
  const [activeTab, setActiveTab] = useState<"catalog" | "management" | "tours">("catalog");
  const [activeSegment, setActiveSegment] = useState<"Luxury" | "Standard" | "Commercial">("Luxury");

  const handleCollectionClick = () => {
    if (activeTab !== "catalog") {
      setActiveTab("catalog");
      setTimeout(() => {
        document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
      }, 150);
    } else {
      document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [modalTab, setModalTab] = useState<"gallery" | "360" | "map" | "video">("gallery");
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [activePanoramaIndex, setActivePanoramaIndex] = useState(0);

  useEffect(() => {
    if (!selectedProperty) return;
    setCurrentImageIndex(0);
    setActivePanoramaIndex(0);
    setModalTab("gallery");
    setIsVideoPlaying(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (!propertyHasFsMedia(selectedProperty)) {
      return () => { document.body.style.overflow = prevOverflow; };
    }
    let active = true;
    resolvePropertyMedia(selectedProperty).then(hydrated => {
      if (active) {
        setSelectedProperty(prev => (prev && prev.id === hydrated.id ? hydrated : prev));
      }
    });
    return () => {
      active = false;
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedProperty?.id]);

  // Wishlist State
  const [wishlistedIds, setWishlistedIds] = useState<string[]>([]);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [activeFunnelType, setActiveFunnelType] = useState<"discovery_tour" | "schedule" | "inquiry" | null>(null);
  const [tourDates, setTourDates] = useState("");
  const [tourPeople, setTourPeople] = useState(2);
  const [tourLodging, setTourLodging] = useState(false);
  const [tourLodgingPref, setTourLodgingPref] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [contactMethod, setContactMethod] = useState("WhatsApp");
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Currency Converter State
  const [currencyMode, setCurrencyMode] = useState<"USD" | "CRC" | "EUR" | "JPY">("USD");

  const catalogTheme = useMemo(() => {
    switch (activeSegment) {
      case "Standard":
        return {
          bg: "bg-[#031c16]/40",
          textAccent: "text-cyan-400",
          borderAccent: "border-cyan-500/20",
          selectBg: "bg-[#04241d]"
        };
      case "Commercial":
        return {
          bg: "bg-[#090f1e]/40",
          textAccent: "text-blue-400",
          borderAccent: "border-blue-500/20",
          selectBg: "bg-[#0c152b]"
        };
      case "Luxury":
      default:
        return {
          bg: "bg-[#020f0a]/40",
          textAccent: "text-sunset",
          borderAccent: "border-white/10",
          selectBg: "bg-[#041b15]"
        };
    }
  }, [activeSegment]);

  // Step-by-Step Form State
  const [currentStep, setCurrentStep] = useState(1);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [qualification, setQualification] = useState({
    budget: "",
    financing: "",
    horizon: "",
    motivation: "",
    requestedService: "",
  });
  const [gdprConsent, setGdprConsent] = useState(false);
  const [formError, setFormError] = useState("");
  const [leadScore, setLeadScore] = useState<"READY" | "POTENTIAL" | "CURIOUS" | null>(null);

  const wishlistCount = wishlistedIds.length;

  const toggleWishlist = (property: Property) => {
    setWishlistedIds(prev =>
      prev.includes(property.id) ? prev.filter(id => id !== property.id) : [...prev, property.id]
    );
  };

  const removeFromWishlist = (id: string) => {
    setWishlistedIds(prev => prev.filter(item => item !== id));
  };

  const wishlistedProperties = useMemo(() => {
    return properties.filter(p => wishlistedIds.includes(p.id));
  }, [wishlistedIds, properties]);

  const galleryImages = useMemo(() => {
    if (selectedProperty?.gallery && selectedProperty.gallery.length > 0) {
      const ready = selectedProperty.gallery.filter(img => img && !isFsMediaRef(img));
      if (ready.length > 0) return ready;
      // While Firestore media subcollection is loading (~150ms), show the cover immediately
      if (selectedProperty.image && !isFsMediaRef(selectedProperty.image)) {
        return [selectedProperty.image];
      }
    }
    // Fallback images to guarantee a high-res gallery on every property
    return selectedProperty 
      ? [
          selectedProperty.image,
          "/images/ocean.png",
          "/images/minimalist.png"
        ]
      : [];
  }, [selectedProperty]);

  const panoramaImages = useMemo(() => {
    if (selectedProperty?.panoramas && selectedProperty.panoramas.length > 0) {
      const ready = selectedProperty.panoramas.filter(p => p?.url && !isFsMediaRef(p.url));
      if (ready.length > 0) return ready;
    }
    return selectedProperty?.panorama && !isFsMediaRef(selectedProperty.panorama)
      ? [{ url: selectedProperty.panorama, title: "Principal" }] 
      : [];
  }, [selectedProperty]);

  const handleQualificationChange = (field: keyof typeof qualification, value: string) => {
    setQualification(prev => ({ ...prev, [field]: value }));
  };

  // Lead Scoring Logic
  const calculateLeadScore = () => {
    const horizon = qualification.horizon.toLowerCase();
    const financing = qualification.financing.toLowerCase();

    // Green conditions: Immediate purchase + ready funds (Cash or Pre-approved) + 3+ wishlist items
    const isImmediate = horizon.includes("immediate") || horizon.includes("inmediato") || horizon.includes("1-3") || horizon.includes("3");
    const isFundsReady = financing.includes("cash") || financing.includes("efectivo") || financing.includes("pre-approved") || financing.includes("pre-aprobado");
    
    if (isImmediate && isFundsReady && wishlistCount >= 3) {
      return "READY"; // Green
    }
    
    // Red conditions: horizon more than 6 months or undefined
    const isLongTerm = horizon.includes("6+") || horizon.includes("6") || horizon.includes("later") || horizon.includes("tarde");
    if (isLongTerm) {
      return "CURIOUS"; // Red
    }

    return "POTENTIAL"; // Yellow
  };

  const handleQualificationSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (wishlistCount === 0) {
      setFormError(t.wishlist.validationEmptyWishlist);
      return;
    }
    if (!gdprConsent) {
      setFormError(lang === "es" ? "Debe aceptar la política de privacidad y tratamiento de datos." : "You must accept the privacy and data processing policy.");
      return;
    }

    if (activeFunnelType === "discovery_tour") {
      if (!clientName || !clientEmail || !clientPhone || !tourDates || !qualification.budget || !qualification.horizon || !qualification.motivation) {
        setFormError(t.wishlist.validationMissingFields);
        return;
      }
    } else if (activeFunnelType === "schedule") {
      if (!clientName || !clientEmail || !clientPhone || !preferredDate || !preferredTime || !contactMethod || !qualification.budget) {
        setFormError(t.wishlist.validationMissingFields);
        return;
      }
    } else if (activeFunnelType === "inquiry") {
      if (!clientName || !clientEmail || !clientPhone || !inquiryMessage) {
        setFormError(t.wishlist.validationMissingFields);
        return;
      }
    } else {
      if (!clientName || !clientEmail || !clientPhone || !qualification.budget || !qualification.financing || !qualification.horizon || !qualification.motivation || !qualification.requestedService) {
        setFormError(t.wishlist.validationMissingFields);
        return;
      }
    }
    
    // Strict Sanitization to prevent XSS / injections
    const sanitizedName = clientName.trim().replace(/[<>/"']/g, "");
    const sanitizedEmail = clientEmail.trim().toLowerCase().replace(/[<>/"']/g, "");
    const sanitizedPhone = clientPhone.trim().replace(/[<>/"']/g, "");

    setFormError("");
    const score = calculateLeadScore();
    setLeadScore(score);

    let notesText = "";
    let budgetVal = qualification.budget || "N/A";
    let financingVal = qualification.financing || "N/A";
    let horizonVal = qualification.horizon || "N/A";
    let motivationVal = qualification.motivation || "N/A";
    let serviceVal = qualification.requestedService || "information";

    if (activeFunnelType === "discovery_tour") {
      notesText = lang === "es" 
        ? `Reservó Discovery Tour. Fechas: ${tourDates}. Personas: ${tourPeople}. Hospedaje: ${tourLodging ? 'Sí (' + (tourLodgingPref || 'Sin preferencia') + ')' : 'No'}.`
        : `Booked Discovery Tour. Dates: ${tourDates}. People: ${tourPeople}. Lodging: ${tourLodging ? 'Yes (' + (tourLodgingPref || 'No pref') + ')' : 'No'}.`;
      serviceVal = "guided_tour";
    } else if (activeFunnelType === "schedule") {
      notesText = lang === "es"
        ? `Agendó Visita/Llamada. Fecha/Hora: ${preferredDate} a las ${preferredTime}. Canal preferido: ${contactMethod}.`
        : `Scheduled Visit/Call. Date/Time: ${preferredDate} at ${preferredTime}. Preferred channel: ${contactMethod}.`;
      financingVal = "Cash";
      horizonVal = "Immediate";
      motivationVal = "Vacation";
      serviceVal = "visit";
    } else if (activeFunnelType === "inquiry") {
      notesText = lang === "es"
        ? `Consulta sobre propiedad: "${inquiryMessage}"`
        : `Property Inquiry: "${inquiryMessage}"`;
      budgetVal = "Under 500K";
      financingVal = "Needs financing";
      horizonVal = "6+ months";
      motivationVal = "Relocation";
      serviceVal = "information";
    } else {
      notesText = lang === "es" ? "Contacto inicial vía Wishlist." : "Initial contact via Wishlist.";
    }

    // Save lead to local storage for Admin Dashboard CRM
    const newLead = {
      id: `lead-${Date.now()}`,
      name: sanitizedName,
      email: sanitizedEmail,
      phone: sanitizedPhone,
      budgetRange: budgetVal,
      financing: financingVal,
      horizon: horizonVal,
      motivation: motivationVal,
      requestedService: serviceVal,
      wishlistPropertyIds: [...wishlistedIds],
      status: "Lead Nuevo" as const,
      notes: [`${notesText} (Score: ${score})`],
      lastInteractionDate: new Date().toISOString(),
      gdprConsent: gdprConsent,
      tourDates: activeFunnelType === "discovery_tour" ? tourDates : undefined,
      tourPeople: activeFunnelType === "discovery_tour" ? tourPeople : undefined,
      tourLodging: activeFunnelType === "discovery_tour" ? tourLodging : undefined,
      tourLodgingPref: (activeFunnelType === "discovery_tour" && tourLodging) ? tourLodgingPref : undefined
    };

    const storedLeads = localStorage.getItem("imagine_leads");
    let currentLeads = [];
    if (storedLeads) {
      try {
        currentLeads = JSON.parse(storedLeads);
      } catch (e) {
        console.error("Error loading leads from storage:", e);
      }
    }
    currentLeads.push(newLead);
    localStorage.setItem("imagine_leads", JSON.stringify(currentLeads));
  };

  // Build personalized WhatsApp message based on service type
  const buildWhatsAppMessage = () => {
    const WHATSAPP_NUMBER = "50688621215";
    const wishlistNames = wishlistedIds
      .map(id => properties.find(p => p.id === id)?.name)
      .filter(Boolean)
      .join(", ");

    let message = "";
    if (activeFunnelType === "discovery_tour") {
      message = lang === "es"
        ? `Hola Bryan y Dayana, soy ${clientName}. Me interesa reservar un Discovery Tour para visitar: ${wishlistNames}. Fechas propuestas: ${tourDates}. Personas: ${tourPeople}. ¿Hospedaje?: ${tourLodging ? 'Sí (' + (tourLodgingPref || 'Sin preferencia') + ')' : 'No'}. Mi contacto es: ${clientEmail} / ${clientPhone}. ¡Gracias!`
        : `Hi Bryan & Dayana, I'm ${clientName}. I'd like to book a Discovery Tour to visit: ${wishlistNames}. Proposed dates: ${tourDates}. Guests: ${tourPeople}. Lodging?: ${tourLodging ? 'Yes (' + (tourLodgingPref || 'No pref') + ')' : 'No'}. Contact: ${clientEmail} / ${clientPhone}. Thank you!`;
    } else if (activeFunnelType === "schedule") {
      message = lang === "es"
        ? `Hola Bryan y Dayana, soy ${clientName}. Me gustaría agendar una visita o llamada para la propiedad: ${wishlistNames}. Fecha sugerida: ${preferredDate}. Rango de hora: ${preferredTime}. Medio de contacto: ${contactMethod}. Mi contacto es: ${clientEmail} / ${clientPhone}. ¡Gracias!`
        : `Hi Bryan & Dayana, I'm ${clientName}. I'd like to schedule a visit or call for: ${wishlistNames}. Preferred date: ${preferredDate}. Time: ${preferredTime}. Contact method: ${contactMethod}. Contact: ${clientEmail} / ${clientPhone}. Thank you!`;
    } else if (activeFunnelType === "inquiry") {
      message = lang === "es"
        ? `Hola Bryan y Dayana, soy ${clientName}. Tengo una consulta sobre la propiedad ${wishlistNames}: "${inquiryMessage}". Mi contacto es: ${clientEmail} / ${clientPhone}. ¡Gracias!`
        : `Hi Bryan & Dayana, I'm ${clientName}. I have a question about ${wishlistNames}: "${inquiryMessage}". Contact: ${clientEmail} / ${clientPhone}. Thank you!`;
    } else {
      const service = qualification.requestedService;
      if (service === "information") {
        message = lang === "es"
          ? `Hola Bryan y Dayana, soy ${clientName}. Estoy interesado/a en recibir información detallada sobre la(s) siguiente(s) propiedad(es) de mi wishlist: ${wishlistNames}. Mi contacto es: ${clientEmail} / ${clientPhone}. Quedo atento/a a su respuesta. ¡Muchas gracias!`
          : `Hi Bryan & Dayana, I'm ${clientName}. I'm interested in receiving detailed information about the following propert${wishlistNames.includes(",") ? "ies" : "y"} from my wishlist: ${wishlistNames}. You can reach me at: ${clientEmail} / ${clientPhone}. Looking forward to hearing from you!`;
      } else if (service === "visit") {
        message = lang === "es"
          ? `Hola Bryan y Dayana, soy ${clientName}. Me gustaría coordinar una visita presencial a la(s) siguiente(s) propiedad(es): ${wishlistNames}. Mi disponibilidad es flexible y pueden contactarme en: ${clientEmail} / ${clientPhone}. ¡Gracias de antemano!`
          : `Hi Bryan & Dayana, I'm ${clientName}. I'd like to coordinate a property visit to: ${wishlistNames}. I'm flexible on timing and you can reach me at: ${clientEmail} / ${clientPhone}. Thank you!`;
      } else if (service === "guided_tour") {
        message = lang === "es"
          ? `Hola Bryan y Dayana, soy ${clientName}. Me interesa el tour guiado con transporte incluido para visitar: ${wishlistNames}. Por favor indíqueme fechas disponibles y cualquier detalle del recorrido. Mi contacto: ${clientEmail} / ${clientPhone}. ¡Con mucho gusto!`
          : `Hi Bryan & Dayana, I'm ${clientName}. I'm interested in the guided tour with transportation included to visit: ${wishlistNames}. Please let me know available dates and any tour details. Contact me at: ${clientEmail} / ${clientPhone}. Thank you!`;
      }
    }

    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`, "_blank");
  };

  const handleNextStep = () => {
    if (currentStep === 1 && (!clientName || !clientEmail || !clientPhone)) {
      setFormError(lang === "es" ? "Por favor complete sus datos de contacto." : "Please fill out your contact details.");
      return;
    }
    if (activeFunnelType === "discovery_tour") {
      if (currentStep === 2 && !tourDates) {
        setFormError(lang === "es" ? "Por favor indique las fechas propuestas." : "Please indicate the proposed dates.");
        return;
      }
      if (currentStep === 3 && !qualification.budget) {
        setFormError(lang === "es" ? "Por favor complete su información financiera." : "Please fill out your financial information.");
        return;
      }
    } else {
      if (currentStep === 2 && (!qualification.budget || !qualification.financing)) {
        setFormError(lang === "es" ? "Por favor complete su información financiera." : "Please fill out your financial information.");
        return;
      }
      if (currentStep === 3 && !qualification.horizon) {
        setFormError(lang === "es" ? "Por favor indique su horizonte de compra." : "Please indicate your purchase horizon.");
        return;
      }
    }
    setFormError("");
    setCurrentStep(prev => prev + 1);
  };

  const handleBackStep = () => {
    setFormError("");
    setCurrentStep(prev => prev - 1);
  };

  // Filtering state
  const [priceFilter, setPriceFilter] = useState("all");
  const [sizeFilter, setSizeFilter] = useState("all");
  const [provinceFilter, setProvinceFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [lifestyleFilter, setLifestyleFilter] = useState("all");
  const [transactionTypeFilter, setTransactionTypeFilter] = useState("all");
  
  const [selectedAmenityGroups, setSelectedAmenityGroups] = useState<string[]>([]);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const AMENITY_GROUPS = useMemo(() => ({
    ocean: {
      label: lang === "es" ? "Playa y Vista al Mar" : "Beach & Ocean View",
      tags: ["Oceanfront", "Ocean Sounds", "Infinity View", "Panoramic", "Private Beach", "Marina Views", "Yacht Mooring", "Cliffside", "Surf Access", "Surfer's Dream", "270° Views", "Peninsula Tip", "Sunset Facing"]
    },
    nature: {
      label: lang === "es" ? "Naturaleza y Selva" : "Nature & Jungle Vibe",
      tags: ["Eco-Luxury", "Jungle Brutalism", "High Altitude", "Sustainable", "Glass House", "Creek-side", "Canopy Walkway", "Rainforest", "Wildlife Integration", "Wellness", "Open Air", "Yoga Pavilion"]
    },
    vip: {
      label: lang === "es" ? "Amenidades VIP (Helipuerto/Funicular)" : "VIP Amenities (Helipad/Funicular)",
      tags: ["Helipad Access", "Yacht Mooring", "Private Funicular"]
    },
    design: {
      label: lang === "es" ? "Privacidad y Diseño Premium" : "Privacy & Premium Design",
      tags: ["Ultra-Luxury", "Minimalist", "Intimate", "Family Estate", "Industrial Chic", "Exclusive", "Secluded", "Tropical Modernism"]
    },
    airbnb: {
      label: lang === "es" ? "Listo para Alquiler (Airbnb Ready)" : "Rental Ready (Airbnb Approved)",
      tags: ["Resort Amenities", "Gastronomic Center", "Wellness", "Surf Access", "City Center", "Infinity Pool"]
    },
    road: {
      label: lang === "es" ? "Fácil Acceso (Calle Pavimentada)" : "Easy Access (Paved Roads)",
      tags: ["City Center", "Gastronomic Center", "Skyline View", "Smart Home", "Resort Amenities"]
    },
    sustainable: {
      label: lang === "es" ? "Autosostenible (Eco-Friendly)" : "Autosustainable (Eco-Friendly)",
      tags: ["Sustainable", "Eco-Luxury", "Rainforest", "Creek-side", "Wildlife Integration"]
    },
    sports: {
      label: lang === "es" ? "Campo de Golf y Marina" : "Golf & Marina Lifestyle",
      tags: ["Golf Cart Access", "Marina Views", "Yacht Mooring", "Resort Amenities"]
    }
  }), [lang]);

  const availableRegions = useMemo(() => {
    const baseRegions = regions
      .filter(r => r.visible && (provinceFilter === "all" || r.province === provinceFilter))
      .map(r => r.name);

    // Also include any custom location created in admin dashboard that matches the selected province
    const activeLocations = properties
      .filter(p => provinceFilter === "all" || p.province === provinceFilter)
      .map(p => p.location);

    const merged = new Set([...baseRegions, ...activeLocations]);
    return Array.from(merged).sort();
  }, [provinceFilter, properties, regions]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    properties.forEach(p => (p.vibeTags || []).forEach(t => tags.add(t)));
    return Array.from(tags).sort();
  }, [properties]);

  const segmentCounts = useMemo(() => {
    const counts = { Luxury: 0, Standard: 0, Commercial: 0 };
    properties.forEach(p => {
      const segs = Array.isArray(p.segment) ? p.segment : (p.segment ? [p.segment] : []);
      if (segs.includes("Luxury")) counts.Luxury++;
      if (segs.includes("Standard")) counts.Standard++;
      if (segs.includes("Commercial")) counts.Commercial++;
    });
    return counts;
  }, [properties]);

  const SERVICE_CARDS = useMemo(() => [
    {
      title: t.services.cards[0].title,
      description: t.services.cards[0].description,
      icon: Sparkles,
    },
    {
      title: t.services.cards[1].title,
      description: t.services.cards[1].description,
      icon: Compass,
    },
    {
      title: t.services.cards[2].title,
      description: t.services.cards[2].description,
      icon: Mail,
    },
  ], [t]);

  const CONTACT_CHANNELS = [
    {
      label: "Instagram",
      href: "https://www.instagram.com/imaginere.cr?utm_source=qr&igsh=aWV1anFiaHoxNXdz",
      icon: Camera,
    },
    {
      label: "Facebook",
      href: "https://www.facebook.com/share/1HXeL5UUnj/",
      icon: Share2,
    },
    {
      label: "Whatsapp",
      href: "https://wa.me/message/4EBZCHNEZWC2A1",
      icon: MessageCircle,
    },
    {
      label: "Email",
      href: "mailto:Imaginerepm@gmail.com",
      icon: Mail,
    },
  ];

  // Set to true once the catalog grows and you want to re-enable segment & advanced filters
  const SHOW_CATALOG_FILTERS = false;

  // Filter properties
  const filteredProperties = useMemo(() => {
    const list = !SHOW_CATALOG_FILTERS
      ? [...properties]
      : properties.filter(p => {
      // Segment Filter
      if (Array.isArray(p.segment)) {
        if (!p.segment.includes(activeSegment)) return false;
      } else {
        if (p.segment !== activeSegment) return false;
      }

      // Price Filter (normalizing CRC to USD equivalent if needed)
      const priceInUSD = p.currency === "CRC" ? p.price / 500 : p.price;
      if (priceFilter === "under-200k" && priceInUSD >= 200000) return false;
      if (priceFilter === "200k-500k" && (priceInUSD < 200000 || priceInUSD > 500000)) return false;
      if (priceFilter === "500k-700k" && (priceInUSD < 500000 || priceInUSD > 700000)) return false;
      if (priceFilter === "700k-1m" && (priceInUSD < 700000 || priceInUSD > 1000000)) return false;
      if (priceFilter === "1m-2m" && (priceInUSD < 1000000 || priceInUSD > 2000000)) return false;
      if (priceFilter === "over-2m" && priceInUSD <= 2000000) return false;

      // Size Filter
      if (sizeFilter === "under-5k" && p.sqft >= 5000) return false;
      if (sizeFilter === "5k-10k" && (p.sqft < 5000 || p.sqft > 10000)) return false;
      if (sizeFilter === "over-10k" && p.sqft <= 10000) return false;

      // Location Filter
      if (locationFilter !== "all" && p.location !== locationFilter) return false;

      // Province Filter
      if (provinceFilter !== "all" && p.province !== provinceFilter) return false;

      // Type Filter
      if (typeFilter !== "all") {
        if (Array.isArray(p.type)) {
          if (!p.type.includes(typeFilter)) return false;
        } else {
          if (p.type !== typeFilter) return false;
        }
      }

      // Lifestyle Filter
      if (lifestyleFilter !== "all" && p.lifestyle !== lifestyleFilter) return false;

      // Transaction Type Filter
      if (transactionTypeFilter !== "all" && p.transactionType !== transactionTypeFilter) return false;

      // Amenity Groups Filter
      if (selectedAmenityGroups.length > 0) {
        const matchesAllGroups = selectedAmenityGroups.every(groupKey => {
          const group = AMENITY_GROUPS[groupKey as keyof typeof AMENITY_GROUPS];
          return (p.vibeTags || []).some(tag => group.tags.includes(tag));
        });
        if (!matchesAllGroups) return false;
      }

      return true;
    });

    // Always place available/featured properties ahead of sold ones
    return list.sort((a, b) => {
      const rank = (s?: string) => (s === "Vendida" ? 1 : 0);
      return rank(a.status) - rank(b.status);
    });
  }, [SHOW_CATALOG_FILTERS, activeSegment, priceFilter, sizeFilter, provinceFilter, locationFilter, typeFilter, lifestyleFilter, transactionTypeFilter, selectedAmenityGroups, AMENITY_GROUPS, properties]);

  const toggleAmenityGroup = (groupKey: string) => {
    setSelectedAmenityGroups(prev =>
      prev.includes(groupKey) ? prev.filter(g => g !== groupKey) : [...prev, groupKey]
    );
  };

  return (
    <main className="min-h-screen text-pearl selection:bg-sunset selection:text-jungle relative">
      {/* Immersive Neuromarketing Background (isolated state, zero root re-renders) */}
      <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none bg-[#020f0a]">
        <RotatingBackgroundLayer
          images={siteSettings.rotatingBackgrounds}
          paused={isAdminOpen || Boolean(selectedProperty)}
          opacityClass="opacity-70"
        />
        <div className="absolute inset-0 bg-[#020f0a]/70 z-10" />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 w-full z-45 px-5 md:px-10 py-4 flex items-center justify-between gap-6 bg-black/55 backdrop-blur-2xl border-b border-white/10 shadow-2xl">
        <div className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => { setActiveTab("catalog"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          <div className="relative w-10 h-10 md:w-11 md:h-11 overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-sm shrink-0">
            <Image src={getAssetPath("/images/imagine-logo.jpg")} alt="Imagine logo" fill className="object-contain" />
          </div>
          <div className="min-w-0">
            <div className="font-serif text-lg md:text-2xl font-semibold tracking-[0.18em] uppercase leading-none">Imagine</div>
            <div className="text-[7px] sm:text-[9px] uppercase tracking-[0.14em] sm:tracking-[0.22em] text-gray-300/80 mt-1 whitespace-nowrap">
              <span className="sm:hidden">RE & PM</span>
              <span className="hidden sm:inline">Real Estate & Property Management</span>
            </div>
          </div>
        </div>

        {/* Desktop Routing Links */}
        <div className="hidden xl:flex items-center justify-center gap-2 2xl:gap-5 text-[11px] font-sans uppercase tracking-[0.16em] text-white/85 whitespace-nowrap">
          <button 
            onClick={handleCollectionClick}
            className={`transition px-3.5 py-2 border rounded-md cursor-pointer ${activeTab === "catalog" ? "border-sunset text-sunset font-bold shadow-[0_0_15px_rgba(229,199,119,0.15)]" : "border-transparent hover:text-sunset"}`}
          >
            {t.nav.collection}
          </button>
          <button 
            onClick={() => { setActiveTab("management"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            className={`transition px-3.5 py-2 border rounded-md cursor-pointer ${activeTab === "management" ? "border-sunset text-sunset font-bold shadow-[0_0_15px_rgba(229,199,119,0.15)]" : "border-transparent hover:text-sunset"}`}
          >
            {t.nav.management}
          </button>
          <button 
            onClick={() => { setActiveTab("tours"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            className={`transition px-3.5 py-2 border rounded-md cursor-pointer ${activeTab === "tours" ? "border-sunset text-sunset font-bold shadow-[0_0_15px_rgba(229,199,119,0.15)]" : "border-transparent hover:text-sunset"}`}
          >
            {t.nav.tours}
          </button>
          <button 
            onClick={() => { document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }); }}
            className="transition px-3.5 py-2 border border-transparent rounded-md cursor-pointer hover:text-sunset"
          >
            {t.nav.contact}
          </button>
        </div>

        {/* Controls: Language and Hamburger */}
        <div className="flex items-center gap-3 shrink-0">
          <button 
            onClick={() => setLang(prev => prev === "en" ? "es" : "en")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 hover:border-sunset/50 transition text-xs font-sans uppercase tracking-widest text-sunset font-semibold cursor-pointer"
          >
            <Globe size={13} />
            <span>{lang === "en" ? "ES" : "EN"}</span>
          </button>

          <button
            onClick={() => setIsMobileMenuOpen(prev => !prev)}
            className="xl:hidden inline-flex items-center justify-center p-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 transition text-white cursor-pointer"
          >
            {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 top-[88px] bg-black/60 backdrop-blur-sm z-30 xl:hidden"
            />
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-x-0 top-[88px] z-30 xl:hidden p-6 bg-[#041c16] border-b border-white/10 flex flex-col gap-4 text-center font-sans uppercase tracking-[0.25em] text-xs shadow-2xl animate-none"
            >
              <button 
                onClick={() => { setIsMobileMenuOpen(false); handleCollectionClick(); }}
                className={`py-3 transition border rounded-md cursor-pointer text-pearl/80 ${activeTab === "catalog" ? "border-sunset text-sunset font-bold shadow-[0_0_15px_rgba(229,199,119,0.15)]" : "border-transparent hover:text-sunset"}`}
              >
                {t.nav.collection}
              </button>
              <button 
                onClick={() => { setActiveTab("management"); setIsMobileMenuOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className={`py-3 transition border rounded-md cursor-pointer text-pearl/80 ${activeTab === "management" ? "border-sunset text-sunset font-bold shadow-[0_0_15px_rgba(229,199,119,0.15)]" : "border-transparent hover:text-sunset"}`}
              >
                {t.nav.management}
              </button>
              <button 
                onClick={() => { setActiveTab("tours"); setIsMobileMenuOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className={`py-3 transition border rounded-md cursor-pointer text-pearl/80 ${activeTab === "tours" ? "border-sunset text-sunset font-bold shadow-[0_0_15px_rgba(229,199,119,0.15)]" : "border-transparent hover:text-sunset"}`}
              >
                {t.nav.tours}
              </button>
              <button 
                onClick={() => { setIsMobileMenuOpen(false); setTimeout(() => { document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }); }, 150); }}
                className="py-3 transition border border-transparent rounded-md cursor-pointer text-pearl/80 hover:text-sunset"
              >
                {t.nav.contact}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Views Routing */}
      {activeTab === "catalog" && (
        <>
          {/* Compact Editorial Hero — keeps properties immediately visible with minimal scroll */}
          <section className="relative overflow-hidden pt-28 pb-10 md:pt-32 md:pb-12 px-6 md:px-12">
            <div className="absolute inset-0 z-0">
              <RotatingBackgroundLayer
                images={siteSettings.rotatingBackgrounds}
                paused={isAdminOpen || Boolean(selectedProperty)}
                opacityClass="opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#020f0a]/60 via-[#02140f]/55 to-[#020f0a]" />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="relative z-10 w-full max-w-[1600px] mx-auto"
            >
              <TiltCard className="w-full rounded-[2rem]">
                <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10 px-6 py-7 md:px-10 md:py-8 w-full rounded-[2rem] border border-white/10 bg-black/45 shadow-[0_30px_90px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1)] backdrop-blur-md overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />

                  {/* Portrait of Bryan & Dayana */}
                  <div className="shrink-0 rounded-full border border-sunset/35 bg-white/5 p-1.5 shadow-lg shadow-black/40">
                    <div className="relative h-28 w-28 sm:h-32 sm:w-32 md:h-40 md:w-40 overflow-hidden rounded-full border border-sunset/55">
                      <Image
                        src={getAssetPath("/images/bryan-dayana.jpg")}
                        alt="Bryan & Dayana"
                        fill
                        className="object-cover object-[50%_20%] transition duration-500 hover:scale-105"
                        priority
                      />
                    </div>
                  </div>

                  {/* Headline, Personal Intro & Direct CTAs */}
                  <div className="flex-1 text-center md:text-left">
                    <div className="inline-flex items-center justify-center gap-2 rounded-full border border-sunset/25 bg-[#e5c777]/10 px-4 py-1.5 text-[9px] md:text-[11px] uppercase tracking-[0.3em] text-sunset/95 font-semibold">
                      {t.hero.badge}
                    </div>

                    <h1 className="mt-4 text-2xl sm:text-3xl md:text-4xl xl:text-5xl font-serif uppercase tracking-[-0.02em] leading-[1.15] text-pearl">
                      <span>{t.hero.title1} </span>
                      <span className="text-sunset">{t.hero.title2}</span>
                    </h1>

                    <p className="mt-3 max-w-3xl text-xs md:text-sm leading-relaxed text-pearl/85 font-sans italic">
                      &ldquo;{(t.hero as any).intro}&rdquo;
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-3 relative z-10">
                      <button 
                        onClick={() => { document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" }); }}
                        className="bg-sunset text-[#02100b] hover:bg-white px-7 py-3 rounded-full text-[10px] md:text-xs font-sans uppercase tracking-[0.2em] font-bold transition-all cursor-pointer shadow-[0_0_20px_rgba(212,175,55,0.28)]"
                      >
                        {t.hero.ctaPrimary}
                      </button>
                      <button 
                        onClick={() => { setActiveTab("management"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                        className="px-7 py-3 rounded-full text-[10px] md:text-xs font-sans uppercase tracking-[0.2em] font-bold text-pearl border border-white/20 hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        {t.hero.ctaSecondary}
                      </button>
                    </div>
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          </section>

          {/* The Property Engine (Catalog) — Front and Center */}
          <section id="collection" className={`pt-8 pb-20 px-6 md:px-12 transition-colors duration-500 scroll-mt-24 ${SHOW_CATALOG_FILTERS ? catalogTheme.bg : "bg-[#020f0a]/40"}`}>
            
            {!SHOW_CATALOG_FILTERS && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-4 max-w-[1600px] mx-auto pb-6 border-b border-white/10"
              >
                <div>
                  <div className="text-xs font-sans uppercase tracking-[0.3em] mb-2 font-semibold text-sunset">
                    {lang === "es" ? "Portafolio Exclusivo" : "Exclusive Portfolio"}
                  </div>
                  <h2 className="text-3xl md:text-5xl font-serif text-pearl drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                    {lang === "es" ? "Nuestras Propiedades" : "Featured Properties"}
                  </h2>
                </div>
                <p className="font-sans text-gray-300/80 max-w-md text-xs md:text-sm leading-relaxed">
                  {lang === "es"
                    ? "Explora nuestra selección curada de propiedades en Costa Rica con galería HD, recorridos 360° y video."
                    : "Explore our curated selection of Costa Rica properties with HD galleries, 360° tours, and video."}
                </p>
              </motion.div>
            )}

            {SHOW_CATALOG_FILTERS && (
              <>
            {/* Category Selector Directive Header */}
            <motion.div 
              initial={{ opacity: 0, x: -60 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
              id="categories-header" 
              className="max-w-[1600px] mx-auto mb-8 scroll-mt-28"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10">
                <div>
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sunset/15 border border-sunset/35 text-sunset text-[10px] font-sans uppercase tracking-[0.25em] font-semibold mb-3">
                    <Sparkles size={12} className="animate-pulse" />
                    {lang === "es" ? "Paso 1: Selecciona una Categoría" : "Step 1: Select a Category"}
                  </div>
                  <h2 className="text-2xl md:text-4xl font-serif text-pearl font-bold drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                    {lang === "es" ? "Explora Nuestras Colecciones de Propiedades" : "Explore Our Property Collections"}
                  </h2>
                </div>
                <p className="text-xs md:text-sm text-gray-300/80 font-sans max-w-xl leading-relaxed">
                  {lang === "es" 
                    ? "Haz clic en cualquiera de los 3 segmentos a continuación para filtrar y desplegar las propiedades disponibles en el catálogo."
                    : "Click on any of the 3 segments below to filter and display the available properties in our catalog."
                  }
                </p>
              </div>
            </motion.div>

            {/* Segment Selector Tabs */}
            <motion.div 
              initial={{ opacity: 0, x: 60 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16 max-w-[1600px] mx-auto"
            >
              {[
                { 
                  id: "Luxury", 
                  label: lang === "es" ? "Colección Signature" : "Signature Collection", 
                  desc: lang === "es" ? "Propiedades selectas con ubicaciones y acabados premium" : "Handpicked premium properties in prime locations",
                  icon: Sparkles,
                  activeColor: "border-sunset text-sunset bg-[#e5c777]/10 shadow-[0_0_30px_rgba(229,199,119,0.18)] scale-[1.02] ring-1 ring-sunset/40",
                  hoverColor: "border-white/15 hover:border-sunset/60 hover:bg-white/5 hover:text-sunset text-pearl/80 hover:scale-[1.01]"
                },
                { 
                  id: "Standard", 
                  label: lang === "es" ? "Residencial & Lotes" : "Residential & Land", 
                  desc: lang === "es" ? "Casas familiares, quintas de descanso y lotes listos para construir" : "Family homes, rest estates and lots ready to build",
                  icon: HomeIcon,
                  activeColor: "border-cyan-400 text-cyan-400 bg-cyan-400/10 shadow-[0_0_30px_rgba(34,211,238,0.18)] scale-[1.02] ring-1 ring-cyan-400/40",
                  hoverColor: "border-white/15 hover:border-cyan-400/60 hover:bg-white/5 hover:text-cyan-400 text-pearl/80 hover:scale-[1.01]"
                },
                { 
                  id: "Commercial", 
                  label: lang === "es" ? "Comercial & Inversiones" : "Commercial & Investments", 
                  desc: lang === "es" ? "Locales, bodegas y proyectos comerciales con alto potencial" : "Commercial buildings, warehouses and ROI projects",
                  icon: Building2,
                  activeColor: "border-blue-400 text-blue-400 bg-blue-400/10 shadow-[0_0_30px_rgba(96,165,250,0.18)] scale-[1.02] ring-1 ring-blue-400/40",
                  hoverColor: "border-white/15 hover:border-blue-400/60 hover:bg-white/5 hover:text-blue-400 text-pearl/80 hover:scale-[1.01]"
                }
              ].map(seg => {
                const Icon = seg.icon;
                const isActive = activeSegment === seg.id;
                return (
                  <button
                    key={seg.id}
                    onClick={() => {
                      setActiveSegment(seg.id as any);
                      setPriceFilter("all");
                      setSizeFilter("all");
                      setProvinceFilter("all");
                      setLocationFilter("all");
                      setTypeFilter("all");
                      setLifestyleFilter("all");
                      setTransactionTypeFilter("all");
                    }}
                    className={`relative p-6 rounded-3xl border text-left transition-all duration-300 cursor-pointer overflow-hidden group ${
                      isActive ? seg.activeColor : seg.hoverColor
                    }`}
                  >
                    {/* Background gradient layout */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    
                    <div className="flex items-start justify-between gap-4 relative z-10">
                      <div className="flex items-start gap-4">
                        <div className={`p-3 rounded-2xl transition duration-300 shrink-0 ${
                          isActive ? "bg-white/15 shadow-inner" : "bg-white/5 group-hover:bg-white/10"
                        }`}>
                          <Icon size={22} className="transition duration-300" />
                        </div>
                        <div>
                          <div className="font-serif text-base md:text-lg tracking-wide font-bold flex items-center gap-2 flex-wrap">
                            <span>{seg.label}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 border border-white/15">
                              {segmentCounts[seg.id as keyof typeof segmentCounts]}
                            </span>
                          </div>
                          <div className="text-[11px] opacity-80 font-sans tracking-wide mt-1.5 leading-relaxed">{seg.desc}</div>
                        </div>
                      </div>

                      {/* Active / Selection Badge */}
                      <div className="shrink-0 pt-0.5">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 border border-current text-[9px] font-mono uppercase tracking-wider font-bold shadow-md">
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                            {lang === "es" ? "Seleccionado" : "Selected"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/15 text-[9px] font-mono text-pearl/70 group-hover:text-pearl group-hover:border-white/40 transition">
                            {lang === "es" ? "Haz clic »" : "Click »"}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: -60 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
              className="mb-16 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 max-w-[1600px] mx-auto"
            >
              <div>
                <h2 className={`text-xs font-sans uppercase tracking-[0.3em] mb-3 font-semibold ${catalogTheme.textAccent}`}>
                  {lang === "es" ? "Portafolio Segmentado" : "Segmented Portfolio"}
                </h2>
                <h3 className="text-3xl md:text-5xl font-serif drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                  {lang === "es" 
                    ? (activeSegment === "Luxury" ? "Colección Signature" : activeSegment === "Standard" ? "Inmobiliaria Residencial" : "Bienes Raíces Comerciales")
                    : (activeSegment === "Luxury" ? "Signature Collection" : activeSegment === "Standard" ? "Residential Realty" : "Commercial Estates")
                  }
                </h3>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <p className="font-sans text-gray-400 max-w-md text-xs md:text-sm leading-relaxed">
                  {lang === "es"
                    ? "Explore nuestro inventario curado y filtrado específicamente para responder a su perfil de inversión y estilo de vida."
                    : "Explore our curated inventory tailored to match your specific investment profile and lifestyle requirements."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById("categories-header")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-pearl text-xs font-mono uppercase tracking-wider transition duration-200 cursor-pointer shrink-0 shadow-sm"
                >
                  <ArrowRight size={13} className="-rotate-90 text-sunset" />
                  {lang === "es" ? "Cambiar Categoría Arriba" : "Change Category Above"}
                </button>
              </div>
            </motion.div>

            {/* Advanced Filters */}
            <div className="mb-16 space-y-6 max-w-[1600px] mx-auto">
              <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-6">
                {/* Price range */}
                <div className={`rounded-3xl border p-5 shadow-sm bg-white/5 ${catalogTheme.borderAccent}`}>
                  <div className={`text-[10px] uppercase tracking-[0.3em] mb-2 font-semibold ${catalogTheme.textAccent}`}>{t.catalog.filters.priceTitle}</div>
                  <label className="block text-[9px] font-sans text-gray-400 uppercase tracking-widest mb-1.5">{t.catalog.filters.priceLabel}</label>
                  <div className="relative">
                    <select 
                      value={priceFilter}
                      onChange={(e) => setPriceFilter(e.target.value)}
                      className={`w-full border text-pearl text-xs font-sans px-3 py-2.5 rounded-xl appearance-none focus:outline-none cursor-pointer pr-8 animate-none border-white/10 ${catalogTheme.selectBg}`}
                    >
                       <option value="all">{t.catalog.filters.all}</option>
                       <option value="under-200k">{t.catalog.filters.under200k}</option>
                       <option value="200k-500k">{t.catalog.filters.between200kand500k}</option>
                       <option value="500k-700k">{t.catalog.filters.between500kand700k}</option>
                       <option value="700k-1m">{t.catalog.filters.between700kand1m}</option>
                       <option value="1m-2m">{t.catalog.filters.between1mand2m}</option>
                       <option value="over-2m">{t.catalog.filters.over2m}</option>
                    </select>
                    <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${catalogTheme.textAccent}`} size={13} />
                  </div>
                </div>

                {/* Property Type */}
                <div className={`rounded-3xl border p-5 shadow-sm bg-white/5 ${catalogTheme.borderAccent}`}>
                  <div className={`text-[10px] uppercase tracking-[0.3em] mb-2 font-semibold ${catalogTheme.textAccent}`}>{t.catalog.filters.typeLabel}</div>
                  <label className="block text-[9px] font-sans text-gray-400 uppercase tracking-widest mb-1.5">{lang === "es" ? "Filtrar por tipo" : "Filter by type"}</label>
                  <div className="relative">
                    <select 
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className={`w-full border text-pearl text-xs font-sans px-3 py-2.5 rounded-xl appearance-none focus:outline-none cursor-pointer pr-8 animate-none border-white/10 ${catalogTheme.selectBg}`}
                    >
                      <option value="all">{t.catalog.filters.allTypes}</option>
                      {propertyTypes
                        .filter(pt => pt.visible)
                        .map(pt => (
                          <option key={pt.id} value={pt.id}>
                            {lang === "es" ? pt.nameEs : pt.nameEn}
                          </option>
                        ))
                      }
                    </select>
                    <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${catalogTheme.textAccent}`} size={13} />
                  </div>
                </div>

                {/* Province */}
                <div className={`rounded-3xl border p-5 shadow-sm bg-white/5 ${catalogTheme.borderAccent}`}>
                  <div className={`text-[10px] uppercase tracking-[0.3em] mb-2 font-semibold ${catalogTheme.textAccent}`}>{t.catalog.filters.provinceTitle}</div>
                  <label className="block text-[9px] font-sans text-gray-400 uppercase tracking-widest mb-1.5">{t.catalog.filters.provinceLabel}</label>
                  <div className="relative">
                    <select 
                      value={provinceFilter}
                      onChange={(e) => {
                        setProvinceFilter(e.target.value);
                        setLocationFilter("all");
                      }}
                      className={`w-full border text-pearl text-xs font-sans px-3 py-2.5 rounded-xl appearance-none focus:outline-none cursor-pointer pr-8 animate-none border-white/10 ${catalogTheme.selectBg}`}
                    >
                      <option value="all">{t.catalog.filters.allProvinces}</option>
                      <option value="San José">San José</option>
                      <option value="Alajuela">Alajuela</option>
                      <option value="Cartago">Cartago</option>
                      <option value="Heredia">Heredia</option>
                      <option value="Guanacaste">Guanacaste</option>
                      <option value="Puntarenas">Puntarenas</option>
                      <option value="Limón">Limón</option>
                    </select>
                    <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${catalogTheme.textAccent}`} size={13} />
                  </div>
                </div>

                {/* Region */}
                <div className={`rounded-3xl border p-5 shadow-sm bg-white/5 ${catalogTheme.borderAccent}`}>
                  <div className={`text-[10px] uppercase tracking-[0.3em] mb-2 font-semibold ${catalogTheme.textAccent}`}>{t.catalog.filters.locTitle}</div>
                  <label className="block text-[9px] font-sans text-gray-400 uppercase tracking-widest mb-1.5">{t.catalog.filters.locLabel}</label>
                  <div className="relative">
                    <select 
                      value={locationFilter}
                      onChange={(e) => setLocationFilter(e.target.value)}
                      className={`w-full border text-pearl text-xs font-sans px-3 py-2.5 rounded-xl appearance-none focus:outline-none cursor-pointer pr-8 animate-none border-white/10 ${catalogTheme.selectBg}`}
                    >
                      <option value="all">{t.catalog.filters.allLocs}</option>
                      {availableRegions.map(location => (
                        <option key={location} value={location}>{location}</option>
                      ))}
                    </select>
                    <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${catalogTheme.textAccent}`} size={13} />
                  </div>
                </div>

                {/* Lifestyle */}
                <div className={`rounded-3xl border p-5 shadow-sm bg-white/5 ${catalogTheme.borderAccent}`}>
                  <div className={`text-[10px] uppercase tracking-[0.3em] mb-2 font-semibold ${catalogTheme.textAccent}`}>{t.catalog.filters.lifestyleLabel}</div>
                  <label className="block text-[9px] font-sans text-gray-400 uppercase tracking-widest mb-1.5">{lang === "es" ? "Ambiente" : "Vibe"}</label>
                  <div className="relative">
                    <select 
                      value={lifestyleFilter}
                      onChange={(e) => setLifestyleFilter(e.target.value)}
                      className={`w-full border text-pearl text-xs font-sans px-3 py-2.5 rounded-xl appearance-none focus:outline-none cursor-pointer pr-8 animate-none border-white/10 ${catalogTheme.selectBg}`}
                    >
                      <option value="all">{t.catalog.filters.allLifestyles}</option>
                      <option value="Naturaleza">{lang === "es" ? "Naturaleza" : "Nature"}</option>
                      <option value="Ciudad">{lang === "es" ? "Ciudad" : "City"}</option>
                    </select>
                    <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${catalogTheme.textAccent}`} size={13} />
                  </div>
                </div>

                {/* Tipo de Transacción */}
                <div className={`rounded-3xl border p-5 shadow-sm bg-white/5 ${catalogTheme.borderAccent}`}>
                  <div className={`text-[10px] uppercase tracking-[0.3em] mb-2 font-semibold ${catalogTheme.textAccent}`}>{lang === "es" ? "Transacción" : "Transaction"}</div>
                  <label className="block text-[9px] font-sans text-gray-400 uppercase tracking-widest mb-1.5">{lang === "es" ? "Operación" : "Operation"}</label>
                  <div className="relative">
                    <select 
                      value={transactionTypeFilter}
                      onChange={(e) => setTransactionTypeFilter(e.target.value)}
                      className={`w-full border text-pearl text-xs font-sans px-3 py-2.5 rounded-xl appearance-none focus:outline-none cursor-pointer pr-8 animate-none border-white/10 ${catalogTheme.selectBg}`}
                    >
                      <option value="all">{lang === "es" ? "Todos" : "All"}</option>
                      <option value="Venta">{lang === "es" ? "Venta" : "Sale"}</option>
                      <option value="Alquiler">{lang === "es" ? "Alquiler" : "Rent"}</option>
                    </select>
                    <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${catalogTheme.textAccent}`} size={13} />
                  </div>
                </div>

                {/* Currency Mode */}
                <div className={`rounded-3xl border p-5 shadow-sm bg-white/5 ${catalogTheme.borderAccent}`}>
                  <div className={`text-[10px] uppercase tracking-[0.3em] mb-2 font-semibold ${catalogTheme.textAccent}`}>{t.catalog.filters.currencyLabel}</div>
                  <label className="block text-[9px] font-sans text-gray-400 uppercase tracking-widest mb-1.5">{lang === "es" ? "Ver precios" : "Show price"}</label>
                  <div className="relative">
                    <select 
                      value={currencyMode}
                      onChange={(e) => setCurrencyMode(e.target.value as "USD" | "CRC" | "EUR" | "JPY")}
                      className={`w-full border text-pearl text-xs font-sans px-3 py-2.5 rounded-xl appearance-none focus:outline-none cursor-pointer pr-8 animate-none border-white/10 ${catalogTheme.selectBg}`}
                    >
                      <option value="USD">{t.catalog.filters.showUSD}</option>
                      <option value="CRC">{t.catalog.filters.showCRC}</option>
                      <option value="EUR">{t.catalog.filters.showEUR}</option>
                      <option value="JPY">{t.catalog.filters.showJPY}</option>
                    </select>
                    <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${catalogTheme.textAccent}`} size={13} />
                  </div>
                  {/* Live Rate Indicator */}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="text-[9px] text-gray-500 font-sans leading-tight">
                      {ratesLoading
                        ? (lang === "es" ? "Actualizando..." : "Updating...")
                        : ratesUpdatedAt
                          ? (lang === "es"
                              ? `TC: ${ratesUpdatedAt.toLocaleTimeString("es-CR", { hour: "2-digit", minute: "2-digit" })}`
                              : `Rate: ${ratesUpdatedAt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`)
                          : (lang === "es" ? "Tipo de cambio en vivo" : "Live exchange rate")
                      }
                    </div>
                    <button
                      type="button"
                      onClick={fetchRates}
                      disabled={ratesLoading}
                      title={lang === "es" ? "Actualizar tipo de cambio" : "Refresh exchange rate"}
                      className={`p-1 rounded-lg transition cursor-pointer ${ratesLoading ? "text-gray-600" : `${catalogTheme.textAccent} hover:bg-white/10`}`}
                    >
                      <RefreshCw size={11} className={ratesLoading ? "animate-spin" : ""} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters(prev => !prev)}
                  className="flex items-center gap-2 text-[11px] font-sans uppercase tracking-[0.25em] text-sunset font-semibold hover:text-white transition cursor-pointer"
                >
                  <span>{showAdvancedFilters ? "−" : "+"}</span>
                  <span>{lang === "es" ? "Filtrar por Amenidades y Estilo (Opcional)" : "Filter by Amenities & Style (Optional)"}</span>
                </button>

                <AnimatePresence>
                  {showAdvancedFilters && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden mt-6"
                    >
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {Object.entries(AMENITY_GROUPS).map(([key, group]) => {
                          const isSelected = selectedAmenityGroups.includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => toggleAmenityGroup(key)}
                              className={`rounded-[2rem] border px-6 py-4 text-[10px] font-sans uppercase tracking-[0.2em] transition duration-250 cursor-pointer text-center leading-relaxed h-full flex items-center justify-center ${
                                isSelected
                                  ? "bg-sunset border-sunset text-jungle font-bold shadow-[0_8px_30px_rgba(212,175,55,0.2)]"
                                  : "bg-white/5 border-white/10 text-gray-300 hover:border-sunset/40 hover:text-white"
                              }`}
                            >
                              {group.label}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
              </>
            )}

            {/* Property Grid layout */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-[1600px] mx-auto"
            >
              <AnimatePresence>
                {filteredProperties.map((property) => (
                  <motion.div
                    key={property.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                  >
                    <PropertyCard
                      property={property}
                      onClick={setSelectedProperty}
                      wishlisted={wishlistedIds.includes(property.id)}
                      onToggleWishlist={toggleWishlist}
                      lang={lang}
                      currencyMode={currencyMode}
                      rates={rates}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {filteredProperties.length === 0 && (
                <div className="col-span-full py-16 px-6 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl text-center space-y-6 max-w-2xl mx-auto my-8 shadow-2xl">
                  <div className="w-16 h-16 rounded-full bg-sunset/15 border border-sunset/35 text-sunset flex items-center justify-center mx-auto shadow-inner">
                    <Compass size={28} className="animate-spin-slow" />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-lg md:text-2xl font-serif text-pearl font-bold">
                      {SHOW_CATALOG_FILTERS
                        ? (lang === "es" ? "No se encontraron propiedades en esta búsqueda" : "No properties found for this search")
                        : (lang === "es" ? "Próximamente nuevas propiedades" : "New properties coming soon")}
                    </h4>
                    {SHOW_CATALOG_FILTERS && (
                      <p className="text-xs md:text-sm font-sans text-gray-300/90 leading-relaxed max-w-lg mx-auto">
                        {lang === "es"
                          ? "Por favor selecciona una de las 3 categorías principales arriba (Colección Signature, Residencial o Comercial) o limpia tus filtros actuales para desplegar el catálogo completo."
                          : "Please select one of the 3 main categories above (Signature Collection, Residential, or Commercial) or clear your active filters to display the complete catalog."
                        }
                      </p>
                    )}
                  </div>
                  {SHOW_CATALOG_FILTERS && (
                    <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          document.getElementById("categories-header")?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="bg-sunset text-jungle hover:bg-white text-xs font-bold font-mono uppercase tracking-widest px-6 py-3.5 rounded-xl transition-all duration-200 shadow-lg hover:shadow-sunset/20 cursor-pointer flex items-center gap-2"
                      >
                        <ArrowRight size={14} className="-rotate-90" />
                        {lang === "es" ? "Seleccionar Categoría Arriba" : "Select Category Above"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPriceFilter("all");
                          setSizeFilter("all");
                          setProvinceFilter("all");
                          setLocationFilter("all");
                          setTypeFilter("all");
                          setLifestyleFilter("all");
                          setTransactionTypeFilter("all");
                          setSelectedAmenityGroups([]);
                        }}
                        className="bg-white/10 hover:bg-white/20 border border-white/20 text-pearl text-xs font-mono uppercase tracking-widest px-5 py-3.5 rounded-xl transition duration-200 cursor-pointer flex items-center gap-2"
                      >
                        <RefreshCw size={14} />
                        {lang === "es" ? "Limpiar Filtros" : "Reset Filters"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>

            {/* VIP Discovery Tour Interstitial Banner (Neuromarketing Agent) */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6 }}
              className="mt-16 max-w-[1600px] mx-auto relative overflow-hidden rounded-3xl border border-sunset/30 bg-gradient-to-r from-[#01140f] to-[#022b1f] p-8 md:p-12 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8 group cursor-pointer"
              onClick={() => {
                setActiveTab("tours");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1600&q=80')] bg-cover bg-center opacity-10 group-hover:opacity-20 transition-opacity duration-700 blur-sm"></div>
              <div className="relative z-10 max-w-2xl">
                <div className="text-[10px] uppercase tracking-[0.3em] text-sunset font-bold mb-3 flex items-center gap-2">
                  <Sparkles size={14} /> {lang === "es" ? "Reserva tu expedición" : "Reserve your expedition"}
                </div>
                <h3 className="text-2xl md:text-4xl font-serif text-white mb-4">
                  {t.discoveryTours.title}
                </h3>
                <p className="text-sm md:text-base text-gray-300 font-sans leading-relaxed">
                  {t.discoveryTours.description}
                </p>
              </div>
              <div className="relative z-10 flex-shrink-0">
                <button className="h-14 px-8 rounded-full bg-sunset text-jungle font-sans font-bold uppercase tracking-widest hover:scale-105 transition-transform flex items-center gap-3 shadow-[0_10px_30px_rgba(212,175,55,0.4)]">
                  {t.discoveryTours.bookNow} <ArrowRight size={18} />
                </button>
              </div>
            </motion.div>
          </section>

          {/* Services Section — cleanly positioned right after Properties */}
          <section id="services" className="py-20 px-6 md:px-12 max-w-[1600px] mx-auto scroll-mt-24">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="mb-14 flex flex-col items-center text-center gap-4"
            >
              <div className="text-xs uppercase tracking-[0.36em] text-sunset font-semibold">{t.services.subtitle}</div>
              <h2 className="text-3xl md:text-5xl font-serif">{t.services.title}</h2>
              <p className="max-w-3xl text-sm md:text-base text-gray-300/90 leading-relaxed">
                {t.services.description}
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
              className="grid gap-6 md:grid-cols-3"
            >
              {SERVICE_CARDS.map(({ title, description, icon: Icon }) => (
                <div key={title} className="rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-[0_30px_80px_rgba(0,0,0,0.18)] backdrop-blur-xl hover:border-sunset/20 transition-all duration-300">
                  <div className="inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-sunset/10 text-sunset shadow-sm shadow-sunset/10 mb-6">
                    <Icon size={24} />
                  </div>
                  <h3 className="text-xl md:text-2xl font-serif mb-4">{title}</h3>
                  <p className="text-xs md:text-sm leading-relaxed text-gray-300/90">{description}</p>
                </div>
              ))}
            </motion.div>
          </section>
        </>
      )}

      {activeTab === "management" && (
        <section className="py-24 px-6 md:px-12 max-w-[1600px] mx-auto mt-[88px] min-h-[70vh] space-y-24">
          
          {/* Header & Calculator */}
          <div>
            <div className="mb-16 flex flex-col items-center text-center gap-4">
              <div className="text-xs uppercase tracking-[0.36em] text-sunset font-semibold">{t.propertyManagement.subtitle}</div>
              <h2 className="text-3xl md:text-5xl font-serif">{t.propertyManagement.title}</h2>
              <p className="max-w-3xl text-sm md:text-base text-gray-300/90 leading-relaxed">
                {t.propertyManagement.description}
              </p>
            </div>
            <AirbnbCalculator lang={lang} />
          </div>

          {/* PM Properties Listing (Airbnb, Website, WhatsApp) */}
          {pmProperties.length > 0 && (
            <div className="border-t border-white/5 pt-20">
              <div className="mb-12 flex flex-col items-center text-center gap-4">
                <div className="text-[10px] uppercase tracking-[0.3em] text-sunset font-semibold">
                  {lang === "es" ? "Nuestra Cartera Actual" : "Our Current Portfolio"}
                </div>
                <h3 className="text-2xl md:text-4xl font-serif">
                  {lang === "es" ? "Propiedades Bajo Nuestra Administración" : "Properties Under Our Management"}
                </h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                {pmProperties.map((prop, idx) => {
                  const isBig = idx % 4 === 0 || idx % 4 === 3;
                  return (
                  <div key={prop.id} className={`rounded-[2.5rem] border border-white/5 bg-black/20 overflow-hidden group hover:border-[#d4af37]/40 transition-all duration-700 shadow-2xl backdrop-blur-xl ${isBig ? "md:col-span-8" : "md:col-span-4"}`}>
                    <div className={`relative overflow-hidden ${isBig ? "h-80 md:h-96" : "h-64 md:h-72"}`}>
                      <Image
                        src={prop.image || getAssetPath("/images/hero-cover.jpg")}
                        alt={prop.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-1000 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#010a08] via-[#010a08]/40 to-transparent opacity-90" />
                      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-sunset/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                      <div className="absolute bottom-6 left-6 right-6 text-white transform translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
                        <h4 className={`font-serif font-bold truncate tracking-wide ${isBig ? "text-2xl md:text-3xl" : "text-lg md:text-xl"}`}>
                          {prop.name}
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] md:text-xs text-pearl/80 font-sans tracking-[0.2em] uppercase mt-2">
                          <MapPin size={12} className="text-sunset" /> {prop.location}
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-6 md:p-8 bg-gradient-to-b from-[#010a08] to-transparent">
                      <div className="flex flex-wrap gap-2 mb-8">
                        {(prop as any).features?.map((f: string) => (
                          <span key={f} className="text-[9px] uppercase tracking-[0.25em] text-sunset/90 bg-sunset/5 px-3 py-1.5 rounded-md border border-sunset/20 font-medium">
                            {f}
                          </span>
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <a
                          href={prop.airbnbUrl || "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="flex flex-col items-center justify-center gap-3 py-4 rounded-[1.5rem] border border-white/5 bg-white/[0.02] hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-400 transition-all cursor-pointer text-gray-500"
                        >
                          <HomeIcon size={20} />
                          <span className="text-[9px] uppercase tracking-[0.2em] font-semibold">Airbnb</span>
                        </a>
                        <a
                          href={prop.whatsappContact ? `https://wa.me/${prop.whatsappContact.replace(/\D/g, '')}` : "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="flex flex-col items-center justify-center gap-3 py-4 rounded-[1.5rem] border border-white/5 bg-white/[0.02] hover:bg-emerald-500/10 hover:border-emerald-500/30 hover:text-emerald-400 transition-all cursor-pointer text-gray-500"
                        >
                          <MessageCircle size={20} />
                          <span className="text-[9px] uppercase tracking-[0.2em] font-semibold">WhatsApp</span>
                        </a>
                        <a
                          href={prop.privateWebUrl || "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="flex flex-col items-center justify-center gap-3 py-4 rounded-[1.5rem] border border-white/5 bg-white/[0.02] hover:bg-blue-500/10 hover:border-blue-500/30 hover:text-blue-400 transition-all cursor-pointer text-gray-500"
                        >
                          <Globe size={20} />
                          <span className="text-[9px] uppercase tracking-[0.2em] font-semibold">Web</span>
                        </a>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Discovery Tour Promo Banner */}
          <div className="rounded-[2.5rem] border border-[#d4af37]/30 bg-gradient-to-br from-[#01140f] to-[#02241b] p-8 md:p-12 relative overflow-hidden shadow-2xl flex flex-col md:flex-row items-center gap-10 mt-12">
            <div className="absolute right-0 top-0 w-96 h-96 bg-[#d4af37]/10 rounded-full blur-[100px] pointer-events-none" />
            <div className="flex-1 relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 text-[9px] uppercase tracking-widest text-sunset font-bold mb-4">
                <Compass size={12} />
                {lang === "es" ? "Recomendado" : "Recommended"}
              </div>
              <h3 className="text-3xl md:text-4xl font-serif text-pearl leading-tight mb-4">
                {lang === "es" ? "Descubre tu próxima inversión en persona" : "Discover your next investment in person"}
              </h3>
              <p className="text-sm text-gray-300 leading-relaxed max-w-xl mb-8">
                {lang === "es" 
                  ? "Experimenta el estilo de vida que ofrecemos. Organizamos tu traslado, hospedaje y un recorrido personalizado por las propiedades que más te interesen (sean de nuestro listado o no). Nuestro Discovery Tour asegura que tomes la mejor decisión de inversión."
                  : "Experience the lifestyle we offer. We organize your transportation, lodging, and a personalized tour of the properties you're most interested in (whether they are on our list or not). Our Discovery Tour ensures you make the best investment decision."}
              </p>
              <button
                onClick={() => {
                  setActiveTab("tours");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="bg-[#d4af37] text-[#02100b] hover:bg-white px-8 py-3.5 rounded-full text-xs font-sans uppercase tracking-[0.2em] font-bold transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                {lang === "es" ? "Agendar Discovery Tour" : "Schedule Discovery Tour"} <ArrowRight size={14} />
              </button>
            </div>
            <div className="hidden lg:block w-[350px] shrink-0 relative z-10">
               <div className="relative h-[250px] rounded-3xl border border-white/20 overflow-hidden shadow-lg rotate-3 hover:rotate-0 transition-transform duration-500">
                  <Image src={getAssetPath("/images/hero-cover.jpg")} alt="Tour" fill className="object-cover" />
               </div>
            </div>
          </div>
        </section>
      )}

      {activeTab === "tours" && (
        <section className="py-24 px-6 md:px-12 max-w-[1600px] mx-auto mt-[88px] min-h-[70vh]">
          <div className="mb-16 flex flex-col items-center text-center gap-4">
            <div className="text-xs uppercase tracking-[0.36em] text-sunset font-semibold">{t.discoveryTours.subtitle}</div>
            <h2 className="text-3xl md:text-5xl font-serif">{t.discoveryTours.title}</h2>
            <p className="max-w-3xl text-sm md:text-base text-gray-300/90 leading-relaxed">
              {t.discoveryTours.description}
            </p>
          </div>
          <ToursCalendar lang={lang} wishlistProperties={wishlistedProperties} />
        </section>
      )}

      {/* Floating Wishlist Toggle Button */}
      <button
        onClick={() => setIsWishlistOpen(true)}
        className="fixed bottom-6 right-6 z-40 inline-flex items-center justify-center gap-2.5 h-14 px-6 rounded-full bg-sunset text-jungle font-sans font-bold uppercase tracking-widest shadow-[0_15px_40px_rgba(212,175,55,0.35)] hover:scale-105 active:scale-95 transition-transform duration-300 group cursor-pointer"
      >
        <Heart size={18} className="fill-jungle group-hover:animate-pulse" />
        <span className="text-[10px] md:text-xs">{t.wishlist.floatingBtnLabel}</span>
        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-jungle px-1.5 text-[9px] font-bold text-sunset">
          {wishlistCount}
        </span>
      </button>

      {/* Step-by-Step Wishlist Drawer Panel */}
      <AnimatePresence>
        {isWishlistOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsWishlistOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="relative w-full max-w-md h-full bg-[#021c15] border-l border-white/10 shadow-2xl flex flex-col z-10"
            >
              {/* Header */}
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <h3 className="font-serif text-xl text-pearl flex items-center gap-2.5">
                  <Heart size={20} className="text-sunset fill-sunset" />
                  {t.wishlist.drawerTitle}
                </h3>
                <button
                  onClick={() => setIsWishlistOpen(false)}
                  className="p-2 rounded-full border border-white/15 text-white hover:bg-white hover:text-jungle transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Scrollable Contents */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* List of saved properties */}
                <div>
                  <h4 className="text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-3">
                    {t.wishlist.intelItems} ({wishlistCount})
                  </h4>
                  {wishlistedProperties.length === 0 ? (
                    <div className="text-xs text-gray-400 py-10 text-center italic leading-relaxed">
                      {t.wishlist.emptyState}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {wishlistedProperties.map(property => (
                        <div 
                          key={property.id}
                          className="flex items-center gap-3.5 p-3 rounded-2xl border border-white/5 bg-white/5 hover:bg-white/10 transition"
                        >
                          <div className="relative w-14 h-16 rounded-xl overflow-hidden flex-shrink-0 border border-white/10">
                            <Image
                              src={getAssetPath(property.image)}
                              alt={property.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h5 className="font-serif text-sm text-pearl truncate leading-tight">
                              {lang === "es" && property.nameEs ? property.nameEs : property.name}
                            </h5>
                            <p className="text-[10px] text-sunset font-sans truncate mt-0.5">{property.location}</p>
                            <p className="text-xs text-white font-sans mt-1 font-medium">{formatCognitivePrice(property.price, currencyMode, lang, rates)}</p>
                          </div>
                          <button
                            onClick={() => removeFromWishlist(property.id)}
                            className="p-2 rounded-xl border border-white/10 hover:border-rose-400 hover:bg-rose-500/10 text-gray-400 hover:text-rose-400 transition cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Multi-step Qualification Form Funnel */}
                {wishlistCount > 0 && !leadScore && (
                  <div className="border-t border-white/10 pt-6">
                    {/* Locked Status Banner */}
                    <div className="p-4 rounded-2xl bg-black/25 border border-white/5 text-center text-xs space-y-2 mb-6">
                      <div className="flex items-center justify-center gap-2 text-[#d4af37] font-semibold uppercase tracking-wider text-[10px]">
                        <Shield size={14} />
                        <span>{lang === "es" ? "Estatus: Consulta Bloqueada" : "Status: Advisory Locked"}</span>
                      </div>
                      <p className="text-[10px] text-gray-400 font-light leading-relaxed">
                        {lang === "es"
                          ? "Para consultar disponibilidad de estas propiedades exclusivas, complete el formulario de perfil de 4 pasos abajo."
                          : "To consult availability on these exclusive properties, please complete the 4-step profile form below."}
                      </p>
                    </div>

                    <div className="mb-6 flex justify-between items-center">
                      <div>
                        <span className="text-[9px] uppercase tracking-[0.3em] text-sunset font-semibold">
                          {t.wishlist.steps.step} {currentStep} / {activeFunnelType === "discovery_tour" || !activeFunnelType ? 4 : 2}
                        </span>
                        <h4 className="font-serif text-lg text-pearl mt-0.5 animate-none">
                          {currentStep === 1 && t.wishlist.steps.step1}
                          {currentStep === 2 && (
                            activeFunnelType === "discovery_tour" ? (lang === "es" ? "2. Detalles del Tour" : "2. Tour Details") :
                            activeFunnelType === "schedule" ? (lang === "es" ? "2. Agendar Cita" : "2. Schedule Call/Visit") :
                            activeFunnelType === "inquiry" ? (lang === "es" ? "2. Realizar Consulta" : "2. Send Inquiry") :
                            t.wishlist.steps.step2
                          )}
                          {currentStep === 3 && t.wishlist.steps.step3}
                          {currentStep === 4 && t.wishlist.steps.step4}
                        </h4>
                      </div>
                      {/* Step Indicator dots */}
                      <div className="flex gap-1">
                        {Array.from({ length: activeFunnelType === "discovery_tour" || !activeFunnelType ? 4 : 2 }).map((_, idx) => {
                          const s = idx + 1;
                          return (
                            <div 
                              key={s} 
                              className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${s === currentStep ? "bg-sunset w-3" : "bg-white/15"}`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <form onSubmit={handleQualificationSubmit} className="space-y-4">
                      {/* Step 1: Identification */}
                      {currentStep === 1 && (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{t.wishlist.steps.nameLabel}</label>
                            <input
                              value={clientName}
                              onChange={(e) => setClientName(e.target.value)}
                              placeholder="e.g. Alexis Carter"
                              className="w-full rounded-2xl border border-white/10 bg-[#01140f] px-4 py-3.5 text-xs text-pearl outline-none focus:border-sunset"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{t.wishlist.steps.emailLabel}</label>
                            <input
                              type="email"
                              value={clientEmail}
                              onChange={(e) => setClientEmail(e.target.value)}
                              placeholder="alexis@gmail.com"
                              className="w-full rounded-2xl border border-white/10 bg-[#01140f] px-4 py-3.5 text-xs text-pearl outline-none focus:border-sunset"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{t.wishlist.steps.phoneLabel}</label>
                            <input
                              value={clientPhone}
                              onChange={(e) => setClientPhone(e.target.value)}
                              placeholder="+1 (555) 019-2834"
                              className="w-full rounded-2xl border border-white/10 bg-[#01140f] px-4 py-3.5 text-xs text-pearl outline-none focus:border-sunset"
                            />
                          </div>
                        </div>
                      )}

                      {/* Step 2: Financial Profile (Generic Funnel) */}
                      {currentStep === 2 && !activeFunnelType && (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{t.wishlist.steps.budgetLabel}</label>
                            <div className="relative">
                              <select 
                                value={qualification.budget}
                                onChange={(e) => handleQualificationChange("budget", e.target.value)}
                                className="w-full bg-[#01140f] border border-white/10 text-pearl text-xs font-sans px-4 py-3.5 rounded-2xl appearance-none focus:outline-none focus:border-sunset cursor-pointer pr-10 animate-none"
                              >
                                <option value="">{lang === "es" ? "-- Seleccionar rango --" : "-- Select budget --"}</option>
                                <option value="Under 500K">{lang === "es" ? "Menos de $500,000" : "Under $500,000"}</option>
                                <option value="500K - 1.5M">$500,000 - $1,500,000</option>
                                <option value="1.5M - 5M">$1,500,000 - $5,000,000</option>
                                <option value="Over 5M">{lang === "es" ? "Más de $5,000,000" : "Over $5,000,000"}</option>
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-sunset" size={14} />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{t.wishlist.steps.financingLabel}</label>
                            <div className="relative">
                              <select 
                                value={qualification.financing}
                                onChange={(e) => handleQualificationChange("financing", e.target.value)}
                                className="w-full bg-[#01140f] border border-white/10 text-pearl text-xs font-sans px-4 py-3.5 rounded-2xl appearance-none focus:outline-none focus:border-sunset cursor-pointer pr-10 animate-none"
                              >
                                <option value="">{lang === "es" ? "-- Seleccionar estatus --" : "-- Select financing --"}</option>
                                <option value="Cash">{lang === "es" ? "Efectivo / Fondos Propios" : "Cash / Liquidity"}</option>
                                <option value="Pre-approved">{lang === "es" ? "Préstamo Pre-aprobado" : "Pre-approved Loan"}</option>
                                <option value="Needs financing">{lang === "es" ? "Buscando Financiamiento" : "Needs Financing"}</option>
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-sunset" size={14} />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 2: Tour Details (Discovery Tour Funnel) */}
                      {currentStep === 2 && activeFunnelType === "discovery_tour" && (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{lang === "es" ? "Fechas propuestas de visita" : "Proposed tour dates"}</label>
                            <input
                              value={tourDates}
                              onChange={(e) => setTourDates(e.target.value)}
                              placeholder="e.g. 2026-10-12 to 2026-10-18"
                              className="w-full rounded-2xl border border-white/10 bg-[#01140f] px-4 py-3.5 text-xs text-pearl outline-none focus:border-sunset"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{lang === "es" ? "Cantidad de Personas" : "Number of guests"}</label>
                            <input
                              type="number"
                              min={1}
                              value={tourPeople}
                              onChange={(e) => setTourPeople(Number(e.target.value))}
                              className="w-full rounded-2xl border border-white/10 bg-[#01140f] px-4 py-3.5 text-xs text-pearl outline-none focus:border-sunset"
                            />
                          </div>
                          <div className="flex items-center gap-3 py-2">
                            <input
                              type="checkbox"
                              id="tourLodging"
                              checked={tourLodging}
                              onChange={(e) => setTourLodging(e.target.checked)}
                              className="w-4 h-4 rounded bg-transparent border border-sunset accent-sunset"
                            />
                            <label htmlFor="tourLodging" className="text-xs text-pearl cursor-pointer">
                              {lang === "es" ? "¿Necesita hospedaje en nuestras villas boutique?" : "Need lodging in our boutique villas?"}
                            </label>
                          </div>
                          {tourLodging && (
                            <div>
                              <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{lang === "es" ? "Preferencia de Alojamiento" : "Lodging Preference"}</label>
                              <div className="relative">
                                <select
                                  value={tourLodgingPref}
                                  onChange={(e) => setTourLodgingPref(e.target.value)}
                                  className="w-full bg-[#01140f] border border-white/10 text-pearl text-xs px-4 py-3.5 rounded-2xl appearance-none focus:outline-none focus:border-sunset cursor-pointer pr-10"
                                >
                                  <option value="">{lang === "es" ? "-- Seleccionar --" : "-- Select --"}</option>
                                  <option value="Villa de Lujo">{lang === "es" ? "Villa de Lujo" : "Luxury Villa"}</option>
                                  <option value="Cabaña de Montaña">{lang === "es" ? "Cabaña de Montaña" : "Mountain Cabin"}</option>
                                  <option value="Indiferente">{lang === "es" ? "Cualquiera" : "Indifferent / Any"}</option>
                                </select>
                                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-sunset" size={14} />
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Step 2: Schedule Call/Visit (Schedule Funnel) */}
                      {currentStep === 2 && activeFunnelType === "schedule" && (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{lang === "es" ? "Fecha sugerida" : "Preferred Date"}</label>
                              <input
                                type="date"
                                value={preferredDate}
                                onChange={(e) => setPreferredDate(e.target.value)}
                                className="w-full rounded-2xl border border-white/10 bg-[#01140f] px-4 py-3.5 text-xs text-pearl outline-none focus:border-sunset"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{lang === "es" ? "Rango de hora" : "Time range"}</label>
                              <input
                                type="text"
                                value={preferredTime}
                                onChange={(e) => setPreferredTime(e.target.value)}
                                placeholder="e.g. 2:00 PM - 4:00 PM"
                                className="w-full rounded-2xl border border-white/10 bg-[#01140f] px-4 py-3.5 text-xs text-pearl outline-none focus:border-sunset"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{lang === "es" ? "Medio de Contacto" : "Preferred Contact Method"}</label>
                            <div className="relative">
                              <select
                                value={contactMethod}
                                onChange={(e) => setContactMethod(e.target.value)}
                                className="w-full bg-[#01140f] border border-white/10 text-pearl text-xs px-4 py-3.5 rounded-2xl appearance-none focus:outline-none focus:border-sunset cursor-pointer pr-10"
                              >
                                <option value="WhatsApp">WhatsApp</option>
                                <option value="Llamada Telefónica">{lang === "es" ? "Llamada Telefónica" : "Phone Call"}</option>
                                <option value="Reunión Presencial">{lang === "es" ? "Reunión Presencial" : "In-Person Meeting"}</option>
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-sunset" size={14} />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{t.wishlist.steps.budgetLabel}</label>
                            <div className="relative">
                              <select 
                                value={qualification.budget}
                                onChange={(e) => handleQualificationChange("budget", e.target.value)}
                                className="w-full bg-[#01140f] border border-white/10 text-pearl text-xs px-4 py-3.5 rounded-2xl appearance-none focus:outline-none focus:border-sunset cursor-pointer pr-10"
                              >
                                <option value="">{lang === "es" ? "-- Seleccionar rango --" : "-- Select budget --"}</option>
                                <option value="Under 500K">{lang === "es" ? "Menos de $500,000" : "Under $500,000"}</option>
                                <option value="500K - 1.5M">$500,000 - $1,500,000</option>
                                <option value="1.5M - 5M">$1,500,000 - $5,000,000</option>
                                <option value="Over 5M">{lang === "es" ? "Más de $5,000,000" : "Over $5,000,000"}</option>
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-sunset" size={14} />
                            </div>
                          </div>
                          <div className="flex items-start gap-3 mt-4 p-4 rounded-xl border border-white/5 bg-[#01140f]">
                            <input 
                              type="checkbox"
                              checked={gdprConsent}
                              onChange={(e) => setGdprConsent(e.target.checked)}
                              className="mt-1 flex-shrink-0 w-4 h-4 rounded bg-transparent border border-sunset accent-sunset"
                            />
                            <div className="text-[10px] text-gray-400 font-sans leading-relaxed">
                              {lang === "es" 
                                ? "Consiento el tratamiento de mis datos personales para ser contactado según la Política de Privacidad." 
                                : "I consent to the processing of my personal data to be contacted according to the Privacy Policy."}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 2: Inquiry message (Inquiry Funnel) */}
                      {currentStep === 2 && activeFunnelType === "inquiry" && (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{lang === "es" ? "Su Mensaje o Consulta" : "Your Message or Inquiry"}</label>
                            <textarea
                              value={inquiryMessage}
                              onChange={(e) => setInquiryMessage(e.target.value)}
                              rows={4}
                              placeholder={lang === "es" ? "Deseo conocer más detalles de esta propiedad..." : "I'd like to request more details..."}
                              className="w-full rounded-2xl border border-white/10 bg-[#01140f] px-4 py-3.5 text-xs text-pearl outline-none focus:border-sunset resize-none"
                            />
                          </div>
                          <div className="flex items-start gap-3 mt-4 p-4 rounded-xl border border-white/5 bg-[#01140f]">
                            <input 
                              type="checkbox"
                              checked={gdprConsent}
                              onChange={(e) => setGdprConsent(e.target.checked)}
                              className="mt-1 flex-shrink-0 w-4 h-4 rounded bg-transparent border border-sunset accent-sunset"
                            />
                            <div className="text-[10px] text-gray-400 font-sans leading-relaxed">
                              {lang === "es" 
                                ? "Consiento el tratamiento de mis datos personales para ser contactado según la Política de Privacidad." 
                                : "I consent to the processing of my personal data to be contacted according to the Privacy Policy."}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 3: Purchase Horizon (Generic & Discovery Tour) */}
                      {currentStep === 3 && (activeFunnelType === "discovery_tour" || !activeFunnelType) && (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{t.wishlist.steps.horizonLabel}</label>
                            <div className="relative">
                              <select 
                                value={qualification.horizon}
                                onChange={(e) => handleQualificationChange("horizon", e.target.value)}
                                className="w-full bg-[#01140f] border border-white/10 text-pearl text-xs font-sans px-4 py-3.5 rounded-2xl appearance-none focus:outline-none focus:border-sunset cursor-pointer pr-10 animate-none"
                              >
                                <option value="">{lang === "es" ? "-- Seleccionar horizonte --" : "-- Select horizon --"}</option>
                                <option value="Immediate">{lang === "es" ? "Inmediato" : "Immediate / Ready"}</option>
                                <option value="1-3 months">{lang === "es" ? "1 a 3 meses" : "1 to 3 months"}</option>
                                <option value="6+ months">{lang === "es" ? "Más de 6 meses" : "6+ months"}</option>
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-sunset" size={14} />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 3 (Discovery Tour): Financial Profile */}
                      {currentStep === 3 && activeFunnelType === "discovery_tour" && (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{t.wishlist.steps.budgetLabel}</label>
                            <div className="relative">
                              <select 
                                value={qualification.budget}
                                onChange={(e) => handleQualificationChange("budget", e.target.value)}
                                className="w-full bg-[#01140f] border border-white/10 text-pearl text-xs font-sans px-4 py-3.5 rounded-2xl appearance-none focus:outline-none focus:border-sunset cursor-pointer pr-10"
                              >
                                <option value="">{lang === "es" ? "-- Seleccionar rango --" : "-- Select budget --"}</option>
                                <option value="Under 500K">{lang === "es" ? "Menos de $500,000" : "Under $500,000"}</option>
                                <option value="500K - 1.5M">$500,000 - $1,500,000</option>
                                <option value="1.5M - 5M">$1,500,000 - $5,000,000</option>
                                <option value="Over 5M">{lang === "es" ? "Más de $5,000,000" : "Over $5,000,000"}</option>
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-sunset" size={14} />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 4: Motivation & requested service (Generic & Discovery Tour) */}
                      {currentStep === 4 && (activeFunnelType === "discovery_tour" || !activeFunnelType) && (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{t.wishlist.steps.motivationLabel}</label>
                            <div className="relative">
                              <select 
                                value={qualification.motivation}
                                onChange={(e) => handleQualificationChange("motivation", e.target.value)}
                                className="w-full bg-[#01140f] border border-white/10 text-pearl text-xs font-sans px-4 py-3.5 rounded-2xl appearance-none focus:outline-none focus:border-sunset cursor-pointer pr-10 animate-none"
                              >
                                <option value="">{lang === "es" ? "-- Seleccionar motivación --" : "-- Select motivation --"}</option>
                                <option value="Relocation">{t.wishlist.steps.motivation1}</option>
                                <option value="Vacation">{t.wishlist.steps.motivation2}</option>
                                <option value="Airbnb">{t.wishlist.steps.motivation3}</option>
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-sunset" size={14} />
                            </div>
                          </div>

                          {!activeFunnelType && (
                            <div>
                              <label className="block text-[9px] uppercase tracking-[0.25em] text-gray-400 mb-1.5">{(t.wishlist.steps as any).serviceLabel}</label>
                              <div className="relative">
                                <select 
                                  value={qualification.requestedService}
                                  onChange={(e) => handleQualificationChange("requestedService", e.target.value)}
                                  className="w-full bg-[#01140f] border border-white/10 text-pearl text-xs font-sans px-4 py-3.5 rounded-2xl appearance-none focus:outline-none focus:border-sunset cursor-pointer pr-10 animate-none"
                                >
                                  <option value="">{lang === "es" ? "-- Seleccionar opción --" : "-- Select option --"}</option>
                                  <option value="information">{(t.wishlist.steps as any).serviceOption1}</option>
                                  <option value="visit">{(t.wishlist.steps as any).serviceOption2}</option>
                                  <option value="guided_tour">{(t.wishlist.steps as any).serviceOption3}</option>
                                </select>
                                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-sunset" size={14} />
                              </div>
                            </div>
                          )}

                          <div className="flex items-start gap-3 mt-4 p-4 rounded-xl border border-white/5 bg-[#01140f]">
                            <input 
                              type="checkbox"
                              checked={gdprConsent}
                              onChange={(e) => setGdprConsent(e.target.checked)}
                              className="mt-1 flex-shrink-0 w-4 h-4 rounded bg-transparent border border-sunset accent-sunset"
                            />
                            <div className="text-[10px] text-gray-400 font-sans leading-relaxed">
                              {lang === "es" 
                                ? "Consiento el tratamiento de mis datos personales para ser contactado según la Política de Privacidad." 
                                : "I consent to the processing of my personal data to be contacted according to the Privacy Policy."}
                            </div>
                          </div>
                        </div>
                      )}

                      {formError && <div className="text-xs text-rose-300 font-sans mt-2">{formError}</div>}

                      {/* Controls Buttons */}
                      <div className="flex gap-3 pt-4 border-t border-white/5">
                        {currentStep > 1 && (
                          <button
                            type="button"
                            onClick={handleBackStep}
                            className="flex-1 py-3.5 rounded-2xl border border-white/10 hover:border-sunset text-xs uppercase tracking-widest text-pearl font-semibold flex items-center justify-center gap-1.5 cursor-pointer font-bold animate-none"
                          >
                            <ArrowLeft size={13} /> {t.wishlist.steps.back}
                          </button>
                        )}
                        {currentStep < (activeFunnelType === "discovery_tour" || !activeFunnelType ? 4 : 2) ? (
                          <button
                            type="button"
                            onClick={handleNextStep}
                            className="flex-1 py-3.5 rounded-2xl bg-white text-jungle hover:bg-sunset text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {t.wishlist.steps.next} <ArrowRight size={13} />
                          </button>
                        ) : (
                          <button
                            type="submit"
                            className="flex-1 py-3.5 rounded-2xl bg-sunset text-jungle hover:bg-white text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-sunset/10 transition-colors"
                          >
                            <Send size={13} /> {lang === "es" ? "Enviar Solicitud / Consulta" : "Submit Request / Inquiry"}
                          </button>
                        )}
                      </div>
                    </form>
                  </div>
                )}

                {/* Lead Scoring Output Overlay (Friendly Client Confirmation) */}
                {leadScore && (
                  <div className="border-t border-white/10 pt-6 text-center space-y-6">
                    <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto shadow-inner border border-sunset/20 bg-sunset/5 text-sunset">
                      <Sparkles className="text-sunset animate-pulse" size={32} />
                    </div>

                    <div>
                      <span className="text-[10px] uppercase tracking-[0.25em] text-sunset font-semibold">{lang === "es" ? "Servicio de Concierge" : "Concierge Service"}</span>
                      <h4 className="font-serif text-xl text-pearl mt-1">
                        {(t.wishlist as any).successTitle || (lang === "es" ? "Solicitud VIP Recibida" : "VIP Request Received")}
                      </h4>
                      <p className="text-xs text-gray-300 leading-relaxed mt-3 max-w-sm mx-auto font-light">
                        {(t.wishlist as any).successDesc || (lang === "es"
                          ? "Gracias por compartir su interés. Nuestro equipo de concierge privado ha recibido su portafolio exclusivo. Estamos revisando sus preferencias y nos comunicaremos con usted en las próximas 24 horas para coordinar visitas privadas o brindarle información logística detallada."
                          : "Thank you for sharing your interest. Our private concierge team has received your exclusive wishlist portfolio. We are reviewing your preferences and will reach out within 24 hours to coordinate private viewings or provide custom logistics information.")}
                      </p>
                    </div>

                    {/* WhatsApp CTA + Reset controls */}
                    <div className="space-y-3 max-w-sm mx-auto pt-4">

                      {/* Service label recap */}
                      <div className="text-center mb-2">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[9px] font-sans tracking-widest uppercase font-bold ${
                          qualification.requestedService === "guided_tour"
                            ? "bg-purple-500/10 border-purple-500/30 text-purple-300"
                            : qualification.requestedService === "visit"
                              ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                              : "bg-blue-500/10 border-blue-500/30 text-blue-300"
                        }`}>
                          {qualification.requestedService === "guided_tour"
                            ? (lang === "es" ? "🚐 Tour Guiado + Transporte" : "🚐 Guided Tour + Transport")
                            : qualification.requestedService === "visit"
                              ? (lang === "es" ? "🔑 Visita a la Propiedad" : "🔑 Property Visit")
                              : (lang === "es" ? "📄 Información de Propiedad" : "📄 Property Information")}
                        </span>
                      </div>

                      {/* WhatsApp button */}
                      <button
                        onClick={buildWhatsAppMessage}
                        className="w-full bg-[#25D366] text-white py-3.5 rounded-2xl font-sans uppercase tracking-[0.2em] text-[10px] font-bold flex items-center justify-center gap-2 hover:bg-[#1ebe5d] transition duration-250 cursor-pointer shadow-lg shadow-green-500/20"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                        </svg>
                        <span>{lang === "es" ? "Continuar por WhatsApp" : "Continue on WhatsApp"}</span>
                      </button>

                      <button
                        onClick={() => {
                          setLeadScore(null);
                          setWishlistedIds([]);
                          setIsWishlistOpen(false);
                          setCurrentStep(1);
                          setClientName("");
                          setClientEmail("");
                          setClientPhone("");
                          setQualification({ budget: "", financing: "", horizon: "", motivation: "", requestedService: "" });
                        }}
                        className="w-full border border-white/10 hover:border-white/20 text-pearl/70 hover:text-white py-3 rounded-2xl font-sans uppercase tracking-[0.2em] text-[9px] font-semibold transition cursor-pointer"
                      >
                        {lang === "es" ? "Cerrar y Limpiar" : "Close & Clear"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic 360° Detail View Modal — opaque solid backdrop (NO backdrop-blur so YouTube/360° render at full 60 FPS) */}
      {selectedProperty && (
          <div
            className="fixed inset-0 z-50 flex flex-col lg:flex-row bg-[#010a08]"
          >
            {/* 360/Map/Video Viewer Area */}
            <div className="relative w-full h-[50vh] lg:h-full lg:w-2/3 bg-black">
              {modalTab === "gallery" && (
                <div className="w-full h-full relative bg-black flex items-center justify-center">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentImageIndex}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="absolute inset-0 w-full h-full"
                    >
                      <Image
                        src={getAssetPath(galleryImages[currentImageIndex])}
                        alt={`${selectedProperty.name} Gallery ${currentImageIndex + 1}`}
                        fill
                        priority
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                  
                  {/* Prev/Next Controls */}
                  {galleryImages.length > 1 && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImageIndex(prev => (prev - 1 + galleryImages.length) % galleryImages.length);
                        }}
                        className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-white hover:bg-white hover:text-jungle transition cursor-pointer z-10"
                      >
                        <ArrowLeft size={16} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImageIndex(prev => (prev + 1) % galleryImages.length);
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-white hover:bg-white hover:text-jungle transition cursor-pointer z-10"
                      >
                        <ArrowRight size={16} />
                      </button>
                    </>
                  )}
                  
                  {/* Gallery Index Thumbnails Indicator */}
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center z-10 px-4">
                    <div className="flex gap-2 bg-black/60 backdrop-blur-md px-3 py-2 rounded-2xl border border-white/10 overflow-x-auto max-w-[90%] scrollbar-thin">
                      {galleryImages.map((imgUrl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCurrentImageIndex(idx)}
                          className={`relative w-14 h-9 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                            idx === currentImageIndex ? "border-sunset scale-105" : "border-white/10 opacity-55 hover:opacity-100"
                          }`}
                        >
                          <Image src={getAssetPath(imgUrl)} alt={`Thumb ${idx}`} fill className="object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {modalTab === "360" && (
                panoramaImages.length > 0 ? (
                  <div className="w-full h-full relative">
                    <Three360Viewer panoramaUrl={panoramaImages[activePanoramaIndex]?.url} />
                    
                    {/* Scene Selection list at the bottom */}
                    {panoramaImages.length > 1 && (
                      <div className="absolute bottom-4 left-0 right-0 flex justify-center z-10 px-4">
                        <div className="flex gap-2 bg-black/60 backdrop-blur-md px-3 py-2 rounded-2xl border border-white/10 overflow-x-auto max-w-[90%] scrollbar-thin">
                          {panoramaImages.map((pano, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setActivePanoramaIndex(idx)}
                              className={`relative w-14 h-9 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                                idx === activePanoramaIndex ? "border-sunset scale-105" : "border-white/10 opacity-55 hover:opacity-100"
                              }`}
                            >
                              <Image src={getAssetPath(pano.url)} alt={pano.title} fill className="object-cover" />
                              <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-[7px] font-bold uppercase tracking-wider text-white px-1 text-center truncate">
                                {pano.title}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : selectedProperty.virtualTourUrl ? (
                  <iframe src={selectedProperty.virtualTourUrl} className="w-full h-full border-0" allowFullScreen />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#02120e] text-[#d4af37] font-mono text-xs uppercase tracking-widest">
                    No 3D Panorama Available
                  </div>
                )
              )}
              
              {modalTab === "map" && (
                <div className="w-full h-full bg-[#02120e] flex flex-col justify-center p-6 md:p-10 relative overflow-y-auto">
                  {/* Subtle Grid backdrop */}
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:30px_30px]" />
                  
                  <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto w-full items-center">
                    
                    {/* LEFT COLUMN: Security-First Macro Map Mockup */}
                    <div className="relative flex flex-col items-center justify-center p-6 border border-[#d4af37]/20 bg-black/40 rounded-3xl overflow-hidden aspect-square max-w-[360px] mx-auto w-full shadow-lg">
                      {/* Abstract Concentric rings */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-[90%] h-[90%] rounded-full border border-white/5 flex items-center justify-center">
                          <div className="w-[75%] h-[75%] rounded-full border border-[#d4af37]/5 flex items-center justify-center">
                            <div className="w-[50%] h-[50%] rounded-full border border-white/5 flex items-center justify-center" />
                          </div>
                        </div>
                      </div>
                      
                      {/* Topographical grid lines */}
                      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent pointer-events-none" />

                      {/* Map Pins / Pulsing Macro Ring */}
                      <div className="relative z-10 flex flex-col items-center">
                        <div className="relative flex items-center justify-center mb-4">
                          {/* Pulsing glow ring */}
                          <div className="absolute h-24 w-24 rounded-full bg-sunset/15 border border-sunset/40 animate-ping" />
                          <div className="absolute h-16 w-16 rounded-full bg-sunset/20 border border-sunset/30" />
                          <div className="h-8 w-8 rounded-full bg-[#d4af37] text-[#02100b] flex items-center justify-center shadow-lg">
                            <MapPin size={16} />
                          </div>
                        </div>
                        
                        <h5 className="font-serif text-base text-pearl uppercase tracking-wider text-center">{selectedProperty.location}</h5>
                        <p className="text-[10px] text-sunset font-sans font-bold tracking-widest mt-1 uppercase border border-sunset/30 bg-sunset/10 px-3 py-1 rounded-full text-center">
                          {selectedProperty.approxLocation}
                        </p>
                        
                        {/* Macro radius label */}
                        <div className="mt-4 text-[10px] text-gray-400 font-sans tracking-wide text-center leading-relaxed bg-[#021c15] border border-white/10 px-4 py-2 rounded-2xl max-w-[240px]">
                          🛡️ <span className="font-medium text-pearl">{lang === "es" ? "Área de Seguridad" : "Macro Security Radius"}</span>: ~5km²
                        </div>
                      </div>
                      
                      {/* Security message absolute footer */}
                      <div className="absolute bottom-2 text-center text-[8px] text-gray-500 uppercase tracking-widest px-4 font-mono">
                        {lang === "es" ? "Ubicación exacta restringida por privacidad" : "Exact coordinate locked under owner privacy"}
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Logistics Metric Card */}
                    <div className="bg-white/5 border border-white/10 p-6 rounded-3xl shadow-xl space-y-4 font-sans text-pearl">
                      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                        <Shield size={16} className="text-[#d4af37]" />
                        <h4 className="font-serif text-sm uppercase tracking-wider">{lang === "es" ? "Ficha Logística y Acceso" : "Logistics & Access Ledger"}</h4>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        {/* Altitude */}
                        <div className="p-3 rounded-2xl bg-black/20 border border-white/5">
                          <span className="text-[8px] text-gray-400 uppercase tracking-wider block">{lang === "es" ? "Altitud sobre el mar" : "Altitude (m.s.n.m.)"}</span>
                          <span className="text-xs md:text-sm font-semibold mt-1 block">
                            {selectedProperty.elevationM || 100} m.s.n.m.
                          </span>
                          <span className="text-[9px] text-gray-400 block mt-0.5">
                            (~{Math.round((selectedProperty.elevationM || 100) * 3.28084).toLocaleString()} ft)
                          </span>
                        </div>

                        {/* Airport */}
                        <div className="p-3 rounded-2xl bg-black/20 border border-white/5">
                          <span className="text-[8px] text-gray-400 uppercase tracking-wider block">{lang === "es" ? "Aeropuerto SJO" : "SJO Airport Link"}</span>
                          <span className="text-xs md:text-sm font-semibold mt-1 block">
                            {selectedProperty.airportDistKm || 50} km
                          </span>
                          <span className="text-[9px] text-[#d4af37] font-medium block mt-0.5">
                            🚙 ~{selectedProperty.airportTimeMin || 60} min
                          </span>
                        </div>

                        {/* Medical Care */}
                        <div className="p-3 rounded-2xl bg-black/20 border border-white/5">
                          <span className="text-[8px] text-gray-400 uppercase tracking-wider block">{lang === "es" ? "Acceso Médico Urgent" : "Urgent Medical Access"}</span>
                          <span className="text-xs md:text-sm font-semibold mt-1 block text-rose-300">
                            ~{selectedProperty.medicalDistMin || 15} min
                          </span>
                          <span className="text-[9px] text-gray-400 block mt-0.5">
                            {lang === "es" ? "Hospital/Clínica local" : "Local hospital/clinic"}
                          </span>
                        </div>

                        {/* Closest City */}
                        <div className="p-3 rounded-2xl bg-black/20 border border-white/5">
                          <span className="text-[8px] text-gray-400 uppercase tracking-wider block">{lang === "es" ? "Centro de Ciudad" : "Closest Urban Center"}</span>
                          <span className="text-xs md:text-sm font-semibold mt-1 block truncate">
                            {selectedProperty.closestCity || "Nicoya"}
                          </span>
                          <span className="text-[9px] text-gray-400 block mt-0.5">
                            (~{selectedProperty.cityDistKm || 5} km)
                          </span>
                        </div>
                      </div>

                      {/* Internet & Connectivity Badges */}
                      <div className="pt-2">
                        <span className="text-[8px] text-gray-400 uppercase tracking-wider block mb-2">{lang === "es" ? "Infraestructura Digital" : "Digital Infrastructure"}</span>
                        <div className="flex gap-2">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[9px] font-sans tracking-wider uppercase font-semibold ${
                            selectedProperty.hasFiberOptic
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                              : "bg-gray-500/5 border-white/5 text-gray-500"
                          }`}>
                            🌐 {lang === "es" ? "Fibra" : "Fiber"}: {selectedProperty.hasFiberOptic ? "Yes" : "N/A"}
                          </span>
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[9px] font-sans tracking-wider uppercase font-semibold ${
                            selectedProperty.hasStarlink
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                              : "bg-gray-500/5 border-white/5 text-gray-500"
                          }`}>
                            🛰️ Starlink: {selectedProperty.hasStarlink ? "Yes" : "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* Circular radial glow background */}
                  <div className="absolute w-[400px] h-[400px] rounded-full bg-sunset/5 blur-3xl pointer-events-none" />
                </div>
              )}

              {modalTab === "video" && (
                <div className="w-full h-full bg-black flex items-center justify-center relative pt-14 lg:pt-16">
                  {selectedProperty.videoUrl ? (() => {
                    const ytEmbedAuto = getYouTubeEmbedUrl(selectedProperty.videoUrl, true);
                    const ytThumb = getYouTubeThumbnailUrl(selectedProperty.videoUrl, false);
                    const embedSrc = ytEmbedAuto || selectedProperty.videoUrl;

                    if (ytThumb && !isVideoPlaying) {
                      return (
                        <button
                          type="button"
                          onClick={() => setIsVideoPlaying(true)}
                          className="relative w-full h-full flex items-center justify-center bg-black group cursor-pointer"
                          aria-label={lang === "es" ? "Reproducir video" : "Play video"}
                        >
                          <img
                            src={ytThumb}
                            alt={`${selectedProperty.name} Video Preview`}
                            className="w-full h-full object-contain bg-black opacity-90 group-hover:opacity-100 transition-opacity"
                          />
                          <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors flex flex-col items-center justify-center gap-3">
                            <div className="w-20 h-20 rounded-full bg-[#d4af37] text-[#02100b] flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                              <Play size={32} className="fill-current ml-1" />
                            </div>
                            <span className="px-4 py-1.5 rounded-full bg-black/75 border border-white/15 text-pearl text-[10px] font-sans uppercase tracking-[0.22em] font-semibold">
                              {lang === "es" ? "Reproducir Video" : "Play Property Video"}
                            </span>
                          </div>
                        </button>
                      );
                    }

                    return (
                      <iframe
                        src={embedSrc}
                        title={`${selectedProperty.name} - Video`}
                        className="w-full h-full border-0 bg-black"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    );
                  })() : (
                    <>
                      <div className="absolute inset-0">
                        <img
                          src={getAssetPath(selectedProperty.image)}
                          alt={selectedProperty.name}
                          className="w-full h-full object-cover opacity-25"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/40" />
                      </div>
                      <div className="relative z-10 text-center space-y-3 max-w-md px-6">
                        <div className="mx-auto w-14 h-14 rounded-full border border-white/15 bg-black/60 flex items-center justify-center text-sunset/70 shadow-lg">
                          <Play size={20} className="ml-0.5" />
                        </div>
                        <h4 className="font-serif text-base text-pearl">
                          {lang === "es" ? "Video próximamente disponible" : "Property Video Coming Soon"}
                        </h4>
                        <span className="text-[10px] uppercase tracking-widest text-gray-400 font-sans bg-white/5 py-1 px-3 rounded-full border border-white/10 inline-block">
                          {lang === "es" ? "Esta propiedad aún no tiene video cargado" : "No video has been added to this listing yet"}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
              
              {/* Media Tab Selector buttons */}
              <div className="absolute top-4 left-4 lg:top-8 lg:left-8 z-10 flex gap-2">
                <button
                  onClick={() => { setModalTab("gallery"); setIsVideoPlaying(false); }}
                  className={`px-3 py-1.5 rounded-full border text-[9px] font-sans tracking-widest uppercase transition cursor-pointer ${
                    modalTab === "gallery"
                      ? "bg-sunset border-sunset text-jungle font-bold"
                      : "bg-black/60 border-white/15 text-pearl hover:bg-black/80"
                  }`}
                >
                  {lang === "es" ? "Galería" : "Gallery"}
                </button>
                <button
                  onClick={() => { setModalTab("360"); setIsVideoPlaying(false); }}
                  className={`px-3 py-1.5 rounded-full border text-[9px] font-sans tracking-widest uppercase transition cursor-pointer ${
                    modalTab === "360"
                      ? "bg-sunset border-sunset text-jungle font-bold"
                      : "bg-black/60 border-white/15 text-pearl hover:bg-black/80"
                  }`}
                >
                  360° VR
                </button>
                <button
                  onClick={() => { setModalTab("map"); setIsVideoPlaying(false); }}
                  className={`px-3 py-1.5 rounded-full border text-[9px] font-sans tracking-widest uppercase transition cursor-pointer ${
                    modalTab === "map"
                      ? "bg-sunset border-sunset text-jungle font-bold"
                      : "bg-black/60 border-white/15 text-pearl hover:bg-black/80"
                  }`}
                >
                  {lang === "es" ? "Mapa Zona" : "Map Boundary"}
                </button>
                <button
                  onClick={() => setModalTab("video")}
                  className={`px-3 py-1.5 rounded-full border text-[9px] font-sans tracking-widest uppercase transition cursor-pointer inline-flex items-center gap-1.5 ${
                    modalTab === "video"
                      ? "bg-sunset border-sunset text-jungle font-bold"
                      : "bg-black/60 border-white/15 text-pearl hover:bg-black/80"
                  }`}
                >
                  <Play size={10} className="fill-current" />
                  <span>{lang === "es" ? "Video" : "Video"}</span>
                </button>
              </div>

              {/* Close Button on Mobile */}
              <button 
                onClick={() => { setSelectedProperty(null); setModalTab("360"); }}
                className="lg:hidden absolute top-4 right-4 z-50 w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Details Panel */}
            <div
              className="w-full lg:w-1/3 h-[50vh] lg:h-full bg-[#02221a] flex flex-col overflow-y-auto border-t lg:border-t-0 lg:border-l border-white/10 shadow-2xl"
            >
              <div className="p-6 lg:p-12 flex-1">
                {/* Close Button on Desktop */}
                <button 
                  onClick={() => { setSelectedProperty(null); setModalTab("360"); }}
                  className="hidden lg:flex mb-12 w-12 h-12 rounded-full border border-white/20 items-center justify-center text-white hover:bg-white hover:text-jungle transition-colors group cursor-pointer"
                >
                  <X className="group-hover:rotate-90 transition-transform duration-300" size={18} />
                </button>

                <div className="flex items-center justify-between mb-3 text-sunset text-[10px] md:text-xs font-sans uppercase tracking-[0.3em]">
                  <span>{selectedProperty.location}</span>
                  {selectedProperty.refCode && (
                    <span className="px-2.5 py-1 border border-[#d4af37]/45 text-[#d4af37] font-semibold rounded-md bg-[#d4af37]/5 tracking-widest text-[9px]">
                      {selectedProperty.refCode}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl lg:text-4xl font-serif mb-6 leading-tight text-pearl font-bold">
                  {lang === "es" && selectedProperty.nameEs ? selectedProperty.nameEs : selectedProperty.name}
                </h2>
                
                <div className="text-base lg:text-lg font-sans font-semibold mb-6 border-b border-white/10 pb-5 text-[#d4af37]">
                  {formatDualPrice(selectedProperty.price, selectedProperty.currency || "USD", rates, lang).dualString}
                </div>

                {/* Visual Key Specs Grid (Bedrooms, Bathrooms, Garage, Areas) */}
                {(() => {
                  const constM2 = selectedProperty.constructionSizeM2 || selectedProperty.m2 || Math.round((selectedProperty.sqft || 0) * 0.092903);
                  const constSqft = Math.round(constM2 * 10.76391);
                  const lotM2 = selectedProperty.lotSizeM2 || 0;
                  const lotAcres = (lotM2 / 4046.85642).toFixed(2);
                  const beds = selectedProperty.suites || 0;
                  const baths = selectedProperty.bathrooms || 0;
                  const garage = selectedProperty.garageSpaces || selectedProperty.amenityQuantities?.garage || 0;
                  const floors = selectedProperty.floors || 0;

                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3 mb-7">
                      {beds > 0 && (
                        <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                          <div className="w-9 h-9 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center text-[#d4af37] shrink-0">
                            <BedDouble size={18} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[9px] uppercase tracking-wider text-gray-400 font-sans">
                              {lang === "es" ? "Cuartos" : "Bedrooms"}
                            </div>
                            <div className="text-sm font-serif text-pearl font-semibold">
                              {beds} {beds === 1 ? (lang === "es" ? "Cuarto" : "Bedroom") : (lang === "es" ? "Cuartos" : "Bedrooms")}
                            </div>
                          </div>
                        </div>
                      )}

                      {baths > 0 && (
                        <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                          <div className="w-9 h-9 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center text-[#d4af37] shrink-0">
                            <Bath size={18} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[9px] uppercase tracking-wider text-gray-400 font-sans">
                              {lang === "es" ? "Baños" : "Bathrooms"}
                            </div>
                            <div className="text-sm font-serif text-pearl font-semibold">
                              {baths} {baths === 1 ? (lang === "es" ? "Baño" : "Bath") : (lang === "es" ? "Baños" : "Baths")}
                            </div>
                          </div>
                        </div>
                      )}

                      {garage > 0 && (
                        <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                          <div className="w-9 h-9 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center text-[#d4af37] shrink-0">
                            <Car size={18} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[9px] uppercase tracking-wider text-gray-400 font-sans">
                              {lang === "es" ? "Cochera" : "Garage"}
                            </div>
                            <div className="text-sm font-serif text-pearl font-semibold">
                              {garage} {garage === 1 ? (lang === "es" ? "Carro" : "Car") : (lang === "es" ? "Carros" : "Cars")}
                            </div>
                          </div>
                        </div>
                      )}

                      {floors > 0 && (
                        <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                          <div className="w-9 h-9 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center text-[#d4af37] shrink-0">
                            <Layers size={18} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[9px] uppercase tracking-wider text-gray-400 font-sans">
                              {lang === "es" ? "Niveles" : "Levels"}
                            </div>
                            <div className="text-sm font-serif text-pearl font-semibold">
                              {floors} {floors === 1 ? (lang === "es" ? "Nivel" : "Level") : (lang === "es" ? "Niveles" : "Levels")}
                            </div>
                          </div>
                        </div>
                      )}

                      {constM2 > 0 && (
                        <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                          <div className="w-9 h-9 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center text-[#d4af37] shrink-0">
                            <Ruler size={18} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[9px] uppercase tracking-wider text-gray-400 font-sans">
                              {lang === "es" ? "Construcción" : "Living Area"}
                            </div>
                            <div className="text-sm font-serif text-pearl font-semibold leading-tight">
                              {constM2.toLocaleString("en-US")} m²
                            </div>
                            <div className="text-[10px] font-sans text-gray-400">
                              ~{constSqft.toLocaleString("en-US")} {t.card.sqft}
                            </div>
                          </div>
                        </div>
                      )}

                      {lotM2 > 0 && (
                        <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                          <div className="w-9 h-9 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center text-[#d4af37] shrink-0">
                            <Trees size={18} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[9px] uppercase tracking-wider text-gray-400 font-sans">
                              {lang === "es" ? "Terreno" : "Lot Size"}
                            </div>
                            <div className="text-sm font-serif text-pearl font-semibold leading-tight">
                              {lotM2.toLocaleString("en-US")} m²
                            </div>
                            <div className="text-[10px] font-sans text-gray-400">
                              {lotAcres} acres
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="space-y-7 mb-8">
                  {/* Description — preserves exact paragraphs, line breaks, and spacing from CRUD */}
                  <div className="pt-5 border-t border-white/10">
                    <h4 className="text-[10px] font-sans uppercase tracking-[0.22em] text-sunset font-semibold mb-3">
                      {lang === "es" ? "Descripción de la Propiedad" : t.modal.archSoul}
                    </h4>
                    <div className="font-sans text-xs md:text-[13.5px] text-gray-200/90 leading-7 font-light whitespace-pre-wrap break-words">
                      {lang === "es" && selectedProperty.descriptionEs ? selectedProperty.descriptionEs : selectedProperty.description}
                    </div>
                  </div>

                  {/* Visual Amenities & Features Grid with Miniature Icons */}
                  {selectedProperty.amenities && selectedProperty.amenities.length > 0 && (
                    <div className="pt-6 border-t border-white/10">
                      <h4 className="text-sunset text-[10px] mb-3.5 font-sans uppercase tracking-[0.22em] font-semibold">
                        {lang === "es" ? "Características y Amenidades" : "Features & Amenities"}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {selectedProperty.amenities.map(amenityId => {
                          const qty =
                            selectedProperty.amenityQuantities?.[amenityId] ||
                            (amenityId === "garage" ? selectedProperty.garageSpaces : undefined);
                          const { label, icon: Icon } = getAmenityMeta(amenityId, lang, qty);

                          return (
                            <div
                              key={amenityId}
                              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-pearl/90 font-sans"
                            >
                              <div className="w-7 h-7 rounded-lg bg-[#d4af37]/12 text-[#d4af37] flex items-center justify-center shrink-0">
                                <Icon size={14} />
                              </div>
                              <span className="truncate">{label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {(selectedProperty.vibeTags || []).length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-8">
                    {(selectedProperty.vibeTags || []).map(tag => (
                      <span key={tag} className="px-3 py-1.5 border border-white/15 text-[9px] font-sans uppercase tracking-widest rounded-full text-gray-300">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Sticky CTA */}
              <div className="p-6 bg-[#011a14] border-t border-white/10 mt-auto flex flex-col gap-3">
                <div className="text-center">
                  <span className="text-[10px] uppercase tracking-[0.25em] text-[#d4af37] font-semibold">
                    {lang === "es" ? "¿Interesado en esta propiedad?" : "Interested in this property?"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button 
                    onClick={() => {
                      if (!wishlistedIds.includes(selectedProperty.id)) {
                        setWishlistedIds(prev => [...prev, selectedProperty.id]);
                      }
                      setSelectedProperty(null);
                      setModalTab("360");
                      setActiveFunnelType("discovery_tour");
                      setQualification(prev => ({ ...prev, requestedService: "guided_tour" }));
                      setCurrentStep(1);
                      setIsWishlistOpen(true);
                    }}
                    className="bg-sunset text-jungle py-3 px-2.5 font-sans uppercase tracking-[0.08em] text-[10px] font-bold flex items-center justify-center gap-1.5 hover:bg-white transition-colors duration-250 cursor-pointer rounded-xl shadow-lg shadow-sunset/10"
                  >
                    <span>{lang === "es" ? "🚐 Discovery Tour" : "🚐 Discovery Tour"}</span>
                  </button>

                  <button 
                    onClick={() => {
                      if (!wishlistedIds.includes(selectedProperty.id)) {
                        setWishlistedIds(prev => [...prev, selectedProperty.id]);
                      }
                      setSelectedProperty(null);
                      setModalTab("360");
                      setActiveFunnelType("schedule");
                      setQualification(prev => ({ ...prev, requestedService: "visit" }));
                      setCurrentStep(1);
                      setIsWishlistOpen(true);
                    }}
                    className="bg-transparent border border-[#d4af37] text-[#d4af37] py-3 px-2.5 font-sans uppercase tracking-[0.08em] text-[10px] font-bold flex items-center justify-center gap-1.5 hover:bg-[#d4af37]/15 transition-all duration-250 cursor-pointer rounded-xl"
                  >
                    <span>{lang === "es" ? "📅 Agendar Visita" : "📅 Book Visit / Call"}</span>
                  </button>

                  <button 
                    onClick={() => {
                      if (!wishlistedIds.includes(selectedProperty.id)) {
                        setWishlistedIds(prev => [...prev, selectedProperty.id]);
                      }
                      setSelectedProperty(null);
                      setModalTab("360");
                      setActiveFunnelType("inquiry");
                      setQualification(prev => ({ ...prev, requestedService: "information" }));
                      setCurrentStep(1);
                      setIsWishlistOpen(true);
                    }}
                    className="bg-white/5 border border-white/10 text-pearl py-3 px-2.5 font-sans uppercase tracking-[0.08em] text-[10px] font-bold flex items-center justify-center gap-1.5 hover:bg-white/10 transition-colors duration-250 cursor-pointer rounded-xl"
                  >
                    <span>{lang === "es" ? "💬 Consultar" : "💬 Send Inquiry"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
      )}

      <footer id="contact" className="relative mt-16 bg-transparent py-12 px-6">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-8 md:flex-row md:items-center md:justify-between border-b border-white/5 pb-8">
          <div>
            <div className="text-xs uppercase tracking-[0.36em] text-sunset mb-3 font-semibold">{t.footer.subtitle}</div>
            <p className="max-w-lg text-xs md:text-sm text-gray-300/80 leading-relaxed">
              {t.footer.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {CONTACT_CHANNELS.map(({ label, href, icon: Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex h-14 min-w-[150px] items-center gap-3.5 rounded-3xl border border-white/10 bg-white/5 px-4 text-[10px] md:text-xs uppercase tracking-[0.28em] text-white transition hover:border-sunset/40 hover:bg-sunset/10"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-sunset transition group-hover:bg-sunset/15">
                  <Icon size={16} />
                </span>
                {label}
              </a>
            ))}
          </div>
        </div>

        <div className="mx-auto max-w-[1600px] mt-8 pb-8 flex flex-col items-center gap-5">

          {/* Row 1 — Copyright */}
          <p className="text-center text-gray-500 uppercase tracking-widest text-[10px]">
            &copy; {new Date().getFullYear()}{" "}Imagine Real Estate &amp; Property Management. All rights reserved.
          </p>

          {/* Row 2 — Ruta Digital branded badge */}
          <a
            href="https://rutadigital.lat"
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-[#1a4d2e] hover:bg-[#215e37] border border-[#d4af37]/40 hover:border-[#d4af37] transition-all duration-300 shadow-[0_4px_20px_rgba(26,77,46,0.4)] hover:shadow-[0_4px_28px_rgba(212,175,55,0.15)]"
          >
            <span className="font-sans normal-case text-[11px] text-white/80 group-hover:text-white transition-colors tracking-wide">
              {lang === "es" ? "Desarrollado por" : "Developed by"}{" "}
              <span style={{ fontFamily: "var(--font-abril)" }} className="text-white font-normal text-[13px] tracking-wide normal-case">Ruta Digital</span>
            </span>
          </a>

          {/* Row 3 — Admin Portal, left-aligned, very subtle */}
          <div className="w-full flex justify-start">
            <button
              onClick={() => setIsAdminOpen(true)}
              className="text-gray-700 hover:text-gray-400 text-[9px] font-sans uppercase tracking-[0.2em] transition-colors flex items-center gap-1 cursor-pointer bg-transparent border-0 outline-none opacity-50 hover:opacity-100"
            >
              <span className="text-[10px]">⚙</span>
              <span>{lang === "es" ? "admin" : "admin"}</span>
            </button>
          </div>

        </div>
      </footer>

      {isAdminOpen && (
        <AdminDashboard
          properties={properties}
          onAddProperty={handleAddProperty}
          onUpdateProperty={handleUpdateProperty}
          onDeleteProperty={handleDeleteProperty}
          propertyTypes={propertyTypes}
          onUpdatePropertyTypes={handleUpdatePropertyTypes}
          regions={regions}
          onUpdateRegions={handleUpdateRegions}
          pmProperties={pmProperties}
          onAddPMProperty={handleAddPMProperty}
          onUpdatePMProperty={handleUpdatePMProperty}
          onDeletePMProperty={handleDeletePMProperty}
          siteSettings={siteSettings}
          onUpdateSiteSettings={handleUpdateSiteSettings}
          lang={lang}
          rates={rates}
          onClose={() => setIsAdminOpen(false)}
        />
      )}
    </main>
  );
}
