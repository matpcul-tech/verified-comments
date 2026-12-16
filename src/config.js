// Public leaderboard endpoint. The publishable key is safe to ship in a client:
// the table is read-only to the public and scores go through the validated submit_score function.
export const SUPABASE_URL = 'https://kipzzbcaigvkbruknpiz.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_zSrnuxkaHkRfda7r3PI0lg_F6eZIAhY';

// TikTok asks for player login before leaderboards. Leave this off until login is wired
// and the Supabase domain is on the game's trusted domain list in the Developer Portal.
export const TIKTOK_LEADERBOARD = false;
