import React, { useState, useMemo } from 'react';

type InputFormat = 'hex' | 'ascii' | 'decimal';

interface ByteRow {
  index: number;
  rawToken: string;
  value: number;
  hex: string;
  binary: string;
  runningSum8: number;
  runningXor: number;
}

interface PresetScenario {
  label: string;
  description: string;
  format: InputFormat;
  payload: string;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Modbus RTU Frame',
    description: '01 03 00 00 00 0A',
    format: 'hex',
    payload: '01 03 00 00 00 0A',
  },
  {
    label: 'Intel HEX Record',
    description: '10 01 00 00 21 46 01 36',
    format: 'hex',
    payload: '10 01 00 00 21 46 01 36',
  },
  {
    label: 'ASCII Telemetry',
    description: 'SCADA-NODE-01',
    format: 'ascii',
    payload: 'SCADA-NODE-01',
  },
  {
    label: 'Decimal Byte Packet',
    description: '72 101 108 108 111',
    format: 'decimal',
    payload: '72 101 108 108 111',
  },
];

function computeCrc16Modbus(bytes: number[]): number {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b & 0xff;
    for (let i = 0; i < 8; i++) {
      if ((crc & 0x0001) !== 0) {
        crc = (crc >>> 1) ^ 0xa001;
      } else {
        crc = crc >>> 1;
      }
    }
  }
  return crc & 0xffff;
}

