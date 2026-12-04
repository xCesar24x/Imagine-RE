"use client";

import { memo, useMemo } from "react";
import { motion, useMotionValue, useMotionTemplate } from "framer-motion";
import { Property } from "@/constants/properties";
import { BedDouble, Bath, Car, Ruler, Trees, Heart, MapPin } from "lucide-react";
import { getAssetPath } from "@/utils/paths";
import { formatCognitivePrice, formatDualPrice } from "@/utils/price";
import { TRANSLATIONS } from "@/constants/translations";

interface PropertyCardProps {
  property: Property;
  onClick: (property: Property) => void;
  wishlisted?: boolean;
  onToggleWishlist?: (property: Property) => void;
  lang?: "en" | "es";
  currencyMode?: "USD" | "CRC" | "EUR" | "JPY";
  rates?: { CRC: number; EUR: number; JPY: number; USD: number };
}

const statusStyles = {
  Disponible: "bg-emerald-600/90 border-emerald-500 text-pearl",
  Opcionada: "bg-amber-500 border-amber-400 text-jungle font-semibold",
  Vendida: "bg-rose-800/90 border-rose-600 text-pearl/80 opacity-75 line-through",
  Destacada: "bg-sunset border-sunset text-jungle font-bold uppercase",
};

const statusTranslations = {
  en: {
    Disponible: "Available",
    Opcionada: "Pending",
    Vendida: "Sold",
    Destacada: "Featured",
  },
  es: {
    Disponible: "Disponible",
    Opcionada: "Opcionada",
    Vendida: "Vendida",
    Destacada: "Destacada",
  }
};

