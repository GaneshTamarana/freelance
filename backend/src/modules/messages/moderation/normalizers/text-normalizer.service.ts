import { Injectable } from '@nestjs/common';
import { createRequire } from 'module';

let confusables: any = null;
try {
  const require = createRequire(import.meta.url);
  confusables = require('unicode-confusables');
} catch {
  // unicode-confusables fallback handled inside normalize() method
}

@Injectable()
export class TextNormalizerService {
  /**
   * Normalizes text by removing zero-width spaces, converting 4,000+ homoglyphs via unicode-confusables,
   * de-obfuscating spoken symbols/words ("(at)", " at ", "(dot)", " dot "), and extracting digit patterns.
   */
  normalize(text: string): { normalized: string; digitsOnly: string; lower: string } {
    if (!text) {
      return { normalized: '', digitsOnly: '', lower: '' };
    }

    // 1. Unicode NFKC normalization
    let cleaned = text.normalize('NFKC');

    // 2. Remove zero-width spaces, soft hyphens, and invisible Unicode
    cleaned = cleaned.replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '');

    // 3. Convert all 4,000+ international Unicode homoglyph lookalikes to plain ASCII
    try {
      const confObj = confusables?.default || confusables;
      if (confObj && typeof confObj.remove === 'function') {
        cleaned = confObj.remove(cleaned);
      }
    } catch (_) {
      // Fallback homoglyph mapping if confusables encounters unsupported character
      cleaned = cleaned
        .replace(/[ⓐâäàáåā]/gi, 'a')
        .replace(/[ⓑɓ]/gi, 'b')
        .replace(/[ⓒçćč]/gi, 'c')
        .replace(/[ⓓđɗ]/gi, 'd')
        .replace(/[ⓔêëèéē]/gi, 'e')
        .replace(/[ⓖgġ]/gi, 'g')
        .replace(/[ⓗhħ]/gi, 'h')
        .replace(/[ⓘîïìíī]/gi, 'i')
        .replace(/[ⓙj]/gi, 'j')
        .replace(/[ⓚk]/gi, 'k')
        .replace(/[ⓛlĺ]/gi, 'l')
        .replace(/[ⓜm]/gi, 'm')
        .replace(/[ⓝñń]/gi, 'n')
        .replace(/[ⓞôöòóōø]/gi, 'o')
        .replace(/[ⓟp]/gi, 'p')
        .replace(/[ⓠq]/gi, 'q')
        .replace(/[ⓡrŕ]/gi, 'r')
        .replace(/[ⓢśšş]/gi, 's')
        .replace(/[ⓣtţ]/gi, 't')
        .replace(/[ⓤûüùúū]/gi, 'u')
        .replace(/[ⓥv]/gi, 'v')
        .replace(/[ⓦw]/gi, 'w')
        .replace(/[ⓧx]/gi, 'x')
        .replace(/[ⓨyÿý]/gi, 'y')
        .replace(/[ⓩzźżž]/gi, 'z');
    }

    // 4. De-obfuscate spoken symbols and words
    cleaned = cleaned
      .replace(/(\s*\(at\)\s*|\s*\[at\]\s*|\b\s+at\s+\b)/gi, '@')
      .replace(/(\s*\(dot\)\s*|\s*\[dot\]\s*|\b\s+dot\s+\b)/gi, '.')
      .replace(/(\s*\(slash\)\s*|\s*\[slash\]\s*|\b\s+slash\s+\b)/gi, '/');

    // 5. Convert to lowercase and collapse repeated spaces
    const lower = cleaned.toLowerCase();
    const normalized = lower.replace(/\s+/g, ' ').trim();

    // 6. Extract digits only for phone number de-obfuscation (e.g. "9 8 7 6 5 4 3 2 1" -> "987654321")
    const digitsOnly = cleaned.replace(/\D/g, '');

    return { normalized, digitsOnly, lower };
  }
}
