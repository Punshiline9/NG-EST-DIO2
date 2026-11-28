// O URL exato que está na sua imagem
const SUPABASE_URL = 'https://wihhbhtsfigsdzfzijfg.supabase.co';

// A sua chave pública
const SUPABASE_ANON_KEY = 'sb_publishable_-SrU-rB3L4o2MOHBnQiEgA_VWlX6j6d';

let supabaseClient = null;

// Iniciar a ligação
try {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log("✅ Supabase ligado com sucesso!");
} catch (error) {
    console.error("❌ Erro ao ligar ao Supabase:", error);
}