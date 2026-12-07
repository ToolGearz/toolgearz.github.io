import React, { useState, useMemo } from 'react';

interface Waypoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

interface RoutePreset {
  id: string;
  label: string;
  summary: string;
  speedKmh: number;
  roadFactor: number;
  waypoints: Waypoint[];
}

const CITY_DIRECTORY: Array<{ name: string; lat: number; lon: number }> = [
  { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
  { name: 'Paris, FR', lat: 48.8566, lon: 2.3522 },
  { name: 'Brussels, BE', lat: 50.8503, lon: 4.3517 },
  { name: 'Amsterdam, NL', lat: 52.3676, lon: 4.9041 },
  { name: 'Berlin, DE', lat: 52.52, lon: 13.405 },
  { name: 'New York, US', lat: 40.7128, lon: -74.006 },
  { name: 'Boston, US', lat: 42.3601, lon: -71.0589 },
  { name: 'Chicago, US', lat: 41.8781, lon: -87.6298 },
  { name: 'Toronto, CA', lat: 43.6532, lon: -79.3832 },
  { name: 'Montreal, CA', lat: 45.5017, lon: -73.5673 },
  { name: 'Tokyo, JP', lat: 35.6762, lon: 139.6503 },
  { name: 'Kyoto, JP', lat: 35.0116, lon: 135.7681 },
  { name: 'Osaka, JP', lat: 34.6937, lon: 135.5023 },
  { name: 'Sydney, AU', lat: -33.8688, lon: 151.2093 },
  { name: 'Canberra, AU', lat: -35.2809, lon: 149.13 },
  { name: 'Melbourne, AU', lat: -37.8136, lon: 144.9631 },
  { name: 'Dubai, AE', lat: 25.2048, lon: 55.2708 },
  { name: 'Singapore, SG', lat: 1.3521, lon: 103.8198 },
];

const PRESETS: RoutePreset[] = [
  {
    id: 'eu-rail',
    label: 'London → Paris → Brussels',
    summary: '3-stop European corridor (~595 km straight-line)',
    speedKmh: 95,
    roadFactor: 1.22,
    waypoints: [
      { id: 'w1', name: 'London, UK', lat: 51.5074, lon: -0.1278 },
      { id: 'w2', name: 'Paris, FR', lat: 48.8566, lon: 2.3522 },
      { id: 'w3', name: 'Brussels, BE', lat: 50.8503, lon: 4.3517 },
    ],
  },
  {
    id: 'us-northeast',
    label: 'New York → Boston',
    summary: 'US East Coast direct hop (~306 km geodesic)',
    speedKmh: 85,
    roadFactor: 1.18,
    waypoints: [
      { id: 'w1', name: 'New York, US', lat: 40.7128, lon: -74.006 },
      { id: 'w2', name: 'Boston, US', lat: 42.3601, lon: -71.0589 },
    ],
  },
  {
    id: 'jp-golden',
    label: 'Tokyo → Kyoto → Osaka',
    summary: 'Shinkansen corridor across Honshu (~406 km)',
    speedKmh: 210,
    roadFactor: 1.24,
    waypoints: [
      { id: 'w1', name: 'Tokyo, JP', lat: 35.6762, lon: 139.6503 },
      { id: 'w2', name: 'Kyoto, JP', lat: 35.0116, lon: 135.7681 },
      { id: 'w3', name: 'Osaka, JP', lat: 34.6937, lon: 135.5023 },
    ],
  },
  {
    id: 'au-coast',
    label: 'Sydney → Canberra → Melbourne',
    summary: 'Australian southeast corridor (~714 km)',
    speedKmh: 90,
    roadFactor: 1.22,
    waypoints: [
      { id: 'w1', name: 'Sydney, AU', lat: -33.8688, lon: 151.2093 },
      { id: 'w2', name: 'Canberra, AU', lat: -35.2809, lon: 149.13 },
      { id: 'w3', name: 'Melbourne, AU', lat: -37.8136, lon: 144.9631 },
    ],
  },
];

const EARTH_RADIUS_KM = 6371.0088;
const KM_TO_MILES = 0.621371;
const KM_TO_NM = 0.539957;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const rLat1 = toRad(lat1);
  const rLat2 = toRad(lat2);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

function initialBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function formatDuration(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return '0h 00m';
  const totalMins = Math.round(hours * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export default function KilometerDistanceCalculator() {
  const [activePreset, setActivePreset] = useState<string>('eu-rail');
  const [waypoints, setWaypoints] = useState<Waypoint[]>(PRESETS[0].waypoints);
  const [speedKmh, setSpeedKmh] = useState<number>(95);
  const [roadFactor, setRoadFactor] = useState<number>(1.22);
  const [selectedCityToAdd, setSelectedCityToAdd] = useState<string>('Amsterdam, NL');

  const applyPreset = (preset: RoutePreset) => {
    setActivePreset(preset.id);
    setWaypoints(preset.waypoints.map((w) => ({ ...w })));
    setSpeedKmh(preset.speedKmh);
    setRoadFactor(preset.roadFactor);
  };

  const updateWaypoint = (id: string, field: keyof Waypoint, value: string) => {
    setActivePreset('custom');
    setWaypoints((prev) =>
      prev.map((wp) => {
        if (wp.id !== id) return wp;
        if (field === 'name') return { ...wp, name: value };
        const num = Number(value);
        if (!Number.isFinite(num)) return wp;
        const clamped =
          field === 'lat'
            ? Math.max(-90, Math.min(90, num))
            : Math.max(-180, Math.min(180, num));
        return { ...wp, [field]: clamped };
      })
    );
  };

  const applyCityToWaypoint = (id: string, cityName: string) => {
    const city = CITY_DIRECTORY.find((c) => c.name === cityName);
    if (!city) return;
    setActivePreset('custom');
    setWaypoints((prev) =>
      prev.map((wp) => (wp.id === id ? { ...wp, name: city.name, lat: city.lat, lon: city.lon } : wp))
    );
  };

  const addStop = () => {
    setActivePreset('custom');
    const city = CITY_DIRECTORY.find((c) => c.name === selectedCityToAdd) ?? CITY_DIRECTORY[0];
    setWaypoints((prev) => [
      ...prev,
      {
        id: `wp-${Date.now()}-${prev.length}`,
        name: city.name,
        lat: city.lat,
        lon: city.lon,
      },
    ]);
  };

  const removeStop = (id: string) => {
    if (waypoints.length <= 2) return;
    setActivePreset('custom');
    setWaypoints((prev) => prev.filter((w) => w.id !== id));
  };

  const analysis = useMemo(() => {
    const legs: Array<{
      from: string;
      to: string;
      km: number;
      miles: number;
      cumulativeKm: number;
      bearing: number;
    }> = [];

    let totalKm = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const segKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
      totalKm += segKm;
      legs.push({
        from: a.name || `Stop ${i + 1}`,
        to: b.name || `Stop ${i + 2}`,
        km: segKm,
        miles: segKm * KM_TO_MILES,
        cumulativeKm: totalKm,
        bearing: initialBearing(a.lat, a.lon, b.lat, b.lon),
      });
    }

    const totalMiles = totalKm * KM_TO_MILES;
    const totalNauticalMiles = totalKm * KM_TO_NM;
    const estimatedRoadKm = totalKm * Math.max(1, roadFactor);
    const estimatedRoadMiles = estimatedRoadKm * KM_TO_MILES;

    const directHours = speedKmh > 0 ? totalKm / speedKmh : 0;
    const roadHours = speedKmh > 0 ? estimatedRoadKm / speedKmh : 0;

    return {
      legs,
      totalKm,
      totalMiles,
      totalNauticalMiles,
      estimatedRoadKm,
      estimatedRoadMiles,
      directHours,
      roadHours,
    };
  }, [waypoints, speedKmh, roadFactor]);

  // Compute SVG bounding box for proportional coordinate plot
  const svgProjection = useMemo(() => {
    const lats = waypoints.map((w) => w.lat);
    const lons = waypoints.map((w) => w.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const latSpan = Math.max(1.5, (maxLat - minLat) * 1.45);
    const lonSpan = Math.max(2.0, (maxLon - minLon) * 1.45);
    const midLat = (minLat + maxLat) / 2;
    const midLon = (minLon + maxLon) / 2;

    const width = 560;
    const height = 240;
    const pad = 34;

    const points = waypoints.map((wp, idx) => {
      const xNorm = (wp.lon - (midLon - lonSpan / 2)) / lonSpan;
      const yNorm = 1 - (wp.lat - (midLat - latSpan / 2)) / latSpan;
      return {
        ...wp,
        idx,
        x: pad + xNorm * (width - pad * 2),
        y: pad + yNorm * (height - pad * 2),
      };
    });

    return { width, height, points };
  }, [waypoints]);

  return (
    <div className="space-y-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Kilometer Distance Map & Multi-Stop Coordinate Planner
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Plot multi-stop routes by city or latitude/longitude to calculate exact great-circle kilometers, miles, bearings, and travel ETA.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyPreset(PRESETS[0])}
            className="self-start rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            Reset Corridor
          </button>
        </div>

        <div className="mb-7">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Route Presets</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((preset) => {
              const isSelected = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap truncate">{preset.label}</div>
                  <div
                    className={`mt-0.5 text-[11px] line-clamp-1 ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {preset.summary}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Route Waypoints ({waypoints.length} stops)
              </span>
              <span className="text-xs text-slate-500">Decimal degrees (WGS84)</span>
            </div>

            <div className="space-y-2.5">
              {waypoints.map((wp, idx) => (
                <div
                  key={wp.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[11px] font-mono font-semibold text-white">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        aria-label={`Stop ${idx + 1} label`}
                        value={wp.name}
                        onChange={(e) => updateWaypoint(wp.id, 'name', e.target.value)}
                        className="w-36 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-900 sm:w-44"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Select city for stop ${idx + 1}`}
                        value=""
                        onChange={(e) => {
                          if (e.target.value) applyCityToWaypoint(wp.id, e.target.value);
                        }}
                        className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600"
                      >
                        <option value="">City...</option>
                        {CITY_DIRECTORY.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      {waypoints.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeStop(wp.id)}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-50"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-500">Lat</span>
                      <input
                        type="number"
                        step="0.0001"
                        aria-label={`Stop ${idx + 1} latitude`}
                        value={wp.lat}
                        onChange={(e) => updateWaypoint(wp.id, 'lat', e.target.value)}
                        className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs font-mono tabular-nums text-slate-900"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-500">Lon</span>
                      <input
                        type="number"
                        step="0.0001"
                        aria-label={`Stop ${idx + 1} longitude`}
                        value={wp.lon}
                        onChange={(e) => updateWaypoint(wp.id, 'lon', e.target.value)}
                        className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs font-mono tabular-nums text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
              <select
                aria-label="Choose city to append"
                value={selectedCityToAdd}
                onChange={(e) => setSelectedCityToAdd(e.target.value)}
                className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                {CITY_DIRECTORY.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.lat.toFixed(2)}, {c.lon.toFixed(2)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addStop}
                className="rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
              >
                + Add Stop
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="km-speed" className="block text-xs font-medium text-slate-700">
                  Average Travel Speed (km/h)
                </label>
                <input
                  id="km-speed"
                  type="number"
                  min={5}
                  max={950}
                  step={5}
                  value={speedKmh}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setSpeedKmh(Math.max(1, Number(e.target.value) || 60));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="km-detour" className="block text-xs font-medium text-slate-700">
                  Road Circuity Multiplier (1.00 = Air)
                </label>
                <input
                  id="km-detour"
                  type="number"
                  min={1}
                  max={2}
                  step={0.02}
                  value={roadFactor}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setRoadFactor(Math.max(1, Number(e.target.value) || 1));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Straight-Line Great-Circle Distance
                  </div>
                  <div className="mt-1 text-3xl font-bold tracking-tight font-mono tabular-nums text-slate-900 sm:text-4xl">
                    {analysis.totalKm.toFixed(1)} km
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Estimated Road Distance (×{roadFactor.toFixed(2)})</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-sky-700">
                    {analysis.estimatedRoadKm.toFixed(1)} km
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs text-slate-500">Miles (Direct)</div>
                  <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                    {analysis.totalMiles.toFixed(1)} mi
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Nautical Miles</div>
                  <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                    {analysis.totalNauticalMiles.toFixed(1)} NM
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Road ETA ({speedKmh} km/h)</div>
                  <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-emerald-700">
                    {formatDuration(analysis.roadHours)}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">Coordinate Route Map Plot</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    Direct ETA: {formatDuration(analysis.directHours)}
                  </span>
                </div>
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <svg
                    viewBox={`0 0 ${svgProjection.width} ${svgProjection.height}`}
                    className="h-48 w-full"
                    role="img"
                    aria-label="Proportional coordinate route plot"
                  >
                    {[48, 96, 144, 192].map((y) => (
                      <line
                        key={`h-${y}`}
                        x1={0}
                        y1={y}
                        x2={svgProjection.width}
                        y2={y}
                        stroke="#f1f5f9"
                        strokeWidth={1}
                      />
                    ))}
                    {[112, 224, 336, 448].map((x) => (
                      <line
                        key={`v-${x}`}
                        x1={x}
                        y1={0}
                        x2={x}
                        y2={svgProjection.height}
                        stroke="#f1f5f9"
                        strokeWidth={1}
                      />
                    ))}

                    {svgProjection.points.slice(0, -1).map((pt, i) => {
                      const next = svgProjection.points[i + 1];
                      const mx = (pt.x + next.x) / 2;
                      const my = (pt.y + next.y) / 2;
                      const leg = analysis.legs[i];
                      return (
                        <g key={`seg-${pt.id}`}>
                          <line
                            x1={pt.x}
                            y1={pt.y}
                            x2={next.x}
                            y2={next.y}
                            stroke="#0284c7"
                            strokeWidth={2.5}
                            strokeDasharray="5 4"
                          />
                          {leg && (
                            <text
                              x={mx}
                              y={my - 6}
                              textAnchor="middle"
                              className="fill-slate-600 font-mono text-[10px]"
                            >
                              {leg.km.toFixed(0)} km
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {svgProjection.points.map((pt, i) => (
                      <g key={`pt-${pt.id}`}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={6}
                          fill={i === 0 ? '#059669' : i === svgProjection.points.length - 1 ? '#0f172a' : '#0284c7'}
                          stroke="#ffffff"
                          strokeWidth={2}
                        />
                        <text
                          x={pt.x}
                          y={pt.y + 16}
                          textAnchor="middle"
                          className="fill-slate-900 text-[10px] font-semibold"
                        >
                          {i + 1}. {pt.name.split(',')[0]}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              </div>

              <div className="mt-4 space-y-1.5 text-xs">
                <div className="font-semibold text-slate-800">Segment-by-Segment Distance Log</div>
                {analysis.legs.map((leg, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between border-b border-slate-200/70 py-1 text-slate-600 last:border-b-0"
                  >
                    <span className="truncate pr-2">
                      {idx + 1}. {leg.from} → {leg.to} ({leg.bearing.toFixed(0)}°)
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {leg.km.toFixed(1)} km (Σ {leg.cumulativeKm.toFixed(1)})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
              <strong className="text-slate-800">Straight-Line vs. Road Distance Note:</strong>{' '}
              Haversine coordinates measure geodesic ("as-the-crow-flies") distance across Earth's
              curved surface. Real driving routes require navigating terrain, rivers, and highway
              grids, typically adding 15%–30% (1.15×–1.30×) to straight-line kilometers.
            </div>
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Does a Kilometer Distance Map Calculate Route Distances?
          </h2>
          <p className="text-base text-slate-700">
            A kilometer distance map calculates the shortest path between geographic coordinates
            across Earth's curved surface using the spherical Haversine formula with a mean Earth
            radius of 6,371.01 kilometers. For multi-stop trips, it sums each leg's geodesic
            kilometers, converts totals into miles and nautical miles, and applies an optional road
            circuity multiplier to estimate highway driving distance and arrival time.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 sm:text-sm">
            d = 2 · R · arcsin(√(sin²(Δφ/2) + cos(φ₁)·cos(φ₂)·sin²(Δλ/2))) where R = 6,371.0088 km |
            Miles = Kilometers × 0.621371
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How Coordinate Distance & Multi-Stop Mapping Work Step by Step
          </h2>
          <p>
            Measuring travel distances accurately requires converting flat map pins into spherical
            angles. Whether you are planning freight corridors, flight legs, or cross-country road
            itineraries with a <strong>kilometer distance map</strong>, four computational steps
            turn latitude and longitude pairs into reliable distance and ETA metrics.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Convert Decimal Degrees into Radians
          </h3>
          <p>
            Geographic coordinates use latitude (φ, from −90° South to +90° North) and longitude (λ,
            from −180° West to +180° East). Because trigonometric functions operate in radians, each
            waypoint's latitude and longitude are multiplied by π / 180 before evaluating chord
            angles across the sphere.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Compute Great-Circle Arcs with the Haversine Formula
          </h3>
          <p>
            Unlike flat Euclidean Pythagorean distance—which breaks down over long spans because
            Earth curves and longitude lines converge toward the poles—the Haversine formula
            computes the central angle between two points on a sphere and multiplies by Earth's
            volumetric mean radius (6,371.0088 km). It remains numerically stable even for short
            neighborhood hops under one kilometer.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Accumulate Multi-Stop Legs, Bearings & Unit Conversions
          </h3>
          <p>
            For routes with three or more waypoints, each consecutive pair forms a leg with its own
            initial compass bearing (0° North, 90° East, 180° South, 270° West) and cumulative
            kilometer sum. Multiplying kilometers by 0.621371 yields statute miles, while
            multiplying by 0.539957 yields international nautical miles (1 NM = 1.852 km exact).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 4: Adjust Straight-Line Distance for Real Road Circuity
          </h3>
          <p>
            Straight-line geodesic distance represents the physical minimum between two coordinates—an
            exact fit for aviation and maritime planning. Ground vehicles follow road networks around
            mountains, coastlines, and urban grids. Applying a empirical circuity factor of 1.18× to
            1.28× turns straight-line kilometers into realistic driving distance and travel time.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked Kilometer Distance Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Two-City Corridor (New York to Boston)
          </h3>
          <p>
            New York City sits at (40.7128° N, −74.0060° W) and Boston sits at (42.3601° N,
            −71.0589° W). Evaluating the Haversine arc yields a straight-line distance of 306.1 km
            (190.2 miles or 165.3 nautical miles) at an initial northeast bearing of 53°. Applying a
            typical Northeast highway circuity multiplier of 1.18× gives an estimated road distance
            of 361.2 km (224.4 miles), requiring roughly 4 hours 15 minutes at an 85 km/h average
            highway pace.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: Three-Stop Rail Corridor (London → Paris → Brussels)
          </h3>
          <p>
            Leg 1 from London (51.5074°, −0.1278°) to Paris (48.8566°, 2.3522°) spans 343.6 km
            southeast. Leg 2 from Paris to Brussels (50.8503°, 4.3517°) adds 264.1 km northeast,
            producing a cumulative straight-line route of 607.7 km (377.6 miles). With a 1.22×
            surface circuity factor, estimated ground distance reaches 741.4 km, or about 7 hours 48
            minutes at 95 km/h.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: Long-Haul Multi-Stop Route (Sydney → Canberra → Melbourne)
          </h3>
          <p>
            From Sydney (−33.8688°, 151.2093°) southwest to Canberra (−35.2809°, 149.1300°), the
            geodesic leg measures 247.3 km. Continuing from Canberra to Melbourne (−37.8136°,
            144.9631°) adds 466.5 km, totaling 713.8 km straight-line (443.5 miles). At a 1.22× road
            detour factor, highway travel equals approximately 870.8 km—closely matching the Hume
            Highway driving distance of ~880 km.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Distance Units & Road Circuity Factor Reference Table
          </h2>
          <p>
            Use the conversion constants and regional circuity benchmarks below when translating
            kilometer distance map outputs into logistics budgets, fuel estimates, or aviation logs.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Terrain / Route Profile</th>
                  <th className="px-4 py-3 text-right">Circuity Multiplier</th>
                  <th className="px-4 py-3 text-right">Example (500 km Air)</th>
                  <th className="px-4 py-3">Typical Real-World Use Case</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono tabular-nums text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Direct Geodesic / Air</td>
                  <td className="px-4 py-3 text-right">1.00×</td>
                  <td className="px-4 py-3 text-right">500.0 km (310.7 mi)</td>
                  <td className="px-4 py-3 font-sans text-slate-600">Flights, radio links, boundary radii</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Flat Highway Grid</td>
                  <td className="px-4 py-3 text-right">1.15× – 1.20×</td>
                  <td className="px-4 py-3 text-right">575 – 600 km</td>
                  <td className="px-4 py-3 font-sans text-slate-600">Interstate corridors, plains freight</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Mixed Suburban / Regional</td>
                  <td className="px-4 py-3 text-right">1.22× – 1.28×</td>
                  <td className="px-4 py-3 text-right">610 – 640 km</td>
                  <td className="px-4 py-3 font-sans text-slate-600">Multi-city driving & delivery vans</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Mountainous / Coastal</td>
                  <td className="px-4 py-3 text-right">1.35× – 1.55×</td>
                  <td className="px-4 py-3 text-right">675 – 775 km</td>
                  <td className="px-4 py-3 font-sans text-slate-600">Alpine passes, fjords, island ferries</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Coordinate Mistakes & Accuracy Verification Tips
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Do Not Confuse East/West or North/South Signs
          </h3>
          <p>
            Western Hemisphere longitudes (North and South America, UK west of Greenwich) must be
            entered as negative numbers, while Southern Hemisphere latitudes (Australia, South
            Africa, Brazil) are negative. Omitting a minus sign places a city on the opposite side
            of the globe—turning a 300 km regional trip into an 11,000 km intercontinental arc.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Convert Degrees-Minutes-Seconds (DMS) Before Entering
          </h3>
          <p>
            Many atlases list coordinates as degrees, minutes, and seconds (such as 51°30'26" N).
            Divide minutes by 60 and seconds by 3,600 before adding them to degrees: 51 + 30/60 +
            26/3600 = 51.5072°. Entering raw minutes directly as decimals shifts locations by dozens
            of kilometers.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Spherical vs. Ellipsoidal Precision (Haversine vs. Vincenty)
          </h3>
          <p>
            Because Earth is slightly flattened at the poles (an oblate spheroid with equatorial
            radius 6,378.1 km and polar radius 6,356.8 km), spherical Haversine calculations differ
            from WGS84 Vincenty ellipsoidal geodesics by less than 0.3%—more than precise enough for
            route planning, travel budgeting, and regional mapping.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Account for Longitude Convergence at High Latitudes and Elevation Gain
          </h3>
          <p>
            While one degree of latitude always spans roughly 111.1 kilometers from the equator to
            the poles, one degree of longitude shrinks proportionally with the cosine of latitude—from
            111.3 km at the equator down to 70 km around London or Berlin and zero at the poles.
            Flat square grid maps visually distort high-latitude east-west legs, whereas Haversine
            trigonometry handles polar convergence automatically. For alpine trucking, cycling, or
            hiking routes with steep elevation gain, increase the road circuity multiplier toward
            1.35×–1.50× to capture switchbacks and grade climbs.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the Kilometer Distance Map
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. Why is driving distance always longer than straight-line distance on a kilometer map?
            </h3>
            <p className="mt-1 text-sm">
              Straight-line distance measures the shortest mathematical arc across Earth's surface
              without obstacles. Real-world highways must route around mountains, lakes, rivers,
              private land, and city street grids. Across developed road networks, driving distance
              typically averages 1.18× to 1.28× the straight-line kilometer total.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. How do I convert kilometers to miles quickly?
            </h3>
            <p className="mt-1 text-sm">
              Multiply kilometers by 0.621371 to get exact miles, or divide kilometers by 1.609344.
              For quick mental estimation, take 60% of the kilometer value and add 2% (for example,
              100 km ≈ 62.14 miles, and 500 km ≈ 310.69 miles). Our calculator displays kilometers,
              miles, and nautical miles simultaneously.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. Can I measure multi-stop delivery or travel routes with this tool?
            </h3>
            <p className="mt-1 text-sm">
              Yes. Click "+ Add Stop" to append as many cities or custom latitude/longitude
              waypoints as needed. The route log computes each individual leg's distance, compass
              bearing, and cumulative kilometer total, while the interactive coordinate map plots the
              entire sequence proportionally.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. What is the difference between a kilometer and a nautical mile?
            </h3>
            <p className="mt-1 text-sm">
              One kilometer equals 1,000 meters, whereas one international nautical mile equals
              exactly 1,852 meters (1.852 km), originally derived from one arcminute of latitude
              along Earth's meridian. Aviation and maritime navigators prefer nautical miles because
              degree coordinates map directly onto chart scales.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. How accurate is the Haversine formula used in this kilometer distance map?
            </h3>
            <p className="mt-1 text-sm">
              Using Earth's volumetric mean radius of 6,371.0088 km, the Haversine formula is
              accurate to within roughly 0.1% to 0.3% of ellipsoidal WGS84 geodesic distances
              anywhere on Earth. Over a 1,000 km route, that equals a variance of only 1 to 3
              kilometers.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. What does the initial compass bearing in degrees tell me?
            </h3>
            <p className="mt-1 text-sm">
              Initial bearing indicates the compass heading you would face when departing Stop A
              directly toward Stop B along a great circle: 0° is due North, 90° is East, 180° is
              South, and 270° is West. On long east-west flights at high latitudes, bearing gradually
              curves along the great-circle path.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. How should I set the speed and road factor for realistic ETA estimates?
            </h3>
            <p className="mt-1 text-sm">
              For highway car travel, set average speed to 80–95 km/h (accounting for rest stops and
              urban exits) and a road multiplier of 1.20–1.25. For high-speed rail, set 180–240 km/h
              with a 1.15 multiplier. For commercial flights, set road multiplier to 1.00 and cruise
              speed to 800–850 km/h.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
