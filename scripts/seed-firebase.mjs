import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC5NBqYqsj3TRFci9ervBWgTh6u46EICfI",
  authDomain: "imagine-re.firebaseapp.com",
  projectId: "imagine-re",
  storageBucket: "imagine-re.firebasestorage.app",
  messagingSenderId: "147669629234",
  appId: "1:147669629234:web:cbc20694a5e2be72677f2b"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const realProperty = {
  id: "prop-san-ramon-cabana",
  name: "Cloud Forest Mountain Cabin",
  nameEs: "Cabaña de Montaña en Bosque Nuboso",
  location: "San Ramón, Alajuela",
  approxLocation: "Ángeles Norte (Cerca de Hotel Villa Blanca)",
  province: "Alajuela",
  price: 102000000,
  currency: "CRC",
  sqft: 1668,
  m2: 155,
  acres: 1.24,
  lotSizeM2: 5000,
  constructionSizeM2: 155,
  suites: 2,
  vibeTags: ["Bosque Nuboso", "Clima Fresco", "Proyecto Privado", "Acceso Controlado", "Vista Panorámica", "Tranquilidad"],
  description: "Beautiful 155 m² (1,668 sqft) mountain cabin set on a 5,000 m² (1.24 acre) private forest lot in Ángeles Norte, San Ramón, Alajuela. Located within a gated private estate project near the famous Villa Blanca Cloud Forest Hotel. At 1,100m elevation with spring-like weather year-round.",
  descriptionEs: "Hermosa cabaña de montaña de 155 m² (1,668 sqft) construida sobre un impresionante terreno de 5,000 m² (1.24 acres) de bosque privado y zonas verdes en Ángeles Norte de San Ramón, Alajuela. Ubicada en un exclusivo proyecto de quintas privado con acceso controlado cerca del reconocido Hotel Villa Blanca Cloud Forest.",
  image: "/images/premium1.png",
  panorama: "/images/hero-cover.jpg",
  panoramas: [
    { url: "/images/hero-cover.jpg", title: "Vista Principal", titleEs: "Vista Principal" },
    { url: "/images/premium2.png", title: "Balcón de Montaña", titleEs: "Balcón de Montaña" }
  ],
  type: ["Cabaña", "Quinta de Descanso"],
  segment: ["Standard", "Luxury"],
  lifestyle: "Naturaleza",
  status: "Destacada",
  elevationM: 1100,
  airportDistKm: 60,
  airportTimeMin: 60,
  closestCity: "San Ramón",
  cityDistKm: 12,
  medicalDistMin: 20,
  hasFiberOptic: true,
  hasStarlink: true,
  amenities: ["Balcón Panorámico", "Cocina Funcional", "Bosque Privado", "Acceso Controlado"],
  gallery: [
    "/images/premium1.png",
    "/images/premium2.png",
    "/images/premium3.png",
    "/images/hero-cover.jpg"
  ]
};

async function main() {
  console.log("Seeding Firestore imagine-re database...");
  await setDoc(doc(db, "properties", realProperty.id), realProperty);
  console.log("✓ Successfully seeded realProperty to Firestore!");
  process.exit(0);
}

main().catch(err => {
  console.error("Error seeding Firestore:", err);
  process.exit(1);
});
