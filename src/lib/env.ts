export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function isMockAiConfigured() {
  return ["1", "true", "yes", "on"].includes(String(process.env.MOCK_AI || process.env.MOCK_MODE || "").toLowerCase());
}

export function isOpenAiConfigured() {
  return isMockAiConfigured() || Boolean(process.env.OPENAI_API_KEY);
}
