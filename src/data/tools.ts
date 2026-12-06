export type ClientAction =
  | 'word-counter'
  | 'text-case-converter'
  | 'base64'
  | 'json-formatter'
  | 'unit-converter'
  | 'password-pin-generator'
  | 'slug-generator'
  | 'text-hash-generator'
  | 'lorem-ipsum-generator'
  | 'epoch-date-converter'
  | 'svg-formatter'
  | 'css-minifier'
  | 'hash-generator'
  | 'diff-checker'
  | 'regex-tester'
  | 'cron-parser'
  | 'css-box-shadow-generator'
  | 'json-to-ts'
  | 'url-encoder-decoder'
  | 'html-entity-encoder-decoder'
  | 'uuid-generator'
  | 'color-converter'
  | 'jwt-decoder'
  | 'csv-json-converter'
  | 'css-gradient-generator'
  | 'image-compressor'
  | 'html-minifier'
  | 'text-to-speech';

interface ToolBase {
  id: string;
  title: string;
  category: string;
  description: string;
  purpose?: string;
  icon?: string;
  placeholder?: string;
}

export interface AiTool extends ToolBase {
  type: 'ai';
  systemPrompt?: string;
}

export interface ClientTool extends ToolBase {
  type: 'client';
  clientAction: ClientAction;
  systemPrompt?: string;
}

export type Tool = AiTool | ClientTool;

