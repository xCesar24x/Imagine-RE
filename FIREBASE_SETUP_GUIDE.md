# Guía Paso a Paso: Configurar Firebase Auth (Correo/Contraseña)

Sigue estos pasos para habilitar el inicio de sesión y crear tu usuario administrador para que el CMS funcione perfectamente con las nuevas reglas de seguridad.

---

## Paso 1: Habilitar Autenticación en Firebase
1. Ve a la [Consola de Firebase](https://console.firebase.google.com/).
2. Selecciona tu proyecto (`imagine-re` o el nombre configurado).
3. En el menú lateral izquierdo, ve a **Build** > **Authentication**.
4. Haz clic en **Comenzar** (Get Started) si aún no está inicializado.
5. Ve a la pestaña **Sign-in method** (Método de inicio de sesión).
6. En *Proveedores nativos*, haz clic en **Correo electrónico/Contraseña** (Email/Password).
7. Activa el primer interruptor (**Habilitar / Enable**).
8. Haz clic en **Guardar**.

---

## Paso 2: Crear tu Usuario Administrador
1. En la misma sección de Authentication, ve a la pestaña **Users** (Usuarios).
2. Haz clic en **Agregar usuario** (Add user).
3. Introduce el correo:
   - Si en el login del Dashboard escribes `admin`, el sistema lo mapea automáticamente a: `admin@imaginere.com`.
   - O puedes ingresar tu propio correo personal/corporativo.
4. Asigna la contraseña que usarás para administrar el CMS.
5. Haz clic en **Agregar usuario**.

---

## Paso 3: Probar el Acceso en el Dashboard
1. Abre tu página de Imagine RE y abre el **Admin Dashboard** (CMS).
2. Ingresa `admin` (o el correo creado) y tu contraseña.
3. ¡Listo! El CMS se autenticará con Firebase Auth y podrás gestionar todo el inventario de forma 100% segura.

---

> [!TIP]
> **Subida Masiva Alternativa**: Si necesitas subir propiedades masivamente sin usar la web, puedes usar el script [`scripts/upload-properties-admin.mjs`](file:///c:/Imagine%20RE/scripts/upload-properties-admin.mjs) con una clave de servicio de Firebase Admin SDK.
