import React, { useMemo, useState } from 'react';

type ToneId = 'polite' | 'professional' | 'friendly' | 'direct' | 'apologetic';
type RewriteModeId = 'clear' | 'grammar' | 'expand' | 'concise';
type ScriptOptionId = 'keep' | 'normalize' | 'convert';
type DirectionOption = 'auto' | 'rtl' | 'ltr';
type DetectedScript = 'urdu' | 'roman' | 'mixed';

interface ToneOption {
  id: ToneId;
  label: string;
  sublabel: string;
  description: string;
}

interface ModeOption {
  id: RewriteModeId;
  label: string;
  description: string;
}

interface ScriptOption {
  id: ScriptOptionId;
  label: string;
  description: string;
}

interface PresetSample {
  id: string;
  label: string;
  context: string;
  tone: ToneId;
  mode: RewriteModeId;
  text: string;
}

interface PhraseReplacement {
  from: string;
  to: string;
  reason: string;
}

interface ScriptBridgePair {
  roman: string;
  urdu: string;
  category: string;
}

interface RewriteResult {
  rewritten: string;
  detectedScript: DetectedScript;
  primaryFlow: 'urdu' | 'roman';
  resolvedDir: 'rtl' | 'ltr';
  replacements: PhraseReplacement[];
  helperPairs: ScriptBridgePair[];
  notes: string[];
}

const TONE_OPTIONS: ToneOption[] = [
  {
    id: 'polite',
    label: 'Polite & Respectful',
    sublabel: 'شائستہ اور باادب',
    description: 'Uses respectful pronouns (aap / آپ) and courteous phrasing without sounding stiff.'
  },
  {
    id: 'professional',
    label: 'Professional & Business',
    sublabel: 'پیشہ ورانہ',
    description: 'Structured, client-ready wording suited for emails, proposals, and work chats.'
  },
  {
    id: 'friendly',
    label: 'Friendly & Casual',
    sublabel: 'دوستانہ',
    description: 'Warm, approachable everyday tone for colleagues, friends, and community posts.'
  },
  {
    id: 'direct',
    label: 'Short & Direct',
    sublabel: 'مختصر اور واضح',
    description: 'Strips extra filler while keeping the core request clear and respectful.'
  },
  {
    id: 'apologetic',
    label: 'Apologetic & Soft',
    sublabel: 'نرم اور معذرت خواہانہ',
    description: 'Softens declines, delays, or follow-ups with empathetic, gentle framing.'
  }
];

const MODE_OPTIONS: ModeOption[] = [
  {
    id: 'clear',
    label: 'Clearer & Natural',
    description: 'Smooths awkward phrasing while keeping your intent intact.'
  },
  {
    id: 'grammar',
    label: 'Fix Grammar & Flow',
    description: 'Cleans shorthand, spelling, agreement, and Urdu/English punctuation.'
  },
  {
    id: 'expand',
    label: 'Expand Slightly',
    description: 'Adds a courteous opening or closing line where helpful.'
  },
  {
    id: 'concise',
    label: 'Concise Summary',
    description: 'Tightens long phrasing to the essential message.'
  }
];

const SCRIPT_OPTIONS: ScriptOption[] = [
  {
    id: 'keep',
    label: 'Keep Original Script',
    description: 'Preserves your original script and vocabulary style while tuning tone.'
  },
  {
    id: 'normalize',
    label: 'Normalize Phrasing',
    description: 'Standardizes Roman Urdu spelling, Urdu punctuation, and respectful forms.'
  },
  {
    id: 'convert',
    label: 'Polish + Cross-Script Phrases',
    description: 'Upgrades common greetings and closings and highlights Roman ↔ Urdu equivalents.'
  }
];

const PRESET_SAMPLES: PresetSample[] = [
  {
    id: 'client-followup',
    label: 'Client Follow-Up',
    context: 'Roman Urdu · WhatsApp',
    tone: 'professional',
    mode: 'clear',
    text: 'Salam, aap ne kal jo design bhejna tha abhi tak nhi aya. Plz jaldi bhej do mujhy client ko dikhana h.'
  },
  {
    id: 'polite-decline',
    label: 'Polite Decline / Delay',
    context: 'Urdu Script · Client Reply',
    tone: 'apologetic',
    mode: 'expand',
    text: 'سوری بھائی، ابھی کام بہت زیادہ ہے اس لیے آج یہ پروجیکٹ نہیں ہو سکتا۔ کل دیکھوں گا۔'
  },
  {
    id: 'friendly-reminder',
    label: 'Friendly Reminder',
    context: 'Roman Urdu · Payment',
    tone: 'polite',
    mode: 'clear',
    text: 'Hey, yaad dilana tha k is mahine ki payment pending h. Jab free ho to bhej dena, thx!'
  },
  {
    id: 'formal-inquiry',
    label: 'Formal Inquiry',
    context: 'Urdu Script · Email / DM',
    tone: 'professional',
    mode: 'clear',
    text: 'السلام علیکم، مجھے آپ کی سروسز کے چارجز اور ٹائم لائن کے بارے میں پوچھنا تھا۔ تفصیل بتا دیں۔'
  },
  {
    id: 'social-caption',
    label: 'Social Caption',
    context: 'Roman Urdu · Community',
    tone: 'friendly',
    mode: 'expand',
    text: 'Naya video upload kar dia h doston! Dekho aur batao kaisa laga, share bhi kr dena.'
  }
];

const SCRIPT_BRIDGE_DICTIONARY: ScriptBridgePair[] = [
  { roman: 'Assalam-o-Alaikum', urdu: 'السلام علیکم', category: 'Greeting' },
  { roman: 'Umeed hai aap khairiyat se honge', urdu: 'امید ہے آپ خیریت سے ہوں گے', category: 'Opening' },
  { roman: 'Barah-e-karam', urdu: 'براہِ کرم', category: 'Polite Request' },
  { roman: 'Barah-e-meherbani', urdu: 'براہِ مہربانی', category: 'Formal Request' },
  { roman: 'Jab aap ko sahulat ho', urdu: 'جب آپ کو سہولت ہو', category: 'Soft Timing' },
  { roman: 'Jald az jald', urdu: 'جلد از جلد', category: 'Urgency' },
  { roman: 'Bohat shukriya', urdu: 'بہت شکریہ', category: 'Thanks' },
  { roman: 'Aap ke taawun ka shukriya', urdu: 'آپ کے تعاون کا شکریہ', category: 'Business Closing' },
  { roman: 'Maazrat khwah hoon', urdu: 'معذرت خواہ ہوں', category: 'Apology' },
  { roman: 'Zehmat ke liye maazrat', urdu: 'زحمت کے لیے معذرت', category: 'Soft Follow-Up' },
  { roman: 'Filhaal mumkin nahi ho sake ga', urdu: 'فی الحال ممکن نہیں ہو سکے گا', category: 'Polite Decline' },
  { roman: 'Mulahiza farma lein', urdu: 'ملاحظہ فرما لیں', category: 'Review' },
  { roman: 'Aagah kar dijiye', urdu: 'آگاہ کر دیجیے', category: 'Update Request' },
  { roman: 'Tafseelat bhej dijiye', urdu: 'تفصیلات بھیج دیجیے', category: 'Inquiry' },
  { roman: 'Adaigi (Payment)', urdu: 'ادائیگی', category: 'Finance' },
  { roman: 'JazakAllah Khair', urdu: 'جزاک اللہ خیر', category: 'Warm Closing' }
];

