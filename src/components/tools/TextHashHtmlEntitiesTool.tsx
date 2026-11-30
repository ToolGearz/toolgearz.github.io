import React, { useEffect, useMemo, useState } from 'react';

type ToolMode = 'hash' | 'entities';
type HashCase = 'lowercase' | 'uppercase';
type SaltPosition = 'prefix' | 'suffix';
type EntityDirection = 'encode' | 'decode';
type EntityFormat = 'named-essential' | 'named-extended' | 'decimal' | 'hex';
type EntityScope = 'special' | 'all';

type WebCryptoAlgorithm = 'SHA-256' | 'SHA-512' | 'SHA-384' | 'SHA-1';

interface HashSpec {
  id: string;
  label: string;
  bits: number;
  hexLength: number;
  category: 'crypto' | 'checksum';
  note: string;
  recommended?: boolean;
}

interface HashResult extends HashSpec {
  value: string;
}

interface PresetSample {
  id: string;
  label: string;
  text: string;
}

interface EntityMappingPreview {
  char: string;
  codePoint: string;
  encoded: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

const HASH_SPECS: HashSpec[] = [
  {
    id: 'SHA-256',
    label: 'SHA-256',
    bits: 256,
    hexLength: 64,
    category: 'crypto',
    note: 'Standard cryptographic digest for integrity checks and API signatures',
    recommended: true,
  },
  {
    id: 'SHA-512',
    label: 'SHA-512',
    bits: 512,
    hexLength: 128,
    category: 'crypto',
    note: 'High-bit cryptographic digest for 64-bit platforms and strong verification',
  },
  {
    id: 'SHA-384',
    label: 'SHA-384',
    bits: 384,
    hexLength: 96,
    category: 'crypto',
    note: 'Truncated SHA-512 variant commonly used in TLS certificates and JWTs',
  },
  {
    id: 'SHA-1',
    label: 'SHA-1',
    bits: 160,
    hexLength: 40,
    category: 'crypto',
    note: 'Legacy 160-bit digest (non-collision-resistant; use SHA-256 for security)',
  },
  {
    id: 'FNV-1a-32',
    label: 'FNV-1a (32-bit)',
    bits: 32,
    hexLength: 8,
    category: 'checksum',
    note: 'Fast non-cryptographic checksum for hash tables and cache keys',
  },
  {
    id: 'DJB2-32',
    label: 'DJB2 (32-bit)',
    bits: 32,
    hexLength: 8,
    category: 'checksum',
    note: 'Deterministic lightweight string hash for quick client-side lookups',
  },
];

const PRESET_SAMPLES: PresetSample[] = [
  {
    id: 'code',
    label: 'Code Snippet',
    text: '<article class="card" data-author="O\'Reilly">\n  <h3>Price: €49 & Free Shipping</h3>\n  <script>alert("XSS check");</script>\n</article>',
  },
  {
    id: 'form',
    label: 'Email / Form Input',
    text: 'Jane Doe <jane.doe+dev@example.com> — "Quotes & <tags> shouldn\'t break HTML!" © 2026',
  },
  {
    id: 'api',
    label: 'API Payload / Token',
    text: '{"event":"invoice.paid","amount":14900,"currency":"USD","nonce":"tg_98a4f2c1"}',
  },
];

const ESSENTIAL_NAMED_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const EXTENDED_NAMED_ENTITIES: Record<string, string> = {
  ...ESSENTIAL_NAMED_ENTITIES,
  '\u00A0': '&nbsp;',
  '©': '&copy;',
  '®': '&reg;',
  '™': '&trade;',
  '€': '&euro;',
  '£': '&pound;',
  '¥': '&yen;',
  '¢': '&cent;',
  '§': '&sect;',
  '¶': '&para;',
  '•': '&bull;',
  '…': '&hellip;',
  '–': '&ndash;',
  '—': '&mdash;',
  '‘': '&lsquo;',
  '’': '&rsquo;',
  '“': '&ldquo;',
  '”': '&rdquo;',
  '«': '&laquo;',
  '»': '&raquo;',
  '°': '&deg;',
  '±': '&plusmn;',
  '×': '&times;',
  '÷': '&divide;',
  '≠': '&ne;',
  '≤': '&le;',
  '≥': '&ge;',
  '←': '&larr;',
  '→': '&rarr;',
  '↑': '&uarr;',
  '↓': '&darr;',
  '↔': '&harr;',
};

const NAMED_DECODE_MAP: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00A0',
  copy: '©',
  reg: '®',
  trade: '™',
  euro: '€',
  pound: '£',
  yen: '¥',
  cent: '¢',
  sect: '§',
  para: '¶',
  bull: '•',
  hellip: '…',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  deg: '°',
  plusmn: '±',
  times: '×',
  divide: '÷',
  ne: '≠',
  le: '≤',
  ge: '≥',
  larr: '←',
  rarr: '→',
  uarr: '↑',
  darr: '↓',
  harr: '↔',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
  middot: '·',
  iexcl: '¡',
  iquest: '¿',
};

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Is it safe to hash text in this browser tool?',
    answer:
      'Yes. All text to hash calculations run locally inside your browser using the native Web Crypto API (crypto.subtle.digest) and deterministic JavaScript functions. Nothing you type or paste is transmitted to any server.',
  },
  {
    question: 'Can I reverse a SHA-256 or SHA-512 text hash back to plain text?',
    answer:
      'No. Cryptographic hashes like SHA-256 and SHA-512 are one-way mathematical digests, not encryption. Unlike text to HTML entities conversion—which is completely reversible—you cannot decrypt a hash back into its original string.',
  },
  {
    question: 'When should I convert text to HTML entities?',
    answer:
      'Convert text to HTML entities whenever you embed raw code snippets, user-supplied strings, or special punctuation inside HTML templates, emails, or CMS fields. Escaping characters like <, >, &, and quotes prevents broken layouts and cross-site scripting (XSS) issues.',
  },
  {
    question: 'What is the difference between named, decimal, and hex HTML entities?',
    answer:
      'Named entities (such as &amp; and &lt;) are human-readable and widely supported for core symbols. Decimal (&#38;) and hexadecimal (&#x26;) numeric entities work for every Unicode character, including symbols and emojis that lack standard named aliases.',
  },
];