function PropertyCard({ 
  property, 
  onClick, 
  wishlisted = false, 
  onToggleWishlist,
  lang = "en",
  currencyMode = "USD",
  rates
}: PropertyCardProps) {
  const t = TRANSLATIONS[lang].card;

  const formattedPrice = useMemo(() => {
    return formatDualPrice(property.price, property.currency || "USD", rates || undefined, lang).dualString;
  }, [property.price, property.currency, rates, lang]);

  const segmentStyles = useMemo(() => {
    const segments = Array.isArray(property.segment) 
      ? property.segment 
      : (property.segment ? [property.segment] : ["Luxury"]);

    let mainSegment: "Luxury" | "Standard" | "Commercial" = "Luxury";
    if (segments.includes("Luxury")) {
      mainSegment = "Luxury";
    } else if (segments.includes("Commercial")) {
      mainSegment = "Commercial";
    } else if (segments.includes("Standard")) {
      mainSegment = "Standard";
    }

    switch (mainSegment) {
      case "Standard":
        return {
          bg: "bg-[#08221b] border-white/10 hover:border-cyan-500/50",
          textAccent: "text-cyan-400",
          iconAccent: "text-cyan-400",
          wishlistHover: "hover:border-cyan-400 hover:bg-cyan-400/20",
          heartFill: "text-cyan-400 fill-cyan-400"
        };
      case "Commercial":
        return {
          bg: "bg-[#0b1329] border-white/10 hover:border-blue-500/50",
          textAccent: "text-blue-400",
          iconAccent: "text-blue-400",
          wishlistHover: "hover:border-blue-400 hover:bg-blue-400/20",
          heartFill: "text-blue-400 fill-blue-400"
        };
      case "Luxury":
      default:
        return {
          bg: "bg-[#041c16] border-white/5 hover:border-sunset/50",
          textAccent: "text-sunset",
          iconAccent: "text-sunset",
          wishlistHover: "hover:border-sunset hover:bg-sunset/20",
          heartFill: "text-sunset fill-sunset"
        };
    }
  }, [property.segment]);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  function handleMouseMove({ currentTarget, clientX, clientY }: React.MouseEvent) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      className={`group relative cursor-pointer overflow-hidden rounded-2xl text-pearl shadow-[0_8px_30px_rgba(0,0,0,0.4)] hover:shadow-[0_20px_40px_rgba(212,175,55,0.15)] border border-white/5 hover:border-sunset/40 transition-shadow duration-500 bg-gradient-to-br from-[#02100b] to-[#01140f] backdrop-blur-sm ${segmentStyles.bg}`}
      whileHover={{ scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      onClick={() => onClick(property)}
    >
      {/* Aqueous / Spotlight Hover Effect */}
      <motion.div
        className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition duration-500 group-hover:opacity-100 z-20 mix-blend-screen"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              600px circle at ${mouseX}px ${mouseY}px,
              rgba(212, 175, 55, 0.40),
              transparent 80%
            )
          `,
        }}
      />
      
      <div className="aspect-[4/5] w-full overflow-hidden relative">
        <motion.img
          src={getAssetPath(property.image)}
          alt={property.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent" />

        {/* Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onToggleWishlist?.(property);
          }}
          className={`absolute top-4 right-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white transition hover:scale-105 active:scale-95 ${segmentStyles.wishlistHover} ${wishlisted ? segmentStyles.textAccent : "text-gray-200"}`}
        >
          <Heart size={16} className={wishlisted ? segmentStyles.heartFill : ""} />
        </button>

        {/* Status Badges & Vibe Tags */}
        <div className="absolute top-4 left-4 flex flex-col gap-2 items-start z-10 max-w-[70%]">
          <span
            className={`px-3 py-1.5 text-[9px] font-sans tracking-widest uppercase border rounded-full shadow-md ${statusStyles[property.status] || statusStyles.Disponible}`}
          >
            {statusTranslations[lang][property.status] || property.status}
          </span>
          {property.refCode && (
            <span className="px-2.5 py-1 text-[9px] font-sans tracking-widest uppercase bg-black/65 backdrop-blur-md border border-[#d4af37]/45 rounded-full text-[#d4af37] font-semibold shadow-md">
              {property.refCode}
            </span>
          )}
          {(property.vibeTags || []).slice(0, 1).map((tag, i) => (
            <span
              key={i}
              className="px-2.5 py-1 text-[9px] font-sans tracking-widest uppercase bg-black/55 backdrop-blur-md border border-white/10 rounded-full text-pearl/90 shadow-md"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Content Area */}
        <div className="absolute bottom-0 w-full p-5 lg:translate-y-6 lg:group-hover:translate-y-0 transition-transform duration-500">
          <div className={`flex items-center gap-1.5 text-[10px] mb-2 uppercase tracking-widest font-sans font-semibold ${segmentStyles.textAccent}`}>
            <MapPin size={11} />
            <span>{property.location}</span>
          </div>
          
          <h3 className="text-xl md:text-2xl font-serif text-pearl mb-1.5 leading-tight truncate">
            {lang === "es" && property.nameEs ? property.nameEs : property.name}
          </h3>
          
          <div className="text-xs md:text-sm font-sans font-semibold text-[#d4af37] mb-3 tracking-wide bg-black/25 px-2.5 py-1 rounded-lg border border-white/5 w-fit">
            {formattedPrice}
          </div>
          
          <div className="flex items-center gap-3.5 flex-wrap text-[10.5px] font-sans text-gray-200 opacity-100 lg:opacity-90 lg:group-hover:opacity-100 transition-all duration-300 border-t border-white/15 pt-3">
            {property.suites > 0 && (
              <div className="flex items-center gap-1.5" title={lang === "es" ? "Cuartos" : "Bedrooms"}>
                <BedDouble size={13} className="text-[#d4af37]" />
                <span className="text-pearl font-medium">{property.suites}</span>
              </div>
            )}
            {(property.bathrooms || 0) > 0 && (
              <div className="flex items-center gap-1.5" title={lang === "es" ? "Baños" : "Bathrooms"}>
                <Bath size={13} className="text-[#d4af37]" />
                <span className="text-pearl font-medium">{property.bathrooms}</span>
              </div>
            )}
            {(property.garageSpaces || 0) > 0 && (
              <div className="flex items-center gap-1.5" title={lang === "es" ? "Cochera" : "Garage"}>
                <Car size={13} className="text-[#d4af37]" />
                <span className="text-pearl font-medium">{property.garageSpaces}</span>
              </div>
            )}
            {(property.constructionSizeM2 || property.m2 || 0) > 0 && (
              <div className="flex items-center gap-1.5" title={lang === "es" ? "Construcción" : "Living Area"}>
                <Ruler size={12} className="text-[#d4af37]" />
                <span className="text-pearl font-medium">
                  {(property.constructionSizeM2 || property.m2 || Math.round(property.sqft * 0.092903)).toLocaleString("en-US")} m²
                </span>
              </div>
            )}
            {(property.lotSizeM2 || 0) > 0 && (
              <div className="flex items-center gap-1.5" title={lang === "es" ? "Terreno" : "Lot Size"}>
                <Trees size={12} className="text-[#d4af37]" />
                <span className="text-pearl font-medium">
                  {(property.lotSizeM2 || 0).toLocaleString("en-US")} m²
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default memo(PropertyCard);