const URDU_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LATIN_CHAR_REGEX = /[A-Za-z]/g;

function detectScriptAndFlow(text: string): {
  detectedScript: DetectedScript;
  primaryFlow: 'urdu' | 'roman';
} {
  const urduMatches = text.match(URDU_CHAR_REGEX) ?? [];
  const latinMatches = text.match(LATIN_CHAR_REGEX) ?? [];
  const urduCount = urduMatches.length;
  const latinCount = latinMatches.length;

  if (urduCount > 0 && latinCount === 0) {
    return { detectedScript: 'urdu', primaryFlow: 'urdu' };
  }
  if (urduCount === 0) {
    return { detectedScript: 'roman', primaryFlow: 'roman' };
  }
  return {
    detectedScript: 'mixed',
    primaryFlow: urduCount >= latinCount ? 'urdu' : 'roman'
  };
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function applyReplacement(
  source: string,
  pattern: RegExp,
  replacement: string,
  reason: string,
  log: PhraseReplacement[]
): string {
  let matchedSample = '';
  let resolvedSample = '';
  const updated = source.replace(pattern, (...args) => {
    const match = String(args[0]);
    const resolved = replacement.replace(/\$(\d+)/g, (_, idxStr: string) => {
      const groupVal = args[Number(idxStr)];
      return typeof groupVal === 'string' ? groupVal : '';
    });
    if (!matchedSample) {
      matchedSample = match.trim();
      resolvedSample = resolved.trim();
    }
    return resolved;
  });

  if (matchedSample && matchedSample.toLowerCase() !== resolvedSample.toLowerCase()) {
    const alreadyLogged = log.some(
      (item) =>
        item.from.toLowerCase() === matchedSample.toLowerCase() &&
        item.to.toLowerCase() === resolvedSample.toLowerCase()
    );
    if (!alreadyLogged) {
      log.push({
        from: matchedSample,
        to: resolvedSample || '(removed)',
        reason
      });
    }
  }
  return updated;
}

function capitalizeRomanSentences(text: string): string {
  return text.replace(/(^|[.!?]\s+|\n+)([a-z])/g, (_, prefix: string, char: string) => {
    return `${prefix}${char.toUpperCase()}`;
  });
}

function hasExistingGreeting(text: string): boolean {
  const lower = text.trim().toLowerCase();
  return (
    /^(assalam|aslam|salam|aoa|slm|hello|hi\b|hey\b|dear|mohtaram|respected)/i.test(lower) ||
    /^(السلام|سلام|محترم|جناب|ہیلو)/.test(text.trim())
  );
}

function hasExistingClosing(text: string): boolean {
  const lower = text.trim().toLowerCase();
  return (
    /(shukriya|thanks|thank you|thx|thnx|jazakallah|regards|allah hafiz|khuda hafiz|meherbani|nawazish)[.!؟۔\s]*$/i.test(
      lower
    ) || /(شکریہ|نوازش|جزاک اللہ|اللہ حافظ|خدا حافظ|مہربانی)[.!؟۔\s]*$/.test(text.trim())
  );
}

function detectIntent(text: string): 'decline' | 'apology' | 'followup' | 'inquiry' | 'social' | 'general' {
  const lower = text.toLowerCase();
  if (
    /(nahi ho sakta|nhi ho sakta|mumkin nahi|possible nahi|busy|masroof|نہیں ہو سکتا|ممکن نہیں|مصروف|کل دیکھوں)/.test(
      lower
    )
  ) {
    return 'decline';
  }
  if (/(sorry|sry|maazrat|maafi|سوری|معذرت|معافی)/.test(lower)) {
    return 'apology';
  }
  if (
    /(abhi tak|pending|yaad dilana|reminder|follow|update|ابھی تک|یاد دلانا|تاخیر|بھیجنا تھا)/.test(
      lower
    )
  ) {
    return 'followup';
  }
  if (
    /(\?|؟|charges|price|rate|timeline|detail|tafseel|pooch|چارجز|ٹائم لائن|تفصیل|پوچھنا|معلومات)/.test(
      lower
    )
  ) {
    return 'inquiry';
  }
  if (/(video|upload|post|share|channel|follow|subscribe|doston|ویڈیو|شیئر|دوستوں)/.test(lower)) {
    return 'social';
  }
  return 'general';
}

function rewriteUrduMessage(
  rawInput: string,
  tone: ToneId,
  mode: RewriteModeId,
  scriptOption: ScriptOptionId,
  directionOption: DirectionOption
): RewriteResult {
  const trimmed = rawInput.trim();
  const { detectedScript, primaryFlow } = detectScriptAndFlow(trimmed);
  const resolvedDir: 'rtl' | 'ltr' =
    directionOption === 'auto' ? (primaryFlow === 'urdu' ? 'rtl' : 'ltr') : directionOption;

  if (!trimmed) {
    return {
      rewritten: '',
      detectedScript,
      primaryFlow,
      resolvedDir,
      replacements: [],
      helperPairs: SCRIPT_BRIDGE_DICTIONARY.slice(0, 8),
      notes: []
    };
  }

  const replacements: PhraseReplacement[] = [];
  const notes: string[] = [];
  let text = trimmed.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');

  const shouldNormalize = scriptOption !== 'keep' || mode === 'grammar' || tone === 'professional' || tone === 'polite' || tone === 'apologetic';
  const intent = detectIntent(text);

  if (primaryFlow === 'roman' || detectedScript === 'mixed') {
    // 1. Shorthand & Roman Urdu spelling normalization
    if (shouldNormalize || mode === 'clear') {
      text = applyReplacement(
        text,
        /\b(aoa|aslam[\s-]*o[\s-]*al[ia]kum|assalam[\s-]*o[\s-]*al[ia]kum|aslamualikum|slm)\b/gi,
        tone === 'direct' ? 'Salam' : 'Assalam-o-Alaikum',
        'Expanded greeting shorthand',
        replacements
      );

      if (tone === 'professional' || tone === 'polite') {
        text = applyReplacement(
          text,
          /^(salam|hey|hi)\b([,!]?)/i,
          tone === 'professional' ? 'Assalam-o-Alaikum,' : 'Assalam-o-Alaikum!',
          'Upgraded opening greeting',
          replacements
        );
      } else if (tone === 'friendly') {
        text = applyReplacement(
          text,
          /^hey\b([,!]?)/i,
          'Assalam-o-Alaikum,',
          'Natural warm Urdu greeting',
          replacements
        );
      }

      text = applyReplacement(
        text,
        /\b(plz|pls|plzz+)\b/gi,
        tone === 'polite'
          ? 'barah-e-karam'
          : tone === 'professional'
            ? 'kindly'
            : 'please',
        'Replaced chat shorthand',
        replacements
      );

      text = applyReplacement(
        text,
        /\b(thx|thnx|thanx|ty)\b/gi,
        tone === 'polite' || tone === 'friendly' || tone === 'apologetic'
          ? 'bohat shukriya'
          : 'shukriya',
        'Expanded thanks shorthand',
        replacements
      );

      text = applyReplacement(text, /\bmsg\b/gi, 'message', 'Expanded shorthand', replacements);
      text = applyReplacement(text, /\b(nhi|nai|nahe)\b/gi, 'nahi', 'Normalized Roman Urdu spelling', replacements);
      text = applyReplacement(text, /\b(mujhy|mjy|mujy|mjhe)\b/gi, 'mujhe', 'Normalized Roman Urdu spelling', replacements);
      text = applyReplacement(text, /\bchahye\b/gi, 'chahiye', 'Normalized Roman Urdu spelling', replacements);
      text = applyReplacement(text, /\bhy\b/gi, 'hai', 'Expanded auxiliary verb', replacements);
      text = applyReplacement(text, /\bhn\b/gi, 'hain', 'Expanded auxiliary verb', replacements);
      text = applyReplacement(
        text,
        /\b([a-z]{3,})\s+h(?=[.!?,;\s]|$)/gi,
        '$1 hai',
        'Expanded trailing "h" to "hai"',
        replacements
      );
      text = applyReplacement(
        text,
        /([a-z]{2,})\s+k\s+([a-z]{2,})/gi,
        '$1 ke $2',
        'Expanded single-letter "k" to "ke"',
        replacements
      );
      text = applyReplacement(text, /\bkr\b/gi, 'kar', 'Normalized verb stem', replacements);
      text = applyReplacement(text, /\bkrna\b/gi, 'karna', 'Normalized spelling', replacements);
      text = applyReplacement(text, /\bbta\b/gi, 'bata', 'Normalized spelling', replacements);
      text = applyReplacement(text, /\b(sry)\b/gi, 'sorry', 'Expanded shorthand', replacements);
    }

    // 2. Pronoun & politeness level adjustment
    if (tone !== 'friendly') {
      text = applyReplacement(
        text,
        /\btumhara\b/gi,
        'aap ka',
        'Shifted informal pronoun to respectful "aap ka"',
        replacements
      );
      text = applyReplacement(
        text,
        /\btumhari\b/gi,
        'aap ki',
        'Shifted informal pronoun to respectful "aap ki"',
        replacements
      );
      text = applyReplacement(
        text,
        /\btumhare\b/gi,
        'aap ke',
        'Shifted informal pronoun to respectful "aap ke"',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(tumhain|tumhein|tmhe|tujhe)\b/gi,
        'aap ko',
        'Shifted to respectful "aap ko"',
        replacements
      );
      text = applyReplacement(
        text,
        /\btum\b/gi,
        'aap',
        'Upgraded "tum" to respectful "aap"',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(aap)\s+ho\b/gi,
        'aap hain',
        'Aligned verb agreement with "aap"',
        replacements
      );
    }

    // 3. Tone-specific action & phrase tuning (Roman Urdu)
    if (tone === 'polite') {
      text = applyReplacement(
        text,
        /\b(kr\s*do|krdo|kar\s*do|karo)\b/gi,
        'kar dijiye ga',
        'Softened imperative to polite request',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bhej\s*do|bhejdo|bhejo|bhej\s*dena)\b/gi,
        'bhej dijiye ga',
        'Softened request to polite form',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bta\s*do|btado|bata\s*do|batao)\b/gi,
        'bata dijiye ga',
        'Softened request to polite form',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(dekh\s*lo|dekho)\b/gi,
        'dekh lijiye ga',
        'Softened imperative',
        replacements
      );
      text = applyReplacement(
        text,
        /\bjab\s+free\s+ho\s+to\b/gi,
        'jab aap ko sahulat ho to',
        'Replaced casual timing phrase with courteous phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\bjaldi\b/gi,
        'jald az jald (jab sahulat ho)',
        'Softened urgency for respectful tone',
        replacements
      );
      text = applyReplacement(
        text,
        /\babhi tak nahi aya\b/gi,
        'abhi tak mosool nahi hua',
        'Refined delivery phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\bpayment\b/gi,
        scriptOption === 'convert' ? 'adaigi (payment)' : 'payment',
        'Added Urdu business term',
        replacements
      );
    } else if (tone === 'professional') {
      text = applyReplacement(
        text,
        /\b(kr\s*do|krdo|kar\s*do|karo|kr\s*dena|kar\s*dena)\b/gi,
        'mukammal kar dein',
        'Professional action phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bhej\s*do|bhejdo|bhejo|bhej\s*dena)\b/gi,
        'share kar dijiye',
        'Client-ready phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bta\s*do|btado|bata\s*do|batao)\b/gi,
        'aagah kar dijiye',
        'Formal update request',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(dekh\s*lo|dekho)\b/gi,
        'review kar lein',
        'Professional review phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\bjab\s+free\s+ho\s+to\b/gi,
        'jab aap dastiyab hon to',
        'Formal availability phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\bjaldi\b/gi,
        'barwaqt',
        'Replaced casual urgency with "barwaqt"',
        replacements
      );
      text = applyReplacement(
        text,
        /\babhi tak nahi aya\b/gi,
        'abhi tak receive nahi hua',
        'Professional status phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bhai|yaar)\b,?\s*/gi,
        '',
        'Removed overly casual address for business tone',
        replacements
      );
      text = applyReplacement(
        text,
        /\bsorry\b/gi,
        'zehmat ke liye maazrat',
        'Formal apology phrasing',
        replacements
      );
    } else if (tone === 'friendly') {
      text = applyReplacement(
        text,
        /\b(kr\s*do|krdo|kar\s*do)\b/gi,
        'kar dena',
        'Warm casual request',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bhej\s*do|bhejdo)\b/gi,
        'bhej dena',
        'Warm casual request',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bta\s*do|btado|bata\s*do)\b/gi,
        'bata dena',
        'Friendly conversational phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(dekh\s*lo)\b/gi,
        'dekh lena',
        'Friendly conversational phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(kr\s*dena)\b/gi,
        'kar dena',
        'Normalized spelling',
        replacements
      );
    } else if (tone === 'direct') {
      text = applyReplacement(
        text,
        /\b(kr\s*do|krdo|kar\s*do|karo)\b/gi,
        'kar dein',
        'Crisp respectful request',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bhej\s*do|bhejdo|bhejo|bhej\s*dena)\b/gi,
        'bhej dein',
        'Direct request',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bta\s*do|btado|bata\s*do|batao)\b/gi,
        'bata dein',
        'Direct request',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(dekh\s*lo|dekho)\b/gi,
        'dekh lein',
        'Direct request',
        replacements
      );
      text = applyReplacement(
        text,
        /\bjab\s+free\s+ho\s+to\b/gi,
        'muqarrara waqt par',
        'Concise timing phrasing',
        replacements
      );
    } else if (tone === 'apologetic') {
      text = applyReplacement(
        text,
        /\b(sorry)\b/gi,
        'maazrat khwah hoon',
        'Warm apologetic phrasing',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(kr\s*do|krdo|kar\s*do|karo)\b/gi,
        'kar dijiye ga',
        'Gentle request',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bhej\s*do|bhejdo|bhejo|bhej\s*dena)\b/gi,
        'bhej dijiye ga',
        'Gentle request',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(bta\s*do|btado|bata\s*do|batao)\b/gi,
        'bata dijiye ga',
        'Gentle request',
        replacements
      );
      text = applyReplacement(
        text,
        /\bjab\s+free\s+ho\s+to\b/gi,
        'jab aap ko aasani ho to',
        'Low-pressure timing',
        replacements
      );
      text = applyReplacement(
        text,
        /\bjaldi\b/gi,
        'jab aap ke liye mumkin ho',
        'Removed pressure for soft tone',
        replacements
      );
      text = applyReplacement(
        text,
        /\bnahi ho sakta\b/gi,
        'filhaal mumkin nahi ho pa raha',
        'Softened refusal',
        replacements
      );
    }

    if (scriptOption === 'convert') {
      text = applyReplacement(
        text,
        /\bAssalam-o-Alaikum\b/gi,
        'السلام علیکم (Assalam-o-Alaikum)',
        'Added Urdu script greeting',
        replacements
      );
      text = applyReplacement(
        text,
        /\bbohat shukriya\b/gi,
        'بہت شکریہ (Bohat shukriya)',
        'Added Urdu script closing',
        replacements
      );
    }
  }

  if (primaryFlow === 'urdu' || detectedScript === 'mixed') {
    // Urdu script normalization & tone replacements
    if (shouldNormalize || mode === 'clear') {
      text = text.replace(/\?/g, '؟');
      text = text.replace(/,/g, '،');
      text = text.replace(/([۔؟!])\s*/g, '$1 ');
      if (/[\u0600-\u06FF]\.$/.test(text.trim())) {
        text = text.trim().replace(/\.$/, '۔');
      }
    }

    if (tone !== 'friendly') {
      text = applyReplacement(text, /تمہارا/g, 'آپ کا', 'Respected pronoun alignment', replacements);
      text = applyReplacement(text, /تمہاری/g, 'آپ کی', 'Respected pronoun alignment', replacements);
      text = applyReplacement(text, /تمہارے/g, 'آپ کے', 'Respected pronoun alignment', replacements);
      text = applyReplacement(text, /تمہیں/g, 'آپ کو', 'Respected pronoun alignment', replacements);
      text = applyReplacement(text, /تم\s+ہو/g, 'آپ ہیں', 'Respected pronoun & verb agreement', replacements);
      text = applyReplacement(text, /(?<=^|[\s،۔؟!])تم(?=$|[\s،۔؟!])/g, 'آپ', 'Upgraded "تم" to "آپ"', replacements);
    }

    if (tone === 'polite') {
      text = applyReplacement(text, /پلیز/g, 'براہِ کرم', 'Formal Urdu polite marker', replacements);
      text = applyReplacement(text, /سوری/g, 'معذرت خواہ ہوں', 'Respectful Urdu apology', replacements);
      text = applyReplacement(text, /تھینکس/g, 'بہت شکریہ', 'Natural Urdu thanks', replacements);
      text = applyReplacement(text, /بھیج دو|بھیجو/g, 'براہِ کرم بھیج دیجیے', 'Polite imperative', replacements);
      text = applyReplacement(text, /بتا دو|بتاؤ/g, 'براہِ کرم بتا دیجیے', 'Polite imperative', replacements);
      text = applyReplacement(text, /بتا دیں/g, 'براہِ کرم آگاہ فرما دیں', 'Elevated polite request', replacements);
      text = applyReplacement(text, /کر دو|کرو/g, 'براہِ کرم کر دیجیے', 'Polite imperative', replacements);
      text = applyReplacement(text, /دیکھ لو|دیکھو/g, 'براہِ کرم دیکھ لیجیے', 'Polite imperative', replacements);
      text = applyReplacement(text, /نہیں ہو سکتا/g, 'فی الحال ممکن نہیں ہو سکے گا', 'Courteous decline', replacements);
      text = applyReplacement(text, /کل دیکھوں گا/g, 'کل جائزہ لے کر آپ کو آگاہ کروں گا', 'Polite follow-up commitment', replacements);
    } else if (tone === 'professional') {
      text = applyReplacement(text, /پلیز/g, 'براہِ مہربانی', 'Business Urdu polite marker', replacements);
      text = applyReplacement(text, /سوری\s*بھائی[،,]?/g, 'زحمت کے لیے معذرت،', 'Replaced casual address with business apology', replacements);
      text = applyReplacement(text, /سوری/g, 'تاخیر/زحمت کے لیے معذرت', 'Professional apology', replacements);
      text = applyReplacement(text, /بھائی[،,]?/g, 'محترم،', 'Business form of address', replacements);
      text = applyReplacement(text, /بھیج دو|بھیجو/g, 'ارسال فرما دیں', 'Business phrasing', replacements);
      text = applyReplacement(text, /بتا دو|بتاؤ|بتا دیں/g, 'تفصیل سے آگاہ فرما دیں', 'Formal business inquiry phrasing', replacements);
      text = applyReplacement(text, /کر دو|کرو/g, 'مکمل فرما دیں', 'Professional phrasing', replacements);
      text = applyReplacement(text, /دیکھ لو|دیکھو/g, 'ملاحظہ فرما لیں', 'Formal review phrasing', replacements);
      text = applyReplacement(text, /نہیں ہو سکتا/g, 'موجودہ مصروفیات کے باعث فی الوقت ممکن نہیں', 'Professional decline phrasing', replacements);
      text = applyReplacement(text, /کل دیکھوں گا/g, 'کل اس پر نظرِ ثانی کر کے جواب ارسال کروں گا', 'Professional timeline commitment', replacements);
    } else if (tone === 'friendly') {
      text = applyReplacement(text, /سوری/g, 'معذرت', 'Warm Urdu phrasing', replacements);
      text = applyReplacement(text, /بھیج دو|بھیجو/g, 'بھیج دیجیے گا', 'Warm request', replacements);
      text = applyReplacement(text, /بتا دو|بتاؤ/g, 'بتا دیجیے گا', 'Warm request', replacements);
      text = applyReplacement(text, /کر دو|کرو/g, 'کر دیجیے گا', 'Warm request', replacements);
      text = applyReplacement(text, /کل دیکھوں گا/g, 'کل ان شاء اللہ دیکھ کر بتا دوں گا', 'Friendly commitment', replacements);
    } else if (tone === 'direct') {
      text = applyReplacement(text, /پلیز/g, 'براہِ کرم', 'Concise polite marker', replacements);
      text = applyReplacement(text, /سوری/g, 'معذرت،', 'Concise apology', replacements);
      text = applyReplacement(text, /بھیج دو|بھیجو/g, 'بھیج دیں', 'Clear direct request', replacements);
      text = applyReplacement(text, /بتا دو|بتاؤ/g, 'بتا دیں', 'Clear direct request', replacements);
      text = applyReplacement(text, /کر دو|کرو/g, 'کر دیں', 'Clear direct request', replacements);
      text = applyReplacement(text, /دیکھ لو|دیکھو/g, 'دیکھ لیں', 'Clear direct request', replacements);
    } else if (tone === 'apologetic') {
      text = applyReplacement(text, /سوری\s*بھائی[،,]?/g, 'معذرت خواہ ہوں،', 'Empathetic opening', replacements);
      text = applyReplacement(text, /سوری/g, 'تہہ دل سے معذرت خواہ ہوں', 'Warm apologetic phrasing', replacements);
      text = applyReplacement(text, /پلیز/g, 'براہِ کرم', 'Soft request marker', replacements);
      text = applyReplacement(text, /نہیں ہو سکتا/g, 'معذرت کے ساتھ، فی الحال مکمل کرنا ممکن نہیں ہو پا رہا', 'Gentle refusal', replacements);
      text = applyReplacement(text, /کل دیکھوں گا/g, 'ان شاء اللہ کل ترجیحی بنیادوں پر دیکھ کر آپ کو مطلع کروں گا', 'Reassuring follow-up', replacements);
      text = applyReplacement(text, /بھیج دو|بھیجو/g, 'زحمت نہ ہو تو بھیج دیجیے گا', 'Softened request', replacements);
      text = applyReplacement(text, /بتا دو|بتاؤ|بتا دیں/g, 'مہربانی فرما کر بتا دیجیے گا', 'Softened inquiry', replacements);
    }

    if (scriptOption === 'convert') {
      text = applyReplacement(
        text,
        /السلام علیکم/g,
        'السلام علیکم (Assalam-o-Alaikum)',
        'Added Roman Urdu greeting reference',
        replacements
      );
    }
  }

  // 4. Mode-specific trimming or expansion
  text = text.replace(/\s+([,.;!?،۔؟])/g, '$1').replace(/\s{2,}/g, ' ').trim();

  if (mode === 'concise') {
    if (primaryFlow === 'roman') {
      text = applyReplacement(
        text,
        /^(assalam-o-alaikum[,!]?\s*)?(umeed hai aap khairiyat se honge[.!]?\s*)?/i,
        '',
        'Removed extra greeting filler for concise summary',
        replacements
      );
      text = applyReplacement(
        text,
        /\b(yaad dilana tha ke|ek baat poochni thi ke|just wanted to say|mujhe poochna tha ke)\s*/gi,
        '',
        'Tightened lead-in phrase',
        replacements
      );
    } else {
      text = applyReplacement(
        text,
        /^(السلام علیکم[،!]?\s*)?(امید ہے آپ خیریت سے ہوں گے[۔!]?\s*)?/,
        '',
        'Removed extra greeting filler for concise summary',
        replacements
      );
      text = applyReplacement(
        text,
        /مجھے آپ کی سروسز کے چارجز اور ٹائم لائن کے بارے میں پوچھنا تھا۔\s*/,
        'براہِ کرم اپنی سروسز کے چارجز اور ٹائم لائن سے آگاہ فرما دیں۔ ',
        'Condensed inquiry to core ask',
        replacements
      );
    }
    text = text.trim();
    notes.push('Trimmed conversational filler to keep the message brief and actionable.');
  }

  if (mode === 'expand') {
    const alreadyGreeting = hasExistingGreeting(text);
    const alreadyClosing = hasExistingClosing(text);

    if (primaryFlow === 'roman') {
      if (!alreadyGreeting) {
        const opening =
          tone === 'professional'
            ? 'Assalam-o-Alaikum, umeed hai aap khairiyat se honge.\n\n'
            : tone === 'apologetic'
              ? 'Assalam-o-Alaikum, zehmat ke liye pehle se maazrat.\n\n'
              : tone === 'friendly'
                ? 'Assalam-o-Alaikum!\n\n'
                : 'Assalam-o-Alaikum,\n\n';
        text = `${opening}${text}`;
        notes.push('Added a natural opening greeting suited to the selected tone.');
      }

      if (!alreadyClosing) {
        const closing =
          tone === 'professional'
            ? '\n\nAap ke waqt aur taawun ka bohat shukriya.'
            : tone === 'apologetic'
              ? '\n\nSamajhne aur taawun karne ka bohat shukriya.'
              : tone === 'friendly'
                ? '\n\nBohat shukriya, aap ke jawab ka intezar rahega!'
                : tone === 'direct'
                  ? '\n\nShukriya.'
                  : '\n\nBohat shukriya, jab sahulat ho jawab de dijiye ga.';
        text = `${text}${closing}`;
        notes.push('Added a closing line matching the message tone.');
      }
    } else {
      if (!alreadyGreeting) {
        const opening =
          tone === 'professional'
            ? 'السلام علیکم، امید ہے آپ خیریت سے ہوں گے۔\n\n'
            : tone === 'apologetic'
              ? 'السلام علیکم، زحمت کے لیے پیشگی معذرت۔\n\n'
              : tone === 'friendly'
                ? 'السلام علیکم!\n\n'
                : 'السلام علیکم،\n\n';
        text = `${opening}${text}`;
        notes.push('Added a courteous Urdu opening suited to the selected tone.');
      }

      if (!alreadyClosing) {
        const closing =
          tone === 'professional'
            ? '\n\nآپ کے وقت اور تعاون کا بہت شکریہ۔'
            : tone === 'apologetic'
              ? '\n\nآپ کے صبر اور تعاون کا بہت شکریہ۔'
              : tone === 'friendly'
                ? '\n\nبہت شکریہ، جواب کا انتظار رہے گا۔'
                : tone === 'direct'
                  ? '\n\nشکریہ۔'
                  : '\n\nبہت شکریہ، سہولت کے مطابق جواب دیجیے گا۔';
        text = `${text}${closing}`;
        notes.push('Added a natural Urdu closing phrase.');
      }
    }
  } else if (mode === 'clear' && (tone === 'polite' || tone === 'professional' || tone === 'apologetic')) {
    // Lightly polish opening/closing only if missing and helpful
    if (!hasExistingClosing(text)) {
      if (primaryFlow === 'roman') {
        const lightClose =
          tone === 'professional'
            ? ' Shukriya.'
            : tone === 'apologetic'
              ? ' Taawun ka shukriya.'
              : ' Bohat shukriya.';
        if (!/[.!?]$/.test(text)) text += '.';
        text += lightClose;
      } else {
        const lightClose =
          tone === 'professional'
            ? ' تعاون کا شکریہ۔'
            : tone === 'apologetic'
              ? ' آپ کے تعاون کا شکریہ۔'
              : ' بہت شکریہ۔';
        if (!/[۔؟!]$/.test(text)) text += '۔';
        text += lightClose;
      }
    }
  }

  // 5. Final punctuation & capitalization cleanup
  if (primaryFlow === 'roman') {
    text = capitalizeRomanSentences(text);
    if (!/[.!?)]$/.test(text)) {
      text += intent === 'inquiry' ? '?' : '.';
    }
  } else {
    if (!/[۔؟!)]$/.test(text)) {
      text += intent === 'inquiry' ? '؟' : '۔';
    }
  }

  if (mode === 'grammar') {
    notes.push('Cleaned shorthand, sentence capitalization, and Urdu/Roman punctuation.');
  } else if (intent === 'decline') {
    notes.push('Detected a decline or delay context and softened the commitment phrasing.');
  } else if (intent === 'followup') {
    notes.push('Detected a follow-up context and balanced clarity with courtesy.');
  } else if (intent === 'inquiry') {
    notes.push('Detected an inquiry and preserved clear question punctuation.');
  }

  // Pick relevant Roman <-> Urdu script helper pairs
  const lowerCombined = `${trimmed} ${text}`.toLowerCase();
  const matchedPairs = SCRIPT_BRIDGE_DICTIONARY.filter(
    (pair) =>
      lowerCombined.includes(pair.roman.toLowerCase().split(' ')[0]) ||
      lowerCombined.includes(pair.urdu.split(' ')[0])
  );
  const fallbackPairs = SCRIPT_BRIDGE_DICTIONARY.filter(
    (pair) => !matchedPairs.some((m) => m.roman === pair.roman)
  );
  const helperPairs = [...matchedPairs, ...fallbackPairs].slice(0, 8);

  return {
    rewritten: text,
    detectedScript,
    primaryFlow,
    resolvedDir,
    replacements,
    helperPairs,
    notes
  };
}

