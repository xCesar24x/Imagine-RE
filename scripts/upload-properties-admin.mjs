import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';

/**
 * ------------------------------------------------------------------
 * ALTERNATIVA PARA SUBIR PROPIEDADES (ADMIN SDK)
 * ------------------------------------------------------------------
 * Este script utiliza el SDK de Administración de Firebase.
 * A diferencia del SDK cliente, el Admin SDK tiene privilegios 
 * absolutos y BYPASSEA todas las reglas de seguridad de Firestore.
 * 
 * Es ideal para migraciones masivas o cuando quieres subir datos
 * directamente desde tu computadora de forma segura.
 * 
 * INSTRUCCIONES:
 * 1. Ve a la Consola de Firebase > Configuración del Proyecto > Cuentas de Servicio.
 * 2. Haz clic en "Generar nueva clave privada".
 * 3. Guarda el archivo JSON descargado en la raíz de tu proyecto 
 *    con el nombre 'serviceAccountKey.json' (Asegúrate de que esté en .gitignore).
 * 4. Modifica este script para apuntar a tus propiedades y córrelo con:
 *    node scripts/upload-properties-admin.mjs
 * ------------------------------------------------------------------
 */

// 1. Cargar la clave de servicio (Reemplazar con tu archivo)
const serviceAccountPath = './serviceAccountKey.json';

if (!fs.existsSync(serviceAccountPath)) {
  console.error("ERROR: No se encontró 'serviceAccountKey.json'. Por favor descárgalo desde la consola de Firebase.");
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

// 2. Inicializar la app de Admin
initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();

// 3. Tus propiedades a subir
const propertiesToUpload = [
  {
    id: "prop-ejemplo-admin-1",
    name: "Villa Exclusiva Admin",
    location: "Papagayo, Guanacaste",
    price: 2500000,
    currency: "USD",
    type: ["Villa"],
    description: "Subida vía Admin SDK ignorando reglas de seguridad.",
    // Añade el resto de tus campos aquí
  }
];

async function main() {
  console.log("Iniciando subida masiva con privilegios de Administrador...");
  let count = 0;

  for (const prop of propertiesToUpload) {
    try {
      await db.collection("properties").doc(prop.id).set(prop);
      console.log(`✓ Subida: ${prop.name}`);
      count++;
    } catch (error) {
      console.error(`✗ Error subiendo ${prop.name}:`, error);
    }
  }

  console.log(`\n¡Completado! Se subieron ${count} propiedades de forma segura.`);
}

main().catch(console.error);
