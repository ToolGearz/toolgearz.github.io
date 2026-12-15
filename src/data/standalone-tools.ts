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
    id: 'shopify-markets-multi-currency-bundle-discount-profit-calculator',
    title: 'Free Online Shopify Markets Bundle Profit Calculator for Multi-Currency Discounts',
    description:
      'Estimate landed profit and margin for international Shopify bundle discounts after currency conversion, price rounding, payment fees, duties, and fulfillment costs.',
    category: 'E-commerce & business',
    icon: '🌐',
    href: '/tools/shopify-markets-multi-currency-bundle-discount-profit-calculator/',
    component: 'ShopifyMarketsBundleProfitCalculator',
    purpose: 'Calculate cross-border bundle profit, discount margin, and the minimum profitable order quantity',
    seoTitle: 'Free Online Shopify Markets Bundle Profit Calculator | Multi-Currency Discount Margin',
    seoDescription:
      'Use this free online Shopify Markets bundle profit calculator to estimate landed profit after exchange-rate buffers, currency rounding, cross-border payment fees, duty or VAT, and shipping. Compare discount tiers and find the minimum profitable bundle quantity.',
  },
  {
    id: 'free-online-trapezoidal-rule-integration-calculator-area-under-curve',
    title: 'Free Online Trapezoidal Rule Calculator for Definite Integrals',
    description:
      'Approximate a definite integral with the trapezoidal rule, compare subdivisions, and inspect the calculation steps.',
    category: 'Math & education',
    icon: '∫',
    href: '/tools/free-online-trapezoidal-rule-integration-calculator-area-under-curve/',
    component: 'TrapezoidalRuleCalculator',
    purpose: 'Estimate definite integrals and area under a curve using trapezoidal approximations',
    seoTitle: 'Free Online Trapezoidal Rule Calculator for Definite Integrals',
    seoDescription:
      'Calculate a definite integral with the composite trapezoidal rule. Enter a function, interval, and number of subintervals to estimate area under the curve and view the steps.',
  },
  {
    id: 'free-online-resolution-calculator-pixels-dpi-aspect-ratio',
    title: 'Free Online Resolution Calculator for Pixels, DPI & Aspect Ratio',
    description:
      'Calculate image and screen resolution, megapixels, aspect ratio, pixel density, and print dimensions.',
    category: 'Design & display',
    icon: 'px',
    href: '/tools/free-online-resolution-calculator-pixels-dpi-aspect-ratio/',
    component: 'ResolutionCalculator',
    purpose: 'Convert pixel dimensions into megapixels, aspect ratio, PPI, and physical print size',
    seoTitle: 'Free Online Resolution Calculator for Pixels, DPI & Aspect Ratio',
    seoDescription:
      'Use this free online resolution calculator to find megapixels, aspect ratio, screen size, PPI or DPI, and print dimensions from image pixel width and height.',
  },
  {
    id: 'free-online-ratio-test-calculator-for-series-convergence',
    title: 'Free Online Ratio Test Calculator for Series Convergence',
    description:
      'Apply the ratio test to a sequence of terms and determine whether an infinite series converges or diverges.',
    category: 'Math & education',
    icon: 'aₙ₊₁/aₙ',
    href: '/tools/free-online-ratio-test-calculator-for-series-convergence/',
    component: 'RatioTestCalculator',
    purpose: 'Evaluate the ratio test limit to assess absolute convergence or divergence of a series',
    seoTitle: 'Free Online Ratio Test Calculator for Series Convergence',
    seoDescription:
      'Check an infinite series with the ratio test. Calculate the term ratio and limit, then see whether the test indicates absolute convergence, divergence, or is inconclusive.',
  },
  {
    id: 'free-online-power-series-radius-and-interval-convergence-calculator',
    title: 'Free Online Power Series Calculator for Radius & Interval of Convergence',
    description:
      'Analyze a power series to find its radius and interval of convergence and check endpoint behavior.',
    category: 'Math & education',
    icon: 'Σ',
    href: '/tools/free-online-power-series-radius-and-interval-convergence-calculator/',
    component: 'PowerSeriesCalculator',
    purpose: 'Find a power series radius and interval of convergence, including endpoint checks',
    seoTitle: 'Free Online Power Series Calculator for Radius & Interval of Convergence',
    seoDescription:
      'Calculate the radius and interval of convergence for a power series, test its endpoints, and review the ratio-test steps with this free online calculator.',
  },
  {
    id: 'free-online-population-variance-and-standard-deviation-calculator',
    title: 'Free Online Population Variance & Standard Deviation Calculator',
    description:
      'Calculate population variance, standard deviation, mean, and related summary statistics from a data set.',
    category: 'Math & statistics',
    icon: 'σ²',
    href: '/tools/free-online-population-variance-and-standard-deviation-calculator/',
    component: 'PopulationVarianceCalculator',
    purpose: 'Calculate population variance and standard deviation from all values in a data set',
    seoTitle: 'Free Online Population Variance and Standard Deviation Calculator',
    seoDescription:
      'Find population variance, population standard deviation, mean, and deviations for a list of values. Enter a full data set for a clear, step-by-step calculation.',
  },
  {
    id: 'free-online-parabola-equation-graph-vertex-and-focus-calculator',
    title: 'Free Online Parabola Calculator for Equation, Graph, Vertex & Focus',
    description:
      'Analyze a parabola equation and calculate its vertex, focus, directrix, axis of symmetry, and graph.',
    category: 'Math & education',
    icon: 'y²',
    href: '/tools/free-online-parabola-equation-graph-vertex-and-focus-calculator/',
    component: 'ParabolaCalculator',
    purpose: 'Find and graph a parabola’s vertex, focus, directrix, and axis of symmetry',
    seoTitle: 'Free Online Parabola Calculator for Equation, Vertex & Focus',
    seoDescription:
      'Calculate a parabola’s vertex, focus, directrix, axis of symmetry, and key graph features from its equation with this free online conic calculator.',
  },
  {
    id: 'free-online-projectile-motion-calculator-for-range-height-flight-time',
    title: 'Free Online Projectile Motion Calculator for Range, Height & Flight Time',
    description:
      'Calculate projectile trajectory, maximum height, flight time, and horizontal range from launch speed and angle.',
    category: 'Physics & education',
    icon: '↗',
    href: '/tools/free-online-projectile-motion-calculator-for-range-height-flight-time/',
    component: 'ProjectileMotionCalculator',
    purpose: 'Find projectile motion range, peak height, and time in flight from launch conditions',
    seoTitle: 'Free Online Projectile Motion Calculator for Range, Height & Flight Time',
    seoDescription:
      'Use this free online projectile motion calculator to find horizontal range, maximum height, and flight time from launch velocity, angle, and gravity.',
  },
  {
    id: 'free-online-step-by-step-algebra-equation-solver',
    title: 'Free Online Step-by-Step Algebra Equation Solver',
    description:
      'Solve linear and quadratic equations and linear inequalities with a clear, step-by-step explanation.',
    category: 'Math & education',
    icon: 'x=',
    href: '/tools/free-online-step-by-step-algebra-equation-solver/',
    component: 'MathpapaCalculator',
    purpose: 'Solve algebra equations and inequalities step by step, with root and solution checks',
    seoTitle: 'Free Online Algebra Equation Solver with Step-by-Step Solutions',
    seoDescription:
      'Solve linear equations, quadratic equations, and inequalities online with clear steps, exact roots, and answer verification in this free algebra calculator.',
  },
  {
    id: 'free-online-maclaurin-series-expansion-calculator',
    title: 'Free Online Maclaurin Series Expansion Calculator',
    description:
      'Find Maclaurin polynomial expansions and approximate function values using Taylor series centered at zero.',
    category: 'Math & education',
    icon: 'Σ',
    href: '/tools/free-online-maclaurin-series-expansion-calculator/',
    component: 'MaclaurinSeriesCalculator',
    purpose: 'Expand common functions as Maclaurin polynomials and inspect approximation terms',
    seoTitle: 'Free Online Maclaurin Series Calculator for Polynomial Expansion',
    seoDescription:
      'Calculate Maclaurin series expansions for common functions, view polynomial terms, and estimate function values with this free online series calculator.',
  },
  {
    id: 'free-online-square-meter-area-calculator-for-flooring-and-material-cost',
    title: 'Free Online Square Meter Area Calculator for Flooring & Material Cost',
    description:
      'Calculate area in square meters for multiple rooms or zones, add a material waste allowance, and estimate project costs.',
    category: 'Home & construction',
    icon: 'm²',
    href: '/tools/free-online-square-meter-area-calculator-for-flooring-and-material-cost/',
    component: 'M2Calculator',
    purpose: 'Calculate square meter floor area, material allowance, unit conversions, and estimated cost',
    seoTitle: 'Free Online M2 Calculator for Square Meter Area & Flooring Cost',
    seoDescription:
      'Use this free online m2 calculator to measure room and floor area in square meters, add tile or flooring waste, convert units, and estimate material cost.',
  },
  {
    id: 'free-online-log-base-2-calculator-for-binary-logarithms',
    title: 'Free Online Log Base 2 Calculator for Binary Logarithms',
    description:
      'Calculate the base-2 logarithm of a positive number and review the equivalent exponential relationship.',
    category: 'Math & education',
    icon: 'log₂',
    href: '/tools/free-online-log-base-2-calculator-for-binary-logarithms/',
    component: 'Log2Calculator',
    purpose: 'Find log₂(x) and see the power of two represented by the result',
    seoTitle: 'Free Online Log Base 2 Calculator | Calculate log₂(x)',
    seoDescription:
      'Calculate log base 2 online for any positive input. Find the binary logarithm, power-of-two relationship, and step-by-step result with this free calculator.',
  },
  {
    id: 'free-online-linear-programming-optimization-calculator',
    title: 'Free Online Linear Programming Optimization Calculator',
    description:
      'Optimize a linear objective function subject to constraints and inspect feasible regions and solution steps.',
    category: 'Math & education',
    icon: 'LP',
    href: '/tools/free-online-linear-programming-optimization-calculator/',
    component: 'LinearProgrammingCalculator',
    purpose: 'Maximize or minimize a linear objective under entered constraints',
    seoTitle: 'Free Online Linear Programming Calculator for Optimization',
    seoDescription:
      'Solve linear programming optimization problems online. Enter an objective function and constraints to find feasible solutions and the maximum or minimum value.',
  },
  {
    id: 'free-online-hyperbola-equation-and-graph-calculator',
    title: 'Free Online Hyperbola Equation and Graph Calculator',
    description:
      'Analyze a hyperbola equation and calculate its center, vertices, foci, asymptotes, and graph features.',
    category: 'Math & education',
    icon: '𝒙²',
    href: '/tools/free-online-hyperbola-equation-and-graph-calculator/',
    component: 'HyperbolaCalculator',
    purpose: 'Find and visualize a hyperbola center, vertices, foci, and asymptotes',
    seoTitle: 'Free Online Hyperbola Calculator for Equation, Foci & Graph',
    seoDescription:
      'Calculate hyperbola center, vertices, foci, asymptotes, and key graph properties from its equation with this free online conic-section calculator.',
  },
  {
    id: 'free-online-gram-schmidt-orthogonalization-calculator',
    title: 'Free Online Gram-Schmidt Orthogonalization Calculator',
    description:
      'Apply the Gram-Schmidt process to vectors to find an orthogonal or orthonormal basis with step-by-step working.',
    category: 'Math & education',
    icon: '⊥',
    href: '/tools/free-online-gram-schmidt-orthogonalization-calculator/',
    component: 'GramSchmidtCalculator',
    purpose: 'Orthogonalize vectors and construct an orthonormal basis using Gram-Schmidt',
    seoTitle: 'Free Online Gram-Schmidt Calculator for Orthogonal Vectors',
    seoDescription:
      'Use this free online Gram-Schmidt calculator to orthogonalize vectors, find an orthonormal basis, and inspect projection steps and vector calculations.',
  },
  {
    id: 'free-pdf-editor-online-private-secure-editing',
    title: 'Free PDF Editor Online | Private & Secure PDF Editing',
    description:
      'Edit PDF text, add annotations and watermarks, convert images to PDF, and export Word-compatible documents. Files are processed locally in your browser.',
    category: 'Documents & PDF',
    icon: 'PDF',
    href: '/tools/free-pdf-editor-online-private-secure-editing/',
    component: 'FreeOnlinePdfEditor',
    purpose: 'Edit PDF text, add stamps or watermarks, and convert images or text to PDF privately in your browser',
    seoTitle: 'Free PDF Editor Online | Private & Secure PDF Editing Tool',
    seoDescription:
      'Use this free PDF editor online to add text, stamps, headers, footers, and watermarks, convert JPG to PDF, and export Word-compatible files. Documents stay in your browser and are not uploaded.',
  },
  {
    id: 'free-percentage-to-gpa-calculator-online-private-gpa-conversion',
    title: 'Free Percentage to GPA Calculator Online | Private Grade Conversion',
    description:
      'Convert a percentage grade to GPA across common 4.0, 4.3, and weighted 5.0 grading scales. Calculations run in your browser.',
    category: 'Education & careers',
    icon: 'GPA',
    href: '/tools/free-percentage-to-gpa-calculator-online-private-gpa-conversion/',
    component: 'PercentageToGpaCalculator',
    purpose: 'Convert percentage grades to GPA and compare common grading scales safely in your browser',
    seoTitle: 'Free Percentage to GPA Calculator Online | Private Grade Conversion',
    seoDescription:
      'Safely convert percentage grades to GPA online using 4.0, 4.3, or weighted 5.0 scales. Compare letter grades and calculate credit-weighted GPA in your browser.',
  },
  {
    id: 'free-gradient-calculator-online-slope-rise-over-run-private',
    title: 'Free Gradient Calculator Online | Slope and Rise Over Run',
    description:
      'Calculate gradient from two points, rise over run, terrain slope, or a two-variable function. Results are calculated in your browser.',
    category: 'Math & education',
    icon: '∇',
    href: '/tools/free-gradient-calculator-online-slope-rise-over-run-private/',
    component: 'GradientCalculator',
    purpose: 'Find slope, gradient percentage, rise over run, or a function gradient locally',
    seoTitle: 'Free Gradient Calculator Online | Slope and Rise Over Run',
    seoDescription:
      'Calculate gradient from two points, rise over run, slope percentage, or a function vector. A free online calculator that processes your values in your browser.',
  },
  {
    id: 'free-geometric-sequence-calculator-online-nth-term-sum-private',
    title: 'Free Geometric Sequence Calculator Online | Nth Term and Sum',
    description:
      'Find a geometric sequence nth term, finite sum, common ratio, or convergent infinite sum with in-browser calculations.',
    category: 'Math & education',
    icon: 'aₙ',
    href: '/tools/free-geometric-sequence-calculator-online-nth-term-sum-private/',
    component: 'GeometricSequenceCalculator',
    purpose: 'Calculate geometric sequence terms, sums, and convergence from the common ratio',
    seoTitle: 'Free Geometric Sequence Calculator Online | Nth Term and Sum',
    seoDescription:
      'Find the nth term, common ratio, finite sum, and infinite sum of a geometric sequence. Check convergence with this free online browser calculator.',
  },
  {
    id: 'free-fourier-series-calculator-online-waveform-analysis-private',
    title: 'Free Fourier Series Calculator Online | Waveform Analysis',
    description:
      'Analyze Fourier series for common waveforms, compare harmonic approximations, and inspect coefficients in your browser.',
    category: 'Math & education',
    icon: '∿',
    href: '/tools/free-fourier-series-calculator-online-waveform-analysis-private/',
    component: 'FourierSeriesCalculator',
    purpose: 'Calculate Fourier coefficients and approximate square, sawtooth, triangle, and half-wave signals',
    seoTitle: 'Free Fourier Series Calculator Online | Waveform Analysis',
    seoDescription:
      'Calculate Fourier series coefficients and waveform approximations for square, sawtooth, triangle, and half-wave signals. Explore harmonics with a free online calculator.',
  },
  {
    id: 'free-fibonacci-calculator-online-sequence-golden-ratio-private',
    title: 'Free Fibonacci Calculator Online | Sequence and Golden Ratio',
    description:
      'Calculate Fibonacci and custom-seed sequence numbers, neighboring terms, sums, and golden-ratio convergence in your browser.',
    category: 'Math & education',
    icon: 'φ',
    href: '/tools/free-fibonacci-calculator-online-sequence-golden-ratio-private/',
    component: 'FibonacciCalculator',
    purpose: 'Find Fibonacci sequence numbers, cumulative sums, and golden-ratio convergence',
    seoTitle: 'Free Fibonacci Calculator Online | Sequence and Golden Ratio',
    seoDescription:
      'Calculate Fibonacci numbers, previous and next terms, sequence sums, and golden-ratio convergence. Supports custom seeds with private in-browser calculations.',
  },
  {
    id: 'reduced-echelon-form-calculator',
    title: 'Reduced Echelon Form Calculator',
    description:
      'Convert a matrix to reduced row echelon form using Gauss-Jordan elimination and review each row operation.',
    category: 'Math & education',
    icon: '▦',
    href: '/tools/reduced-echelon-form-calculator/',
    component: 'ReducedEchelonFormCalculator',
    purpose: 'Find the reduced row echelon form (RREF) of a matrix and inspect the solution steps',
    seoTitle: 'Reduced Echelon Form Calculator | RREF Matrix Solver',
    seoDescription:
      'Calculate the reduced row echelon form of 2×2, 2×3, 3×3, and 3×4 matrices. Follow Gauss-Jordan row operations, pivots, rank, and consistency.',
  },
  {
    id: 'probability-distribution-calculator',
    title: 'Probability Distribution Calculator',
    description:
      'Calculate probabilities and statistics for binomial, Poisson, and normal distributions.',
    category: 'Math & education',
    icon: 'P(x)',
    href: '/tools/probability-distribution-calculator/',
    component: 'ProbabilityDistributionCalculator',
    purpose: 'Find probability values, cumulative probabilities, mean, variance, and standard deviation',
    seoTitle: 'Probability Distribution Calculator | Binomial, Poisson & Normal',
    seoDescription:
      'Calculate binomial, Poisson, and normal distribution probabilities, including P(X = k), cumulative probability, mean, variance, and standard deviation.',
  },
  {
    id: 'dividend-tax-calculator',
    title: 'Dividend Tax Calculator',
    description:
      'Estimate US tax on qualified and ordinary dividends, with federal brackets, state tax, and optional NIIT.',
    category: 'Finance & tax',
    icon: '$',
    href: '/tools/dividend-tax-calculator/',
    component: 'DividendTaxCalculator',
    purpose: 'Estimate federal and state taxes on qualified and ordinary dividend income',
    seoTitle: 'Dividend Tax Calculator | Qualified Dividends & NIIT',
    seoDescription:
      'Estimate US tax on qualified and ordinary dividends using 2025 federal brackets, filing status, state tax, and optional Net Investment Income Tax.',
  },
  {
    id: 'discriminant-calculator',
    title: 'Discriminant Calculator',
    description:
      'Calculate the discriminant of a quadratic equation and determine the nature of its roots.',
    category: 'Math & education',
    icon: 'Δ',
    href: '/tools/discriminant-calculator/',
    component: 'DiscriminantCalculator',
    purpose: 'Calculate Δ = b² − 4ac to classify quadratic roots as real or complex',
    seoTitle: 'Discriminant Calculator | Quadratic Roots & Formula',
    seoDescription:
      'Find the discriminant of ax² + bx + c and classify its roots as distinct real, repeated, or complex. Includes roots, vertex, and calculation steps.',
  },
  {
    id: 'critical-point-calculator',
    title: 'Critical Point Calculator',
    description:
      'Find and classify critical points of cubic, quadratic, linear, and constant polynomial functions.',
    category: 'Math & education',
    icon: 'f′(x)',
    href: '/tools/critical-point-calculator/',
    component: 'CriticalPointCalculator',
    purpose: 'Find local maxima, minima, and stationary inflection points of a polynomial',
    seoTitle: 'Critical Point Calculator | Find Local Maxima & Minima',
    seoDescription:
      'Find critical points of a polynomial by solving f′(x) = 0. Calculate coordinates, classify local maxima and minima, and view derivative steps.',
  },
  {
    id: 'binary-addition-calculator',
    title: 'Binary Addition Calculator',
    description:
      'Add binary numbers online and view the result with a clear step-by-step calculation.',
    category: 'Math & education',
    icon: '01+',
    href: '/tools/binary-addition-calculator/',
    component: 'BinaryAdditionCalculator',
    purpose: 'Add binary numbers and check each place-value carry',
    seoTitle: 'Binary Addition Calculator | Add Binary Numbers Online',
    seoDescription:
      'Use this free binary addition calculator to add two binary numbers, see the result, and follow the carry steps.',
  },
  {
    id: 'age-calculator-by-year',
    title: 'Age Calculator By Year',
    description:
      'Calculate age from a birth year or exact date for a selected year, including birthdays and leap years.',
    category: 'Health & everyday',
    icon: '🎂',
    href: '/tools/age-calculator-by-year/',
    component: 'AgeCalculatorByYear',
    purpose: 'Find your age by birth year or exact date, and see your age in a target year',
    seoTitle: 'Age Calculator By Year | Calculate Age from Birth Year',
    seoDescription:
      'Calculate age by birth year or full date for any target year. Check birthdays, leap-year dates, and age milestones with this free age calculator.',
  },
  {
    id: 'coterminal-angle-calculator',
    title: 'Coterminal Angle Calculator',
    description:
      'Find positive and negative coterminal angles in degrees or radians for any given angle.',
    category: 'Math & education',
    icon: '∠',
    href: '/tools/coterminal-angle-calculator/',
    component: 'CoterminalAngleCalculator',
    purpose: 'Calculate coterminal angles by adding or subtracting full rotations',
    seoTitle: 'Coterminal Angle Calculator | Degrees & Radians',
    seoDescription:
      'Find coterminal angles in degrees or radians, including positive and negative angles. Enter any angle and calculate equivalent rotations instantly.',
  },
  {
    id: 'total-surface-area-of-cylinder',
    title: 'Total Surface Area Of Cylinder',
    description:
      'Calculate the total surface area of a cylinder from its radius and height, with the formula and working.',
    category: 'Math & education',
    icon: '◉',
    href: '/tools/total-surface-area-of-cylinder/',
    component: 'TotalSurfaceAreaOfCylinder',
    purpose: 'Find the curved and total surface area of a cylinder',
    seoTitle: 'Total Surface Area of a Cylinder Calculator | Formula & Steps',
    seoDescription:
      'Calculate the total surface area of a cylinder using its radius and height. See the curved surface area, circular ends, formula, and result.',
  },
  {
    id: 'binary-subtraction-calculator',
    title: 'Binary Subtraction Calculator',
    description:
      'Subtract one binary number from another and inspect the result and borrowing steps.',
    category: 'Math & education',
    icon: '01−',
    href: '/tools/binary-subtraction-calculator/',
    component: 'BinarySubtractionCalculator',
    purpose: 'Subtract binary numbers and follow the borrowing between digits',
    seoTitle: 'Binary Subtraction Calculator | Subtract Binary Numbers',
    seoDescription:
      'Subtract binary numbers online with this free calculator. Enter two base-2 values and view the difference with clear borrowing steps.',
  },
  {
    id: 'binomial-expansion-calculator',
    title: 'Binomial Expansion Calculator',
    description:
      'Expand binomial expressions and display the resulting polynomial and working.',
    category: 'Math & education',
    icon: '(x+y)',
    href: '/tools/binomial-expansion-calculator/',
    component: 'BinomialExpansionCalculator',
    purpose: 'Expand a binomial expression using the binomial theorem',
    seoTitle: 'Binomial Expansion Calculator | Expand Binomial Expressions',
    seoDescription:
      'Expand powers of binomial expressions with this free calculator. Get the polynomial expansion and follow the binomial theorem terms.',
  },
  {
    id: 'checksum-calculator',
    title: 'Checksum Calculator',
    description:
      'Calculate common checksums and check digits from text, hexadecimal bytes, or decimal byte data.',
    category: 'Developer & data tools',
    icon: '✓',
    href: '/tools/checksum-calculator/',
    component: 'ChecksumCalculator',
    purpose: 'Generate or validate checksums, CRC values, and Luhn check digits',
    seoTitle: 'Checksum Calculator | CRC, Modbus & Luhn Check Digits',
    seoDescription:
      'Calculate CRC-16 Modbus, CRC-16 CCITT, CRC-32, and Luhn check digits from text or byte data. Verify data integrity with a free checksum tool.',
  },
  {
    id: 'convergence-calculator',
    title: 'Convergence Calculator',
    description:
      'Analyze common sequences and infinite series to determine convergence, divergence, and sums where applicable.',
    category: 'Math & education',
    icon: '∑',
    href: '/tools/convergence-calculator/',
    component: 'ConvergenceCalculator',
    purpose: 'Test common sequences and series for convergence or divergence',
    seoTitle: 'Convergence Calculator | Test Sequences & Series',
    seoDescription:
      'Check whether geometric, p-series, alternating, and custom sequences or infinite series converge or diverge. View the test and explanation.',
  },
  {
    id: 'interval-of-convergence-calculator',
    title: 'Interval Of Convergence Calculator',
    description:
      'Find the radius and interval of convergence for common power series, including endpoint checks.',
    category: 'Math & education',
    icon: '∞',
    href: '/tools/interval-of-convergence-calculator/',
    component: 'IntervalOfConvergenceCalculator',
    purpose: 'Find a power series radius and interval of convergence with endpoint results',
    seoTitle: 'Interval of Convergence Calculator | Radius & Endpoints',
    seoDescription:
      'Calculate the radius and interval of convergence for common power series. Check endpoint behavior and see interval notation with this free tool.',
  },
  {
    id: 'series-convergence-calculator',
    title: 'Series Convergence Calculator',
    description:
      'Test geometric, p-series, alternating, telescoping, and custom infinite series for convergence.',
    category: 'Math & education',
    icon: 'Σ',
    href: '/tools/series-convergence-calculator/',
    component: 'SeriesConvergenceCalculator',
    purpose: 'Check whether an infinite series converges absolutely, conditionally, or diverges',
    seoTitle: 'Series Convergence Calculator | Infinite Series Tests',
    seoDescription:
      'Analyze geometric, p-series, alternating, telescoping, and custom infinite series. Determine absolute or conditional convergence, divergence, and sums when available.',
  },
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