// Append newly registered tools here so newestTools puts them first.
export const tools: Tool[] = [
  {
    id: 'youtube-script-generator',
    title: 'YouTube Script Generator',
    category: 'AI Generators',
    description: 'Turn a video idea into a structured, engaging YouTube script.',
    type: 'ai',
    icon: '▶',
    placeholder: 'Describe your video topic, audience, and preferred tone...',
    systemPrompt:
      'Write an engaging YouTube video script based on this brief. Include a strong opening hook, clear sections, natural spoken language, and a concise call to action. Do not invent facts. Brief: {input}',
  },
  {
    id: 'short-video-prompt-generator',
    title: 'Short Video Prompt Generator',
    category: 'AI Generators',
    description: 'Create a ready-to-use concept and prompt for a short video.',
    type: 'ai',
    icon: '✦',
    placeholder: 'Share your subject, platform, audience, and visual style...',
    systemPrompt:
      'Create one concise short-form video concept with a hook, a scene-by-scene visual prompt, suggested on-screen text, and a closing beat. Keep it suitable for a 15–30 second vertical video. Brief: {input}',
  },
  {
    id: 'viral-captions',
    title: 'Viral Captions',
    category: 'AI Generators',
    description: 'Draft scroll-stopping social captions with relevant hashtags.',
    type: 'ai',
    icon: '#',
    placeholder: 'What is your post about, and which platform is it for?',
    systemPrompt:
      'Write three distinct, natural social media captions for the following brief. Make each opening line compelling without making misleading claims. Add a small set of relevant hashtags and label each option. Brief: {input}',
  },
  {
    id: 'seo-titles-descriptions',
    title: 'SEO Titles & Descriptions',
    category: 'AI Generators',
    description: 'Generate useful search titles and meta descriptions for a page.',
    type: 'ai',
    icon: '⌕',
    placeholder: 'Describe the page, its audience, and the main search phrase...',
    systemPrompt:
      'Create five clear SEO title tag and meta description pairs for this page brief. Keep each title concise and each description useful and accurate. Do not promise rankings or add unsupported facts. Brief: {input}',
  },
  {
    id: 'urdu-content-rewriter',
    title: 'Urdu / Roman Urdu Content Rewriter',
    category: 'AI Generators',
    description: 'Rewrite text naturally in Urdu or Roman Urdu while preserving its meaning.',
    purpose: 'Urdu translator, text rewriter, and polishing assistant for Urdu and Roman Urdu',
    type: 'ai',
    icon: 'ا',
    placeholder: 'Paste your text and say whether you want Urdu or Roman Urdu...',
    systemPrompt:
      'Rewrite the supplied text in the requested language and script (Urdu script or Roman Urdu). Preserve its meaning and factual details, improve clarity and flow, and return only the rewritten text. Text and request: {input}',
  },
  {
    id: 'word-counter',
    title: 'Word & Character Counter',
    category: 'Converters & Text Tools',
    description: 'Count words, characters, sentences, and estimated reading time instantly.',
    type: 'client',
    clientAction: 'word-counter',
    icon: '123',
    placeholder: 'Paste or type text to analyze...',
  },
  {
    id: 'text-case-converter',
    title: 'Text Case Converter',
    category: 'Converters & Text Tools',
    description: 'Convert text to uppercase, lowercase, title case, or sentence case.',
    type: 'client',
    clientAction: 'text-case-converter',
    icon: 'Aa',
    placeholder: 'Type or paste text to convert...',
  },
  {
    id: 'text-formatter',
    title: 'Text Case & URL Slug Converter',
    category: 'Converters & Text Tools',
    description: 'Count words and characters, change text case, and create an SEO-friendly URL slug.',
    type: 'client',
    clientAction: 'text-case-converter',
    icon: 'Aa',
    placeholder: 'Type or paste text to convert...',
  },
  {
    id: 'base64-encoder-decoder',
    title: 'Base64 Encoder & Decoder',
    category: 'Converters & Text Tools',
    description: 'Encode or decode UTF-8 text to and from Base64 in your browser.',
    type: 'client',
    clientAction: 'base64',
    icon: '⇄',
    placeholder: 'Enter text to encode or Base64 to decode...',
  },
  {
    id: 'json-formatter',
    title: 'Clean JSON Prettifier & Minifier',
    category: 'Converters & Text Tools',
    description: 'Prettify, minify, and validate JSON locally in your browser.',
    type: 'client',
    clientAction: 'json-formatter',
    icon: '{ }',
    placeholder: 'Paste JSON to format...',
  },
  {
    id: 'unit-converter',
    title: 'Length & Temperature Converter',
    category: 'Converters & Text Tools',
    description: 'Convert common length and temperature units instantly.',
    type: 'client',
    clientAction: 'unit-converter',
    icon: '↔',
  },
  {
    id: 'password-pin-generator',
    title: 'Password & PIN Generator',
    category: 'Converters & Text Tools',
    description: 'Generate a random password or numeric PIN with options you control.',
    purpose: 'Generate secure PINs, locker codes, lock codes, and passwords',
    type: 'client',
    clientAction: 'password-pin-generator',
    icon: '🔐',
  },
  {
    id: 'password-generator',
    title: 'Secure Password & API Key Generator',
    category: 'Converters & Text Tools',
    description: 'Generate cryptographically strong passwords locally with customizable length and character sets.',
    type: 'client',
    clientAction: 'password-pin-generator',
    icon: '🔐',
  },
  {
    id: 'slug-generator',
    title: 'Slug & URL Friendly Text Generator',
    category: 'Converters & Text Tools',
    description: 'Turn titles and phrases into clean, URL-friendly slugs.',
    type: 'client',
    clientAction: 'slug-generator',
    icon: '🔗',
    placeholder: 'Enter a title or phrase to turn into a URL slug...',
  },
  {
    id: 'text-hash-generator',
    title: 'MD5 / Text Hash Generator',
    category: 'Converters & Text Tools',
    description: 'Generate MD5, SHA-1, or SHA-256 text digests in your browser.',
    purpose: 'Hash text online or convert text to a digest; hashes cannot be reversed to recover the original text',
    type: 'client',
    clientAction: 'text-hash-generator',
    icon: '#',
    placeholder: 'Enter text to hash...',
  },
  {
    id: 'lorem-ipsum-generator',
    title: 'Lorem Ipsum Dummy Text Generator',
    category: 'Converters & Text Tools',
    description: 'Generate placeholder words, sentences, or paragraphs for mockups.',
    type: 'client',
    clientAction: 'lorem-ipsum-generator',
    icon: '¶',
  },
  {
    id: 'epoch-date-converter',
    title: 'Epoch Timestamp & Date Converter',
    category: 'Converters & Text Tools',
    description: 'Convert dates and Unix timestamps in seconds or milliseconds.',
    type: 'client',
    clientAction: 'epoch-date-converter',
    icon: '◷',
  },
  {
    id: 'svg-formatter',
    title: 'SVG Optimizer & Code Sanitizer',
    category: 'Design & Developer Tools',
    description: 'Sanitize, preview, and optimize SVG code locally in your browser.',
    purpose: 'Prettify and beautify SVG markup, then preview and optimize it',
    type: 'client',
    clientAction: 'svg-formatter',
    icon: '◇',
    placeholder: 'Paste SVG code to sanitize and optimize...',
  },
  {
    id: 'css-minifier',
    title: 'Fast CSS Minifier & Un-minifier',
    category: 'Design & Developer Tools',
    description: 'Minify, format, and validate CSS in your browser with live byte savings.',
    type: 'client',
    clientAction: 'css-minifier',
    icon: '{}',
    placeholder: 'Paste CSS to minify or format...',
  },
  {
    id: 'hash-generator',
    title: 'MD5, SHA-256 & SHA-512 Hash Generator',
    category: 'Design & Developer Tools',
    description: 'Generate MD5, SHA-1, SHA-256, and SHA-512 hashes locally from text.',
    purpose: 'Hash text online with MD5 or SHA; cryptographic hashes cannot be converted back to the original text',
    type: 'client',
    clientAction: 'hash-generator',
    icon: '#',
    placeholder: 'Enter text to hash...',
  },
  {
    id: 'diff-checker',
    title: 'Code & Text Diff Checker',
    category: 'Design & Developer Tools',
    description: 'Compare two versions of text or code locally and highlight every added or removed line.',
    type: 'client',
    clientAction: 'diff-checker',
    icon: '±',
    placeholder: 'Paste the original text or code...',
  },
  {
    id: 'regex-tester',
    title: 'Interactive Regex Tester & Pattern Visualizer',
    category: 'Design & Developer Tools',
    description: 'Test regular expressions against sample text and inspect matches, groups, and indexes in real time.',
    purpose: 'Test regex patterns online and inspect matching text, groups, and indexes',
    type: 'client',
    clientAction: 'regex-tester',
    icon: '.*',
    placeholder: 'Enter a regular expression...',
  },
  {
    id: 'cron-parser',
    title: 'Cron Expression Generator & Human Reader',
    category: 'Design & Developer Tools',
    description: 'Understand five-field cron expressions and preview the next five run times in your local timezone.',
    purpose: 'Read cron expressions and preview when scheduled jobs will run',
    type: 'client',
    clientAction: 'cron-parser',
    icon: '◷',
    placeholder: '*/15 * * * *',
  },
  {
    id: 'css-box-shadow-generator',
    title: 'CSS Box Shadow Generator',
    category: 'Design & Developer Tools',
    description: 'Create CSS box shadows with interactive offset, blur, spread, color, and opacity controls.',
    type: 'client',
    clientAction: 'css-box-shadow-generator',
    icon: '▧',
  },
  {
    id: 'json-to-ts',
    title: 'JSON to TypeScript Interface Generator',
    category: 'Design & Developer Tools',
    description: 'Convert JSON into TypeScript interfaces for nested objects, arrays, and primitive values locally.',
    type: 'client',
    clientAction: 'json-to-ts',
    icon: '{ }',
  },
  {
    id: 'url-encoder-decoder',
    title: 'URL Encoder / Decoder',
    category: 'Design & Developer Tools',
    description: 'Encode or decode URL components with browser APIs and copy the result in one click.',
    type: 'client',
    clientAction: 'url-encoder-decoder',
    icon: '↔',
  },
  {
    id: 'html-encoder-decoder',
    title: 'HTML Entity Encoder & Decoder',
    category: 'Design & Developer Tools',
    description: 'Encode HTML-sensitive characters or decode named and numeric entities locally in your browser.',
    type: 'client',
    clientAction: 'html-entity-encoder-decoder',
    icon: '<>',
    placeholder: 'Enter text or HTML entities...',
  },
  {
    id: 'uuid-generator',
    title: 'UUID v4 Generator',
    category: 'Design & Developer Tools',
    description: 'Generate secure, random version 4 UUIDs locally with your browser’s cryptographic random number generator.',
    type: 'client',
    clientAction: 'uuid-generator',
    icon: '◈',
  },
  {
    id: 'color-converter',
    title: 'HEX, RGB & HSL Color Converter',
    category: 'Design & Developer Tools',
    description: 'Convert colors between HEX, RGB, and HSL formats and preview the result in your browser.',
    type: 'client',
    clientAction: 'color-converter',
    icon: '◉',
  },
  {
    id: 'jwt-decoder',
    title: 'JWT Decoder & Inspector',
    category: 'Design & Developer Tools',
    description: 'Decode JWT headers, payloads, and timestamps locally. Inspect claims without verifying signatures.',
    type: 'client',
    clientAction: 'jwt-decoder',
    icon: 'JWT',
    placeholder: 'Paste a three-part JSON Web Token...',
  },
  {
    id: 'csv-json-converter',
    title: 'CSV ↔ JSON Converter',
    category: 'Converters & Text Tools',
    description: 'Convert CSV and JSON locally with delimiter options, quoted fields, row counts, and downloadable output.',
    type: 'client',
    clientAction: 'csv-json-converter',
    icon: '↔',
  },
  {
    id: 'css-gradient-generator',
    title: 'CSS Gradient Generator',
    category: 'Design & Developer Tools',
    description: 'Build and preview linear or radial CSS gradients with two to five editable color stops.',
    type: 'client',
    clientAction: 'css-gradient-generator',
    icon: '◒',
  },
  {
    id: 'image-compressor',
    title: 'Image Compressor',
    category: 'Design & Developer Tools',
    description: 'Compress JPG, PNG, and WebP images locally with quality and resize controls, before-and-after previews, and downloads.',
    type: 'client',
    clientAction: 'image-compressor',
    icon: '▧',
  },
  {
    id: 'html-minifier',
    title: 'HTML Minifier & Beautifier',
    category: 'Design & Developer Tools',
    description: 'Minify or format HTML locally while preserving content inside pre, textarea, script, and style elements.',
    type: 'client',
    clientAction: 'html-minifier',
    icon: '</>',
  },
  {
    id: 'text-to-speech',
    title: 'Text to Speech Reader',
    category: 'Converters & Text Tools',
    description: 'Read text aloud with your browser’s built-in speech voices, including any installed English, Urdu, and Hindi voices.',
    type: 'client',
    clientAction: 'text-to-speech',
    icon: '🔊',
  },
];

export const coreToolIds: string[] = [
  'text-formatter',
  'json-formatter',
  'password-generator',
  'word-counter',
  'base64-encoder-decoder',
  'slug-generator',
  'json-to-ts',
  'css-box-shadow-generator',
  'url-encoder-decoder',
  'html-encoder-decoder',
  'uuid-generator',
  'color-converter',
  'jwt-decoder',
  'csv-json-converter',
  'css-gradient-generator',
  'image-compressor',
  'html-minifier',
  'text-to-speech',
];

// Reverse registration order for newest-first listings.
export const newestTools = [...tools].reverse();