function bytesToHex(buffer: ArrayBuffer, casing: HashCase): string {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return casing === 'uppercase' ? hex.toUpperCase() : hex;
}

function computeFnv1a32(input: string, casing: HashCase): string {
  const bytes = new TextEncoder().encode(input);
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  return casing === 'uppercase' ? hex.toUpperCase() : hex;
}

function computeDjb2_32(input: string, casing: HashCase): string {
  const bytes = new TextEncoder().encode(input);
  let hash = 5381;
  for (let i = 0; i < bytes.length; i += 1) {
    hash = ((hash << 5) + hash + bytes[i]) >>> 0;
  }
  const hex = hash.toString(16).padStart(8, '0');
  return casing === 'uppercase' ? hex.toUpperCase() : hex;
}

function isSpecialOrNonAscii(char: string, codePoint: number): boolean {
  return (
    char === '&' ||
    char === '<' ||
    char === '>' ||
    char === '"' ||
    char === "'" ||
    codePoint > 127
  );
}

function encodeCharAsEntity(
  char: string,
  format: EntityFormat,
  scope: EntityScope
): string {
  const codePoint = char.codePointAt(0);
  if (codePoint === undefined) {
    return char;
  }

  if (format === 'named-essential') {
    return ESSENTIAL_NAMED_ENTITIES[char] ?? char;
  }

  if (format === 'named-extended') {
    if (EXTENDED_NAMED_ENTITIES[char]) {
      return EXTENDED_NAMED_ENTITIES[char];
    }
    if (codePoint > 127) {
      return `&#${codePoint};`;
    }
    return char;
  }

  const shouldEncode = scope === 'all' || isSpecialOrNonAscii(char, codePoint);
  if (!shouldEncode) {
    return char;
  }

  if (format === 'decimal') {
    return `&#${codePoint};`;
  }

  return `&#x${codePoint.toString(16).toUpperCase()};`;
}

function encodeHtmlEntities(
  input: string,
  format: EntityFormat,
  scope: EntityScope
): string {
  if (!input) {
    return '';
  }
  let output = '';
  for (const char of input) {
    output += encodeCharAsEntity(char, format, scope);
  }
  return output;
}

