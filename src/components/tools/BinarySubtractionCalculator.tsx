import React, { useState, useMemo } from 'react';

interface BorrowStep {
  bitPosition: number;
  bitA: number;
  bitB: number;
  borrowIn: number;
  effectiveA: number;
  resultBit: number;
  borrowOut: number;
}

interface PresetScenario {
  label: string;
  description: string;
  binA: string;
  binB: string;
  bitWidth: 'auto' | '4' | '8' | '16';
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Standard Borrow',
    description: '10100 - 01101 (20 - 13 = 7)',
    binA: '10100',
    binB: '01101',
    bitWidth: 'auto',
  },
  {
    label: 'Cascading Zero Borrow',
    description: '10000 - 00011 (16 - 3 = 13)',
    binA: '10000',
    binB: '00011',
    bitWidth: 'auto',
  },
  {
    label: 'Negative Difference',
    description: '0101 - 1011 (5 - 11 = -6)',
    binA: '0101',
    binB: '1011',
    bitWidth: '4',
  },
  {
    label: '8-Bit Two’s Complement',
    description: '11001000 - 01011010 (200 - 90 = 110)',
    binA: '11001000',
    binB: '01011010',
    bitWidth: '8',
  },
];

function invertBits(bin: string): string {
  return bin
    .split('')
    .map((b) => (b === '1' ? '0' : '1'))
    .join('');
}