function copyTextSafely(text: string): Promise<boolean> {
  if (!text) return Promise.resolve(false);
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function UrduMessageRewriterToneEditor() {
  const [inputText, setInputText] = useState<string>(PRESET_SAMPLES[0].text);
  const [tone, setTone] = useState<ToneId>(PRESET_SAMPLES[0].tone);
  const [mode, setMode] = useState<RewriteModeId>(PRESET_SAMPLES[0].mode);
  const [scriptOption, setScriptOption] = useState<ScriptOptionId>('normalize');
  const [direction, setDirection] = useState<DirectionOption>('auto');
  const [showHelperPanel, setShowHelperPanel] = useState<boolean>(true);
  const [copiedState, setCopiedState] = useState<'none' | 'result' | 'prompt' | string>('none');

  const inputMeta = useMemo(() => {
    const { detectedScript, primaryFlow } = detectScriptAndFlow(inputText);
    const resolvedDir: 'rtl' | 'ltr' =
      direction === 'auto' ? (primaryFlow === 'urdu' ? 'rtl' : 'ltr') : direction;
    return {
      chars: inputText.length,
      words: countWords(inputText),
      detectedScript,
      resolvedDir
    };
  }, [inputText, direction]);

  const result = useMemo(
    () => rewriteUrduMessage(inputText, tone, mode, scriptOption, direction),
    [inputText, tone, mode, scriptOption, direction]
  );

  const outputMeta = useMemo(() => {
    const chars = result.rewritten.length;
    const words = countWords(result.rewritten);
    const diff = chars - inputMeta.chars;
    return { chars, words, diff };
  }, [result.rewritten, inputMeta.chars]);

  const activeToneObj = useMemo(
    () => TONE_OPTIONS.find((item) => item.id === tone) ?? TONE_OPTIONS[0],
    [tone]
  );
  const activeModeObj = useMemo(
    () => MODE_OPTIONS.find((item) => item.id === mode) ?? MODE_OPTIONS[0],
    [mode]
  );

  const triggerCopyFeedback = (key: string) => {
    setCopiedState(key);
    window.setTimeout(() => {
      setCopiedState((prev) => (prev === key ? 'none' : prev));
    }, 1800);
  };

  const handleCopyResult = async () => {
    const ok = await copyTextSafely(result.rewritten);
    if (ok) triggerCopyFeedback('result');
  };

  const handleCopyAiPrompt = async () => {
    if (!inputText.trim()) return;
    const scriptLabel =
      result.primaryFlow === 'urdu' ? 'Urdu script (اردو)' : 'Roman Urdu';
    const promptText = [
      `Rewrite the following ${scriptLabel} message with these exact settings:`,
      `- Target Tone: ${activeToneObj.label} (${activeToneObj.description})`,
      `- Rewrite Mode: ${activeModeObj.label} (${activeModeObj.description})`,
      `- Script Preference: ${
        scriptOption === 'keep'
          ? 'Keep original script and natural phrasing'
          : scriptOption === 'normalize'
            ? 'Normalize spelling, respectful pronouns (aap/آپ), and punctuation'
            : 'Polish phrasing and include helpful Urdu/Roman equivalents where useful'
      }`,
      `- Preserve all dates, numbers, prices, and commitments accurately.`,
      `- Return only the ready-to-send rewritten message (plus 1 brief alternative if helpful).`,
      ``,
      `Original message:`,
      `"""`,
      inputText.trim(),
      `"""`
    ].join('\n');

    const ok = await copyTextSafely(promptText);
    if (ok) triggerCopyFeedback('prompt');
  };

  const handleSwapToInput = () => {
    if (!result.rewritten) return;
    setInputText(result.rewritten);
  };

  const handleClear = () => {
    setInputText('');
  };

  const handleApplyPreset = (preset: PresetSample) => {
    setInputText(preset.text);
    setTone(preset.tone);
    setMode(preset.mode);
  };

  const handleInsertHelperPhrase = (phrase: string) => {
    setInputText((prev) => {
      const trimmedPrev = prev.trim();
      if (!trimmedPrev) return phrase;
      const needsSpace = !/\s$/.test(prev);
      return `${prev}${needsSpace ? ' ' : ''}${phrase}`;
    });
  };

  const handleCopyPhrase = async (phrase: string, key: string) => {
    const ok = await copyTextSafely(phrase);
    if (ok) triggerCopyFeedback(key);
  };

  const scriptBadgeText =
    inputMeta.detectedScript === 'urdu'
      ? 'Urdu Script'
      : inputMeta.detectedScript === 'mixed'
        ? 'Mixed Urdu & Roman'
        : 'Roman Urdu';

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl px-4 py-8 text-slate-900 font-['Plus_Jakarta_Sans',system-ui,-apple-system,sans-serif] sm:px-6 sm:py-10">
      {/* Tool Header (h2 per layout contract; parent route supplies single h1) */}
      <div className="mb-6">
        <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Urdu Message Rewriter &amp; Tone Editor
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600 max-w-2xl">
              Rewrite WhatsApp replies, client emails, and everyday Urdu or Roman Urdu messages into polite, professional, friendly, or concise wording right in your browser.
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 lg:justify-end">
            <span>100% Local Processing</span>
            <span aria-hidden="true">·</span>
            <span>Urdu Script &amp; Roman Urdu</span>
          </div>
        </div>

        {/* Preset Samples Row */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
            Try sample:
          </span>
          {PRESET_SAMPLES.map((preset) => {
            const isCurrent = inputText.trim() === preset.text.trim();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  isCurrent
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tool Workspace */}
      <section
        aria-label="Urdu message editor workspace"
        className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden"
      >
        {/* Controls Toolbar */}
        <div className="min-w-0 p-4 sm:p-5 bg-slate-50/70 border-b border-slate-200 space-y-4">
          {/* Tone Selector */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
              <label className="text-xs font-semibold text-slate-700">
                Target Tone
              </label>
              <span className="text-xs text-slate-500">
                {activeToneObj.description}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {TONE_OPTIONS.map((option) => {
                const active = tone === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setTone(option.id)}
                    aria-pressed={active}
                    className={`px-3 py-2 text-left rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      active
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block text-xs font-semibold leading-tight truncate">
                      {option.label}
                    </span>
                    <span
                      dir="rtl"
                      className={`block mt-1 text-xs leading-normal font-['Noto_Sans_Arabic','Noto_Nastaliq_Urdu',sans-serif] truncate ${
                        active ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      {option.sublabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode & Script Output Row */}
          <div className="grid min-w-0 grid-cols-1 gap-4 pt-1 lg:grid-cols-2">
            <div className="min-w-0">
              <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 mb-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Rewrite Mode
                </span>
                <span className="text-xs text-slate-500 truncate">
                  {activeModeObj.description}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-lg">
                {MODE_OPTIONS.map((option) => {
                  const active = mode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setMode(option.id)}
                      aria-pressed={active}
                      className={`min-w-0 flex-1 px-2 py-1.5 text-center text-xs font-medium leading-tight rounded-md transition-colors whitespace-normal break-words focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 mb-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Script &amp; Phrasing Output
                </span>
                <span className="text-xs text-slate-500 truncate">
                  {SCRIPT_OPTIONS.find((s) => s.id === scriptOption)?.description}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-lg">
                {SCRIPT_OPTIONS.map((option) => {
                  const active = scriptOption === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setScriptOption(option.id);
                        if (option.id === 'convert') {
                          setShowHelperPanel(true);
                        }
                      }}
                      aria-pressed={active}
                      className={`min-w-0 flex-1 px-2 py-1.5 text-center text-xs font-medium leading-tight rounded-md transition-colors whitespace-normal break-words focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Dual Editor Panes */}
        <div className="grid min-w-0 grid-cols-1 divide-y divide-slate-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Left Pane: Input */}
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
              <label htmlFor="urdu-rewriter-input" className="text-sm font-semibold text-slate-800">
                Original Message
              </label>

              <div className="flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Text direction toggle"
                  className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
                >
                  {(['auto', 'rtl', 'ltr'] as DirectionOption[]).map((dirOption) => {
                    const active = direction === dirOption;
                    return (
                      <button
                        key={dirOption}
                        type="button"
                        onClick={() => setDirection(dirOption)}
                        aria-pressed={active}
                        className={`px-2 py-1 text-[11px] font-medium uppercase rounded transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {dirOption}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!inputText}
                  className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 flex-1 flex flex-col">
              <textarea
                id="urdu-rewriter-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                dir={inputMeta.resolvedDir}
                rows={7}
                placeholder="Paste or type your Urdu (اردو) or Roman Urdu message here..."
                className={`min-h-[210px] w-full min-w-0 max-w-full flex-1 resize-y bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none ${
                  inputMeta.resolvedDir === 'rtl'
                    ? "font-['Noto_Nastaliq_Urdu','Noto_Sans_Arabic',system-ui,sans-serif] text-lg leading-[2.15]"
                    : 'text-[15px] leading-relaxed'
                }`}
              />
            </div>

            <div className="px-4 sm:px-5 py-2.5 bg-slate-50/60 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
              <div className="flex flex-wrap items-center gap-2">
                <span>{inputMeta.chars} chars</span>
                <span aria-hidden="true">·</span>
                <span>{inputMeta.words} words</span>
                <span aria-hidden="true">·</span>
                <span>{scriptBadgeText}</span>
                <span aria-hidden="true">·</span>
                <span>{inputMeta.resolvedDir.toUpperCase()}</span>
              </div>
            </div>
          </div>

          {/* Right Pane: Output */}
          <div className="flex min-w-0 flex-col bg-slate-50/30">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-slate-100">
              <span className="text-sm font-semibold text-slate-800">
                Rewritten Message
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSwapToInput}
                  disabled={!result.rewritten}
                  title="Move rewritten message back to input for further editing"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Swap to Input
                </button>

                <button
                  type="button"
                  onClick={handleCopyAiPrompt}
                  disabled={!inputText.trim()}
                  title="Copy a ready-to-paste prompt for external AI assistants"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  {copiedState === 'prompt' ? 'Prompt Copied' : 'Copy AI Rewrite Prompt'}
                </button>

                <button
                  type="button"
                  onClick={handleCopyResult}
                  disabled={!result.rewritten}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  {copiedState === 'result' ? 'Copied!' : 'Copy Result'}
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 flex-1 flex flex-col">
              {result.rewritten ? (
                <div
                  dir={result.resolvedDir}
                  aria-live="polite"
                  className={`min-h-[210px] min-w-0 max-w-full flex-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-slate-900 select-all ${
                    result.resolvedDir === 'rtl'
                      ? "font-['Noto_Nastaliq_Urdu','Noto_Sans_Arabic',system-ui,sans-serif] text-lg leading-[2.15]"
                      : 'text-[15px] leading-relaxed'
                  }`}
                >
                  {result.rewritten}
                </div>
              ) : (
                <div className="flex-1 min-h-[210px] flex flex-col items-center justify-center text-center px-4 text-slate-400">
                  <p className="text-sm font-medium text-slate-500">
                    Your rewritten message will appear here instantly.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Type in Urdu script or Roman Urdu, or choose a sample message above.
                  </p>
                </div>
              )}
            </div>

            <div className="px-4 sm:px-5 py-2.5 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
              <div className="flex flex-wrap items-center gap-2">
                <span>{outputMeta.chars} chars</span>
                <span aria-hidden="true">·</span>
                <span>{outputMeta.words} words</span>
                {inputMeta.chars > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {outputMeta.diff > 0
                        ? `+${outputMeta.diff} chars`
                        : outputMeta.diff < 0
                          ? `${outputMeta.diff} chars`
                          : 'Same length'}
                    </span>
                  </>
                )}
              </div>
              <span>
                {result.replacements.length}{' '}
                {result.replacements.length === 1 ? 'adjustment' : 'adjustments'} applied
              </span>
            </div>
          </div>
        </div>

        {/* Toggleable Helper Notes & Phrase Replacements Footer inside Workspace */}
        <div className="border-t border-slate-200 bg-white">
          <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                Phrase Replacements &amp; Roman ↔ Urdu Script Helper
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                Click any phrase below to insert into your draft or copy it.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowHelperPanel((prev) => !prev)}
              aria-expanded={showHelperPanel}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              {showHelperPanel ? 'Hide Helper' : 'Show Helper'}
            </button>
          </div>

          {showHelperPanel && (
            <div className="px-4 sm:px-5 pb-5 pt-2 grid grid-cols-1 lg:grid-cols-2 gap-6 border-t border-slate-100">
              {/* Applied Replacements & Tone Notes */}
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
                  Applied Phrasing Adjustments
                </h3>
                {result.replacements.length > 0 || result.notes.length > 0 ? (
                  <div className="space-y-2">
                    {result.replacements.map((item, idx) => (
                      <div
                        key={`${item.from}-${idx}`}
                        className="flex flex-wrap items-baseline justify-between gap-2 py-1.5 border-b border-slate-100 text-xs"
                      >
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="line-through text-slate-400">{item.from}</span>
                          <span aria-hidden="true" className="text-slate-400">→</span>
                          <span className="font-medium text-emerald-800">{item.to}</span>
                        </div>
                        <span className="text-slate-500">{item.reason}</span>
                      </div>
                    ))}
                    {result.notes.map((note, idx) => (
                      <p key={idx} className="text-xs text-slate-600 pt-1">
                        {note}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 py-2">
                    Your draft is already clean for this tone and mode. Try switching tones or choosing &ldquo;Expand Slightly&rdquo; or &ldquo;Normalize Phrasing&rdquo; to see phrasing suggestions.
                  </p>
                )}
              </div>

              {/* Roman Urdu <-> Urdu Script Quick Phrase Bridge */}
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
                  Quick Roman Urdu ↔ Urdu Script Phrases
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {result.helperPairs.map((pair) => {
                    const copyKeyRoman = `r-${pair.roman}`;
                    const copyKeyUrdu = `u-${pair.roman}`;
                    return (
                      <div
                        key={pair.roman}
                        className="px-3 py-2 bg-white flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="font-medium text-slate-800">{pair.roman}</span>
                            <span aria-hidden="true" className="text-slate-300">/</span>
                            <span
                              dir="rtl"
                              className="text-sm text-slate-700 font-['Noto_Sans_Arabic','Noto_Nastaliq_Urdu',sans-serif]"
                            >
                              {pair.urdu}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">{pair.category}</span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleInsertHelperPhrase(
                                result.primaryFlow === 'urdu' ? pair.urdu : pair.roman
                              )
                            }
                            className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
                          >
                            Insert
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyPhrase(pair.roman, copyKeyRoman)}
                            className="px-2 py-1 text-[11px] font-medium text-slate-600 border border-slate-200 hover:bg-slate-100 rounded transition-colors whitespace-nowrap"
                          >
                            {copiedState === copyKeyRoman ? 'Copied' : 'Roman'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyPhrase(pair.urdu, copyKeyUrdu)}
                            className="px-2 py-1 text-[11px] font-medium text-slate-600 border border-slate-200 hover:bg-slate-100 rounded transition-colors whitespace-nowrap"
                          >
                            {copiedState === copyKeyUrdu ? 'Copied' : 'اردو'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Practical SEO Guide & FAQs (Below Tool) */}
      <article className="mt-12 space-y-10 text-slate-700">
        <section className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            How an Urdu Message Rewriter and Tone Editor Improves Everyday Communication
          </h2>
          <p className="text-sm sm:text-base leading-relaxed">
            Short messages sent on WhatsApp, Slack, or email often read colder or more abrupt than intended—especially when switching quickly between Urdu script, Roman Urdu, and English business terms. A single casual word like <em>&ldquo;jaldi bhej do&rdquo;</em> or <em>&ldquo;tum&rdquo;</em> can feel rushed to a client or senior colleague, while overly literal translations can sound stiff and unnatural.
          </p>
          <p className="text-sm sm:text-base leading-relaxed">
            Using a dedicated <strong>urdu message rewriter and tone editor</strong> helps you calibrate politeness, formality, and length before hitting send. Whether you are following up on an overdue invoice, politely declining a last-minute request, replying to customer DMs, or polishing a social caption, you can test different tones side by side while keeping every fact, date, and amount accurate.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Tips for Writing Clear Urdu and Roman Urdu Messages
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="p-4 bg-white border border-slate-200 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900">
                Use Clean Punctuation &amp; Line Breaks
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                In Urdu script, use the Urdu full stop (<span dir="rtl" className="font-semibold">۔</span>) and Urdu question mark (<span dir="rtl" className="font-semibold">؟</span>) instead of ASCII marks so RTL lines wrap cleanly. In Roman Urdu, separate greetings from the main request with a comma or line break.
              </p>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900">
                Match Pronouns to Your Relationship
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Reserve <em>tum / تم</em> for close friends and informal peers. For clients, managers, customers, and first-time contacts, switching to <em>aap / آپ</em> with matching plural verbs (<em>kar dijiye</em>, <em>bata dein</em>) immediately elevates respect.
              </p>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900">
                Keep Key Details Intact
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                When softening a refusal or speeding up a reminder, never blur deadlines, invoice numbers, or deliverables. Pair courteous framing (<em>&ldquo;jab aap ko sahulat ho&rdquo;</em>) with the exact date or item needed.
              </p>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900">
                Replace Chat Shorthand in Work Replies
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Abbreviations like <em>plz</em>, <em>nhi</em>, <em>thx</em>, <em>msg</em>, and trailing <em>h</em> save two seconds while typing, but spelling them out as <em>please / barah-e-karam</em>, <em>nahi</em>, <em>shukriya</em>, and <em>hai</em> makes client communication far easier to trust.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Tone Comparison: When to Use Each Style
          </h2>
          <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="py-3 px-4 font-semibold">Tone</th>
                  <th className="py-3 px-4 font-semibold">Best For</th>
                  <th className="py-3 px-4 font-semibold">Typical Language Cues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    Polite &amp; Respectful
                  </td>
                  <td className="py-3 px-4">
                    Elders, teachers, first-time contacts, gentle reminders
                  </td>
                  <td className="py-3 px-4">
                    <em>Barah-e-karam</em>, <em>aap</em>, <em>bhej dijiye ga</em>, <span dir="rtl">براہِ کرم، بہت شکریہ</span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    Professional &amp; Business
                  </td>
                  <td className="py-3 px-4">
                    Client follow-ups, proposals, HR messages, formal emails
                  </td>
                  <td className="py-3 px-4">
                    <em>Barwaqt</em>, <em>aagah kar dijiye</em>, <em>taawun ka shukriya</em>, <span dir="rtl">ملاحظہ فرما لیں</span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    Short &amp; Direct
                  </td>
                  <td className="py-3 px-4">
                    Quick team updates, confirmations, busy WhatsApp threads
                  </td>
                  <td className="py-3 px-4">
                    <em>Kar dein</em>, <em>bata dein</em>, minimal filler while staying polite
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    Friendly &amp; Casual
                  </td>
                  <td className="py-3 px-4">
                    Friends, teammates, social media captions, community posts
                  </td>
                  <td className="py-3 px-4">
                    <em>Bhej dena</em>, <em>bata dena</em>, warm greetings without stiff formality
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    Apologetic &amp; Soft
                  </td>
                  <td className="py-3 px-4">
                    Delays, declining extra work, rescheduling meetings
                  </td>
                  <td className="py-3 px-4">
                    <em>Maazrat khwah hoon</em>, <em>filhaal mumkin nahi</em>, <span dir="rtl">زحمت کے لیے معذرت</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white border border-slate-200 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900">
                Does this urdu message rewriter and tone editor work in both Urdu script and Roman Urdu?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Yes. It automatically detects whether your text is written in Urdu script (<span dir="rtl">اردو</span>), Roman Urdu, or a mix of both, sets the right-to-left (RTL) or left-to-right (LTR) text direction, and applies tone and phrasing rules tailored to that script.
              </p>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900">
                Are my private WhatsApp chats or client emails sent to a server?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                No. Every rewrite, grammar normalization, and tone adjustment runs 100% locally in your browser with instant output. Nothing you paste or type is uploaded or stored.
              </p>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900">
                What is the difference between &ldquo;Keep Original Script&rdquo; and &ldquo;Normalize Phrasing&rdquo;?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                &ldquo;Keep Original Script&rdquo; leaves your everyday spelling style intact while adjusting tone, whereas &ldquo;Normalize Phrasing&rdquo; cleans shorthand like <em>plz</em>, <em>nhi</em>, <em>mujhy</em>, and trailing <em>h</em> into standard Roman Urdu or proper Urdu punctuation.
              </p>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900">
                When should I use the &ldquo;Copy AI Rewrite Prompt&rdquo; button?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                For standard messages, the built-in urdu message rewriter and tone editor gives instant ready-to-send text. If you have a complex multi-paragraph email that needs deep restructuring, click &ldquo;Copy AI Rewrite Prompt&rdquo; to copy a pre-formatted prompt with your selected tone and rules for any external LLM.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}

export default UrduMessageRewriterToneEditor;
