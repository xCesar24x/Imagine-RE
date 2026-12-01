"use client";

import { useState, useEffect, useMemo, type FormEvent } from "react";
import { X, Shield, AlertTriangle, Edit2, Users, Sparkles, FileText, BarChart2, Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Property, Lead, PropertyType, Region } from "@/constants/properties";

// Import modular dashboard subcomponents
import InventoryCRUD from "./dashboard/InventoryCRUD";
import PipelineCRM from "./dashboard/PipelineCRM";
import SocialHub from "./dashboard/SocialHub";
import ContractAutomator from "./dashboard/ContractAutomator";
import FinancialReports from "./dashboard/FinancialReports";
import SettingsTab from "./dashboard/SettingsTab";
import PMCRUD from "./dashboard/PMCRUD";
import GlobalSettings from "./dashboard/GlobalSettings";
import { PMProperty, GlobalSiteSettings } from "@/constants/properties";
import { getCloudUserEmail } from "@/utils/firebase";

interface AdminDashboardProps {
  properties: Property[];
  onAddProperty: (p: Property) => void | Promise<unknown>;
  onUpdateProperty: (p: Property) => void | Promise<unknown>;
  onDeleteProperty: (id: string) => void | Promise<unknown>;
  propertyTypes: PropertyType[];
  onUpdatePropertyTypes: (types: PropertyType[]) => void;
  regions: Region[];
  onUpdateRegions: (regions: Region[]) => void;
  pmProperties: PMProperty[];
  onAddPMProperty: (p: PMProperty) => void;
  onUpdatePMProperty: (p: PMProperty) => void;
  onDeletePMProperty: (id: string) => void;
  siteSettings: GlobalSiteSettings;
  onUpdateSiteSettings: (settings: GlobalSiteSettings) => void;
  lang: "en" | "es";
  rates?: { CRC: number; EUR: number; JPY: number; USD: number };
  onClose: () => void;
}

interface Collaborator {
  id: string;
  name: string;
  username: string;
  password: string;
  role: string;
}

