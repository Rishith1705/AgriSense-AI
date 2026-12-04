import "server-only";

/**
 * Server-only access to configuration. Values are read on each call so they
 * reflect the runtime environment on Vercel. Secrets never leave the server:
 * only booleans describing *whether* something is configured are exposed.
 */
function read(name: string): string | null {
  const v = process.env[name]?.trim();
  return v ? v : null;
}

export const DEFAULT_RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070";
export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

export const serverEnv = {
  dataGovKey: () => read("DATA_GOV_IN_API_KEY"),
  dataGovResource: () => read("DATA_GOV_IN_RESOURCE_ID") ?? DEFAULT_RESOURCE_ID,
  geminiKey: () => read("GEMINI_API_KEY"),
  geminiModel: () => read("GEMINI_MODEL") ?? DEFAULT_GEMINI_MODEL,
  supabaseUrl: () => read("SUPABASE_URL") ?? read("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseServiceKey: () => read("SUPABASE_SERVICE_ROLE_KEY"),
  osrmBaseUrl: () => read("OSRM_BASE_URL"),
};

export function integrationFlags() {
  return {
    dataGovIn: Boolean(serverEnv.dataGovKey()),
    gemini: Boolean(serverEnv.geminiKey()),
    supabase: Boolean(serverEnv.supabaseUrl() && serverEnv.supabaseServiceKey()),
    openMeteo: true,
    osrm: Boolean(serverEnv.osrmBaseUrl()),
  };
}
