export interface StandaloneTool {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  href: string;
  component?: string;
  purpose?: string;
  seoTitle?: string;
  seoDescription?: string;
}

// Add React tools as src/components/tools/<component>.tsx and register their component here.
// Keep newest standalone routes first.
export const standaloneToolsNewestFirst: StandaloneTool[] = [
  {
    id: 'student-finance-repayment-calculator',
    title: 'Student Finance Repayment Calculator',
    description:
      'Estimate UK student loan repayments, interest, write-off date, and lifetime repayment cost.',
    category: 'Education & finance',
    icon: '🎓',
    href: '/tools/student-finance-repayment-calculator/',
    component: 'StudentFinanceRepaymentCalculator',
    purpose: 'UK student loan interest calculator for Plan 5 repayments and write-off timing',
    seoTitle: 'UK Student Loan Repayment Calculator | Plan 1, 2, 4 & 5',
    seoDescription:
      'Estimate UK student loan repayments under Plans 1, 2, 4, 5, and postgraduate loans based on salary growth, interest, and write-off terms.',
  },
  {
    id: 'social-security-cola-calculator',
    title: 'Social Security COLA Calculator',
    description:
      'Estimate Social Security benefit increases, Medicare deductions, and five-year COLA projections.',
    category: 'Retirement & benefits',
    icon: '$',
    href: '/tools/social-security-cola-calculator/',
    component: 'SocialSecurityColaCalculator',
    purpose: 'Estimate Social Security COLA increases and Medicare-adjusted benefits',
    seoTitle: 'Social Security COLA Calculator | Benefit Increase & Medicare',
    seoDescription:
      'Calculate Social Security COLA increases, monthly and annual benefits, Medicare Part B deductions, and five-year benefit projections.',
  },
  {
    id: 'simultaneous-equations-calculator',
    title: 'Simultaneous Equations Calculator',
    description:
      'Solve 2×2 and 3×3 simultaneous linear equations using row reduction and exact fractions.',
    category: 'Math & education',
    icon: 'xy',
    href: '/tools/simultaneous-equations-calculator/',
    component: 'SimultaneousEquationsCalculator',
    purpose: 'Simultaneous equations solver for two-variable and three-variable linear systems',
    seoTitle: 'Simultaneous Equations Calculator | Solve 2×2 & 3×3',
    seoDescription:
      'Solve simultaneous linear equations with 2 or 3 variables. View unique, infinite, or no-solution results with exact fractions and row reduction steps.',
  },
  {
    id: 'paye-income-tax-calculator',
    title: 'PAYE Income Tax Calculator',
    description:
      'Estimate UK PAYE income tax, National Insurance, take-home pay, and net salary.',
    category: 'Finance & tax',
    icon: '£',
    href: '/tools/paye-income-tax-calculator/',
    component: 'PayeIncomeTaxCalculator',
    purpose: 'Calculate UK PAYE income tax, National Insurance, and take-home salary',
    seoTitle: 'UK PAYE Tax Calculator | Income Tax & National Insurance',
    seoDescription:
      'Calculate UK PAYE income tax, National Insurance, annual and monthly take-home salary, and net pay for different tax years or custom tax bands.',
  },
  {
    id: 'land-transfer-tax-calculator',
    title: 'Land Transfer Tax Calculator',
    description:
      'Estimate provincial and municipal land transfer tax, first-time buyer rebates, and closing tax.',
    category: 'Property & tax',
    icon: '🏠',
    href: '/tools/land-transfer-tax-calculator/',
    component: 'LandTransferTaxCalculator',
    purpose: 'Calculate Ontario land transfer tax or BC property transfer tax and eligible buyer rebates',
    seoTitle: 'Land Transfer Tax Calculator Canada | Ontario & BC LTT',
    seoDescription:
      'Estimate Ontario, Toronto, and British Columbia land transfer tax or property transfer tax by purchase price, including first-time buyer rebates.',
  },
  {
    id: 'kilometer-distance-calculator',
    title: 'Kilometer Distance Calculator',
    description:
      'Calculate straight-line and route distance in kilometers, miles, travel time, and bearing.',
    category: 'Travel & distance',
    icon: 'KM',
    href: '/tools/kilometer-distance-calculator/',
    component: 'KilometerDistanceCalculator',
    purpose: 'Calculate kilometer distance in km or miles (מחשבון קילומטרים) between locations',
    seoTitle: 'Kilometer Distance Calculator | KM & Miles Route Distance',
    seoDescription:
      'Calculate distance in kilometers and miles between cities or coordinates. Add stops and estimate route length, travel time, and bearing instantly.',
  },
  {
    id: 'gate-score-rank-calculator',
    title: 'GATE Score & Rank Calculator',
    description:
      'Estimate GATE marks, normalized score, qualifying cutoff, and probable rank by branch and category.',
    category: 'Education & careers',
    icon: 'G',
    href: '/tools/gate-score-rank-calculator/',
    component: 'GateScoreRankCalculator',
    purpose: 'Estimate GATE marks, normalized score, qualifying score, and probable rank',
    seoTitle: 'GATE Score & Rank Calculator | Free GATE Estimate 2026',
    seoDescription:
      'Calculate GATE marks and estimate normalized score and rank by branch and category. Free GATE score calculator for CS, EC, EE, ME, CE, and DA.',
  },
  {
    id: 'bond-repayment-calculator',
    title: 'Bond Repayment Calculator',
    description:
      'Estimate bond repayments, coupon payments, total interest, and payoff schedules with extra principal.',
    category: 'Finance & loans',
    icon: '📊',
    href: '/tools/bond-repayment-calculator/',
    component: 'BondRepaymentCalculator',
    purpose: 'Calculate amortizing bond payments or coupon schedules and total interest',
    seoTitle: 'Bond Repayment Calculator | Payment, Coupon & Interest',
    seoDescription:
      'Calculate amortizing bond repayments or bullet coupon payments, total interest, principal reduction, and the effect of extra payments.',
  },
  {
    id: 'tax-refund-calculator-2023',
    title: '2023 Tax Refund Calculator',
    description:
      'Estimate your 2023 US federal tax refund or balance owed from income, deductions, credits, and withholding.',
    category: 'Finance & tax',
    icon: '$',
    href: '/tools/tax-refund-calculator-2023/',
    component: 'TaxRefundCalculator2023',
    purpose: 'Estimate your 2023 federal tax refund or balance due',
    seoTitle: '2023 Tax Refund Calculator | Estimate Your Federal Refund',
    seoDescription:
      'Estimate your 2023 federal tax refund or balance due using IRS tax brackets, filing status, deductions, tax credits, and federal withholding.',
  },
  {
    id: 'tax-calculator-2021',
    title: '2021 Federal Tax Calculator',
    description:
      'Calculate 2021 US federal income tax using filing status, deductions, and historical IRS tax brackets.',
    category: 'Finance & tax',
    icon: '$',
    href: '/tools/tax-calculator-2021/',
    component: 'TaxCalculator2021',
    purpose: 'Calculate federal income tax using 2021 IRS brackets and deductions',
    seoTitle: '2021 Tax Calculator | Federal Income Tax by Filing Status',
    seoDescription:
      'Calculate 2021 federal income tax with historical IRS tax brackets, filing status, standard or itemized deductions, and pre-tax contributions.',
  },
  {
    id: 'postal-life-insurance-calculator',
    title: 'Postal Life Insurance Calculator',
    description:
      'Estimate PLI premiums, payment rebates, accrued bonuses, and projected policy maturity benefits.',
    category: 'Insurance & finance',
    icon: '🛡️',
    href: '/tools/postal-life-insurance-calculator/',
    component: 'PostalLifeInsuranceCalculator',
    purpose: 'Estimate Postal Life Insurance premiums and maturity benefits',
    seoTitle: 'Postal Life Insurance Calculator | PLI Premium & Maturity',
    seoDescription:
      'Estimate Postal Life Insurance premiums, payment frequency rebates, accrued bonuses, and projected maturity benefits for common PLI plans.',
  },
  {
    id: 'bank-loan-interest-calculator',
    title: 'Bank Loan Interest Calculator',
    description:
      'Calculate loan EMI, total interest, repayment schedules, and savings from extra payments.',
    category: 'Finance & loans',
    icon: '🏦',
    href: '/tools/bank-loan-interest-calculator/',
    component: 'BankLoanInterestCalculator',
    purpose: 'Calculate loan repayments, interest cost, and an amortization schedule',
    seoTitle: 'Bank Loan Interest Calculator | EMI & Repayment Schedule',
    seoDescription:
      'Calculate bank loan EMI, total interest payable, amortization schedule, payoff time, and interest savings from extra payments.',
  },
  {
    id: 'tax-refund-calculator-2022',
    title: '2022 Tax Refund Calculator',
    description:
      'Estimate a 2022 US federal tax refund or balance due using filing status, deductions, tax credits, and withholding.',
    category: 'Finance & tax',
    icon: '$',
    href: '/tools/tax-refund-calculator-2022/',
    component: 'TaxRefundCalculator2022',
    purpose: 'Estimate your 2022 federal tax refund or amount owed',
    seoTitle: '2022 Tax Refund Calculator | Estimate Your Federal Refund',
    seoDescription:
      'Estimate your 2022 federal tax refund or balance due with filing status, standard or itemized deductions, tax brackets, credits, and withholding.',
  },
  {
    id: 'nth-term-calculator',
    title: 'Nth Term & Sequence Calculator',
    description:
      'Find the nth term, identify arithmetic, geometric, and quadratic patterns, and calculate sequence sums.',
    category: 'Math & education',
    icon: 'aₙ',
    href: '/tools/nth-term-calculator/',
    component: 'NthTermCalculator',
    purpose: 'Identify a number sequence rule and calculate any term or partial sum',
    seoTitle: 'Nth Term Calculator | Find Sequence Rules & Sums',
    seoDescription:
      'Find the nth term and sum of arithmetic, geometric, and quadratic sequences. Enter a number pattern or its parameters to see the formula and steps.',
  },
  {
    id: 'image-website-compressor',
    title: 'Image & Website Asset Compressor',
    description:
      'Compress images for email, forms, and websites, plus minify HTML, CSS, and JavaScript locally in your browser.',
    category: 'Image & media',
    icon: '🖼️',
    href: '/tools/image-website-compressor/',
    component: 'ImageWebsiteCompressor',
    purpose: 'Website compressor for email images, WhatsApp display pictures, and web assets',
    seoTitle: 'Image Compressor for Email & Websites | ToolGearz',
    seoDescription:
      'Compress images for email, websites, and upload limits with WebP, JPEG, PNG, resize presets, and target file-size controls. Free browser-based tool with no uploads.',
  },
  {
    id: 'urdu-message-rewriter-tone-editor',
    title: 'Urdu Message Rewriter & Tone Editor',
    description:
      'Rewrite Urdu and Roman Urdu messages in a polite, professional, friendly, or concise tone.',
    category: 'Text & Writing',
    icon: 'ا',
    href: '/tools/urdu-message-rewriter-tone-editor/',
    component: 'UrduMessageRewriterToneEditor',
    purpose: 'Urdu message rewriter and tone editor for polishing Urdu or Roman Urdu messages',
    seoTitle: 'Roman Urdu Message Rewriter & Tone Editor | ToolGearz',
    seoDescription:
      'Rewrite WhatsApp replies and client messages in Urdu or Roman Urdu with polite, professional, friendly, or concise tone options. Free, private browser tool—no uploads.',
  },
  {
    id: 'text-hash-html-entities-converter',
    title: 'Text Hash & HTML Entity Converter',
    description:
      'Generate SHA text hashes or encode and decode HTML entities in one free, private browser tool.',
    category: 'Developer & Code',
    icon: '🔣',
    href: '/tools/text-hash-html-entities-converter/',
    component: 'TextHashHtmlEntitiesTool',
    purpose: 'Hash text or convert text to HTML entities; cryptographic hashes are one-way and cannot be decoded into text',
    seoTitle: 'Online Text Hash Generator & HTML Entity Converter | ToolGearz',
    seoDescription:
      'Generate SHA-256, SHA-512, SHA-384, or SHA-1 text hashes, then encode or decode HTML entities in one free browser tool. No uploads; named, decimal, and hex formats.',
  },
  {
    id: 'freight-rate-per-mile-calculator',
    title: 'Freight Rate Per Mile & Load Profit Calculator',
    description:
      'Calculate all-in rate per mile, fuel cost, deadhead impact, breakeven rate, and net profit for trucking loads.',
    category: 'Moving & travel',
    icon: '🚚',
    href: '/tools/freight-rate-per-mile-calculator/',
    component: 'freight-rate-per-mile-calculator',
    purpose: 'Calculate trucking fuel costs, cost per mile, and freight load profitability',
  },
  {
    id: 'semi-truck-fuel-cost-calculator',
    title: 'Semi Truck Fuel Cost & Surcharge Calculator',
    description:
      'Estimate commercial truck fuel costs, freight fuel surcharges, and idling expenses.',
    category: 'Moving & travel',
    icon: '🚛',
    href: '/tools/semi-truck-fuel-cost-calculator/',
  },
  {
    id: 'moving-truck-fuel-cost-calculator',
    title: 'Moving Truck Fuel Cost Calculator',
    description: 'Estimate fuel costs for U-Haul, Penske, and Budget trucks.',
    category: 'Moving & travel',
    icon: '⛽',
    href: '/tools/moving-truck-fuel-cost-calculator/',
  },
];