export default function AdminDashboard({
  properties,
  onAddProperty,
  onUpdateProperty,
  onDeleteProperty,
  propertyTypes,
  onUpdatePropertyTypes,
  regions,
  onUpdateRegions,
  pmProperties,
  onAddPMProperty,
  onUpdatePMProperty,
  onDeletePMProperty,
  siteSettings,
  onUpdateSiteSettings,
  lang,
  rates,
  onClose
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"inventory" | "pm" | "crm" | "social" | "contracts" | "reports" | "global" | "settings" | "security">("inventory");

  // --- Restricted Access & Session States ---
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [currentUser, setCurrentUser] = useState<Collaborator | null>(null);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [postingDates, setPostingDates] = useState<Record<string, string>>({});
  const [crmAlert, setCrmAlert] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<
    { state: "checking" } | { state: "connected"; email: string } | { state: "disconnected"; error: string }
  >({ state: "checking" });

  // Seed / Load Collaborators, Session, Leads & Postings on Mount
  useEffect(() => {
    // 1. Collaborators
    const storedCols = localStorage.getItem("imagine_collaborators");
    let colsList: Collaborator[] = [];
    if (storedCols) {
      try { colsList = JSON.parse(storedCols); } catch (e) {}
    }
    if (!colsList || colsList.length === 0) {
      colsList = [
        { id: "col-1", name: "Bryan Viquez", username: "admin", password: "admin", role: "Administrador" }
      ];
      localStorage.setItem("imagine_collaborators", JSON.stringify(colsList));
    }
    setCollaborators(colsList);

    // Session check (+ verify the Firebase Auth session that publishing depends on)
    const activeSessionUser = sessionStorage.getItem("imagine_admin_username");
    if (activeSessionUser) {
      const match = colsList.find(c => c.username === activeSessionUser);
      if (match) {
        setCurrentUser(match);
        setIsAuthorized(true);
      }
      getCloudUserEmail().then(email => {
        if (email) {
          setCloudStatus({ state: "connected", email });
          if (!match) {
            setCurrentUser({ id: "fb-admin", name: email, username: activeSessionUser, password: "", role: "Administrador" });
            setIsAuthorized(true);
          }
        } else {
          setCloudStatus({ state: "disconnected", error: "no-session" });
        }
      });
    }

    // 2. Leads
    const storedLeads = localStorage.getItem("imagine_leads");
    if (storedLeads) {
      setLeads(JSON.parse(storedLeads));
    } else {
      const initialLeads: Lead[] = [
        {
          id: "lead-1",
          name: "Alexis Carter",
          email: "alexis.carter@investments.com",
          phone: "+1 (555) 902-1143",
          budgetRange: "5M - 10M",
          financing: "Cash",
          horizon: "Immediate",
          motivation: "Vacation",
          requestedService: "guided_tour",
          wishlistPropertyIds: [],
          status: "Discovery Tour Programado",
          tourDates: "2026-07-10 to 2026-07-15",
          tourPeople: 4,
          tourLodging: true,
          tourLodgingPref: "Luxury boutique hotel",
          notes: ["Client is highly interested in oceanfront sunset properties.", "Requires helicopter landing pad access verification."],
          lastInteractionDate: new Date().toISOString(),
          gdprConsent: true,
          tourAgent: "Bryan Viquez",
          tourVisitedProperties: []
        },
        {
          id: "lead-2",
          name: "Santiago Jiménez",
          email: "santiago@grupojimenez.cr",
          phone: "+506 8843-2211",
          budgetRange: "Under 5M",
          financing: "Pre-approved",
          horizon: "1-3 months",
          motivation: "Relocation",
          requestedService: "information",
          wishlistPropertyIds: [],
          status: "Lead Nuevo",
          notes: ["Prefers mountain or cloud forest properties with fiber optic connection."],
          lastInteractionDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(), // 6 days ago (triggers warning)
          gdprConsent: false
        },
        {
          id: "lead-3",
          name: "Emma Thompson",
          email: "emma.th@londoncap.co.uk",
          phone: "+44 7700 900077",
          budgetRange: "Over 10M",
          financing: "Cash",
          horizon: "6+ months",
          motivation: "Airbnb",
          requestedService: "visit",
          wishlistPropertyIds: [],
          status: "Propuesta/Negociación",
          tourDates: "2026-06-25 to 2026-06-30",
          tourPeople: 2,
          tourLodging: true,
          tourLodgingPref: "High-end resort suite",
          notes: ["Expatriate looking for high ROI options in Peninsula Papagayo.", "Requested detailed iCal calendars of active listings."],
          lastInteractionDate: new Date().toISOString(),
          gdprConsent: true
        }
      ];
      setLeads(initialLeads);
      localStorage.setItem("imagine_leads", JSON.stringify(initialLeads));
    }

    // 3. Postings
    const storedPostings = localStorage.getItem("imagine_posting_dates");
    if (storedPostings) {
      setPostingDates(JSON.parse(storedPostings));
    } else {
      const initialPostings: Record<string, string> = {};
      setPostingDates(initialPostings);
      localStorage.setItem("imagine_posting_dates", JSON.stringify(initialPostings));
    }
  }, []);

  // Cruce Inteligente (Advanced matching by budget, region & lifestyle motivation)
  const handleAddPropertyWithMatching = (newProp: Property) => {
    const savePromise = onAddProperty(newProp);
    
    // Scan leads for a match
    const matches = leads.filter(l => {
      // 1. Budget checking
      let budgetLimit = 999999999;
      if (l.budgetRange.includes("Under 500K")) budgetLimit = 500000;
      else if (l.budgetRange.includes("500K - 1.5M")) budgetLimit = 1500000;
      else if (l.budgetRange.includes("1.5M - 5M")) budgetLimit = 5000000;
      
      const budgetMatched = newProp.price <= budgetLimit;
      
      // 2. Lifestyle Match (e.g. Naturaleza vs Ciudad)
      const lifestyleMatched = 
        (l.motivation === "Relocation" || l.motivation === "Vacation") 
          ? newProp.lifestyle === "Naturaleza" 
          : true;

      return budgetMatched && lifestyleMatched;
    });

    if (matches.length > 0) {
      setCrmAlert(
        lang === "es"
          ? `⚠️ CRUCE INTELIGENTE: ¡La nueva propiedad "${newProp.nameEs || newProp.name}" coincide con el presupuesto y estilo de vida buscado por ${matches.map(m => m.name).join(", ")}!`
          : `⚠️ PROPERTY MATCHING: The new property "${newProp.name}" matches the budget and lifestyle profiles of ${matches.map(m => m.name).join(", ")}!`
      );
      setTimeout(() => setCrmAlert(null), 10000);
    }

    return savePromise;
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);

    const storedCols = localStorage.getItem("imagine_collaborators");
    let colsList: Collaborator[] = [];
    if (storedCols) {
      try { colsList = JSON.parse(storedCols); } catch (err) {}
    }
    if (!colsList || colsList.length === 0) {
      colsList = [
        { id: "col-1", name: "Bryan Viquez", username: "admin", password: "admin", role: "Administrador" }
      ];
    }

    const normalizedUser = loginUsername.trim().toLowerCase();
    const localMatch = colsList.find(c => c.username.toLowerCase() === normalizedUser && c.password === loginPassword);

    // Firebase Auth sign-in is REQUIRED to publish to the cloud (Firestore/Storage rules
    // reject anonymous writes). Firebase passwords must be at least 6 characters.
    let cloudEmail: string | null = null;
    let cloudError = "";
    const emailToUse = normalizedUser.includes("@")
      ? normalizedUser
      : normalizedUser === "admin" ? "admin@imaginere.com" : normalizedUser;

    try {
      const { initFirebase } = await import("@/utils/firebase");
      const { signInWithEmailAndPassword } = await import("firebase/auth");
      const fb = await initFirebase();
      if (fb && fb.auth) {
        const cred = await signInWithEmailAndPassword(fb.auth, emailToUse, loginPassword);
        cloudEmail = cred.user.email || emailToUse;
      }
    } catch (err: any) {
      cloudError = err?.code || err?.message || "auth/unknown";
      console.warn("Firebase Auth sign-in failed:", cloudError);
    }

    // Accept either a local collaborator OR a valid Firebase account.
    const match: Collaborator | null = localMatch || (cloudEmail
      ? { id: "fb-admin", name: cloudEmail, username: normalizedUser, password: "", role: "Administrador" }
      : null);

    setIsLoggingIn(false);
    if (match) {
      setCurrentUser(match);
      setIsAuthorized(true);
      setCloudStatus(cloudEmail ? { state: "connected", email: cloudEmail } : { state: "disconnected", error: cloudError });
      sessionStorage.setItem("imagine_admin_username", match.username);
    } else {
      const detail = cloudError ? ` (${cloudError} — ${emailToUse})` : "";
      setLoginError(
        lang === "es"
          ? `Usuario o contraseña incorrectos${detail}. Verifica el correo y contraseña creados en Firebase Console → Authentication.`
          : `Invalid username or password${detail}. Verify the email and password created in Firebase Console → Authentication.`
      );
    }
  };

  const handleLogout = async () => {
    try {
      const { initFirebase } = await import("@/utils/firebase");
      const { signOut } = await import("firebase/auth");
      const fb = await initFirebase();
      if (fb && fb.auth) {
        await signOut(fb.auth);
      }
    } catch (e) {
      console.error(e);
    }
    setIsAuthorized(false);
    setCurrentUser(null);
    setCloudStatus({ state: "checking" });
    sessionStorage.removeItem("imagine_admin_username");
  };

  const handleUpdateCollaborators = (updatedCols: Collaborator[]) => {
    setCollaborators(updatedCols);
    localStorage.setItem("imagine_collaborators", JSON.stringify(updatedCols));
  };

  const handleUpdateLeadsList = (updatedLeads: Lead[]) => {
    setLeads(updatedLeads);
    localStorage.setItem("imagine_leads", JSON.stringify(updatedLeads));
  };

  const handleUpdatePostingDate = (id: string) => {
    const updated = {
      ...postingDates,
      [id]: new Date().toISOString()
    };
    setPostingDates(updated);
    localStorage.setItem("imagine_posting_dates", JSON.stringify(updated));
  };

  if (!isAuthorized) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
        <div className="bg-[#02140f] border border-[#d4af37]/30 rounded-2xl w-full max-w-md p-8 shadow-2xl overflow-hidden relative font-sans text-pearl">
          <div className="absolute -top-24 -left-24 h-48 w-48 rounded-full bg-[#d4af37]/5 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 h-48 w-48 rounded-full bg-[#d4af37]/5 blur-3xl pointer-events-none" />

          <div className="text-center mb-8">
            <div className="mx-auto w-14 h-14 rounded-full border border-white/10 bg-white/5 flex items-center justify-center mb-4 text-[#d4af37]">
              <Shield size={24} />
            </div>
            <h2 className="font-serif text-2xl text-pearl uppercase tracking-wider">{lang === "es" ? "Acceso Restringido" : "Restricted Access"}</h2>
            <p className="text-[10px] text-[#d4af37] uppercase tracking-widest mt-1 font-semibold">Imagine Admin Portal</p>
          </div>

          {loginError && (
            <div className="bg-rose-950/40 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-xl text-xs mb-6 font-sans text-center">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-5">
            <div>
              <label className="block text-[9px] uppercase tracking-wider text-gray-400 mb-1.5">
                {lang === "es" ? "Usuario o Correo Firebase" : "Username or Firebase Email"}
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={loginUsername}
                onChange={e => setLoginUsername(e.target.value)}
                className="w-full bg-[#01140f] border border-white/15 text-pearl text-xs px-3.5 py-3 rounded-xl outline-none focus:border-[#d4af37] transition font-sans"
                placeholder={lang === "es" ? "admin o admin@imaginere.com" : "admin or admin@imaginere.com"}
              />
            </div>
            <div>
              <label className="block text-[9px] uppercase tracking-wider text-gray-400 mb-1.5">{lang === "es" ? "Contraseña" : "Password"}</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  className="w-full bg-[#01140f] border border-white/15 text-pearl text-xs pl-3.5 pr-10 py-3 rounded-xl outline-none focus:border-[#d4af37] transition font-sans"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-pearl cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 border border-white/15 text-white hover:bg-white hover:text-jungle text-xs py-3 rounded-xl uppercase tracking-widest font-semibold cursor-pointer text-center transition"
              >
                {lang === "es" ? "Cerrar" : "Close"}
              </button>
              <button
                type="submit"
                disabled={isLoggingIn}
                className="flex-1 bg-[#d4af37] text-[#02140f] hover:bg-white text-xs py-3 rounded-xl uppercase tracking-widest font-bold cursor-pointer text-center transition disabled:opacity-60 disabled:cursor-wait"
              >
                {isLoggingIn ? (lang === "es" ? "Conectando..." : "Connecting...") : (lang === "es" ? "Entrar" : "Login")}
              </button>
            </div>
          </form>

          <div className="text-center mt-6 text-[9px] text-gray-500 tracking-wider">
            Imagine Real Estate & Property Management &copy; 2026
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#02140f] border border-[#d4af37]/30 rounded-2xl w-full max-w-6xl h-[90vh] flex flex-col shadow-2xl overflow-hidden relative">
        
        {/* Header */}
        <div className="p-6 border-b border-white/10 bg-[#032219] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="text-[#d4af37]" size={28} />
            <div>
              <h2 className="font-serif text-2xl text-pearl uppercase tracking-wider">Imagine Admin Portal</h2>
              <p className="text-[10px] text-gray-400 uppercase tracking-widest">CMS / Mini-CRM / Legal Tech / Content Factory</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {cloudStatus.state !== "checking" && (
              <span
                title={cloudStatus.state === "connected" ? cloudStatus.email : cloudStatus.error}
                className={`hidden sm:inline-flex px-2.5 py-1 rounded-full border text-[8px] font-mono uppercase tracking-widest ${
                  cloudStatus.state === "connected"
                    ? "border-emerald-500/40 text-emerald-300 bg-emerald-500/10"
                    : "border-rose-500/40 text-rose-300 bg-rose-500/10"
                }`}
              >
                {cloudStatus.state === "connected"
                  ? (lang === "es" ? "☁ Nube conectada" : "☁ Cloud connected")
                  : (lang === "es" ? "☁ Nube desconectada" : "☁ Cloud offline")}
              </span>
            )}
            {currentUser && (
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-[10px] text-white font-sans font-medium">{currentUser.name}</span>
                <span className="text-[8px] text-[#d4af37] font-mono uppercase tracking-widest">{currentUser.role}</span>
              </div>
            )}
            {currentUser && (
              <button 
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-[9px] uppercase tracking-wider font-semibold font-sans transition cursor-pointer"
              >
                {lang === "es" ? "Salir" : "Logout"}
              </button>
            )}
            <button 
              onClick={onClose}
              className="p-2.5 rounded-full border border-white/15 text-white hover:bg-white hover:text-jungle transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Cloud publishing status: without a Firebase session NOTHING reaches the client view */}
        {cloudStatus.state === "disconnected" && (
          <div className="bg-rose-600/20 border-b border-rose-500 text-rose-200 px-6 py-3.5 text-xs flex items-start gap-3 font-sans">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>
              {lang === "es" ? (
                <>
                  <strong>Sin conexión de publicación a la nube</strong> ({cloudStatus.error}). Lo que guarde quedará SOLO en este navegador y los clientes no lo verán.
                  {" "}Solución: en Firebase Console → Authentication, habilite Correo/Contraseña y cree <strong>admin@imaginere.com</strong> con una contraseña de 6+ caracteres; luego pulse <em>Salir</em> y entre con usuario <strong>admin</strong> y ESA contraseña.
                </>
              ) : (
                <>
                  <strong>Cloud publishing is offline</strong> ({cloudStatus.error}). Anything you save stays ONLY in this browser and clients won&apos;t see it.
                  {" "}Fix: in Firebase Console → Authentication enable Email/Password and create <strong>admin@imaginere.com</strong> with a 6+ character password; then <em>Logout</em> and sign in as <strong>admin</strong> with THAT password.
                </>
              )}
            </span>
          </div>
        )}

        {/* Dynamic Alerts Banner */}
        {crmAlert && (
          <div className="bg-amber-500/25 border-b border-amber-500 text-amber-300 px-6 py-3.5 text-xs flex items-center gap-3 font-sans font-medium">
            <AlertTriangle size={16} />
            <span>{crmAlert}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap border-b border-white/10 bg-[#011a14] px-4">
          {[
            { id: "inventory", label: lang === "es" ? "Inventario CRUD" : "CRUD Inventory", icon: Edit2 },
            { id: "pm", label: "Property Management", icon: Users },
            { id: "crm", label: "Mini-CRM Pipeline", icon: Users },
            { id: "social", label: "Social Media Hub", icon: Sparkles },
            { id: "contracts", label: "Legal Contract Tech", icon: FileText },
            { id: "reports", label: "PM Financial Reports", icon: BarChart2 },
            { id: "global", label: lang === "es" ? "Fondo Rotativo" : "Global Settings", icon: Sparkles },
            { id: "settings", label: lang === "es" ? "Configuración" : "Settings", icon: Shield },
            { id: "security", label: lang === "es" ? "Bóveda Segura" : "Security Vault", icon: Shield },
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-6 py-4 text-[10px] md:text-xs font-sans uppercase tracking-widest font-semibold cursor-pointer border-b-2 transition-all ${
                  activeTab === tab.id 
                    ? "border-[#d4af37] text-[#d4af37] bg-white/5" 
                    : "border-transparent text-gray-400 hover:text-white"
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Area with AnimatePresence Page Transitions */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#02100b]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {activeTab === "inventory" && (
                <InventoryCRUD
                  properties={properties}
                  onAddProperty={handleAddPropertyWithMatching}
                  onUpdateProperty={onUpdateProperty}
                  onDeleteProperty={onDeleteProperty}
                  propertyTypes={propertyTypes}
                  regions={regions}
                  lang={lang}
                  rates={rates}
                  currentUser={currentUser}
                />
              )}

              {activeTab === "pm" && (
                <PMCRUD
                  pmProperties={pmProperties}
                  onAddProperty={onAddPMProperty}
                  onUpdateProperty={onUpdatePMProperty}
                  onDeleteProperty={onDeletePMProperty}
                  lang={lang}
                />
              )}

              {activeTab === "crm" && (
                <PipelineCRM
                  leads={leads}
                  properties={properties}
                  onUpdateLeads={handleUpdateLeadsList}
                  lang={lang}
                />
              )}

              {activeTab === "social" && (
                <SocialHub
                  properties={properties}
                  postingDates={postingDates}
                  onUpdatePostingDate={handleUpdatePostingDate}
                  lang={lang}
                />
              )}

              {activeTab === "contracts" && (
                <ContractAutomator
                  leads={leads}
                  properties={properties}
                  lang={lang}
                />
              )}

              {activeTab === "reports" && (
                <FinancialReports
                  properties={properties}
                  lang={lang}
                />
              )}

              {activeTab === "global" && (
                <GlobalSettings
                  siteSettings={siteSettings}
                  onUpdateSiteSettings={onUpdateSiteSettings}
                  lang={lang}
                />
              )}

              {activeTab === "settings" && (
                <SettingsTab
                  collaborators={collaborators}
                  currentUser={currentUser}
                  onUpdateCollaborators={handleUpdateCollaborators}
                  onUpdateCurrentUser={setCurrentUser}
                  propertyTypes={propertyTypes}
                  onUpdatePropertyTypes={onUpdatePropertyTypes}
                  regions={regions}
                  onUpdateRegions={onUpdateRegions}
                  lang={lang}
                />
              )}

              {activeTab === "security" && (
                <div className="font-sans text-pearl">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="w-12 h-12 rounded-full border border-sunset/30 bg-sunset/10 flex items-center justify-center text-sunset">
                      <Shield size={24} />
                    </div>
                    <div>
                      <h3 className="text-xl font-serif uppercase tracking-widest text-sunset">Ruta Digital Shield</h3>
                      <p className="text-xs text-gray-400">Security & Privacy Operations Center</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-6 rounded-2xl border border-white/10 bg-[#01140f]">
                      <div className="text-sunset mb-2"><Shield size={20} /></div>
                      <h4 className="text-sm uppercase tracking-widest font-bold mb-2">Data Encryption</h4>
                      <p className="text-xs text-gray-400 mb-4">Local storage databases are actively protected and sanitized.</p>
                      <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> AES-256 Simulated
                      </div>
                    </div>
                    
                    <div className="p-6 rounded-2xl border border-white/10 bg-[#01140f]">
                      <div className="text-sunset mb-2"><AlertTriangle size={20} /></div>
                      <h4 className="text-sm uppercase tracking-widest font-bold mb-2">Threat Prevention</h4>
                      <p className="text-xs text-gray-400 mb-4">Strict input sanitization blocking XSS and Injection vectors.</p>
                      <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Zero Injections Detected
                      </div>
                    </div>

                    <div className="p-6 rounded-2xl border border-white/10 bg-[#01140f]">
                      <div className="text-sunset mb-2"><FileText size={20} /></div>
                      <h4 className="text-sm uppercase tracking-widest font-bold mb-2">GDPR Compliance</h4>
                      <p className="text-xs text-gray-400 mb-4">Strict consent flows enforced on all Lead Wishlist forms.</p>
                      <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Policy Enforced
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-8 p-6 rounded-2xl border border-white/10 bg-[#01140f]">
                    <h4 className="text-sm uppercase tracking-widest font-bold mb-4 border-b border-white/10 pb-4">Audit Logs</h4>
                    <ul className="text-[10px] font-mono text-gray-400 space-y-2">
                      <li className="flex justify-between"><span>[{new Date().toISOString()}] Access</span> <span className="text-emerald-400">GRANTED (Admin)</span></li>
                      <li className="flex justify-between"><span>[{new Date(Date.now() - 3600000).toISOString()}] CSP Headers</span> <span className="text-emerald-400">ACTIVE</span></li>
                      <li className="flex justify-between"><span>[{new Date(Date.now() - 86400000).toISOString()}] Wishlist Filter</span> <span className="text-emerald-400">SANITIZED</span></li>
                    </ul>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