function decodeHtmlEntities(input: string): string {
  if (!input) {
    return '';
  }

  return input.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g,
    (fullMatch, entityBody: string) => {
      if (entityBody.startsWith('#x') || entityBody.startsWith('#X')) {
        const parsed = Number.parseInt(entityBody.slice(2), 16);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 0x10ffff) {
          return String.fromCodePoint(parsed);
        }
        return fullMatch;
      }

      if (entityBody.startsWith('#')) {
        const parsed = Number.parseInt(entityBody.slice(1), 10);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 0x10ffff) {
          return String.fromCodePoint(parsed);
        }
        return fullMatch;
      }

      const mapped = NAMED_DECODE_MAP[entityBody];
      if (mapped !== undefined) {
        return mapped;
      }

      const lowerMapped = NAMED_DECODE_MAP[entityBody.toLowerCase()];
      if (lowerMapped !== undefined) {
        return lowerMapped;
      }

      if (typeof DOMParser !== 'undefined') {
        try {
          const doc = new DOMParser().parseFromString(fullMatch, 'text/html');
          const parsedText = doc.documentElement.textContent;
          if (parsedText && parsedText !== fullMatch) {
            return parsedText;
          }
        } catch {
          return fullMatch;
        }
      }

      return fullMatch;
    }
  );
}

function getEntityPreviewRows(
  input: string,
  format: EntityFormat,
  scope: EntityScope
): EntityMappingPreview[] {
  if (!input) {
    return [];
  }
  const seen = new Set<string>();
  const rows: EntityMappingPreview[] = [];

  for (const char of input) {
    if (seen.has(char)) {
      continue;
    }
    const encoded = encodeCharAsEntity(char, format, scope);
    if (encoded !== char) {
      seen.add(char);
      const cp = char.codePointAt(0) ?? 0;
      const displayChar =
        char === '\u00A0'
          ? 'NBSP'
          : char === '\n'
            ? '\\n'
            : char === '\t'
              ? '\\t'
              : char === ' '
                ? 'SPACE'
                : char;
      rows.push({
        char: displayChar,
        codePoint: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
        encoded,
      });
    }
    if (rows.length >= 8) {
      break;
    }
  }

  return rows;
}

