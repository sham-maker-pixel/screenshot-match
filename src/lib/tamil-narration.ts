import { transliterate } from '@piraisoodan/tanglish';

// The AI writes Tanglish in Latin letters, which an English voice reads as English.
// A Tamil voice needs Tamil script. We transliterate word by word and keep common English
// function words in Latin so a Tamil voice reads them as the English loanwords they are,
// the way Tanglish speakers actually mix the two languages.
const englishWords = new Set(['a', 'an', 'the', 'and', 'or', 'but', 'so', 'if', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am', 'do', 'does', 'did', 'have', 'has', 'had', 'will', 'would', 'can', 'could', 'should', 'shall', 'may', 'might', 'must', 'not', 'no', 'yes', 'it', 'its', 'this', 'that', 'these', 'those', 'we', 'you', 'they', 'he', 'she', 'i', 'me', 'my', 'your', 'their', 'our', 'his', 'her', 'him', 'them', 'when', 'where', 'which', 'what', 'who', 'how', 'why', 'there', 'here', 'then', 'than', 'also', 'only', 'just', 'very', 'more', 'most', 'much', 'many', 'some', 'any', 'all', 'both', 'each', 'other', 'another', 'such', 'own', 'same', 'too', 'now', 'new', 'first', 'next', 'last', 'because', 'about', 'into', 'over', 'under', 'up', 'down', 'out', 'off', 'again', 'lets']);

function isLatinWord(token: string): string | null {
  return token.match(/^[a-zA-Z]+$/)?.[0] ?? null;
}

export function tamilNarrationText(text: string): string {
  if (!text.trim() || /[\u0B80-\u0BFF]/.test(text)) return text;
  return text.split(/(\s+)/).map((token) => {
    const bare = isLatinWord(token);
    if (!bare) return token;
    if (englishWords.has(bare.toLowerCase())) return token;
    const converted = transliterate(bare);
    return converted && converted !== bare ? token.replace(bare, converted) : token;
  }).join('');
}
