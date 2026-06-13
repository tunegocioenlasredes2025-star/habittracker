/* ============================================================
   CONFIGURACIÓN DE SUPABASE
   ------------------------------------------------------------
   Para conectar la nube:
     1) Creá un proyecto en https://supabase.com
     2) Ejecutá UNA SOLA VEZ el archivo /supabase/schema.sql
        (SQL Editor → pegar → Run)
     3) Settings → API → copiá "Project URL" y "anon public key"
     4) Pegalos abajo y guardá. Listo.

   Si los dejás vacíos, la app funciona igual usando
   almacenamiento local del navegador (localStorage), ideal
   para probar antes de conectar la nube.
   ============================================================ */

window.SUPABASE_CONFIG = {
  url:     "https://dvsponzpysahiyuhuefm.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2c3BvbnpweXNhaGl5dWh1ZWZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyOTY0NzMsImV4cCI6MjA5Njg3MjQ3M30.0mKohc6KZzBbZynA-mpmx5hBxGzc262y9Pq00k_e9hc"
};
