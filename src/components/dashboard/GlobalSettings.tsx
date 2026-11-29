"use client";

import { useState, type FormEvent, useRef, useEffect } from "react";
import { Plus, Trash2, Image as ImageIcon, UploadCloud } from "lucide-react";
import { GlobalSiteSettings } from "@/constants/properties";
import { getAssetPath } from "@/utils/paths";
import { getPersistentItem, setPersistentItem } from "@/utils/storage";

interface GlobalSettingsProps {
  siteSettings: GlobalSiteSettings;
  onUpdateSiteSettings: (settings: GlobalSiteSettings) => void;
  lang: "en" | "es";
}

export default function GlobalSettings({
  siteSettings,
  onUpdateSiteSettings,
  lang
}: GlobalSettingsProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(Array.from(e.target.files));
    }
  };

  const processFiles = async (files: File[]) => {
    const validFiles = files.filter(f => f.type.startsWith("image/"));
    if (validFiles.length === 0) return;

    const newImages: string[] = [];
    for (const file of validFiles) {
      try {
        const objectUrl = URL.createObjectURL(file);
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = objectUrl;
          });
          const maxW = 1920;
          const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.naturalWidth * scale);
          canvas.height = Math.round(img.naturalHeight * scale);
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            newImages.push(canvas.toDataURL("image/jpeg", 0.8));
          }
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      } catch (err) {
        console.warn("Could not process background image:", err);
      }
    }

    if (newImages.length > 0) {
      onUpdateSiteSettings({
        ...siteSettings,
        rotatingBackgrounds: [...siteSettings.rotatingBackgrounds, ...newImages]
      });
    }
  };

  const handleRemoveImage = (index: number) => {
    const updated = siteSettings.rotatingBackgrounds.filter((_, i) => i !== index);
    onUpdateSiteSettings({
      ...siteSettings,
      rotatingBackgrounds: updated
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#021812] border border-[#d4af37]/20 p-6 rounded-2xl shadow-xl">
        <h3 className="text-xl text-[#d4af37] font-semibold mb-4 flex items-center gap-2">
          <ImageIcon className="w-5 h-5" />
          {lang === "es" ? "Fondos de Pantalla Rotativos (Página Principal)" : "Rotating Backgrounds (Homepage)"}
        </h3>
        <p className="text-gray-400 text-sm mb-6">
          {lang === "es" ? "Arrastra imágenes o haz clic para subir los fondos de alta resolución." : "Drag and drop images or click to upload high-resolution backgrounds."}
        </p>

        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`mb-8 border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${isDragging ? 'border-[#d4af37] bg-[#d4af37]/10' : 'border-white/20 bg-[#01140f] hover:border-[#d4af37]/50 hover:bg-white/5'}`}
        >
          <input 
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileInput}
          />
          <UploadCloud className={`w-12 h-12 mb-4 transition-colors ${isDragging ? 'text-[#d4af37]' : 'text-gray-400'}`} />
          <h4 className="text-pearl font-medium text-lg mb-1">
            {lang === "es" ? "Arrastra tus imágenes aquí" : "Drag & Drop your images here"}
          </h4>
          <p className="text-gray-500 text-xs">
            {lang === "es" ? "PNG, JPG hasta 5MB (Puedes seleccionar varias)" : "PNG, JPG up to 5MB (You can select multiple)"}
          </p>
          <div className="mt-4 px-6 py-2 rounded-full bg-white/10 text-pearl text-xs uppercase tracking-widest hover:bg-white/20 transition-colors">
            {lang === "es" ? "Explorar Archivos" : "Browse Files"}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {siteSettings.rotatingBackgrounds.map((img, i) => (
            <div key={i} className="relative group rounded-xl overflow-hidden aspect-video border border-white/10">
              <img src={getAssetPath(img)} alt={`Background ${i}`} loading="lazy" decoding="async" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button 
                  onClick={() => handleRemoveImage(i)}
                  className="bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition shadow-lg"
                  title="Eliminar / Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Firebase SaaS Configuration */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        <div className="border-b border-white/10 pb-4 mb-6 flex items-center justify-between">
          <div>
            <h3 className="font-serif text-xl text-pearl flex items-center gap-2">
              <span className="text-[#d4af37]">🔥</span>
              {lang === "es" ? "Conexión Nube Firebase (Inmobiliaria SaaS)" : "Firebase Cloud Connection (SaaS Engine)"}
            </h3>
            <p className="text-gray-400 text-xs mt-1">
              {lang === "es" 
                ? "Conecta Firestore & Firebase Storage para guardar fotos e inventarios en vivo desde cualquier celular o país." 
                : "Connect Firestore & Storage to sync live properties and photos from any device globally."}
            </p>
          </div>
          <div className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] uppercase tracking-wider font-semibold">
            {lang === "es" ? "Listo para Venta SaaS" : "SaaS Ready"}
          </div>
        </div>

        <FirebaseConfigForm lang={lang} />
      </div>
    </div>
  );
}

function FirebaseConfigForm({ lang }: { lang: "en" | "es" }) {
  const [apiKey, setApiKey] = useState("");
  const [projectId, setProjectId] = useState("");
  const [storageBucket, setStorageBucket] = useState("");
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      getPersistentItem<any>("imagine_firebase_config", null).then(config => {
        if (config) {
          if (config.apiKey) setApiKey(config.apiKey);
          if (config.projectId) setProjectId(config.projectId);
          if (config.storageBucket) setStorageBucket(config.storageBucket);
        }
      });
    }
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const config = { apiKey, projectId, storageBucket, authDomain: `${projectId}.firebaseapp.com`, messagingSenderId: "", appId: "" };
    await setPersistentItem("imagine_firebase_config", config);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 text-xs">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="block uppercase text-[10px] text-gray-400 mb-1">Firebase API Key</label>
          <input
            type="password"
            placeholder="AIzaSy..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="w-full bg-[#01140f] border border-white/10 text-pearl rounded-xl px-3 py-2 focus:border-[#d4af37] outline-none"
          />
        </div>
        <div>
          <label className="block uppercase text-[10px] text-gray-400 mb-1">Project ID</label>
          <input
            type="text"
            placeholder="mi-inmobiliaria-cr"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full bg-[#01140f] border border-white/10 text-pearl rounded-xl px-3 py-2 focus:border-[#d4af37] outline-none"
          />
        </div>
        <div>
          <label className="block uppercase text-[10px] text-gray-400 mb-1">Storage Bucket</label>
          <input
            type="text"
            placeholder="mi-inmobiliaria.appspot.com"
            value={storageBucket}
            onChange={(e) => setStorageBucket(e.target.value)}
            className="w-full bg-[#01140f] border border-white/10 text-pearl rounded-xl px-3 py-2 focus:border-[#d4af37] outline-none"
          />
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        {isSaved && (
          <span className="text-emerald-400 text-xs self-center font-medium">
            {lang === "es" ? "✓ Credenciales de Nube Guardadas" : "✓ Cloud Credentials Saved"}
          </span>
        )}
        <button
          type="submit"
          className="bg-[#d4af37] text-[#02140f] font-bold px-5 py-2 rounded-xl hover:bg-white transition uppercase tracking-wider text-[11px]"
        >
          {lang === "es" ? "Guardar Conexión Nube" : "Save Cloud Connection"}
        </button>
      </div>
    </form>
  );
}