export default function BinarySubtractionCalculator() {
  const [inputA, setInputA] = useState<string>('10100');
  const [inputB, setInputB] = useState<string>('01101');
  const [bitWidth, setBitWidth] = useState<'auto' | '4' | '8' | '16'>('auto');
  const [methodTab, setMethodTab] = useState<'borrow' | 'twos'>('borrow');
  const [copied, setCopied] = useState<boolean>(false);

  const cleanA = inputA.replace(/\s+/g, '');
  const cleanB = inputB.replace(/\s+/g, '');
  const isValidA = /^[01]+$/.test(cleanA);
  const isValidB = /^[01]+$/.test(cleanB);

  const result = useMemo(() => {
    if (!isValidA || !isValidB) {
      return null;
    }

    const decA = BigInt('0b' + cleanA);
    const decB = BigInt('0b' + cleanB);
    const decDiff = decA - decB;
    const isNegative = decDiff < 0n;
    const absDiff = isNegative ? -decDiff : decDiff;

    const targetWidth =
      bitWidth === 'auto'
        ? Math.max(cleanA.length, cleanB.length)
        : Math.max(parseInt(bitWidth, 10), cleanA.length, cleanB.length);

    const paddedA = cleanA.padStart(targetWidth, '0');
    const paddedB = cleanB.padStart(targetWidth, '0');

    // Direct Borrow trace on (larger - smaller) so step-by-step borrow works cleanly
    const minuend = isNegative ? paddedB : paddedA;
    const subtrahend = isNegative ? paddedA : paddedB;

    const borrowSteps: BorrowStep[] = [];
    let borrow = 0;
    const magBits: number[] = [];

    for (let i = targetWidth - 1; i >= 0; i--) {
      const bitPos = targetWidth - 1 - i;
      const bA = minuend[i] === '1' ? 1 : 0;
      const bB = subtrahend[i] === '1' ? 1 : 0;

      const afterBorrow = bA - borrow;
      let nextBorrow = 0;
      let effective = afterBorrow;
      if (afterBorrow < bB) {
        effective += 2;
        nextBorrow = 1;
      }
      const resBit = effective - bB;

      borrowSteps.push({
        bitPosition: bitPos,
        bitA: bA,
        bitB: bB,
        borrowIn: borrow,
        effectiveA: effective,
        resultBit: resBit,
        borrowOut: nextBorrow,
      });

      magBits.unshift(resBit);
      borrow = nextBorrow;
    }

    // Two's complement method: A + (~B + 1) mod 2^targetWidth
    const onesCompB = invertBits(paddedB);
    const twosCompBVal = BigInt('0b' + onesCompB) + 1n;
    const modulus = 1n << BigInt(targetWidth);
    const twosCompB = (twosCompBVal % modulus).toString(2).padStart(targetWidth, '0');
    const rawTwosAdd = decA + (twosCompBVal % modulus);
    const carryOutTwos = rawTwosAdd >= modulus ? 1 : 0;
    const twosResultBits = (rawTwosAdd % modulus).toString(2).padStart(targetWidth, '0');

    const rawAbsBin = absDiff.toString(2);
    const signedBinDisplay = (isNegative ? '-' : '') + rawAbsBin;

    return {
      decA,
      decB,
      decDiff,
      isNegative,
      absDiff,
      rawAbsBin,
      signedBinDisplay,
      targetWidth,
      paddedA,
      paddedB,
      minuend,
      subtrahend,
      magBits: magBits.join(''),
      msbColumns: borrowSteps.slice().reverse(),
      lsbSteps: borrowSteps,
      onesCompB,
      twosCompB,
      carryOutTwos,
      twosResultBits,
      hexAbs: absDiff.toString(16).toUpperCase(),
      octAbs: absDiff.toString(8),
    };
  }, [cleanA, cleanB, isValidA, isValidB, bitWidth]);

  const applyPreset = (p: PresetScenario) => {
    setInputA(p.binA);
    setInputB(p.binB);
    setBitWidth(p.bitWidth);
  };

  const handleCopy = (val: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(val);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-10">
      {/* Interactive Calculator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Binary Subtraction Workspace (A − B)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Subtract two binary values with column-by-column borrow tracing and two’s complement addition steps.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Width:</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              {(['auto', '4', '8', '16'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setBitWidth(w)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    bitWidth === w
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {w === 'auto' ? 'Auto' : `${w}-bit`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-medium text-slate-500">
            Quick Examples
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
              >
                <div className="text-xs font-semibold text-slate-900">{p.label}</div>
                <div className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-slate-600">
                  {p.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Inputs */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5">
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="sub-a" className="text-sm font-semibold text-slate-800">
                Minuend (A)
              </label>
              {isValidA && (
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  Dec: {BigInt('0b' + cleanA).toString()}
                </span>
              )}
            </div>
            <input
              id="sub-a"
              type="text"
              value={inputA}
              onChange={(e) => setInputA(e.target.value)}
              spellCheck={false}
              className={`w-full rounded-lg border px-3.5 py-2.5 font-mono text-base tabular-nums outline-none transition-colors ${
                isValidA
                  ? 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15'
                  : 'border-rose-400 bg-rose-50 text-rose-900'
              }`}
            />
            {!isValidA && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                Enter binary digits (0 and 1) only.
              </p>
            )}
          </div>

          <div className="flex items-center justify-center lg:col-span-2">
            <button
              type="button"
              onClick={() => {
                setInputA(inputB);
                setInputB(inputA);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <span>Swap A / B</span>
            </button>
          </div>

          <div className="lg:col-span-5">
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="sub-b" className="text-sm font-semibold text-slate-800">
                Subtrahend (B)
              </label>
              {isValidB && (
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  Dec: {BigInt('0b' + cleanB).toString()}
                </span>
              )}
            </div>
            <input
              id="sub-b"
              type="text"
              value={inputB}
              onChange={(e) => setInputB(e.target.value)}
              spellCheck={false}
              className={`w-full rounded-lg border px-3.5 py-2.5 font-mono text-base tabular-nums outline-none transition-colors ${
                isValidB
                  ? 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15'
                  : 'border-rose-400 bg-rose-50 text-rose-900'
              }`}
            />
            {!isValidB && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                Enter binary digits (0 and 1) only.
              </p>
            )}
          </div>
        </div>

        {/* Result Output */}
        {result && (
          <div className="mt-8 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Binary Difference (A − B)
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-3">
                    <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 md:text-3xl">
                      {result.signedBinDisplay}
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-blue-700">
                      = {result.decDiff.toString()}₁₀
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(result.signedBinDisplay)}
                  className="whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  {copied ? 'Copied' : 'Copy Result'}
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">Decimal Check</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {result.decA.toString()} − {result.decB.toString()} ={' '}
                    {result.decDiff.toString()}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">
                    {result.targetWidth}-Bit Two’s Complement Pattern
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {result.twosResultBits}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">Magnitude in Hex / Octal</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {result.isNegative ? '-' : ''}0x{result.hexAbs} /{' '}
                    {result.isNegative ? '-' : ''}
                    {result.octAbs}₈
                  </div>
                </div>
              </div>
            </div>

            {/* Method Selector */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold text-slate-900">
                  Step-by-Step Subtraction Breakdown
                </h3>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setMethodTab('borrow')}
                    className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      methodTab === 'borrow'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Direct Borrow Method
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethodTab('twos')}
                    className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      methodTab === 'twos'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Two’s Complement Method
                  </button>
                </div>
              </div>

              {methodTab === 'borrow' ? (
                <div className="space-y-5">
                  {result.isNegative && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900">
                      Since A &lt; B ({result.decA.toString()} &lt; {result.decB.toString()}),
                      direct borrow evaluates −(B − A) by computing{' '}
                      <span className="font-mono font-semibold">
                        {result.minuend} − {result.subtrahend}
                      </span>{' '}
                      and attaching a negative sign.
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-center font-mono text-sm tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs text-slate-500">
                          <th className="py-2 pr-3 text-left font-sans font-medium">
                            Bit Weight
                          </th>
                          {result.msbColumns.map((col) => (
                            <th key={col.bitPosition} className="px-2 py-2 font-medium">
                              2^{col.bitPosition}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="text-blue-700">
                          <td className="py-1.5 pr-3 text-left font-sans text-xs font-medium text-slate-500">
                            Borrow Out / In
                          </td>
                          {result.msbColumns.map((col) => (
                            <td
                              key={`br-${col.bitPosition}`}
                              className={`px-2 py-1.5 ${
                                col.borrowIn === 1
                                  ? 'font-bold text-rose-600'
                                  : 'text-slate-300'
                              }`}
                            >
                              {col.borrowIn === 1 ? '-1' : '0'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-1.5 pr-3 text-left font-sans text-xs font-medium text-slate-500">
                            Minuend
                          </td>
                          {result.msbColumns.map((col) => (
                            <td
                              key={`ma-${col.bitPosition}`}
                              className="px-2 py-1.5 font-semibold text-slate-800"
                            >
                              {col.bitA}
                            </td>
                          ))}
                        </tr>
                        <tr className="border-b-2 border-slate-900">
                          <td className="py-1.5 pr-3 text-left font-sans text-xs font-medium text-slate-500">
                            − Subtrahend
                          </td>
                          {result.msbColumns.map((col) => (
                            <td
                              key={`mb-${col.bitPosition}`}
                              className="px-2 py-1.5 font-semibold text-slate-800"
                            >
                              {col.bitB}
                            </td>
                          ))}
                        </tr>
                        <tr className="bg-slate-50 font-bold text-slate-900">
                          <td className="py-2 pr-3 text-left font-sans text-xs font-semibold text-slate-700">
                            Difference
                          </td>
                          {result.msbColumns.map((col) => (
                            <td key={`mr-${col.bitPosition}`} className="px-2 py-2">
                              {col.resultBit}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="max-h-60 overflow-y-auto rounded-lg border border-slate-200">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-slate-600">
                        <tr className="border-b border-slate-200">
                          <th className="px-3 py-2 font-semibold">Column</th>
                          <th className="px-3 py-2 font-semibold">Start Bit − Borrow In</th>
                          <th className="px-3 py-2 font-semibold">Borrow Needed?</th>
                          <th className="px-3 py-2 font-semibold">Operation</th>
                          <th className="px-3 py-2 font-semibold">Result Bit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {result.lsbSteps.map((s) => (
                          <tr key={s.bitPosition} className="hover:bg-slate-50">
                            <td className="px-3 py-2 text-slate-600">
                              Bit {s.bitPosition}
                            </td>
                            <td className="px-3 py-2 text-slate-800">
                              {s.bitA} − {s.borrowIn} = {s.bitA - s.borrowIn}
                            </td>
                            <td className="px-3 py-2">
                              {s.borrowOut === 1 ? (
                                <span className="font-semibold text-rose-600">
                                  Yes (+2 borrowed)
                                </span>
                              ) : (
                                <span className="text-slate-400">No</span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-slate-800">
                              {s.effectiveA} − {s.bitB}
                            </td>
                            <td className="px-3 py-2 font-bold text-slate-900">
                              {s.resultBit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-sm">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <div className="text-xs font-semibold text-slate-500">
                        Step 1: One’s Complement of B (~B)
                      </div>
                      <div className="mt-1 font-mono text-sm font-bold tabular-nums text-slate-900">
                        {result.onesCompB}
                      </div>
                      <div className="mt-1 text-xs text-slate-600">
                        Invert every bit of {result.paddedB}.
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <div className="text-xs font-semibold text-slate-500">
                        Step 2: Two’s Complement (−B = ~B + 1)
                      </div>
                      <div className="mt-1 font-mono text-sm font-bold tabular-nums text-slate-900">
                        {result.twosCompB}
                      </div>
                      <div className="mt-1 text-xs text-slate-600">
                        Add 1 to the inverted bits.
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <div className="text-xs font-semibold text-slate-500">
                        Step 3: Add A + (−B)
                      </div>
                      <div className="mt-1 font-mono text-sm font-bold tabular-nums text-blue-700">
                        {result.twosResultBits}
                      </div>
                      <div className="mt-1 text-xs text-slate-600">
                        Carry-Out = {result.carryOutTwos}{' '}
                        {result.carryOutTwos === 1
                          ? '(discarded; non-negative result)'
                          : '(no carry; result is negative in two’s complement)'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive Search-Driven Guide (1,300+ Words) */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 md:p-10">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Is Binary Subtraction and How Do You Subtract Binary Numbers?
          </h2>
          <p>
            Binary subtraction computes the difference between two base-2 numbers (A − B) either directly by borrowing powers of two from left-hand columns or inside processors by adding the two’s complement of the subtrahend (A + ~B + 1). The four core single-bit rules are 0 − 0 = 0, 1 − 0 = 1, 1 − 1 = 0, and 0 − 1 = 1 with a borrow of 1 (worth 2) from the next higher bit column.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How Binary Subtraction Works Step by Step
          </h2>
          <p>
            Whether you are solving homework problems by hand using the borrow method or verifying low-level ALU instructions with two’s complement, both approaches always yield the exact same arithmetic difference. Understanding each step ensures you never lose track of cascading borrows across consecutive zeros or misinterpret negative results.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. The Direct Borrow Method (Paper-and-Pencil Approach)
          </h3>
          <p>
            First, pad both binary operands with leading zeros so they have equal bit lengths. Starting at Bit 0 on the right, subtract the lower bit from the upper bit. Whenever the upper bit is 0 and the lower bit is 1 (or an incoming borrow makes the effective upper bit −1), borrow 1 from the column immediately to the left. Because each column to the left has twice the place value of the current column, borrowing 1 adds 2 (10₂) to the current position. If the adjacent left column is a 0, it borrows from the next column left and becomes 1 after passing 2 down to the right—creating a clean ripple of ones just like borrowing across zeros in decimal subtraction turns 0s into 9s.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. The Two’s Complement Method (How CPUs Subtract)
          </h3>
          <p>
            Digital circuits avoid dedicated borrow gates by transforming subtraction A − B into addition A + (−B). Within a fixed bit width (such as 4, 8, or 16 bits), form the one’s complement of B by flipping every 0 to 1 and every 1 to 0, then add 1 to obtain the two’s complement (−B). Next, add A and (−B) using standard binary addition. If the addition generates a carry-out past the leftmost bit, discard that extra carry bit and read the remaining bits as a positive magnitude. If there is no carry-out, the result is negative and expressed in two’s complement form.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Handling Negative Differences When A Is Smaller Than B
          </h3>
          <p>
            If the subtrahend B is larger than the minuend A (for example, 5 − 11), direct borrowing runs off the left edge of the number. In human math, you compute −(B − A) by swapping the operands, subtracting the smaller value from the larger value, and placing a minus sign in front of the answer. In fixed-width signed computing, the two’s complement pattern directly encodes that negative integer without needing a separate minus symbol.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Binary Subtraction Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Standard Single-Borrow Subtraction (10100 − 01101)
          </h3>
          <p>
            Subtract 01101₂ (13₁₀) from 10100₂ (20₁₀). At Bit 0: 0 − 1 requires borrowing from Bit 1, which is 0, so Bit 1 borrows from Bit 2 (which becomes 0), turning Bit 1 into 1 and Bit 0 into 2; then 2 − 1 = 1. At Bit 1: 1 − 0 = 1. At Bit 2: the remaining 0 − 1 borrows from Bit 3 (0), which borrows from Bit 4 (becomes 0), leaving Bit 3 as 1 and Bit 2 as 2; 2 − 1 = 1. At Bit 3: 1 − 1 = 0. At Bit 4: 0 − 0 = 0. The result is 00111₂, which equals decimal 7 (20 − 13 = 7).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Cascading Borrow Across Four Zeros (10000 − 00011)
          </h3>
          <p>
            Consider 10000₂ (16₁₀) minus 00011₂ (3₁₀). Bit 0 needs to subtract 1 from 0, triggering a chain borrow all the way from Bit 4 (2⁴ = 16). Bit 4 drops from 1 to 0, intermediate Bits 3, 2, and 1 each keep 1, and Bit 0 receives 2. Now subtract column by column: Bit 0 is 2 − 1 = 1; Bit 1 is 1 − 1 = 0; Bit 2 is 1 − 0 = 1; Bit 3 is 1 − 0 = 1; Bit 4 is 0 − 0 = 0. Reading left to right yields 01101₂, or 8 + 4 + 1 = 13₁₀.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): 4-Bit Two’s Complement Negative Result (0101 − 1011)
          </h3>
          <p>
            Compute 0101₂ (5₁₀) minus 1011₂ (11₁₀) in 4-bit two’s complement. First, invert 1011 to get 0100, then add 1 to get 0101 (−11 mod 16 = 5). Next, add A + (−B): 0101 + 0101 = 1010₂ with Carry-Out = 0. Because there is no carry-out, 1010₂ is negative. To verify its magnitude, take the two’s complement of 1010: invert to 0101 and add 1 to get 0110₂ (6₁₀), confirming the final answer of −6₁₀ (−110₂).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Binary Subtraction Borrow Rules & Two’s Complement Comparison Table
          </h2>
          <p>
            Use the quick-reference matrix below to compare direct single-bit subtraction cases alongside their borrow requirements and equivalent decimal calculations.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Upper Bit (A)</th>
                  <th className="px-4 py-2.5 font-semibold">Lower Bit (B)</th>
                  <th className="px-4 py-2.5 font-semibold">Borrow In</th>
                  <th className="px-4 py-2.5 font-semibold">Effective Upper</th>
                  <th className="px-4 py-2.5 font-semibold">Difference Bit</th>
                  <th className="px-4 py-2.5 font-semibold">Borrow Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2 font-bold">0</td>
                  <td className="px-4 py-2">0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">2 (borrowed)</td>
                  <td className="px-4 py-2 font-bold">1</td>
                  <td className="px-4 py-2 font-semibold text-rose-600">1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2 font-bold">1</td>
                  <td className="px-4 py-2">0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2 font-bold">0</td>
                  <td className="px-4 py-2">0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">2 (borrowed)</td>
                  <td className="px-4 py-2 font-bold">1</td>
                  <td className="px-4 py-2 font-semibold text-rose-600">1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1 (borrowed)</td>
                  <td className="px-4 py-2 font-bold">1</td>
                  <td className="px-4 py-2 font-semibold text-rose-600">1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1 (borrowed)</td>
                  <td className="px-4 py-2 font-bold">0</td>
                  <td className="px-4 py-2 font-semibold text-rose-600">1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2 font-bold">0</td>
                  <td className="px-4 py-2">0</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Binary Subtraction Errors and Verification Strategies
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Forgetting That a Borrowed Bit Equals 2, Not 10
          </h3>
          <p>
            Many learners instinctively write 10 next to a 0 when borrowing and read it as decimal ten instead of binary two. In binary, writing 10₂ above the column literally means 2₁₀. Subtracting 1 from 10₂ always equals 1, never 9. Similarly, when passing a borrow across intermediate zeros, those intermediate zeros become 1 (equivalent to 2 − 1), never 9.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Verifying Subtraction via Addition
          </h3>
          <p>
            The fastest way to prove a binary subtraction answer is correct without converting to decimal is to add your Difference back to the Subtrahend B. If Difference + B equals the original Minuend A bit for bit, your borrow chain was completely accurate. You can also verify parity on Bit 0: subtracting two odd numbers or two even numbers always yields an even difference ending in 0.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About Binary Subtraction
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What is 0 − 1 in binary subtraction?
              </h3>
              <p className="mt-1 text-sm">
                In binary subtraction, 0 − 1 equals 1 with a borrow of 1 from the next column to the left. Because the column immediately to the left carries twice the place value, borrowing 1 contributes 2 to the current column, turning the operation into 2 − 1 = 1.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Why do computers use two’s complement instead of direct borrowing?
              </h3>
              <p className="mt-1 text-sm">
                Two’s complement allows a processor’s Arithmetic Logic Unit (ALU) to reuse the exact same binary adder circuitry for both addition and subtraction. Flipping bits with NOT gates and setting the initial Carry-In line to 1 computes A − B in a single clock cycle without needing separate borrow logic.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. How does borrowing across multiple zeros work in binary?
              </h3>
              <p className="mt-1 text-sm">
                When you borrow past a string of zeros in the upper binary number, search leftward until you hit the first 1. Change that 1 to 0, change every intermediate 0 you passed over into a 1, and give the target column a value of 2. This is the base-2 equivalent of decimal borrowing turning 1000 into 099(10).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. What happens if the second binary number is larger than the first?
              </h3>
              <p className="mt-1 text-sm">
                When A is smaller than B, the result is negative. In standard sign-magnitude form, the calculator computes B − A and places a minus sign in front of the binary magnitude. In fixed-width two’s complement mode, it displays the exact signed bit pattern used in computer memory.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. What is the difference between one’s complement and two’s complement subtraction?
              </h3>
              <p className="mt-1 text-sm">
                One’s complement subtraction requires an extra end-around carry step where any carry-out bit must be added back into Bit 0, and it suffers from having two representations for zero (+0 and −0). Two’s complement adds 1 up front, eliminates negative zero, and discards any carry-out cleanly.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Can I subtract binary numbers longer than 16 bits in this tool?
              </h3>
              <p className="mt-1 text-sm">
                Yes. In Auto width mode, the calculator handles arbitrary-length binary strings using BigInt precision. You can subtract 32-bit, 64-bit, or longer binary operands and inspect every single bit-by-bit borrow step without losing accuracy.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How do I check a binary subtraction answer quickly?
              </h3>
              <p className="mt-1 text-sm">
                Add your binary result to the subtrahend B—if the sum equals the original minuend A, your answer is 100% correct. Alternatively, convert A, B, and your result to decimal using the helper readout shown above to verify that A₁₀ − B₁₀ matches your difference.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
