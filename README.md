# CRM personal — puesta en marcha

Sigue los pasos en orden. Los tres primeros son los de hoy; con ellos ya tendrás la app funcionando en tu ordenador. El despliegue en Vercel y la instalación en el móvil son el paso 4 y 5, después.

---

## Paso 1 · Crear la base de datos (10 min)

1. Entra en **https://supabase.com** y crea una cuenta (puedes usar tu cuenta de GitHub o tu email).
2. Botón **New project**:
   - **Name**: `crm-personal`
   - **Database password**: genera una y guárdala en tu gestor de contraseñas. No la vas a usar en la app, pero es la llave maestra de la base de datos.
   - **Region**: `West EU (Ireland)` o `Central EU (Frankfurt)`.
   - **Plan**: Free.
3. Tarda 1-2 minutos en aprovisionarse. Cuando termine, menú lateral → **SQL Editor** → **New query**.
4. Abre el archivo `supabase/schema.sql` de este proyecto, copia **todo** su contenido, pégalo en el editor y pulsa **Run** (o Ctrl+Intro). Debe responder *Success. No rows returned*.
5. Menú lateral → **Table Editor**: deben aparecer cinco tablas (`items`, `subtareas`, `procesos`, `hitos`, `registros_racha`). Si están, esta parte ya está hecha.
6. Menú lateral → **Project Settings** → **API**. Copia estos dos valores en un bloc de notas, los necesitas en el paso 3:
   - **Project URL** (algo como `https://abcdxyz.supabase.co`)
   - **anon public** key (una cadena larga que empieza por `eyJ...`)

> La clave `anon` es pública por diseño: va dentro de la app y cualquiera puede verla. Lo que protege tus datos son las políticas de seguridad (RLS) que crea el SQL: sin haber iniciado sesión con tu email, esa clave no devuelve ni una fila. La clave `service_role` que verás en esa misma pantalla **no se usa aquí y no debe salir nunca del panel de Supabase.**

---

## Paso 2 · Preparar el ordenador (5 min)

1. Instala **Node.js**: https://nodejs.org → versión **LTS**. Siguiente, siguiente, listo.
2. Instala **Visual Studio Code**: https://code.visualstudio.com
3. Descomprime `crm-personal.zip` en una carpeta estable (por ejemplo `Documentos/crm-personal`, no en Descargas).
4. Abre VS Code → **File → Open Folder** → elige esa carpeta.

---

## Paso 3 · Arrancarlo en local (5 min)

1. En VS Code: menú **Terminal → New Terminal**. Se abre una consola abajo, ya situada en la carpeta del proyecto.
2. Instala las dependencias:
   ```
   npm install
   ```
   Tarda un minuto y crea una carpeta `node_modules`. Es normal que muestre avisos.
3. Crea el archivo de claves: duplica `.env.example` y renombra la copia a `.env` (solo eso, sin `.example`). Ábrelo y pega los dos valores del paso 1.6:
   ```
   VITE_SUPABASE_URL=https://abcdxyz.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
   Guarda. El archivo `.env` está excluido de Git a propósito: no se sube a GitHub.
4. Arranca:
   ```
   npm run dev
   ```
   Te dará una dirección tipo `http://localhost:5173`. Ábrela en el navegador.
5. Escribe tu email → **Enviar enlace** → te llega un correo de Supabase → ábrelo **en el mismo ordenador** → entras. Los tres procesos iniciales (salud dental, tabaco, carnet) aparecen solos: los crea la base de datos al registrarse tu usuario.

Para parar el servidor: `Ctrl + C` en la terminal. Para volver a arrancarlo, `npm run dev` otra vez.

### Si algo falla

| Síntoma | Causa habitual |
|---|---|
| Pantalla en blanco y errores en la consola del navegador | El archivo `.env` no existe o tiene otro nombre. Tras crearlo hay que reiniciar `npm run dev`. |
| El enlace del email no entra | Se abrió en otro dispositivo o navegador distinto al que pidió el acceso. |
| No llega el correo | Revisa spam. El servidor de correo gratuito de Supabase limita a unos pocos envíos por hora. |
| Entra pero no carga nada | El SQL no se ejecutó entero. Repite el paso 1.4. |

---

## Paso 4 · Publicarlo (después)

Repositorio en GitHub → importar en Vercel → añadir `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como *Environment Variables* del proyecto → **Deploy**. Detecta Vite solo, no hay que configurar nada más.

Un detalle que hay que hacer al terminar: en Supabase → **Authentication → URL Configuration**, poner la URL de Vercel como *Site URL*. Si no, los enlaces de acceso seguirán apuntando a `localhost`.

## Paso 5 · Instalarlo en el móvil (después)

Abrir la URL de Vercel en Safari → botón Compartir → **Añadir a pantalla de inicio**. El icono y el arranque a pantalla completa ya están configurados en `public/manifest.webmanifest`.

---

## Qué es cada archivo

```
src/App.jsx            toda la interfaz (Hoy, Tablero, Procesos, acceso)
src/lib/supabase.js    conexión con la base de datos
src/lib/api.js         lectura y escritura de datos
src/index.css          estilos
supabase/schema.sql    tablas, permisos y procesos iniciales
public/manifest.webmanifest, public/sw.js   lo que la convierte en app instalable
```

Las áreas (Salud, Beditas, Dos Espacios, Crypto, Contenido, Personal) están definidas al principio de `src/App.jsx`, en la constante `AREAS`. Añadir o cambiar una es editar esa lista.