export default function TextHashHtmlEntitiesTool() {
  const [mode, setMode] = useState<ToolMode>('hash');
  const [inputText, setInputText] = useState<string>(PRESET_SAMPLES[0].text);

  // Hash mode states
  const [hashCase, setHashCase] = useState<HashCase>('lowercase');
  const [salt, setSalt] = useState<string>('');
  const [saltPosition, setSaltPosition] = useState<SaltPosition>('prefix');
  const [cryptoHashes, setCryptoHashes] = useState<Record<string, string>>({});
  const [cryptoError, setCryptoError] = useState<string | null>(null);

  // HTML entities mode states
  const [entityDirection, setEntityDirection] = useState<EntityDirection>('encode');
  const [entityFormat, setEntityFormat] = useState<EntityFormat>('named-essential');
  const [entityScope, setEntityScope] = useState<EntityScope>('special');

  // Copy feedback state
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const effectiveHashInput = useMemo(() => {
    if (!inputText && !salt) {
      return '';
    }
    if (!salt) {
      return inputText;
    }
    return saltPosition === 'prefix' ? `${salt}${inputText}` : `${inputText}${salt}`;
  }, [inputText, salt, saltPosition]);

  // Compute Web Crypto hashes asynchronously whenever input, salt, or casing changes
  useEffect(() => {
    let cancelled = false;

    async function runDigests() {
      if (!effectiveHashInput) {
        setCryptoHashes({});
        setCryptoError(null);
        return;
      }

      if (typeof crypto === 'undefined' || !crypto.subtle) {
        setCryptoError(
          'Web Crypto API is unavailable in this context (requires HTTPS or localhost).'
        );
        return;
      }

      try {
        const encoded = new TextEncoder().encode(effectiveHashInput);
        const algorithms: WebCryptoAlgorithm[] = [
          'SHA-256',
          'SHA-512',
          'SHA-384',
          'SHA-1',
        ];
        const entries = await Promise.all(
          algorithms.map(async (alg) => {
            const digest = await crypto.subtle.digest(alg, encoded);
            return [alg, bytesToHex(digest, hashCase)] as const;
          })
        );

        if (!cancelled) {
          const next: Record<string, string> = {};
          for (const [alg, hex] of entries) {
            next[alg] = hex;
          }
          setCryptoHashes(next);
          setCryptoError(null);
        }
      } catch {
        if (!cancelled) {
          setCryptoError('Unable to compute cryptographic digest for this input.');
        }
      }
    }

    runDigests();

    return () => {
      cancelled = true;
    };
  }, [effectiveHashInput, hashCase]);

  const hashResults: HashResult[] = useMemo(() => {
    if (!effectiveHashInput) {
      return [];
    }

    return HASH_SPECS.map((spec) => {
      if (spec.id === 'FNV-1a-32') {
        return { ...spec, value: computeFnv1a32(effectiveHashInput, hashCase) };
      }
      if (spec.id === 'DJB2-32') {
        return { ...spec, value: computeDjb2_32(effectiveHashInput, hashCase) };
      }
      return { ...spec, value: cryptoHashes[spec.id] ?? '' };
    });
  }, [effectiveHashInput, hashCase, cryptoHashes]);

  const entityOutput = useMemo(() => {
    if (!inputText) {
      return '';
    }
    return entityDirection === 'encode'
      ? encodeHtmlEntities(inputText, entityFormat, entityScope)
      : decodeHtmlEntities(inputText);
  }, [inputText, entityDirection, entityFormat, entityScope]);

  const entityPreviewRows = useMemo(() => {
    if (entityDirection !== 'encode') {
      return [];
    }
    return getEntityPreviewRows(inputText, entityFormat, entityScope);
  }, [inputText, entityDirection, entityFormat, entityScope]);

  const stats = useMemo(() => {
    const characters = Array.from(inputText).length;
    const bytes = new TextEncoder().encode(inputText).length;
    const lines = inputText ? inputText.split(/\r\n|\r|\n/).length : 0;
    return { characters, bytes, lines };
  }, [inputText]);

  const outputStats = useMemo(() => {
    const characters = Array.from(entityOutput).length;
    const bytes = new TextEncoder().encode(entityOutput).length;
    return { characters, bytes };
  }, [entityOutput]);

  async function handleCopy(text: string, id: string) {
    if (!text) {
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1600);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  }

  function handleCopyAllHashes() {
    if (hashResults.length === 0) {
      return;
    }
    const formatted = hashResults
      .filter((item) => item.value)
      .map((item) => `${item.label}: ${item.value}`)
      .join('\n');
    handleCopy(formatted, 'copy-all-hashes');
  }

  function handleSwapEntityOutput() {
    if (!entityOutput) {
      return;
    }
    setInputText(entityOutput);
    setEntityDirection((prev) => (prev === 'encode' ? 'decode' : 'encode'));
  }

  const cryptoResults = hashResults.filter((r) => r.category === 'crypto');
  const checksumResults = hashResults.filter((r) => r.category === 'checksum');

  return (
    <div className="w-full max-w-5xl mx-auto text-slate-900">
      {/* Tool Workspace Surface */}
      <section
        aria-label="Text Hash and HTML Entities Converter"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs"
      >
        {/* Tool Bar & Mode Switcher */}
        <div className="px-5 py-4 sm:px-6 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Text Hash &amp; HTML Entities Converter
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Client-side Web Crypto digests and safe HTML entity encoding · 100% local in your browser
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Converter mode"
            className="inline-flex items-center p-1 bg-slate-200/75 rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'hash'}
              onClick={() => setMode('hash')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                mode === 'hash'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hash Text
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'entities'}
              onClick={() => setMode('entities')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                mode === 'entities'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Text to HTML Entities
            </button>
          </div>
        </div>

        {/* Input Editor Panel */}
        <div className="p-5 sm:p-6 border-b border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <label
              htmlFor="toolgearz-source-input"
              className="text-sm font-medium text-slate-800"
            >
              Input Text
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 mr-1">Samples:</span>
              {PRESET_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => setInputText(sample.text)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {sample.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setInputText('')}
                disabled={!inputText}
                className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Clear
              </button>
            </div>
          </div>

          <textarea
            id="toolgearz-source-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={5}
            spellCheck={false}
            placeholder="Paste or type text to hash or convert to HTML entities..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors duration-150 resize-y"
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
            <div className="flex items-center gap-3">
              <span>
                <strong className="font-medium text-slate-700">{stats.characters}</strong> characters
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-medium text-slate-700">{stats.bytes}</strong> bytes (UTF-8)
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-medium text-slate-700">{stats.lines}</strong>{' '}
                {stats.lines === 1 ? 'line' : 'lines'}
              </span>
            </div>

            {mode === 'hash' && salt && (
              <span className="text-slate-600">
                Salted payload:{' '}
                <strong className="font-medium text-slate-800">
                  {new TextEncoder().encode(effectiveHashInput).length}
                </strong>{' '}
                bytes
              </span>
            )}
          </div>
        </div>

        {/* Mode 1: Hash Text */}
        {mode === 'hash' && (
          <div className="p-5 sm:p-6 space-y-6">
            {/* Hash Controls */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 flex-1">
                <div className="flex-1 max-w-sm">
                  <label
                    htmlFor="toolgearz-salt-input"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Optional Salt / Prefix
                  </label>
                  <input
                    id="toolgearz-salt-input"
                    type="text"
                    value={salt}
                    onChange={(e) => setSalt(e.target.value)}
                    placeholder="e.g. app_secret_v1:"
                    spellCheck={false}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    Salt Placement
                  </span>
                  <div className="inline-flex p-0.5 bg-slate-100 border border-slate-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setSaltPosition('prefix')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        saltPosition === 'prefix'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Prefix
                    </button>
                    <button
                      type="button"
                      onClick={() => setSaltPosition('suffix')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        saltPosition === 'suffix'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Suffix
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    Hex Case
                  </span>
                  <div className="inline-flex p-0.5 bg-slate-100 border border-slate-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setHashCase('lowercase')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        hashCase === 'lowercase'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      lowercase
                    </button>
                    <button
                      type="button"
                      onClick={() => setHashCase('uppercase')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        hashCase === 'uppercase'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      UPPERCASE
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyAllHashes}
                  disabled={hashResults.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:pointer-events-none rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  {copiedId === 'copy-all-hashes' ? 'Copied All' : 'Copy All'}
                </button>
              </div>
            </div>

            {cryptoError && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
              >
                {cryptoError}
              </div>
            )}

            {hashResults.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
                <p className="text-sm font-medium text-slate-700">
                  No text entered yet
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Type or paste text above, or pick a sample preset to generate SHA digests and checksums.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Cryptographic Digests */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Cryptographic Digests (Web Crypto API)
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      4 algorithms
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                    {cryptoResults.map((item) => (
                      <div
                        key={item.id}
                        className={`p-3.5 sm:px-4 transition-colors ${
                          item.recommended ? 'bg-blue-50/35' : 'bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {item.label}
                            </span>
                            <span className="text-xs text-slate-500 tabular-nums">
                              {item.bits}-bit · {item.hexLength} hex chars
                            </span>
                            {item.recommended && (
                              <span className="text-xs font-medium text-blue-700">
                                · Recommended
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCopy(item.value, item.id)}
                            disabled={!item.value}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 disabled:opacity-40 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                          >
                            {copiedId === item.id ? 'Copied' : 'Copy'}
                          </button>
                        </div>

                        <div className="font-mono text-xs sm:text-[13px] leading-relaxed text-slate-800 bg-slate-50 border border-slate-200/80 rounded-md px-3 py-2 break-all select-all tabular-nums">
                          {item.value || 'Computing…'}
                        </div>
                        <p className="text-xs text-slate-500 mt-1.5">{item.note}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Fast Non-Cryptographic Checksums */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Fast Non-Cryptographic Checksums
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      Instant 32-bit hashes
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {checksumResults.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 sm:px-4 border border-slate-200 rounded-lg bg-white"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div>
                            <span className="text-sm font-semibold text-slate-900">
                              {item.label}
                            </span>
                            <span className="ml-2 text-xs text-slate-500 tabular-nums">
                              {item.bits}-bit
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.value, item.id)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {copiedId === item.id ? 'Copied' : 'Copy'}
                          </button>
                        </div>

                        <div className="font-mono text-xs sm:text-[13px] text-slate-800 bg-slate-50 border border-slate-200/80 rounded-md px-3 py-2 break-all select-all tabular-nums">
                          {item.value}
                        </div>
                        <p className="text-xs text-slate-500 mt-1.5">{item.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mode 2: Text to HTML Entities */}
        {mode === 'entities' && (
          <div className="p-5 sm:p-6 space-y-5">
            {/* Entity Controls */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    Conversion Direction
                  </span>
                  <div className="inline-flex p-0.5 bg-slate-100 border border-slate-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setEntityDirection('encode')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        entityDirection === 'encode'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Encode (Text → Entities)
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntityDirection('decode')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        entityDirection === 'decode'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Decode (Entities → Text)
                    </button>
                  </div>
                </div>

                {entityDirection === 'encode' && (
                  <>
                    <div>
                      <label
                        htmlFor="toolgearz-entity-format"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Entity Format
                      </label>
                      <select
                        id="toolgearz-entity-format"
                        value={entityFormat}
                        onChange={(e) =>
                          setEntityFormat(e.target.value as EntityFormat)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                      >
                        <option value="named-essential">
                          Essential Named (&amp;lt; &amp;gt; &amp;amp; &amp;quot; &amp;#39;)
                        </option>
                        <option value="named-extended">
                          Extended Named + Unicode (&amp;copy; &amp;euro; &#x2026;)
                        </option>
                        <option value="decimal">Numeric Decimal (&#38;#60;)</option>
                        <option value="hex">Numeric Hex (&#38;#x3C;)</option>
                      </select>
                    </div>

                    {(entityFormat === 'decimal' || entityFormat === 'hex') && (
                      <div>
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          Characters to Encode
                        </span>
                        <div className="inline-flex p-0.5 bg-slate-100 border border-slate-200 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setEntityScope('special')}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                              entityScope === 'special'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Special &amp; Non-ASCII
                          </button>
                          <button
                            type="button"
                            onClick={() => setEntityScope('all')}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                              entityScope === 'all'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            All Characters
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSwapEntityOutput}
                  disabled={!entityOutput}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Use Output as Input
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(entityOutput, 'copy-entity-output')}
                  disabled={!entityOutput}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:pointer-events-none rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  {copiedId === 'copy-entity-output' ? 'Copied Output' : 'Copy Output'}
                </button>
              </div>
            </div>

            {/* Entity Output */}
            {!inputText ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
                <p className="text-sm font-medium text-slate-700">
                  No text entered yet
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Enter HTML, code, or special characters above to encode or decode HTML entities.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="toolgearz-entity-output"
                      className="text-sm font-medium text-slate-800"
                    >
                      {entityDirection === 'encode'
                        ? 'Encoded HTML Entities Output'
                        : 'Decoded Plain Text Output'}
                    </label>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {outputStats.characters} chars · {outputStats.bytes} bytes
                    </span>
                  </div>
                  <textarea
                    id="toolgearz-entity-output"
                    readOnly
                    value={entityOutput}
                    rows={5}
                    spellCheck={false}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:outline-none select-all resize-y"
                  />
                </div>

                {entityDirection === 'encode' && entityPreviewRows.length > 0 && (
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-slate-700">
                        Character Mapping Preview
                      </h3>
                      <span className="text-xs text-slate-500 tabular-nums">
                        Showing first {entityPreviewRows.length} unique{' '}
                        {entityPreviewRows.length === 1 ? 'character' : 'characters'}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 bg-white">
                            <th className="py-2 px-4 font-medium">Character</th>
                            <th className="py-2 px-4 font-medium">Unicode</th>
                            <th className="py-2 px-4 font-medium">HTML Entity</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white tabular-nums">
                          {entityPreviewRows.map((row) => (
                            <tr key={`${row.codePoint}-${row.encoded}`}>
                              <td className="py-2 px-4 font-mono font-semibold text-slate-900">
                                {row.char}
                              </td>
                              <td className="py-2 px-4 font-mono text-slate-600">
                                {row.codePoint}
                              </td>
                              <td className="py-2 px-4 font-mono text-blue-700">
                                {row.encoded}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* SEO Guide & Reference Section */}
      <div className="mt-10 space-y-10 text-slate-700 leading-relaxed">
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <article>
            <h2 className="text-lg font-semibold text-slate-900 mb-2.5">
              How to Hash Text Securely in Your Browser
            </h2>
            <p className="text-sm text-slate-600 mb-3">
              When you convert <strong>text to hash</strong> using this tool, every byte is
              processed directly on your device through the browser&apos;s built-in Web Crypto API
              (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">crypto.subtle.digest</code>).
              No strings, API keys, or tokens ever leave your machine.
            </p>
            <p className="text-sm text-slate-600">
              Developers use client-side <strong>hash text</strong> utilities to verify webhook
              payloads, generate deterministic cache keys, compare configuration snippets without
              storing raw text, and check string integrity across environments. Adding an optional
              salt prefix or suffix lets you test salted digests before implementing them in backend
              code.
            </p>
          </article>

          <article>
            <h2 className="text-lg font-semibold text-slate-900 mb-2.5">
              How Text to HTML Entities Conversion Works
            </h2>
            <p className="text-sm text-slate-600 mb-3">
              Converting <strong>text to HTML entities</strong> replaces reserved markup
              characters—such as <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">&lt;</code>,{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">&gt;</code>,{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">&amp;</code>,{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">&quot;</code>, and{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">&#39;</code>—with
              safe entity references so browsers display them as literal text rather than executing
              them as HTML tags.
            </p>
            <p className="text-sm text-slate-600">
              Proper entity encoding prevents broken layouts in CMS rich-text fields, keeps code
              tutorials readable inside <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">&lt;pre&gt;</code>{' '}
              blocks, and mitigates reflected XSS when rendering untrusted form inputs. Switch to
              Decode mode anytime to convert encoded entities back into clean plain text.
            </p>
          </article>
        </section>

        {/* Quick Reference Tables */}
        <section className="space-y-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Hash Lengths &amp; Common HTML Entities Reference
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  Hash Algorithm Comparison
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 px-4 font-medium">Algorithm</th>
                      <th className="py-2.5 px-4 font-medium text-right">Bits</th>
                      <th className="py-2.5 px-4 font-medium text-right">Hex Length</th>
                      <th className="py-2.5 px-4 font-medium">Primary Use</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-medium text-slate-900">SHA-256</td>
                      <td className="py-2.5 px-4 text-right font-mono">256</td>
                      <td className="py-2.5 px-4 text-right font-mono">64</td>
                      <td className="py-2.5 px-4 text-slate-600">Standard integrity &amp; checksums</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-medium text-slate-900">SHA-512</td>
                      <td className="py-2.5 px-4 text-right font-mono">512</td>
                      <td className="py-2.5 px-4 text-right font-mono">128</td>
                      <td className="py-2.5 px-4 text-slate-600">High-margin 64-bit digests</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-medium text-slate-900">SHA-384</td>
                      <td className="py-2.5 px-4 text-right font-mono">384</td>
                      <td className="py-2.5 px-4 text-right font-mono">96</td>
                      <td className="py-2.5 px-4 text-slate-600">TLS &amp; token signatures</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-medium text-slate-900">SHA-1</td>
                      <td className="py-2.5 px-4 text-right font-mono">160</td>
                      <td className="py-2.5 px-4 text-right font-mono">40</td>
                      <td className="py-2.5 px-4 text-slate-600">Legacy compatibility only</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-medium text-slate-900">FNV-1a / DJB2</td>
                      <td className="py-2.5 px-4 text-right font-mono">32</td>
                      <td className="py-2.5 px-4 text-right font-mono">8</td>
                      <td className="py-2.5 px-4 text-slate-600">Non-crypto map keys</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  Essential HTML Entities Reference
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 px-4 font-medium">Char</th>
                      <th className="py-2.5 px-4 font-medium">Named</th>
                      <th className="py-2.5 px-4 font-medium">Decimal</th>
                      <th className="py-2.5 px-4 font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">&amp;</td>
                      <td className="py-2.5 px-4 font-mono text-blue-700">&amp;amp;</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">&amp;#38;</td>
                      <td className="py-2.5 px-4 text-slate-600">Ampersand</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">&lt;</td>
                      <td className="py-2.5 px-4 font-mono text-blue-700">&amp;lt;</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">&amp;#60;</td>
                      <td className="py-2.5 px-4 text-slate-600">Less-than sign</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">&gt;</td>
                      <td className="py-2.5 px-4 font-mono text-blue-700">&amp;gt;</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">&amp;#62;</td>
                      <td className="py-2.5 px-4 text-slate-600">Greater-than sign</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">&quot;</td>
                      <td className="py-2.5 px-4 font-mono text-blue-700">&amp;quot;</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">&amp;#34;</td>
                      <td className="py-2.5 px-4 text-slate-600">Double quotation mark</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">&apos;</td>
                      <td className="py-2.5 px-4 font-mono text-blue-700">&amp;apos;</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">&amp;#39;</td>
                      <td className="py-2.5 px-4 text-slate-600">Apostrophe / single quote</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FAQ_ITEMS.map((faq) => (
              <div
                key={faq.question}
                className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-white"
              >
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">
                  {faq.question}
                </h3>
                <p className="text-sm text-slate-600">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
