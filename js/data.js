/* ============================================================
   DATOS SEMILLA: categorías, hábitos iniciales, paleta
   ============================================================ */

window.CATEGORIAS = [
  { nombre: "Salud",         color: "#22c55e", icon: "❤️" },
  { nombre: "Productividad", color: "#38bdf8", icon: "⚡" },
  { nombre: "Estudio",       color: "#a78bfa", icon: "📚" },
  { nombre: "Trabajo",       color: "#fbbf24", icon: "💼" },
  { nombre: "Relaciones",    color: "#fb7185", icon: "🤝" },
  { nombre: "Deporte",       color: "#f97316", icon: "🏃" },
  { nombre: "Finanzas",      color: "#34d399", icon: "💰" },
  { nombre: "Personal",      color: "#60a5fa", icon: "🌱" }
];

// Paleta de colores para hábitos personalizados
window.COLORES = [
  "#22c55e", "#38bdf8", "#a78bfa", "#fbbf24",
  "#fb7185", "#f97316", "#34d399", "#60a5fa",
  "#e879f9", "#facc15", "#2dd4bf", "#f43f5e"
];

window.catColor = function (nombre) {
  const c = window.CATEGORIAS.find(x => x.nombre === nombre);
  return c ? c.color : "#38bdf8";
};
window.catIcon = function (nombre) {
  const c = window.CATEGORIAS.find(x => x.nombre === nombre);
  return c ? c.icon : "•";
};

// Usuarios iniciales (sin login: sólo selección)
window.USUARIOS_SEED = [
  { nombre: "Mateo",       color: "#22c55e" },
  { nombre: "Santi Stalla", color: "#38bdf8" }
];

// Hábitos precargados SOLO para Mateo
window.HABITOS_MATEO = [
  { nombre: "Hacer la cama",                              categoria: "Personal",      color: "#60a5fa" },
  { nombre: "Tomar botella de agua 2.25 L",               categoria: "Salud",         color: "#38bdf8" },
  { nombre: "Skincare",                                   categoria: "Personal",      color: "#e879f9" },
  { nombre: "4 comidas",                                  categoria: "Salud",         color: "#22c55e" },
  { nombre: "Creatina",                                   categoria: "Salud",         color: "#34d399" },
  { nombre: "Darle de comer a los perros",                categoria: "Personal",      color: "#fbbf24" },
  { nombre: "Lectura",                                    categoria: "Estudio",       color: "#a78bfa" },
  { nombre: "Escritura",                                  categoria: "Personal",      color: "#60a5fa" },
  { nombre: "Fútbol",                                     categoria: "Deporte",       color: "#f97316" },
  { nombre: "Físico",                                     categoria: "Deporte",       color: "#fb7185" },
  { nombre: "Estudiar mínimo 15 minutos",                 categoria: "Estudio",       color: "#a78bfa" },
  { nombre: "Aprender habilidad nueva (15 min)",          categoria: "Estudio",       color: "#2dd4bf" },
  { nombre: "Llamar al abuelo",                           categoria: "Relaciones",    color: "#fb7185" },
  { nombre: "Trabajar en Tu Negocio En Las Redes",        categoria: "Trabajo",       color: "#fbbf24" }
];

// Umbral para considerar un día "exitoso" en la racha global (0-1)
window.UMBRAL_RACHA = 0.8;
