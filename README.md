# Habit Tracker — Disciplina, Hábitos y Progreso Personal

App web premium de seguimiento de hábitos. Inspirada en Habitify, Streaks, Atomic Habits, Notion y el gráfico de contribuciones de GitHub. **HTML + CSS + JavaScript vanilla** (sin React, sin Node, sin build) + **Supabase** + **Vercel**.

## ✨ Funciones

- **Selección de usuario** sin login (Mateo y Santi Stalla precargados; preparado para más).
- **Tablero diario** con anillo de cumplimiento, racha actual/mejor, frase motivacional y lista de hábitos con 3 estados (completado / parcial / pendiente).
- **Hábitos** con CRUD completo: nombre, categoría, descripción, color. Mateo trae 14 hábitos precargados.
- **Estadísticas**: cumplimiento semanal/mensual/anual, promedio general, mejor semana/mes, hábito más y menos constante, ranking y gráfico de evolución (Chart.js).
- **Calendario anual tipo GitHub** (heatmap de intensidad por día).
- **Rachas**: global y por hábito.
- **Diario personal**: qué salió bien/mal, qué aprendí, qué mejorar + notas libres, con historial.
- **200+ frases** motivacionales con rotación diaria automática.
- **Mobile-first** real (390 / 412 / 430 px), navegación inferior usable con una mano.
- **Doble backend**: funciona en modo **local** (localStorage) sin configurar nada, o en **Supabase** apenas pegás las credenciales.

## 🎨 Diseño

Tema oscuro premium · Fondo `#0f172a` · Cards `#1e293b` · Acento `#22c55e` · Secundario `#38bdf8` · Tipografía **Inter**.

## 🚀 Probar ahora (sin nada instalado)

Abrí `index.html` en el navegador. Ya funciona en modo local (los datos se guardan en este dispositivo).

## ☁️ Conectar Supabase (nube + sincronización)

1. Creá un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pegá y ejecutá `supabase/schema.sql` (una sola vez).
3. En **Settings → API**, copiá el *Project URL* y la *anon public key*.
4. Pegalos en `js/config.js`:
   ```js
   window.SUPABASE_CONFIG = {
     url:     "https://TU-PROYECTO.supabase.co",
     anonKey: "TU-ANON-KEY"
   };
   ```
5. Recargá. En **Ajustes** debería decir “Conectado a Supabase”.

> La app siembra usuarios y los hábitos de Mateo automáticamente la primera vez. El SQL también los crea.

## 📦 Desplegar en Vercel

1. Subí el proyecto a un repositorio de GitHub.
2. En Vercel: **Add New → Project → Import** el repo.
3. Framework Preset: **Other** (no hay build). Output: raíz del proyecto.
4. Deploy. Listo.

## 🗂️ Estructura

```
index.html              Selección de usuario
dashboard.html          Tablero diario
habitos.html            Gestión de hábitos (CRUD)
estadisticas.html       Analíticas + calendario GitHub
diario.html             Diario personal
configuracion.html      Ajustes / usuarios / datos
css/styles.css          Sistema de diseño
js/config.js            Credenciales de Supabase
js/store.js             Capa de datos (Supabase o localStorage)
js/app.js               Utilidades, sesión, cálculos de rachas
js/data.js              Categorías, hábitos semilla, paleta
js/frases.js            200+ frases motivacionales
js/dashboard.js · habitos.js · estadisticas.js · diario.js · configuracion.js
supabase/schema.sql     Tablas, índices, FKs, triggers, RLS y seed
vercel.json             Config de despliegue
```

## 🔒 Nota sobre seguridad (RLS)

Al no haber login, el `schema.sql` habilita RLS con políticas que permiten acceso completo con la *anon key* (adecuado para una app privada de pocos usuarios). Si en el futuro agregás autenticación, reemplazá las políticas `anon_all` por políticas basadas en `auth.uid()`.

## 🔮 Escalabilidad futura

Preparado para: más usuarios, metas/objetivos, hábitos compartidos, gamificación (niveles e insignias), exportar PDF/Excel y una futura app móvil.
