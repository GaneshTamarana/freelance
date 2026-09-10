/**
 * Advanced Message Moderation & Off-Platform Leakage Detection Helper
 * Catches obfuscated phone numbers (spaced digits, dashes), misspelled platform names,
 * de-obfuscated emails ("john (at) gmail dot com" / "john at gmail dot com"),
 * off-platform payment keywords (USDT, Paypal, Zelle), social links/portfolios ("dev.design"),
 * URL domains across all TLDs, and explicit contact requests before hiring.
 */
export function isContactInfoBlocked(text: string): boolean {
    if (!text) return false;

    // 0. De-obfuscate text: strip zero-width characters and convert spoken symbols/words
    let normalized = text.toLowerCase()
        .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
        .replace(/(\s*\(at\)\s*|\s*\[at\]\s*|\b\s+at\s+\b)/gi, '@')
        .replace(/(\s*\(dot\)\s*|\s*\[dot\]\s*|\b\s+dot\s+\b)/gi, '.')
        .replace(/(\s*\(slash\)\s*|\s*\[slash\]\s*|\b\s+slash\s+\b)/gi, '/');

    // 1. Standard & De-obfuscated Email Regex
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;
    if (emailRegex.test(normalized)) return true;

    // 2. Obfuscated Phone Number Check (Strips non-digits; catches 7+ digits like "9 8 7 6 5 4 3 2 1")
    const digitsOnly = normalized.replace(/\D/g, '');
    if (digitsOnly.length >= 7) return true;

    const phoneRegex = /(\+?\d{1,4}[-.\s]?)?\(?\d{3,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{4}/;
    if (phoneRegex.test(normalized)) return true;

    // 3. URLs, Web Domains, and ALL TLD Extensions (.com, .design, .tech, .io, .net, .me, etc.)
    const urlRegex = /https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,10}\b/i;
    if (urlRegex.test(normalized)) return true;

    // 4. Off-platform Communication Keywords & Variations (WhatsApp, Telegram, Socials, Portfolios)
    const platformKeywordsRegex = /\b(whatsapp|whtsapp|watsapp|whatsap|vatsap|wapp|wa\.me|telegram|telegrm|tele|t\.me|instagram|insta|ig|github|git|linkedin|linkdin|twitter|x\.com|facebook|fb|discord|skype|zoom|meet|calendly|portfolio)\b/i;
    if (platformKeywordsRegex.test(normalized)) return true;

    // 5. Off-platform Payment Keywords (USDT, Crypto, Paypal, Zelle, Venmo, Direct Bank, CashApp)
    const paymentRegex = /\b(paypal|usdt|crypto|zelle|venmo|cashapp|pay\s+outside|direct\s+bank|wire\s+transfer)\b/i;
    if (paymentRegex.test(normalized)) return true;

    // 6. Explicit Contact Request Phrases (e.g. "github profile", "instagram link", "call me", "text me", "my number", "my email")
    const contactPhrasesRegex = /\b(contact\s+me|call\s+me|text\s+me|ping\s+me|reach\s+out|send\s+email|my\s+num|my\s+number|my\s+email|phone\s+num|whatsapp\s+link|whtsapp\s+link|instagram\s+link|github\s+profile|social\s+link|profile\s+link)\b/i;
    if (contactPhrasesRegex.test(normalized)) return true;

    // 7. Spelled-out numbers (e.g. "nine eight seven six...")
    const numberWords = normalized.match(/\b(zero|one|two|three|four|five|six|seven|eight|nine)\b/g);
    if (numberWords && numberWords.length >= 5) return true;

    return false;
}
