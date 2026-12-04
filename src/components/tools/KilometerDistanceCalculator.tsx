import React, { useMemo, useState } from 'react';

interface Waypoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

interface CityPreset {
  name: string;
  lat: number;
  lon: number;
}

interface RoutePreset {
  id: string;
  label: string;
  points: { name: string; lat: number; lon: number }[];
}

const WORLD_CITIES: CityPreset[] = [
  { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
  { name: 'Paris, France', lat: 48.8566, lon: 2.3522 },
  { name: 'Amsterdam, Netherlands', lat: 52.3676, lon: 4.9041 },
  { name: 'New York, USA', lat: 40.7128, lon: -74.006 },
  { name: 'Boston, USA', lat: 42.3601, lon: -71.0589 },
  { name: 'Chicago, USA', lat: 41.8781, lon: -87.6298 },
  { name: 'Los Angeles, USA', lat: 34.0522, lon: -118.2437 },
  { name: 'Toronto, Canada', lat: 43.6532, lon: -79.3832 },
  { name: 'Montreal, Canada', lat: 45.5017, lon: -73.5673 },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503 },
  { name: 'Osaka, Japan', lat: 34.6937, lon: 135.5023 },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093 },
];

const ROUTE_PRESETS: RoutePreset[] = [
  {
    id: 'lon-par',
    label: 'Short City Route (London → Paris)',
    points: [
      { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
      { name: 'Paris, France', lat: 48.8566, lon: 2.3522 },
    ],
  },
  {
    id: 'nyc-bos',
    label: 'Regional Corridor (NYC → Boston)',
    points: [
      { name: 'New York, USA', lat: 40.7128, lon: -74.006 },
      { name: 'Boston, USA', lat: 42.3601, lon: -71.0589 },
    ],
  },
  {
    id: 'euro-3stop',
    label: 'Multi-Stop (London → Paris → AMS)',
    points: [
      { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
      { name: 'Paris, France', lat: 48.8566, lon: 2.3522 },
      { name: 'Amsterdam, Netherlands', lat: 52.3676, lon: 4.9041 },
    ],
  },
  {
    id: 'nyc-la',
    label: 'Long Cross-Country (NYC → LA)',
    points: [
      { name: 'New York, USA', lat: 40.7128, lon: -74.006 },
      { name: 'Chicago, USA', lat: 41.8781, lon: -87.6298 },
      { name: 'Los Angeles, USA', lat: 34.0522, lon: -118.2437 },
    ],
  },
];

const EARTH_RADIUS_KM = 6371.0088;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineDetails(lat1: number, lon1: number, lat2: number, lon2: number) {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const km = EARTH_RADIUS_KM * c;
  return { km, a, c, dLat, dLon };
}

function initialBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const lambda = toRadians(lon2 - lon1);
  const y = Math.sin(lambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(lambda);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function formatDuration(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return '0m';
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export default function KilometerDistanceCalculator() {
  const [activePresetId, setActivePresetId] = useState<string>('lon-par');
  const [waypoints, setWaypoints] = useState<Waypoint[]>([
    { id: 'wp-1', name: 'London, UK', lat: 51.5074, lon: -0.1278 },
    { id: 'wp-2', name: 'Paris, France', lat: 48.8566, lon: 2.3522 },
  ]);
  const [customSpeedKmh, setCustomSpeedKmh] = useState<number>(80);
  const [selectedCityToAdd, setSelectedCityToAdd] = useState<string>(WORLD_CITIES[2].name);
  const [copied, setCopied] = useState<boolean>(false);

  const applyRoutePreset = (preset: RoutePreset) => {
    setActivePresetId(preset.id);
    setWaypoints(
      preset.points.map((pt, idx) => ({
        id: `wp-${Date.now()}-${idx}`,
        name: pt.name,
        lat: pt.lat,
        lon: pt.lon,
      }))
    );
  };

  const handleReset = () => {
    applyRoutePreset(ROUTE_PRESETS[0]);
    setCustomSpeedKmh(80);
    setCopied(false);
  };

  const updateWaypoint = (id: string, field: 'name' | 'lat' | 'lon', value: string) => {
    setActivePresetId('custom');
    setWaypoints((prev) =>
      prev.map((wp) => {
        if (wp.id !== id) return wp;
        if (field === 'name') return { ...wp, name: value };
        const num = Number(value);
        if (!Number.isFinite(num)) return wp;
        if (field === 'lat') return { ...wp, lat: Math.max(-90, Math.min(90, num)) };
        return { ...wp, lon: Math.max(-180, Math.min(180, num)) };
      })
    );
  };

  const assignCityToWaypoint = (id: string, cityName: string) => {
    setActivePresetId('custom');
    const city = WORLD_CITIES.find((c) => c.name === cityName);
    if (!city) return;
    setWaypoints((prev) =>
      prev.map((wp) => (wp.id === id ? { ...wp, name: city.name, lat: city.lat, lon: city.lon } : wp))
    );
  };

  const addWaypoint = () => {
    setActivePresetId('custom');
    const city = WORLD_CITIES.find((c) => c.name === selectedCityToAdd) ?? WORLD_CITIES[0];
    setWaypoints((prev) => [
      ...prev,
      {
        id: `wp-${Date.now()}`,
        name: city.name,
        lat: city.lat,
        lon: city.lon,
      },
    ]);
  };

  const removeWaypoint = (id: string) => {
    if (waypoints.length <= 2) return;
    setActivePresetId('custom');
    setWaypoints((prev) => prev.filter((wp) => wp.id !== id));
  };

  const reverseRoute = () => {
    setActivePresetId('custom');
    setWaypoints((prev) => [...prev].reverse());
  };

  const routeMetrics = useMemo(() => {
    const segments: {
      index: number;
      from: string;
      to: string;
      km: number;
      miles: number;
      nauticalMiles: number;
      bearing: number;
      a: number;
      c: number;
    }[] = [];

    let totalKm = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      const p1 = waypoints[i];
      const p2 = waypoints[i + 1];
      const details = haversineDetails(p1.lat, p1.lon, p2.lat, p2.lon);
      const bearing = initialBearingDeg(p1.lat, p1.lon, p2.lat, p2.lon);
      totalKm += details.km;
      segments.push({
        index: i + 1,
        from: p1.name || `Point ${i + 1}`,
        to: p2.name || `Point ${i + 2}`,
        km: details.km,
        miles: details.km * 0.621371,
        nauticalMiles: details.km * 0.539957,
        bearing,
        a: details.a,
        c: details.c,
      });
    }

    const totalMiles = totalKm * 0.621371;
    const totalNm = totalKm * 0.539957;
    const estRoadKm = totalKm * 1.2;

    const lats = waypoints.map((w) => w.lat);
    const lons = waypoints.map((w) => w.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);

    const latSpan = Math.max(2, maxLat - minLat);
    const lonSpan = Math.max(2, maxLon - minLon);
    const padLat = latSpan * 0.25;
    const padLon = lonSpan * 0.25;

    const boundMinLat = Math.max(-85, minLat - padLat);
    const boundMaxLat = Math.min(85, maxLat + padLat);
    const boundMinLon = minLon - padLon;
    const boundMaxLon = maxLon + padLon;

    const svgW = 640;
    const svgH = 240;

    const project = (lat: number, lon: number) => {
      const x =
        ((lon - boundMinLon) / Math.max(0.001, boundMaxLon - boundMinLon)) * (svgW - 80) + 40;
      const y =
        svgH -
        (((lat - boundMinLat) / Math.max(0.001, boundMaxLat - boundMinLat)) * (svgH - 60) + 30);
      return { x, y };
    };

    const projectedPoints = waypoints.map((wp, idx) => ({
      ...wp,
      idx,
      ...project(wp.lat, wp.lon),
    }));

    return {
      segments,
      totalKm,
      totalMiles,
      totalNm,
      estRoadKm,
      projectedPoints,
      svgW,
      svgH,
      boundMinLat,
      boundMaxLat,
      boundMinLon,
      boundMaxLon,
    };
  }, [waypoints]);

  const segmentColors = ['bg-blue-600', 'bg-slate-700', 'bg-emerald-600', 'bg-amber-500'];

  const handleCopySummary = async () => {
    const legLines = routeMetrics.segments.map(
      (s) => `Leg ${s.index}: ${s.from} -> ${s.to} = ${s.km.toFixed(2)} km (${s.miles.toFixed(2)} mi, ${s.bearing.toFixed(0)}°)`
    );
    const summary = [
      `Kilometer Distance Map Summary (Haversine Straight-Line)`,
      ...legLines,
      `Total Straight-Line Distance: ${routeMetrics.totalKm.toFixed(2)} km (${routeMetrics.totalMiles.toFixed(2)} mi / ${routeMetrics.totalNm.toFixed(2)} nm)`,
      `Est. Driving Time (${customSpeedKmh} km/h): ${formatDuration(routeMetrics.totalKm / Math.max(1, customSpeedKmh))}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="w-full max-w-5xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            Haversine Geodesic Distance · Interactive Coordinate Route Map
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Kilometer Distance Map &amp; Coordinate Calculator
          </h2>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={reverseRoute}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Swap / Reverse
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* SXO: One-Click Scenario Presets Bar */}
      <div className="mt-6">
        <span className="block text-xs font-semibold text-slate-700 mb-2">
          One-Click Route Presets
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ROUTE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyRoutePreset(preset)}
              className={`px-3 py-2.5 text-left text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                activePresetId === preset.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="block truncate">{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Coordinate Map */}
      <div className="mt-6 border border-slate-200 rounded-xl overflow-hidden bg-slate-950 text-white">
        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            Interactive Coordinate Map ({waypoints.length} Waypoints)
          </span>
          <span className="font-mono tabular-nums text-slate-400">
            Lat {routeMetrics.boundMinLat.toFixed(1)}°..{routeMetrics.boundMaxLat.toFixed(1)}° · Lon{' '}
            {routeMetrics.boundMinLon.toFixed(1)}°..{routeMetrics.boundMaxLon.toFixed(1)}°
          </span>
        </div>

        <svg
          viewBox={`0 0 ${routeMetrics.svgW} ${routeMetrics.svgH}`}
          className="w-full h-52 sm:h-60 block"
          role="img"
          aria-label="Coordinate route map showing straight-line Haversine segments between waypoints"
        >
          {[0.2, 0.4, 0.6, 0.8].map((frac) => (
            <React.Fragment key={frac}>
              <line
                x1={0}
                y1={routeMetrics.svgH * frac}
                x2={routeMetrics.svgW}
                y2={routeMetrics.svgH * frac}
                stroke="#1e293b"
                strokeWidth="1"
              />
              <line
                x1={routeMetrics.svgW * frac}
                y1={0}
                x2={routeMetrics.svgW * frac}
                y2={routeMetrics.svgH}
                stroke="#1e293b"
                strokeWidth="1"
              />
            </React.Fragment>
          ))}

          {routeMetrics.projectedPoints.map((pt, idx) => {
            if (idx === routeMetrics.projectedPoints.length - 1) return null;
            const next = routeMetrics.projectedPoints[idx + 1];
            const midX = (pt.x + next.x) / 2;
            const midY = (pt.y + next.y) / 2;
            const seg = routeMetrics.segments[idx];
            return (
              <g key={`${pt.id}-${next.id}`}>
                <line
                  x1={pt.x}
                  y1={pt.y}
                  x2={next.x}
                  y2={next.y}
                  stroke="#3b82f6"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
                {seg && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect x="-36" y="-11" width="72" height="20" rx="4" fill="#0f172a" stroke="#334155" />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {seg.km.toFixed(0)} km
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {routeMetrics.projectedPoints.map((pt, idx) => (
            <g key={pt.id} transform={`translate(${pt.x}, ${pt.y})`}>
              <circle r="7" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
              <text x="0" y="-12" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="600">
                {idx + 1}. {pt.name}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Waypoints & Custom Speed */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Coordinate Waypoints</h3>
            <div className="flex items-center gap-2">
              <select
                aria-label="Choose city to add as waypoint"
                value={selectedCityToAdd}
                onChange={(e) => setSelectedCityToAdd(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              >
                {WORLD_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addWaypoint}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                + Add Stop
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {waypoints.map((wp, idx) => (
              <div key={wp.id} className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-500">Stop {idx + 1}</span>
                    <input
                      type="text"
                      aria-label={`Waypoint ${idx + 1} name`}
                      value={wp.name}
                      onChange={(e) => updateWaypoint(wp.id, 'name', e.target.value)}
                      className="px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-md w-36 sm:w-44"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label={`Load preset city for stop ${idx + 1}`}
                      value=""
                      onChange={(e) => assignCityToWaypoint(wp.id, e.target.value)}
                      className="px-2 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-600"
                    >
                      <option value="" disabled>
                        Pick city...
                      </option>
                      {WORLD_CITIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    {waypoints.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeWaypoint(wp.id)}
                        className="px-2 py-1 text-xs text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Latitude (-90 to 90)</label>
                    <div className="flex items-center border border-slate-300 rounded-md bg-white">
                      <input
                        type="number"
                        step={0.0001}
                        min={-90}
                        max={90}
                        value={wp.lat}
                        onChange={(e) => updateWaypoint(wp.id, 'lat', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-transparent focus:outline-none"
                      />
                      <span className="pr-2 text-[11px] font-mono text-slate-400">°</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Longitude (-180 to 180)</label>
                    <div className="flex items-center border border-slate-300 rounded-md bg-white">
                      <input
                        type="number"
                        step={0.0001}
                        min={-180}
                        max={180}
                        value={wp.lon}
                        onChange={(e) => updateWaypoint(wp.id, 'lon', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-transparent focus:outline-none"
                      />
                      <span className="pr-2 text-[11px] font-mono text-slate-400">°</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-4">
            <div>
              <label htmlFor="custom-kmh" className="block text-xs font-semibold text-slate-800">
                Custom Travel Pace
              </label>
              <span className="text-[11px] text-slate-500">Used to estimate route travel duration</span>
            </div>
            <div className="flex items-center border border-slate-300 rounded-lg bg-white w-32">
              <input
                id="custom-kmh"
                type="number"
                min={1}
                max={2000}
                value={customSpeedKmh}
                onChange={(e) => setCustomSpeedKmh(Math.max(1, Number(e.target.value)))}
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
              />
              <span className="pr-2.5 text-xs font-mono text-slate-500">km/h</span>
            </div>
          </div>
        </div>

        {/* Right: Hero Card, Mini-Cards, Visual Split, Step Trace, Actions */}
        <div className="lg:col-span-6 space-y-5">
          {/* Primary Hero Card */}
          <div className="bg-slate-900 text-white rounded-xl p-6">
            <p className="text-xs font-medium text-slate-300">
              Total Straight-Line Kilometer Distance (Haversine)
            </p>
            <div className="mt-2 text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight">
              {routeMetrics.totalKm.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              <span className="text-xl font-normal text-slate-300">km</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400 font-mono tabular-nums">
              {routeMetrics.totalMiles.toFixed(2)} statute mi · Est. road route ~{routeMetrics.estRoadKm.toFixed(0)} km
            </p>
          </div>

          {/* 4 Secondary Metric Mini-Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Miles (mi)</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {routeMetrics.totalMiles.toFixed(1)} mi
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Nautical (nm)</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {routeMetrics.totalNm.toFixed(1)} nm
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Custom Pace</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatDuration(routeMetrics.totalKm / Math.max(1, customSpeedKmh))}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Flight (850km/h)</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatDuration(routeMetrics.totalKm / 850)}
              </span>
            </div>
          </div>

          {/* Visual Segment Distance Split */}
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2.5">
              <span>Route Leg Share ({routeMetrics.segments.length} Segment{routeMetrics.segments.length > 1 ? 's' : ''})</span>
              <span className="font-mono tabular-nums text-slate-500">
                {routeMetrics.totalKm.toFixed(1)} km total
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100">
              {routeMetrics.segments.map((seg, idx) => {
                const pct = routeMetrics.totalKm > 0 ? (seg.km / routeMetrics.totalKm) * 100 : 100;
                return (
                  <div
                    key={seg.index}
                    style={{ width: `${pct}%` }}
                    className={`${segmentColors[idx % segmentColors.length]} h-full transition-all duration-200`}
                  />
                );
              })}
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              {routeMetrics.segments.map((seg, idx) => {
                const pct = routeMetrics.totalKm > 0 ? (seg.km / routeMetrics.totalKm) * 100 : 100;
                return (
                  <div key={seg.index} className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-700 truncate">
                      <span
                        className={`w-2.5 h-2.5 rounded-xs ${segmentColors[idx % segmentColors.length]} inline-block shrink-0`}
                      />
                      {seg.from} → {seg.to}
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 shrink-0 ml-2">
                      {seg.km.toFixed(1)} km ({pct.toFixed(0)}%) · {seg.bearing.toFixed(0)}°
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step-by-Step Haversine Trace for Leg 1 */}
          {routeMetrics.segments[0] && (
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
              <span className="block text-xs font-semibold text-slate-800 mb-2">
                Step-by-Step Haversine Formula Trace (Leg 1)
              </span>
              <ol className="space-y-1 text-xs font-mono tabular-nums text-slate-700">
                <li>1. Earth Mean Radius R = 6,371.0088 km</li>
                <li>2. Half-chord term a = {routeMetrics.segments[0].a.toFixed(6)}</li>
                <li>3. Angular distance c = 2·atan2(√a, √(1−a)) = {routeMetrics.segments[0].c.toFixed(6)} rad</li>
                <li>
                  4. Leg 1 Distance = R × c ={' '}
                  <span className="font-semibold text-slate-900">
                    {routeMetrics.segments[0].km.toFixed(2)} km
                  </span>
                </li>
              </ol>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopySummary}
              className="flex-1 min-w-[160px] px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              {copied ? 'Copied Summary!' : 'Copy Summary'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Reset Route
            </button>
          </div>
        </div>
      </div>

      {/* AEO, GEO & AIO Content */}
      <div className="mt-10 pt-8 border-t border-slate-200 space-y-8">
        <div className="border border-slate-200 bg-slate-50 rounded-xl p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Quick Answer &amp; Formula: Kilometer Distance Map Calculation
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            A kilometer distance map computes straight-line great-circle distance between latitude and longitude
            coordinates using the Haversine formula across a spherical Earth of radius 6,371.01 km. Multi-stop routes
            sum every consecutive leg in kilometers, statute miles, and nautical miles without external map keys.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-200 font-mono text-xs text-slate-800">
            Formula: d = 2 × 6,371.01 × arcsin(√(sin²(Δφ/2) + cos(φ₁)·cos(φ₂)·sin²(Δλ/2)))
          </div>
        </div>

        {/* GEO / AIO Reference Table */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">
            Major City-Pair Kilometer Distances &amp; Conversion Reference
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">Route / Conversion Benchmark</th>
                  <th className="py-3 px-4 font-semibold">Straight-Line (km)</th>
                  <th className="py-3 px-4 font-semibold">Statute Miles (mi)</th>
                  <th className="py-3 px-4 font-semibold">Est. Flight (850 km/h)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700 tabular-nums">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">London → Paris</td>
                  <td className="py-2.5 px-4 font-mono">343.56 km</td>
                  <td className="py-2.5 px-4 font-mono">213.48 mi</td>
                  <td className="py-2.5 px-4 font-mono">24m</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">New York → Boston</td>
                  <td className="py-2.5 px-4 font-mono">306.11 km</td>
                  <td className="py-2.5 px-4 font-mono">190.21 mi</td>
                  <td className="py-2.5 px-4 font-mono">22m</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Toronto → Montreal</td>
                  <td className="py-2.5 px-4 font-mono">504.14 km</td>
                  <td className="py-2.5 px-4 font-mono">313.26 mi</td>
                  <td className="py-2.5 px-4 font-mono">36m</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Tokyo → Osaka</td>
                  <td className="py-2.5 px-4 font-mono">396.52 km</td>
                  <td className="py-2.5 px-4 font-mono">246.39 mi</td>
                  <td className="py-2.5 px-4 font-mono">28m</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 5 Question-Based FAQs */}
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Kilometer Distance Map Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Why is straight-line kilometer distance shorter than road driving distance?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Straight-line Haversine distance measures the direct great-circle path as the crow flies. Ground vehicles
                follow highways, bridges, terrain detours, and urban street grids, typically making road driving
                routes 15% to 30% longer than straight-line coordinate distance.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How accurate is the Haversine formula for kilometer mapping?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Earth is slightly flattened at the poles rather than a perfect sphere, so the Haversine formula using a
                mean radius of 6,371.01 km is accurate within 0.3% to 0.5% for nearly all global city pairs and
                shipping corridors.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How do I enter custom GPS coordinates on this distance map?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Enter decimal degrees into each waypoint&apos;s Latitude (-90 to +90) and Longitude (-180 to +180)
                boxes. Northern and Eastern hemispheres take positive values, while Southern and Western coordinates—like
                New York&apos;s -74.0060 longitude—take negative signs.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Can I measure multi-stop routes with three or more waypoints?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Yes. Click Add Stop to append extra cities or custom coordinates. The interactive coordinate map
                rescales automatically, plots every geodesic segment, computes individual leg bearings and kilometers,
                and totals the combined multi-stop route distance.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How do I convert kilometers to miles and nautical miles?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Multiply kilometers by 0.621371 to obtain statute miles, or multiply kilometers by 0.539957 for
                nautical miles used in aviation and maritime navigation. Our results cards compute all three units
                simultaneously in real time.
              </p>
            </div>
          </div>
        </div>

        {/* Key Assumptions & Verification Note */}
        <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 text-xs text-slate-600 leading-relaxed space-y-1.5">
          <p className="font-semibold text-slate-800">
            Key Assumptions, Rules &amp; Official Verification Note
          </p>
          <p>
            Distances represent straight-line spherical great-circle arcs computed from WGS84 city coordinates (mean
            radius 6,371.0088 km), not turn-by-turn road navigation. Road estimates apply a 1.20× heuristic multiplier;
            check turn-by-turn highway routing for exact driving mileage.
          </p>
        </div>
      </div>
    </section>
  );
}
