import React, { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';

type UnitCategory =
  | 'length'
  | 'weight'
  | 'temperature'
  | 'area'
  | 'volume'
  | 'speed'
  | 'storage'
  | 'time';

interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  toBase: (val: number) => number;
  fromBase: (val: number) => number;
}

const linear = (id: string, label: string, symbol: string, factorToBase: number): UnitDef => ({
  id,
  label,
  symbol,
  toBase: (v) => v * factorToBase,
  fromBase: (v) => v / factorToBase,
});

const UNIT_GROUPS: Record<UnitCategory, { label: string; units: UnitDef[] }> = {
  length: {
    label: 'Length',
    units: [
      linear('m', 'Meter', 'm', 1),
      linear('km', 'Kilometer', 'km', 1000),
      linear('cm', 'Centimeter', 'cm', 0.01),
      linear('mm', 'Millimeter', 'mm', 0.001),
      linear('mi', 'Mile', 'mi', 1609.344),
      linear('yd', 'Yard', 'yd', 0.9144),
      linear('ft', 'Foot', 'ft', 0.3048),
      linear('in', 'Inch', 'in', 0.0254),
    ],
  },
  weight: {
    label: 'Weight',
    units: [
      linear('kg', 'Kilogram', 'kg', 1),
      linear('g', 'Gram', 'g', 0.001),
      linear('mg', 'Milligram', 'mg', 0.000001),
      linear('t', 'Metric Ton', 't', 1000),
      linear('lb', 'Pound', 'lb', 0.45359237),
      linear('oz', 'Ounce', 'oz', 0.028349523125),
    ],
  },
  temperature: {
    label: 'Temperature',
    units: [
      { id: 'c', label: 'Celsius', symbol: '°C', toBase: (v) => v, fromBase: (v) => v },
      {
        id: 'f',
        label: 'Fahrenheit',
        symbol: '°F',
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (v) => (v * 9) / 5 + 32,
      },
      {
        id: 'k',
        label: 'Kelvin',
        symbol: 'K',
        toBase: (v) => v - 273.15,
        fromBase: (v) => v + 273.15,
      },
    ],
  },
  area: {
    label: 'Area',
    units: [
      linear('sqm', 'Square Meter', 'm²', 1),
      linear('sqkm', 'Square Kilometer', 'km²', 1_000_000),
      linear('sqft', 'Square Foot', 'ft²', 0.09290304),
      linear('acre', 'Acre', 'ac', 4046.8564224),
      linear('ha', 'Hectare', 'ha', 10000),
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      linear('l', 'Liter', 'L', 1),
      linear('ml', 'Milliliter', 'mL', 0.001),
      linear('m3', 'Cubic Meter', 'm³', 1000),
      linear('gal', 'US Gallon', 'gal', 3.785411784),
      linear('cup', 'US Cup', 'cup', 0.2365882365),
      linear('floz', 'US Fluid Ounce', 'fl oz', 0.0295735295625),
    ],
  },
  speed: {
    label: 'Speed',
    units: [
      linear('mps', 'Meters / second', 'm/s', 1),
      linear('kph', 'Kilometers / hour', 'km/h', 1 / 3.6),
      linear('mph', 'Miles / hour', 'mph', 0.44704),
      linear('kt', 'Knot', 'kt', 0.5144444444),
    ],
  },
  storage: {
    label: 'Data Storage',
    units: [
      linear('b', 'Byte', 'B', 1),
      linear('kb', 'Kilobyte (1024 B)', 'KB', 1024),
      linear('mb', 'Megabyte', 'MB', 1024 ** 2),
      linear('gb', 'Gigabyte', 'GB', 1024 ** 3),
      linear('tb', 'Terabyte', 'TB', 1024 ** 4),
    ],
  },
  time: {
    label: 'Time',
    units: [
      linear('s', 'Second', 's', 1),
      linear('ms', 'Millisecond', 'ms', 0.001),
      linear('min', 'Minute', 'min', 60),
      linear('hr', 'Hour', 'hr', 3600),
      linear('day', 'Day', 'd', 86400),
      linear('wk', 'Week', 'wk', 604800),
    ],
  },
};

function formatConverted(num: number): string {
  if (!Number.isFinite(num)) return '—';
  if (Math.abs(num) === 0) return '0';
  if (Math.abs(num) >= 1e9 || (Math.abs(num) < 1e-5 && Math.abs(num) > 0)) {
    return num.toExponential(4);
  }
  return Number(num.toPrecision(7)).toString();
}

export function UnitConverterTool() {
  const [category, setCategory] = useState<UnitCategory>('length');
  const [fromId, setFromId] = useState('m');
  const [toId, setToId] = useState('ft');
  const [inputVal, setInputVal] = useState('10');

  const group = UNIT_GROUPS[category];

  const handleCategoryChange = (nextCat: UnitCategory) => {
    setCategory(nextCat);
    const units = UNIT_GROUPS[nextCat].units;
    setFromId(units[0].id);
    setToId(units[1]?.id ?? units[0].id);
  };

  const fromUnit = group.units.find((u) => u.id === fromId) ?? group.units[0];
  const toUnit = group.units.find((u) => u.id === toId) ?? group.units[1] ?? group.units[0];

  const numericInput = inputVal.trim() === '' ? NaN : Number(inputVal);

  const outputText = useMemo(() => {
    if (!Number.isFinite(numericInput)) return '—';
    const base = fromUnit.toBase(numericInput);
    return formatConverted(toUnit.fromBase(base));
  }, [numericInput, fromUnit, toUnit]);

  const allEquivalents = useMemo(() => {
    if (!Number.isFinite(numericInput)) return [];
    const base = fromUnit.toBase(numericInput);
    return group.units.map((u) => ({
      ...u,
      value: formatConverted(u.fromBase(base)),
    }));
  }, [numericInput, fromUnit, group.units]);

  const handleSwap = () => {
    setFromId(toUnit.id);
    setToId(fromUnit.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
        {(Object.keys(UNIT_GROUPS) as UnitCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategoryChange(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {UNIT_GROUPS[cat].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-end gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-[1fr_auto_1fr] dark:border-slate-800 dark:bg-slate-900/50">
        <div className="space-y-2">
          <label htmlFor="unit-from-val" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            From
          </label>
          <div className="flex gap-2">
            <input
              id="unit-from-val"
              type="number"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <select
              aria-label="Source unit"
              value={fromUnit.id}
              onChange={(e) => setFromId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {group.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap units"
          className="inline-flex h-10 w-10 items-center justify-center self-center md:self-end rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
        >
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="space-y-2">
          <label htmlFor="unit-to-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            To
          </label>
          <div className="flex gap-2">
            <div className="flex w-full items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm font-semibold text-blue-600 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-blue-400">
              {outputText}
            </div>
            <select
              id="unit-to-select"
              aria-label="Target unit"
              value={toUnit.id}
              onChange={(e) => setToId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {group.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {allEquivalents.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
            All {group.label} Equivalents
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {allEquivalents.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
              >
                <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {item.value} {item.symbol}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
