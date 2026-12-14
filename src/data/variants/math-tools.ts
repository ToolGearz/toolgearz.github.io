export interface MathToolVariant {
  slug: string;
  toolId: string;
  title: string;
  seoTitle: string;
  description: string;
  purpose: string;
  intro: string;
  steps: [string, string, string];
}

export const mathToolVariants: MathToolVariant[] = [
  {
    slug: 'free-online-composite-trapezoidal-rule-integration-calculator',
    toolId: 'free-online-trapezoidal-rule-integration-calculator-area-under-curve',
    title: 'Free Online Composite Trapezoidal Rule Calculator',
    seoTitle: 'Free Online Composite Trapezoidal Rule Calculator | Integral Approximation',
    description:
      'Approximate a definite integral with the composite trapezoidal rule by dividing the interval into equal subintervals.',
    purpose: 'Estimate a definite integral with multiple trapezoids and compare the numerical result',
    intro:
      'The composite trapezoidal rule divides an integration interval into equal-width sections, estimates the curve with a straight line in each section, and adds the trapezoid areas. Use the calculator below to enter a function, interval endpoints, and subdivision count. More subdivisions can improve an estimate for a smooth function, but the result remains a numerical approximation.',
    steps: [
      'Enter the function f(x) and the lower and upper integration limits.',
      'Choose the number of equal subintervals; each width is the interval length divided by that count.',
      'Compare the approximation and trace with an exact value or a higher-accuracy method when available.',
    ],
  },
  {
    slug: 'free-online-trapezoidal-rule-definite-integral-approximation-calculator',
    toolId: 'free-online-trapezoidal-rule-integration-calculator-area-under-curve',
    title: 'Free Online Trapezoidal Rule Calculator for Definite Integrals',
    seoTitle: 'Free Online Trapezoidal Rule Calculator for Definite Integral Approximation',
    description:
      'Estimate the signed area of a definite integral with the trapezoidal rule and inspect sample points and calculation steps.',
    purpose: 'Approximate the signed area under a curve between two chosen x-values',
    intro:
      'A definite integral measures signed area, so parts of a curve below the x-axis contribute negative values. This trapezoidal-rule page is useful for estimating an integral when a closed-form antiderivative is inconvenient. Enter the function and bounds, then inspect the sampled heights and accumulated trapezoid areas rather than interpreting the result as an exact answer.',
    steps: [
      'Set the function and the interval [a, b] that you want to integrate.',
      'Increase the number of trapezoids to sample the curve more finely.',
      'Review the signed estimate and check whether the curve crosses the x-axis inside the interval.',
    ],
  },
  {
    slug: 'free-online-screen-resolution-and-ppi-calculator',
    toolId: 'free-online-resolution-calculator-pixels-dpi-aspect-ratio',
    title: 'Free Online Screen Resolution and PPI Calculator',
    seoTitle: 'Free Online Screen Resolution Calculator | Pixel Density and PPI',
    description:
      'Calculate screen pixel density, megapixels, aspect ratio, and approximate display dimensions from resolution.',
    purpose: 'Convert a screen’s pixel resolution and diagonal size into PPI and display dimensions',
    intro:
      'Pixel dimensions alone do not determine how sharp a display looks; pixel density also depends on the physical diagonal. Use this screen-resolution variant to compare a resolution such as Full HD or 4K at a selected monitor size. The calculator also reports aspect ratio and pixel count, which are useful when checking display formats or comparing screens.',
    steps: [
      'Enter the display width and height in pixels.',
      'Choose the diagonal-size mode and provide the screen’s physical diagonal.',
      'Compare the calculated PPI, aspect ratio, and megapixel count across display sizes.',
    ],
  },
  {
    slug: 'free-online-print-resolution-dpi-and-pixel-size-calculator',
    toolId: 'free-online-resolution-calculator-pixels-dpi-aspect-ratio',
    title: 'Free Online Print Resolution DPI and Pixel Size Calculator',
    seoTitle: 'Free Online Print Resolution Calculator | DPI, Pixels and Print Size',
    description:
      'Estimate print dimensions and DPI from an image’s pixel width and height and the intended physical page size.',
    purpose: 'Estimate image DPI and physical print dimensions from pixel dimensions',
    intro:
      'For print, pixel dimensions need to be considered alongside the intended paper size. A larger print from the same image uses fewer pixels per inch; a smaller print uses more. Enter the source pixel dimensions and the print width and height to estimate pixel density, then confirm the printer or publisher’s own resolution requirements before production.',
    steps: [
      'Enter the image width and height in pixels.',
      'Select print-dimension mode and set the intended width and height in inches.',
      'Check the resulting DPI/PPI and compare it with the print provider’s specifications.',
    ],
  },
  {
    slug: 'free-online-ratio-test-convergence-divergence-calculator',
    toolId: 'free-online-ratio-test-calculator-for-series-convergence',
    title: 'Free Online Ratio Test Calculator for Convergence or Divergence',
    seoTitle: 'Free Online Ratio Test Calculator | Series Convergence or Divergence',
    description:
      'Use the ratio test limit to assess whether a series converges absolutely, diverges, or needs another test.',
    purpose: 'Classify a series from the limiting ratio of consecutive term magnitudes',
    intro:
      'The ratio test compares the magnitude of consecutive terms. If the limit is less than one, the series converges absolutely; if it is greater than one, the series diverges. A limit equal to one is inconclusive, so a different test may be needed. Enter a supported term sequence in the calculator and use the verdict with its stated assumptions.',
    steps: [
      'Identify the nth term aₙ of the series.',
      'Form the ratio |aₙ₊₁ / aₙ| and evaluate its limit as n approaches infinity.',
      'Interpret a limit below one, above one, or equal to one using the ratio-test cases.',
    ],
  },
  {
    slug: 'free-online-ratio-test-limit-for-infinite-series-calculator',
    toolId: 'free-online-ratio-test-calculator-for-series-convergence',
    title: 'Free Online Ratio Test Limit Calculator for Infinite Series',
    seoTitle: 'Free Online Ratio Test Limit Calculator for Infinite Series',
    description:
      'Calculate and interpret the consecutive-term ratio limit for common infinite series, including factorial and exponential terms.',
    purpose: 'Evaluate a series ratio limit and determine when the ratio test is inconclusive',
    intro:
      'Factorials, exponentials, and products of powers often simplify after dividing consecutive terms. This variant focuses on that ratio-limit step and its meaning for an infinite series. The ratio test does not settle every case: when the limiting ratio is exactly one, it gives no conclusion, and you should select another appropriate convergence test.',
    steps: [
      'Write the current term and the next term of the series.',
      'Simplify their absolute-value ratio before taking the limit.',
      'Use the limit to assess absolute convergence, divergence, or an inconclusive case.',
    ],
  },
  {
    slug: 'free-online-power-series-radius-of-convergence-calculator',
    toolId: 'free-online-power-series-radius-and-interval-convergence-calculator',
    title: 'Free Online Power Series Radius of Convergence Calculator',
    seoTitle: 'Free Online Power Series Radius of Convergence Calculator',
    description:
      'Find the radius of convergence for common power series and understand the ratio-test boundary.',
    purpose: 'Calculate how far a power series converges from its center',
    intro:
      'The radius of convergence describes the distance from a power series center within which the series converges. At points strictly inside the radius it converges, and outside it diverges; the two boundary points must be tested separately. Use the calculator to evaluate common power-series forms and inspect the radius result and reasoning.',
    steps: [
      'Identify the series center and its coefficient pattern.',
      'Apply the ratio test to find the distance boundary where the limiting ratio equals one.',
      'Report the radius separately from the endpoint behavior.',
    ],
  },
  {
    slug: 'free-online-power-series-interval-and-endpoint-convergence-calculator',
    toolId: 'free-online-power-series-radius-and-interval-convergence-calculator',
    title: 'Free Online Power Series Interval and Endpoint Calculator',
    seoTitle: 'Free Online Power Series Interval of Convergence Calculator | Endpoints',
    description:
      'Determine the interval of convergence for a power series and test both boundary endpoints.',
    purpose: 'Find interval notation for a power series after checking endpoint convergence',
    intro:
      'The radius gives an open interval around the center, but it does not determine whether either endpoint belongs in the final interval. Substitute each boundary value into the original series and use an appropriate convergence test. This page focuses on the complete interval answer, including open or closed endpoint notation.',
    steps: [
      'Find the center and radius to create the initial open interval.',
      'Substitute the left endpoint into the original series and test convergence.',
      'Repeat at the right endpoint, then write the final interval with correct brackets.',
    ],
  },
  {
    slug: 'free-online-population-variance-calculator-for-data-sets',
    toolId: 'free-online-population-variance-and-standard-deviation-calculator',
    title: 'Free Online Population Variance Calculator for Data Sets',
    seoTitle: 'Free Online Population Variance Calculator | Data Set Formula',
    description:
      'Calculate the mean and population variance when your data set includes the full population being measured.',
    purpose: 'Find population variance by averaging squared deviations across all data values',
    intro:
      'Population variance describes spread when the entered values represent the entire population of interest. It is calculated by averaging squared deviations from the population mean, dividing by N rather than N − 1. Use this variant only when your list is the complete group; a sample requires a sample-variance calculation and a different denominator.',
    steps: [
      'Enter every value in the full population data set.',
      'Calculate the population mean and each value’s deviation from that mean.',
      'Square the deviations and divide their sum by the number of population values.',
    ],
  },
  {
    slug: 'free-online-population-standard-deviation-calculator-with-steps',
    toolId: 'free-online-population-variance-and-standard-deviation-calculator',
    title: 'Free Online Population Standard Deviation Calculator with Steps',
    seoTitle: 'Free Online Population Standard Deviation Calculator | Formula and Steps',
    description:
      'Find population standard deviation by taking the square root of population variance for a complete data set.',
    purpose: 'Measure population spread in the original units using standard deviation',
    intro:
      'Population standard deviation is the square root of population variance, so its result uses the same units as the original data. It summarizes typical spread around the population mean but does not imply that every value lies within one standard deviation. Enter the full population, then review the mean, squared deviations, variance, and final square root.',
    steps: [
      'Enter the complete population values, not just a sample.',
      'Calculate the population variance using the mean squared deviation.',
      'Take the square root of variance to obtain standard deviation in the data’s units.',
    ],
  },
  {
    slug: 'free-online-parabola-vertex-form-calculator-and-graph',
    toolId: 'free-online-parabola-equation-graph-vertex-and-focus-calculator',
    title: 'Free Online Parabola Vertex Form Calculator and Graph',
    seoTitle: 'Free Online Parabola Vertex Form Calculator | Vertex and Graph',
    description:
      'Analyze a parabola in vertex form and identify its vertex, opening direction, axis of symmetry, and graph.',
    purpose: 'Read a parabola’s vertex and graph features from vertex-form parameters',
    intro:
      'Vertex form makes a parabola’s turning point and horizontal or vertical shift easier to read. The coefficient controls the opening direction and shape, while the shifted coordinates identify the vertex. Use the calculator’s vertex-form mode to inspect the graph and related conic features; verify the equation form before entering coefficients.',
    steps: [
      'Choose the vertex-form input mode and enter the equation parameters.',
      'Read the vertex and axis of symmetry from the calculated result.',
      'Use the graph and focus/directrix output to interpret the full parabola.',
    ],
  },
  {
    slug: 'free-online-parabola-focus-directrix-calculator',
    toolId: 'free-online-parabola-equation-graph-vertex-and-focus-calculator',
    title: 'Free Online Parabola Focus and Directrix Calculator',
    seoTitle: 'Free Online Parabola Focus and Directrix Calculator with Graph',
    description:
      'Calculate a parabola’s focus, directrix, vertex, and axis of symmetry from its equation.',
    purpose: 'Locate the focus and directrix and relate them to a parabola’s vertex',
    intro:
      'A parabola is the set of points equidistant from a focus and a directrix. Their positions depend on the vertex and the parabola’s orientation and focal parameter. Enter a supported parabola equation to calculate these features and view their relationship on the graph. Use consistent equation conventions when interpreting horizontal and vertical forms.',
    steps: [
      'Enter the parabola using the supported standard or vertex form.',
      'Identify the vertex and orientation before reading the focal distance.',
      'Check the calculated focus, directrix, and axis of symmetry against the graph.',
    ],
  },
];
