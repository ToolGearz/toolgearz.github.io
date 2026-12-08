import React, { useState, useMemo } from 'react';

interface BitColumnStep {
  bitPosition: number;
  bitA: number;
  bitB: number;
  carryIn: number;
  rawSum: number;
  resultBit: number;
  carryOut: number;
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
    label: '4-Bit Carry Ripple',
    description: '1011 + 0111 (11 + 7 = 18)',
    binA: '1011',
    binB: '0111',
    bitWidth: 'auto',
  },
  {
    label: '8-Bit Byte Sum',
    description: '11001010 + 00110101 (202 + 53 = 255)',
    binA: '11001010',
    binB: '00110101',
    bitWidth: '8',
  },
  {
    label: '8-Bit Overflow',
    description: '11111111 + 00000001 (255 + 1 = 256)',
    binA: '11111111',
    binB: '00000001',
    bitWidth: '8',
  },
  {
    label: '16-Bit Address Offset',
    description: '1010010111000011 + 0001101000111101',
    binA: '1010010111000011',
    binB: '0001101000111101',
    bitWidth: '16',
  },
];

function formatNibbleGroups(bin: string): string {
  const paddedLen = Math.ceil(bin.length / 4) * 4;
  const padded = bin.padStart(paddedLen, '0');
  return padded.replace(/(.{4})/g, '$1 ').trim();
}