function computeCrc16CcittFalse(bytes: number[]): number {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= (b & 0xff) << 8;
    for (let i = 0; i < 8; i++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc & 0xffff;
}

function computeCrc32(bytes: number[]): number {
  let crc = 0xffffffff;
  for (const b of bytes) {
    crc ^= b & 0xff;
    for (let i = 0; i < 8; i++) {
      if ((crc & 1) !== 0) {
        crc = (crc >>> 1) ^ 0xedb88320;
      } else {
        crc = crc >>> 1;
      }
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function computeLuhnCheckDigit(digitsOnly: string): {
  checkDigit: number;
  isValidFull: boolean;
} | null {
  if (!/^\d+$/.test(digitsOnly) || digitsOnly.length === 0) return null;

  // Check digit to append
  let sumAppend = 0;
  let shouldDouble = true;
  for (let i = digitsOnly.length - 1; i >= 0; i--) {
    let d = parseInt(digitsOnly[i], 10);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sumAppend += d;
    shouldDouble = !shouldDouble;
  }
  const checkDigit = (10 - (sumAppend % 10)) % 10;

  // Validate if input already includes a check digit
  let sumValidate = 0;
  let dbl = false;
  for (let i = digitsOnly.length - 1; i >= 0; i--) {
    let d = parseInt(digitsOnly[i], 10);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sumValidate += d;
    dbl = !dbl;
  }

  return {
    checkDigit,
    isValidFull: digitsOnly.length >= 2 && sumValidate % 10 === 0,
  };
}

export default function ChecksumCalculator() {
  const [format, setFormat] = useState<InputFormat>('hex');
  const [payload, setPayload] = useState<string>('01 03 00 00 00 0A');
  const [luhnInput, setLuhnInput] = useState<string>('453201511283036');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const parsed = useMemo(() => {
    const trimmed = payload.trim();
    if (!trimmed) {
      return { bytes: [] as number[], error: null, tokens: [] as string[] };
    }

    if (format === 'ascii') {
      const encoder = new TextEncoder();
      const uint8 = encoder.encode(payload);
      const bytes = Array.from(uint8);
      return {
        bytes,
        error: null,
        tokens: bytes.map((b) =>
          b >= 32 && b <= 126 ? `'${String.fromCharCode(b)}'` : `0x${b.toString(16).toUpperCase().padStart(2, '0')}`
        ),
      };
    }

    if (format === 'hex') {
      const cleaned = trimmed.replace(/0x/gi, '').replace(/[,;:\s]+/g, ' ').trim();
      const parts = cleaned.includes(' ')
        ? cleaned.split(/\s+/)
        : cleaned.match(/.{1,2}/g) || [];
      const bytes: number[] = [];
      for (const p of parts) {
        if (!/^[0-9a-fA-F]{1,2}$/.test(p)) {
          return {
            bytes: [],
            error: `Invalid hex byte "${p}". Enter 1-2 hex digits (00–FF) separated by spaces.`,
            tokens: [],
          };
        }
        bytes.push(parseInt(p, 16));
      }
      return { bytes, error: null, tokens: parts.map((p) => p.toUpperCase().padStart(2, '0')) };
    }

    // Decimal byte list
    const parts = trimmed.split(/[\s,;]+/).filter(Boolean);
    const bytes: number[] = [];
    for (const p of parts) {
      if (!/^\d+$/.test(p)) {
        return {
          bytes: [],
          error: `Invalid decimal byte "${p}". Enter integers between 0 and 255.`,
          tokens: [],
        };
      }
      const num = parseInt(p, 10);
      if (num < 0 || num > 255) {
        return {
          bytes: [],
          error: `Byte value ${num} is out of 8-bit range (0–255).`,
          tokens: [],
        };
      }
      bytes.push(num);
    }
    return { bytes, error: null, tokens: parts };
  }, [format, payload]);

  const metrics = useMemo(() => {
    const bytes = parsed.bytes;
    if (bytes.length === 0) return null;

    let totalSum = 0;
    let xorSum = 0;
    const trace: ByteRow[] = [];

    bytes.forEach((b, idx) => {
      totalSum += b;
      xorSum ^= b;
      trace.push({
        index: idx,
        rawToken: parsed.tokens[idx] ?? String(b),
        value: b,
        hex: b.toString(16).toUpperCase().padStart(2, '0'),
        binary: b.toString(2).padStart(8, '0'),
        runningSum8: totalSum & 0xff,
        runningXor: xorSum & 0xff,
      });
    });

    const sumMod256 = totalSum & 0xff;
    const twosComp8 = (256 - sumMod256) & 0xff;
    const onesComp8 = sumMod256 ^ 0xff;
    const sumMod65536 = totalSum & 0xffff;
    const crc16Modbus = computeCrc16Modbus(bytes);
    const crc16Ccitt = computeCrc16CcittFalse(bytes);
    const crc32 = computeCrc32(bytes);

    return {
      byteCount: bytes.length,
      totalSum,
      sumMod256,
      twosComp8,
      onesComp8,
      xorSum: xorSum & 0xff,
      sumMod65536,
      crc16Modbus,
      crc16Ccitt,
      crc32,
      trace,
    };
  }, [parsed]);

  const luhnResult = useMemo(() => {
    const cleanDigits = luhnInput.replace(/[\s-]+/g, '');
    return computeLuhnCheckDigit(cleanDigits);
  }, [luhnInput]);

  const handleCopy = (key: string, val: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Multi-Protocol Checksum & CRC Calculator
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Compute 8-bit Sum, Two’s Complement, XOR (LRC), CRC-16, and CRC-32 checksums in Hex, Decimal, and Binary.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            {(['hex', 'ascii', 'decimal'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  format === fmt
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {fmt === 'hex'
                  ? 'Hex Bytes'
                  : fmt === 'ascii'
                  ? 'ASCII Text'
                  : 'Decimal Bytes'}
              </button>
            ))}
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-medium text-slate-500">
            Quick Packet Presets
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setFormat(p.format);
                  setPayload(p.payload);
                }}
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

        {/* Payload Input */}
        <div className="mt-6">
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="checksum-payload" className="text-sm font-semibold text-slate-800">
              Data Input ({format.toUpperCase()})
            </label>
            {metrics && (
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {metrics.byteCount} {metrics.byteCount === 1 ? 'byte' : 'bytes'} · Raw Sum:{' '}
                {metrics.totalSum}
              </span>
            )}
          </div>
          <textarea
            id="checksum-payload"
            rows={3}
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            placeholder={
              format === 'hex'
                ? 'e.g. 01 03 00 00 00 0A'
                : format === 'ascii'
                ? 'e.g. SCADA-NODE-01'
                : 'e.g. 72 101 108 108 111'
            }
            spellCheck={false}
            className={`w-full rounded-lg border px-3.5 py-2.5 font-mono text-sm tabular-nums outline-none transition-colors ${
              parsed.error
                ? 'border-rose-400 bg-rose-50 text-rose-900'
                : 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15'
            }`}
          />
          {parsed.error && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{parsed.error}</p>
          )}
        </div>

        {/* Checksum Outputs Grid */}
        {metrics && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  id: 'sum8',
                  title: 'Sum8 (Sum mod 256)',
                  hex: '0x' + metrics.sumMod256.toString(16).toUpperCase().padStart(2, '0'),
                  dec: String(metrics.sumMod256),
                  bin: metrics.sumMod256.toString(2).padStart(8, '0'),
                },
                {
                  id: 'twos8',
                  title: 'Two’s Complement (8-Bit)',
                  hex: '0x' + metrics.twosComp8.toString(16).toUpperCase().padStart(2, '0'),
                  dec: String(metrics.twosComp8),
                  bin: metrics.twosComp8.toString(2).padStart(8, '0'),
                },
                {
                  id: 'xor8',
                  title: 'XOR Checksum (LRC)',
                  hex: '0x' + metrics.xorSum.toString(16).toUpperCase().padStart(2, '0'),
                  dec: String(metrics.xorSum),
                  bin: metrics.xorSum.toString(2).padStart(8, '0'),
                },
                {
                  id: 'ones8',
                  title: 'One’s Complement (8-Bit)',
                  hex: '0x' + metrics.onesComp8.toString(16).toUpperCase().padStart(2, '0'),
                  dec: String(metrics.onesComp8),
                  bin: metrics.onesComp8.toString(2).padStart(8, '0'),
                },
                {
                  id: 'crc16m',
                  title: 'CRC-16 / MODBUS',
                  hex: '0x' + metrics.crc16Modbus.toString(16).toUpperCase().padStart(4, '0'),
                  dec: String(metrics.crc16Modbus),
                  bin: metrics.crc16Modbus.toString(2).padStart(16, '0'),
                },
                {
                  id: 'crc32',
                  title: 'CRC-32 (IEEE 802.3)',
                  hex: '0x' + metrics.crc32.toString(16).toUpperCase().padStart(8, '0'),
                  dec: String(metrics.crc32),
                  bin: 'CCITT-16: 0x' + metrics.crc16Ccitt.toString(16).toUpperCase().padStart(4, '0'),
                },
              ].map((card) => (
                <div
                  key={card.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      {card.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(card.id, card.hex)}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      {copiedKey === card.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900">
                    {card.hex}
                  </div>
                  <div className="mt-1 font-mono text-xs tabular-nums text-slate-600">
                    Dec: {card.dec} · {card.bin}
                  </div>
                </div>
              ))}
            </div>

            {/* Byte-by-Byte Running Trace */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-base font-bold text-slate-900">
                Byte-by-Byte Running Accumulator Trace
              </h3>
              <div className="max-h-60 overflow-y-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-slate-600">
                    <tr className="border-b border-slate-200">
                      <th className="px-3 py-2 font-semibold">Byte #</th>
                      <th className="px-3 py-2 font-semibold">Token</th>
                      <th className="px-3 py-2 font-semibold">Hex</th>
                      <th className="px-3 py-2 font-semibold">Dec</th>
                      <th className="px-3 py-2 font-semibold">Binary</th>
                      <th className="px-3 py-2 font-semibold">Running Sum8</th>
                      <th className="px-3 py-2 font-semibold">Running XOR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {metrics.trace.map((row) => (
                      <tr key={row.index} className="hover:bg-slate-50">
                        <td className="px-3 py-2 text-slate-500">{row.index}</td>
                        <td className="px-3 py-2 text-slate-700">{row.rawToken}</td>
                        <td className="px-3 py-2 font-semibold text-slate-900">
                          0x{row.hex}
                        </td>
                        <td className="px-3 py-2 text-slate-700">{row.value}</td>
                        <td className="px-3 py-2 text-slate-600">{row.binary}</td>
                        <td className="px-3 py-2 text-blue-700">
                          0x{row.runningSum8.toString(16).toUpperCase().padStart(2, '0')}
                        </td>
                        <td className="px-3 py-2 text-slate-900">
                          0x{row.runningXor.toString(16).toUpperCase().padStart(2, '0')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Luhn Check Digit Section */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex-1">
              <label htmlFor="luhn-digits" className="text-sm font-bold text-slate-900">
                Luhn Check Digit Calculator & Validator (Mod 10)
              </label>
              <p className="mt-0.5 text-xs text-slate-600">
                Enter an IMEI, card prefix, or account ID to generate the Luhn check digit and verify Mod-10 validity.
              </p>
              <input
                id="luhn-digits"
                type="text"
                value={luhnInput}
                onChange={(e) => setLuhnInput(e.target.value)}
                placeholder="e.g. 453201511283036"
                className="mt-2.5 w-full max-w-md rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
              />
            </div>
            {luhnResult && (
              <div className="flex flex-wrap gap-3">
                <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5">
                  <div className="text-xs text-slate-500">Append Check Digit</div>
                  <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-blue-700">
                    {luhnResult.checkDigit}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5">
                  <div className="text-xs text-slate-500">Current String Valid?</div>
                  <div
                    className={`mt-0.5 text-sm font-bold ${
                      luhnResult.isValidFull ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {luhnResult.isValidFull ? 'Valid Luhn (Pass)' : 'Needs Check Digit / Fail'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Comprehensive Search-Driven Guide (1,300+ Words) */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 md:p-10">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Is a Checksum Calculator and How Does It Detect Data Errors?
          </h2>
          <p>
            A checksum calculator converts a sequence of bytes, ASCII characters, or decimal IDs into a compact verification value—such as an 8-bit Sum mod 256, Two’s Complement byte, XOR Longitudinal Redundancy Check (LRC), Luhn check digit, CRC-16, or CRC-32—so receivers can detect accidental corruption during serial transmission, firmware flashing, or network storage.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How Different Checksum Algorithms Work Step by Step
          </h2>
          <p>
            Industrial protocols, embedded microcontrollers, and financial systems use distinct checksum formulas depending on how fast the hardware is and how aggressively it must catch burst noise or human typos. Below is the exact math behind each checksum produced by the calculator above.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. 8-Bit Sum (Sum mod 256) and Two’s Complement Checksums
          </h3>
          <p>
            To compute an 8-bit Sum, add every byte in the payload as an unsigned integer from 0 to 255, then keep only the lowest 8 bits using modulo 256 (Total Sum &amp; 0xFF). Intel HEX records and NMEA-like telemetry frames commonly go one step further by taking the Two’s Complement of that byte sum: compute (256 − Sum8) mod 256, which equals (~Sum8 + 1) &amp; 0xFF. Why is Two’s Complement so popular in firmware? Because when the receiver adds all data bytes plus the appended checksum byte together, the lowest 8 bits always equal 0x00 if no bits were corrupted.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. XOR Checksum (Longitudinal Redundancy Check / LRC)
          </h3>
          <p>
            An XOR checksum starts an accumulator at 0x00 and applies bitwise exclusive-OR across every consecutive byte in the message (B₀ ⊕ B₁ ⊕ B₂ ...). Each bit position in the output simply measures even parity for that column across all bytes. NMEA-0183 GPS sentences use this exact 8-bit XOR algorithm between the leading dollar sign ($) and the asterisk (*), formatting the final byte as two uppercase hexadecimal characters.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. CRC-16 (MODBUS &amp; CCITT) and CRC-32 Cyclic Redundancy Checks
          </h3>
          <p>
            Simple additive or XOR checksums cannot detect two bytes swapped out of order, because addition and XOR are commutative. Cyclic Redundancy Checks (CRCs) solve this by treating the entire bit stream as a giant binary polynomial and dividing it modulo-2 by a fixed generator polynomial. CRC-16/MODBUS initializes a 16-bit shift register to 0xFFFF and shifts each byte LSB-first against the reflected polynomial 0xA001, reliably catching single-bit flips, double-bit errors, and burst noise up to 16 bits long. CRC-32 (IEEE 802.3) extends this polynomial division to 32 bits for Ethernet frames, ZIP archives, and PNG files.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            4. The Luhn Algorithm (Modulus 10 Check Digit)
          </h3>
          <p>
            Unlike byte-level protocol frames, human-entered numbers such as credit card numbers, IMEI device identifiers, and National Provider Identifiers rely on the Luhn check digit. Moving from right to left across the base digits, double every second digit; if doubling produces a two-digit number (10 to 18), subtract 9 (equivalent to summing its two digits). Sum all resulting digits, and choose the check digit (0–9) that brings the total to an exact multiple of 10.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Checksum Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): 8-Bit Sum &amp; Two’s Complement on Hex Bytes (10 01 00 00 21 46 01 36)
          </h3>
          <p>
            Consider an Intel HEX payload containing bytes 0x10 (16), 0x01 (1), 0x00 (0), 0x00 (0), 0x21 (33), 0x46 (70), 0x01 (1), and 0x36 (54). Adding the decimal equivalents yields 16 + 1 + 0 + 0 + 33 + 70 + 1 + 54 = 175. Taking 175 mod 256 gives Sum8 = 175 (0xAF). To find the Two’s Complement checksum, subtract 175 from 256 to get 81, which is 0x51 in hexadecimal. Verifying: 0xAF + 0x51 = 0x100, whose lowest 8 bits equal 0x00.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Modbus RTU CRC-16 Frame (01 03 00 00 00 0A)
          </h3>
          <p>
            A classic industrial SCADA query asks slave device 0x01 to read 10 (0x000A) holding registers starting at address 0x0000: bytes 01 03 00 00 00 0A. Running CRC-16/MODBUS (init 0xFFFF, polynomial 0xA001) across those six bytes produces 0xCDC5 (52677 in decimal). Note that Modbus RTU transmits the CRC low byte first (0xC5) followed by the high byte (0xCD) on the RS-485 wire. Meanwhile, the simple Sum8 of those six bytes is 1 + 3 + 10 = 14 (0x0E), and the XOR checksum is 0x08.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Domain-Specific): Generating a Luhn Check Digit (453201511283036)
          </h3>
          <p>
            Take the 15-digit base string 453201511283036. Starting from the rightmost digit (6) and doubling every second position moving left: 6×2=12→3, 3, 0×2=0, 3, 8×2=16→7, 2, 1×2=2, 1, 5×2=10→1, 1, 0×2=0, 2, 3×2=6, 5, 4×2=8. Summing these transformed digits gives 3+3+0+3+7+2+2+1+1+1+0+2+6+5+8 = 44. Since the next multiple of 10 above 44 is 50, the required Luhn check digit is 50 − 44 = 6. Appending 6 yields the valid 16-digit sequence 4532015112830366.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Checksum Algorithms Comparison & Protocol Reference Table
          </h2>
          <p>
            Use the reference table below to match each checksum method to its output bit width, burst-error detection strength, and primary real-world protocol standards.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Algorithm</th>
                  <th className="px-4 py-2.5 font-semibold">Width</th>
                  <th className="px-4 py-2.5 font-semibold">Detects Byte Reorder?</th>
                  <th className="px-4 py-2.5 font-semibold">Typical Protocols & Uses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Sum8 (Mod 256)</td>
                  <td className="px-4 py-2 font-mono tabular-nums">8 bits</td>
                  <td className="px-4 py-2">No</td>
                  <td className="px-4 py-2">Simple UART sensors, basic microcontroller packets</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Two’s Complement</td>
                  <td className="px-4 py-2 font-mono tabular-nums">8 bits</td>
                  <td className="px-4 py-2">No</td>
                  <td className="px-4 py-2">Intel HEX, Motorola S-Record, industrial ASCII protocols</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">XOR (LRC)</td>
                  <td className="px-4 py-2 font-mono tabular-nums">8 bits</td>
                  <td className="px-4 py-2">No</td>
                  <td className="px-4 py-2">NMEA-0183 GPS, Modbus ASCII, magstripe tracks</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">CRC-16 / MODBUS</td>
                  <td className="px-4 py-2 font-mono tabular-nums">16 bits</td>
                  <td className="px-4 py-2">Yes</td>
                  <td className="px-4 py-2">Modbus RTU over RS-485, PLC SCADA telemetry</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">CRC-16 / CCITT</td>
                  <td className="px-4 py-2 font-mono tabular-nums">16 bits</td>
                  <td className="px-4 py-2">Yes</td>
                  <td className="px-4 py-2">XMODEM, Bluetooth BLE, HDLC, medical devices</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">CRC-32 (IEEE 802.3)</td>
                  <td className="px-4 py-2 font-mono tabular-nums">32 bits</td>
                  <td className="px-4 py-2">Yes</td>
                  <td className="px-4 py-2">Ethernet, ZIP/GZIP, PNG chunks, SATA/NVMe</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Luhn (Mod 10)</td>
                  <td className="px-4 py-2 font-mono tabular-nums">1 digit</td>
                  <td className="px-4 py-2">Most transpositions</td>
                  <td className="px-4 py-2">Payment cards, IMEI numbers, national IDs</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Checksum Pitfalls and Firmware Debugging Tips
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Watch Out for Byte Order (Endianness) and Header Exclusion
          </h3>
          <p>
            When a firmware CRC-16 fails to match an online checksum calculator, two issues account for 90% of discrepancies. First, check whether your protocol strips a framing header before computing the checksum—for example, NMEA excludes the leading $ and trailing *, while Intel HEX excludes the colon (:). Second, verify byte endianness when appending 16-bit or 32-bit CRCs onto the wire: Modbus RTU sends the least significant byte first (little-endian), whereas CCITT protocols typically transmit big-endian.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Hex vs. ASCII Representation Confusion
          </h3>
          <p>
            Make sure you know whether your device sends raw binary bytes or ASCII-encoded hex text. The two-byte hex sequence 0x41 0x42 (dec 65, 66) has a completely different checksum from the four-character ASCII string "4142" (bytes 0x34 0x31 0x34 0x32). Use the format switch above to toggle cleanly between raw Hex Bytes, ASCII Text, and Decimal Byte lists.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Checksum Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What is the difference between a checksum and a CRC?
              </h3>
              <p className="mt-1 text-sm">
                A basic checksum sums or XORs bytes together, which is fast but cannot detect swapped byte order or canceling bit flips. A Cyclic Redundancy Check (CRC) treats the payload as a polynomial and computes a modulo-2 remainder, reliably catching burst errors and out-of-order bytes.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. How do I verify a Two’s Complement checksum?
              </h3>
              <p className="mt-1 text-sm">
                Add all payload bytes together with the transmitted Two’s Complement checksum byte. If no corruption occurred during transit, the lowest 8 bits (Sum mod 256) of the combined total will always equal 0x00.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Why are there multiple CRC-16 variants like MODBUS and CCITT?
              </h3>
              <p className="mt-1 text-sm">
                CRC-16 algorithms differ in four parameters: the generator polynomial (e.g., 0x8005 vs 0x1021), initial seed value (0xFFFF vs 0x0000), bit reflection on input/output, and final XOR mask. Matching all four parameters is essential for two devices to agree on a CRC.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. Can I use a checksum calculator for cryptographic security?
              </h3>
              <p className="mt-1 text-sm">
                No. Checksums and CRCs are linear error-detection functions designed to catch random hardware noise, not malicious tampering. For cryptographic integrity or file authentication, use a cryptographic hash function such as SHA-256 or HMAC.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. How does the XOR checksum work on ASCII strings?
              </h3>
              <p className="mt-1 text-sm">
                Each ASCII character is first mapped to its 8-bit UTF-8/ASCII byte value (for instance, uppercase A is 0x41). The calculator then XORs each consecutive byte against a running 8-bit register starting at 0x00 to produce the final LRC byte.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. What types of errors does the Luhn check digit catch?
              </h3>
              <p className="mt-1 text-sm">
                The Luhn Mod-10 algorithm catches 100% of single-digit entry errors and nearly all adjacent two-digit transpositions (such as typing 47 instead of 74), except for the pair 09 and 90 whose weighted sums both equal 9.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How should I format hex bytes in this checksum calculator?
              </h3>
              <p className="mt-1 text-sm">
                In Hex Bytes mode, you can enter space-separated bytes like "01 03 00 0A", comma-separated values, 0x-prefixed tokens, or continuous hex pairs like "0103000A". The byte trace table shows each parsed byte so you can confirm the exact input sequence.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
