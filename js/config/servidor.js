/* ============================================================
   SERVIDOR DE PROMOS (Supabase) · ver servidor/GUIA-SUPABASE.md
   Con los dos valores vacíos, las promos se guardan solo en este navegador.

   url:   la "Project URL", como https://abcd1234.supabase.co
   clave: la "publishable key" (empieza por sb_publishable_).
          Es pública a propósito: la seguridad está en servidor/supabase.sql.

   NUNCA pegues aquí una clave "secret" (sb_secret_) ni "service_role":
   cualquiera que abra el sitio podría borrar o leer todo.
   ============================================================ */
const SUPABASE = {
  url:   "",
  clave: ""
};