export default function BinaryAdditionCalculator() {
  const [inputA, setInputA] = useState<string>('101101');
  const [inputB, setInputB] = useState<string>('011011');
  const [bitWidth, setBitWidth] = useState<'auto' | '4' | '8' | '16'>('auto');
  const [groupNibbles, setGroupNibbles] = useState<boolean>(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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
    const decSum = decA + decB;
    const rawBinSum = decSum.toString(2);

    const targetWidth =
      bitWidth === 'auto'
        ? Math.max(cleanA.length, cleanB.length)
        : Math.max(parseInt(bitWidth, 10), cleanA.length, cleanB.length);

    const paddedA = cleanA.padStart(targetWidth, '0');
    const paddedB = cleanB.padStart(targetWidth, '0');

    const columns: BitColumnStep[] = [];
    let carry = 0;
    const resultBits: number[] = [];

    for (let i = targetWidth - 1; i >= 0; i--) {
      const bitPos = targetWidth - 1 - i;
      const bA = paddedA[i] === '1' ? 1 : 0;
      const bB = paddedB[i] === '1' ? 1 : 0;
      const raw = bA + bB + carry;
      const resBit = raw % 2;
      const carryOut = raw >= 2 ? 1 : 0;

      columns.push({
        bitPosition: bitPos,
        bitA: bA,
        bitB: bB,
        carryIn: carry,
        rawSum: raw,
        resultBit: resBit,
        carryOut,
      });

      resultBits.unshift(resBit);
      carry = carryOut;
    }

    const fixedWidthSum = resultBits.join('');
    const fullSum = carry === 1 ? '1' + fixedWidthSum : fixedWidthSum;
    const carriesRow = [
      carry,
      ...columns
        .slice()
        .reverse()
        .map((c) => c.carryIn),
    ];

    const fixedBitCap = bitWidth === 'auto' ? null : parseInt(bitWidth, 10);
    const hasOverflow =
      fixedBitCap !== null && rawBinSum.length > fixedBitCap;

    return {
      decA,
      decB,
      decSum,
      rawBinSum,
      paddedA,
      paddedB,
      fixedWidthSum,
      fullSum,
      finalCarry: carry,
      hasOverflow,
      targetWidth,
      columns: columns.slice().reverse(), // MSB to LSB for visual alignment
      lsbToMsbSteps: columns, // LSB to MSB for step table
      carriesRow,
      hexA: decA.toString(16).toUpperCase(),
      hexB: decB.toString(16).toUpperCase(),
      hexSum: decSum.toString(16).toUpperCase(),
      octA: decA.toString(8),
      octB: decB.toString(8),
      octSum: decSum.toString(8),
    };
  }, [cleanA, cleanB, isValidA, isValidB, bitWidth]);

  const handleCopy = (label: string, value: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value);
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  const applyPreset = (preset: PresetScenario) => {
    setInputA(preset.binA);
    setInputB(preset.binB);
    setBitWidth(preset.bitWidth);
  };

  const swapOperands = () => {
    setInputA(inputB);
    setInputB(inputA);
  };

  return (
    <div className="space-y-10">
      {/* Interactive Calculator Surface */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Binary Addition Workspace
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Enter two binary numbers to compute the base-2 sum, bit-by-bit carry propagation, and decimal/hexadecimal equivalents.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Bit Width:</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              {(['auto', '4', '8', '16'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setBitWidth(mode)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    bitWidth === mode
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode === 'auto' ? 'Auto' : `${mode}-bit`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Presets Bar */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-medium text-slate-500">
            Quick Examples
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
              >
                <div className="text-xs font-semibold text-slate-900">
                  {preset.label}
                </div>
                <div className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-slate-600">
                  {preset.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5">
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="bin-input-a"
                className="text-sm font-semibold text-slate-800"
              >
                First Binary Value (A)
              </label>
              {isValidA && (
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  Dec: {BigInt('0b' + cleanA).toString()}
                </span>
              )}
            </div>
            <input
              id="bin-input-a"
              type="text"
              value={inputA}
              onChange={(e) => setInputA(e.target.value)}
              placeholder="e.g. 101101"
              spellCheck={false}
              className={`w-full rounded-lg border px-3.5 py-2.5 font-mono text-base tabular-nums outline-none transition-colors ${
                isValidA
                  ? 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15'
                  : 'border-rose-400 bg-rose-50 text-rose-900 focus:border-rose-600'
              }`}
            />
            {!isValidA && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                Use only binary digits (0 and 1).
              </p>
            )}
          </div>

          <div className="flex items-center justify-center lg:col-span-2">
            <button
              type="button"
              onClick={swapOperands}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              title="Swap A and B"
            >
              <svg
                className="h-4 w-4 text-slate-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
              </svg>
              <span>Swap A / B</span>
            </button>
          </div>

          <div className="lg:col-span-5">
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="bin-input-b"
                className="text-sm font-semibold text-slate-800"
              >
                Second Binary Value (B)
              </label>
              {isValidB && (
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  Dec: {BigInt('0b' + cleanB).toString()}
                </span>
              )}
            </div>
            <input
              id="bin-input-b"
              type="text"
              value={inputB}
              onChange={(e) => setInputB(e.target.value)}
              placeholder="e.g. 011011"
              spellCheck={false}
              className={`w-full rounded-lg border px-3.5 py-2.5 font-mono text-base tabular-nums outline-none transition-colors ${
                isValidB
                  ? 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15'
                  : 'border-rose-400 bg-rose-50 text-rose-900 focus:border-rose-600'
              }`}
            />
            {!isValidB && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                Use only binary digits (0 and 1).
              </p>
            )}
          </div>
        </div>

        {/* Results & Trace */}
        {result && (
          <div className="mt-8 space-y-6">
            {/* Primary Output Strip */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Binary Sum (A + B)
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-3">
                    <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 md:text-3xl">
                      {groupNibbles
                        ? formatNibbleGroups(result.rawBinSum)
                        : result.rawBinSum}
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-blue-700">
                      = {result.decSum.toString()}₁₀
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGroupNibbles((g) => !g)}
                    className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {groupNibbles ? 'Unformatted Bits' : 'Group 4-Bit Nibbles'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('bin', result.rawBinSum)}
                    className="whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    {copiedKey === 'bin' ? 'Copied' : 'Copy Binary'}
                  </button>
                </div>
              </div>

              {result.hasOverflow && (
                <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <strong>Fixed {bitWidth}-Bit Carry-Out Flag:</strong> The sum requires{' '}
                  {result.rawBinSum.length} bits. In an unsigned {bitWidth}-bit register,
                  the truncated value is{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {result.fixedWidthSum.slice(-parseInt(bitWidth, 10))}
                  </span>{' '}
                  with Carry Flag (CF) = 1.
                </div>
              )}

              {/* Base Conversion Matrix */}
              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">Decimal (Base 10)</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                    {result.decA.toString()} + {result.decB.toString()} ={' '}
                    {result.decSum.toString()}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">Hexadecimal (Base 16)</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                    0x{result.hexA} + 0x{result.hexB} = 0x{result.hexSum}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">Octal (Base 8)</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                    {result.octA} + {result.octB} = {result.octSum}
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Columnar Alignment & Carry Matrix */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Bit-by-Bit Columnar Alignment & Carry Trace
                </h3>
                <span className="text-xs text-slate-500">
                  MSB (Left) → LSB (Right)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-center font-mono text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 pr-3 text-left font-sans font-medium">
                        Bit Power
                      </th>
                      {result.finalCarry === 1 && (
                        <th className="px-2 py-2 font-medium text-blue-700">
                          2^{result.targetWidth}
                        </th>
                      )}
                      {result.columns.map((col) => (
                        <th key={col.bitPosition} className="px-2 py-2 font-medium">
                          2^{col.bitPosition}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="text-blue-700">
                      <td className="py-1.5 pr-3 text-left font-sans text-xs font-medium text-slate-500">
                        Carry-In
                      </td>
                      {result.finalCarry === 1 && (
                        <td className="px-2 py-1.5 font-semibold">1</td>
                      )}
                      {result.columns.map((col) => (
                        <td
                          key={`carry-${col.bitPosition}`}
                          className={`px-2 py-1.5 ${
                            col.carryIn === 1
                              ? 'font-bold text-blue-700'
                              : 'text-slate-300'
                          }`}
                        >
                          {col.carryIn}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-3 text-left font-sans text-xs font-medium text-slate-500">
                        Operand A
                      </td>
                      {result.finalCarry === 1 && (
                        <td className="px-2 py-1.5 text-slate-300">0</td>
                      )}
                      {result.columns.map((col) => (
                        <td
                          key={`a-${col.bitPosition}`}
                          className="px-2 py-1.5 font-semibold text-slate-800"
                        >
                          {col.bitA}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b-2 border-slate-900">
                      <td className="py-1.5 pr-3 text-left font-sans text-xs font-medium text-slate-500">
                        + Operand B
                      </td>
                      {result.finalCarry === 1 && (
                        <td className="px-2 py-1.5 text-slate-300">0</td>
                      )}
                      {result.columns.map((col) => (
                        <td
                          key={`b-${col.bitPosition}`}
                          className="px-2 py-1.5 font-semibold text-slate-800"
                        >
                          {col.bitB}
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-slate-50 font-bold text-slate-900">
                      <td className="py-2 pr-3 text-left font-sans text-xs font-semibold text-slate-700">
                        Result Sum
                      </td>
                      {result.finalCarry === 1 && (
                        <td className="px-2 py-2 text-blue-700">1</td>
                      )}
                      {result.columns.map((col) => (
                        <td key={`res-${col.bitPosition}`} className="px-2 py-2">
                          {col.resultBit}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Right-to-Left Full Adder Steps */}
              <div className="mt-6">
                <h4 className="mb-2 text-sm font-semibold text-slate-800">
                  Step-by-Step Full Adder Log (LSB to MSB)
                </h4>
                <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-slate-600">
                      <tr className="border-b border-slate-200">
                        <th className="px-3 py-2 font-semibold">Bit Index</th>
                        <th className="px-3 py-2 font-semibold">A + B + Carry In</th>
                        <th className="px-3 py-2 font-semibold">Column Total</th>
                        <th className="px-3 py-2 font-semibold">Write Bit</th>
                        <th className="px-3 py-2 font-semibold">Carry Out</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                      {result.lsbToMsbSteps.map((step) => (
                        <tr key={step.bitPosition} className="hover:bg-slate-50">
                          <td className="px-3 py-2 text-slate-600">
                            Bit {step.bitPosition} (2^{step.bitPosition})
                          </td>
                          <td className="px-3 py-2 text-slate-900">
                            {step.bitA} + {step.bitB} + {step.carryIn}
                          </td>
                          <td className="px-3 py-2 text-slate-700">
                            {step.rawSum} ({step.rawSum.toString(2).padStart(2, '0')}₂)
                          </td>
                          <td className="px-3 py-2 font-bold text-slate-900">
                            {step.resultBit}
                          </td>
                          <td
                            className={`px-3 py-2 font-semibold ${
                              step.carryOut === 1
                                ? 'text-blue-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {step.carryOut}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive Search-Driven Educational Guide (1,300+ Words) */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 md:p-10">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Is Binary Addition and How Does the Calculator Solve It?
          </h2>
          <p>
            Binary addition is the fundamental arithmetic operation of digital electronics and computer processors, adding two base-2 numbers composed solely of zeros and ones from the least significant bit (rightmost) to the most significant bit (leftmost). At every bit position, a full adder combines Operand A, Operand B, and the incoming carry bit using four core rules: 0 + 0 = 0, 0 + 1 = 1, 1 + 1 = 10 (write 0, carry 1), and 1 + 1 + 1 = 11 (write 1, carry 1).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How Binary Addition Works Step by Step
          </h2>
          <p>
            Unlike base-10 decimal arithmetic where a carry occurs whenever a column reaches 10, base-2 binary arithmetic triggers a carry whenever a column sum reaches 2. Every column represents an increasing power of two starting at 2⁰ on the far right, followed by 2¹, 2², 2³, and so forth. Understanding how inputs align and how carries propagate eliminates manual errors during computer science exams, assembly programming, and subnet mask calculations.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Aligning Bit Widths with Leading Zeros
          </h3>
          <p>
            Before adding two binary numbers of unequal length, pad the shorter number on the left with leading zeros so both operands share the exact same number of columns. Adding leading zeros never changes an unsigned binary value—for example, 101₂ (5₁₀) is identical to 00000101₂ in an 8-bit register. When working in fixed-width processor modes such as 4-bit nibbles, 8-bit bytes, or 16-bit words, the fixed width also determines whether the final carry-out bit causes an arithmetic overflow flag.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Evaluating Each Column with Full-Adder Logic
          </h3>
          <p>
            Starting at Bit 0 (the rightmost column where initial Carry-In equals 0), add the two operand bits and any carry-in from the previous position. Because each input can only be 0 or 1, the column total is always 0, 1, 2, or 3. In binary notation, these four totals equal 00₂, 01₂, 10₂, and 11₂. You record the lower bit as the result digit for that column and pass the upper bit leftward as the Carry-Out into the next column. In boolean hardware terms, Result Bit = A ⊕ B ⊕ C_in and Carry-Out = (A · B) + (C_in · (A ⊕ B)).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Handling the Final Carry-Out and Overflow
          </h3>
          <p>
            Once you finish the leftmost bit column, check the final Carry-Out bit. In arbitrary-precision math (Auto mode), a final carry of 1 simply prepends a new leading 1 at position 2ⁿ, expanding the binary string by one bit. In fixed-width hardware registers (such as 8-bit microcontrollers), that extra bit does not fit inside the 8-bit result register; instead, the CPU stores the lowest 8 bits and sets the Carry Flag (CF = 1) to signal unsigned overflow.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Binary Addition Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): 4-Bit Addition Without Overflow (0101 + 0011)
          </h3>
          <p>
            Suppose you want to add 0101₂ (decimal 5) and 0011₂ (decimal 3). Align both 4-bit numbers and move from right to left. At Bit 0 (2⁰): 1 + 1 + 0 = 2 (10₂), so write 0 and carry 1. At Bit 1 (2¹): 0 + 1 + 1 (carry) = 2 (10₂), so write 0 and carry 1. At Bit 2 (2²): 1 + 0 + 1 (carry) = 2 (10₂), so write 0 and carry 1. At Bit 3 (2³): 0 + 0 + 1 (carry) = 1 (01₂), so write 1 and carry 0. Reading left to right gives 1000₂, which equals 8₁₀ (5 + 3 = 8).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Cascading Carry with Triple-One Columns (1011 + 0111)
          </h3>
          <p>
            Consider adding 1011₂ (decimal 11) and 0111₂ (decimal 7). At Bit 0: 1 + 1 + 0 = 2, write 0, carry 1. At Bit 1: 1 + 1 + 1 (carry) = 3 (11₂), so write 1 and carry 1. At Bit 2: 0 + 1 + 1 (carry) = 2 (10₂), write 0, carry 1. At Bit 3: 1 + 0 + 1 (carry) = 2 (10₂), write 0, carry 1. Because the leftmost column produces a final Carry-Out of 1, prepend 1 to get 10010₂. Checking in decimal: 16 + 2 = 18, which matches 11 + 7 = 18.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): 8-Bit Register Wrap-Around (11111111 + 00000001)
          </h3>
          <p>
            In networking and embedded firmware, adding 1 to the maximum 8-bit byte 11111111₂ (255₁₀ or 0xFF) demonstrates a full ripple carry across all eight positions. Every column from Bit 0 through Bit 7 evaluates 1 + 0 + 1 = 2, writing 0 and carrying 1 all the way to the end. The exact mathematical sum is 100000000₂ (256₁₀ or 0x100). Inside an 8-bit unsigned integer variable (uint8_t), the register retains 00000000₂ (0) while the processor sets its Carry Flag to 1.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Binary Addition Truth Table & Reference Matrix
          </h2>
          <p>
            The table below documents every possible single-bit addition combination in a hardware full adder alongside its decimal value, binary output pair, and resulting carry state.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Bit A</th>
                  <th className="px-4 py-2.5 font-semibold">Bit B</th>
                  <th className="px-4 py-2.5 font-semibold">Carry In</th>
                  <th className="px-4 py-2.5 font-semibold">Decimal Sum</th>
                  <th className="px-4 py-2.5 font-semibold">Binary Output</th>
                  <th className="px-4 py-2.5 font-semibold">Sum Bit</th>
                  <th className="px-4 py-2.5 font-semibold">Carry Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">00</td>
                  <td className="px-4 py-2 font-bold">0</td>
                  <td className="px-4 py-2">0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">01</td>
                  <td className="px-4 py-2 font-bold">1</td>
                  <td className="px-4 py-2">0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">01</td>
                  <td className="px-4 py-2 font-bold">1</td>
                  <td className="px-4 py-2">0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">2</td>
                  <td className="px-4 py-2">10</td>
                  <td className="px-4 py-2 font-bold">0</td>
                  <td className="px-4 py-2 font-semibold text-blue-700">1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">01</td>
                  <td className="px-4 py-2 font-bold">1</td>
                  <td className="px-4 py-2">0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">2</td>
                  <td className="px-4 py-2">10</td>
                  <td className="px-4 py-2 font-bold">0</td>
                  <td className="px-4 py-2 font-semibold text-blue-700">1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">2</td>
                  <td className="px-4 py-2">10</td>
                  <td className="px-4 py-2 font-bold">0</td>
                  <td className="px-4 py-2 font-semibold text-blue-700">1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">3</td>
                  <td className="px-4 py-2">11</td>
                  <td className="px-4 py-2 font-bold">1</td>
                  <td className="px-4 py-2 font-semibold text-blue-700">1</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Binary Addition Mistakes and Verification Tips
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Avoiding the Base-10 Carry Habit
          </h3>
          <p>
            The most frequent mistake when solving binary addition by hand is writing 2 instead of 0 with a carry of 1, or confusing 1 + 1 + 1 with 10 instead of 11. Remember that in base-2, the digit 2 does not exist. Whenever your column total is even (2), write 0; whenever it is odd (1 or 3), write 1. Whenever the column total is 2 or greater, carry 1 to the next column left.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Parity and Decimal Cross-Checking
          </h3>
          <p>
            You can catch most arithmetic errors in seconds with two quick checks. First, inspect the rightmost bit (2⁰): an odd plus an odd must end in 0, an even plus an even must end in 0, and an odd plus an even must end in 1. Second, convert both operands and your answer into decimal or 4-bit hexadecimal nibbles and verify that A₁₀ + B₁₀ = Sum₁₀. Grouping bits into nibbles of four makes reading long 16-bit or 32-bit binary sums substantially faster and less error-prone.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Binary Addition Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What is 1 + 1 + 1 in binary addition?
              </h3>
              <p className="mt-1 text-sm">
                In binary addition, 1 + 1 + 1 equals 11₂, which represents the decimal number 3 (one 2¹ plus one 2⁰). When adding a column that has two operand ones and an incoming carry of 1, you write 1 in the current column and pass a carry-out of 1 into the next higher bit column to the left.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. How does this binary addition calculator handle numbers of different lengths?
              </h3>
              <p className="mt-1 text-sm">
                The calculator automatically right-aligns both numbers by their least significant bit and pads the shorter operand on the left with zeros. Because leading zeros carry zero weight in unsigned binary notation, padding ensures every power-of-two column aligns cleanly without changing either operand’s numeric value.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Can I add 32-bit or 64-bit binary numbers without precision loss?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Rather than relying on standard 53-bit floating-point JavaScript numbers, this binary addition calculator uses arbitrary-precision BigInt arithmetic internally. You can paste 32-bit IPv4 addresses, 64-bit memory pointers, or even 128-bit values and get exact bit-for-bit sums and carry traces with zero rounding errors.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. What does the 8-bit or 16-bit overflow warning mean?
              </h3>
              <p className="mt-1 text-sm">
                When you choose a fixed register size such as 4-bit, 8-bit, or 16-bit, the hardware can only store that exact number of bits. If the sum exceeds the register capacity (for instance, 255 + 1 in 8 bits), an overflow or carry-out condition occurs, meaning the full sum requires an extra bit beyond the register boundary.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. How is binary addition used in signed two’s complement numbers?
              </h3>
              <p className="mt-1 text-sm">
                Computers use the exact same binary addition hardware for both unsigned and signed two’s complement integers. When adding signed numbers in a fixed bit width (such as 8 bits from -128 to +127), any carry-out past the leftmost sign bit is ignored, and signed overflow only happens if two positives produce a negative sign bit or two negatives produce a positive sign bit.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Why are binary sums often grouped into 4-bit nibbles?
              </h3>
              <p className="mt-1 text-sm">
                Grouping binary digits into chunks of four bits (nibbles) from right to left maps directly onto hexadecimal digits (0 through F). Every 4-bit group corresponds to exactly one hex character, making long binary outputs far easier for engineers, programmers, and students to read and verify against hex dumps.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. What is the difference between a half adder and a full adder?
              </h3>
              <p className="mt-1 text-sm">
                A half adder adds only two single bits (A and B) and outputs a Sum and Carry, so it can only handle the rightmost Bit 0 column. A full adder adds three bits—A, B, and a Carry-In from the previous column—allowing chained full adders to sum binary numbers of any width.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
