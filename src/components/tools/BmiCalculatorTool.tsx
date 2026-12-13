import React, { useMemo, useState } from 'react';

export function BmiCalculatorTool() {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [heightCm, setHeightCm] = useState('175');
  const [weightKg, setWeightKg] = useState('70');

  const [heightFt, setHeightFt] = useState('5');
  const [heightIn, setHeightIn] = useState('9');
  const [weightLbs, setWeightLbs] = useState('154');

  const analysis = useMemo(() => {
    let meters = 0;
    let kg = 0;

    if (unit === 'metric') {
      const cm = Number(heightCm);
      kg = Number(weightKg);
      if (!Number.isFinite(cm) || !Number.isFinite(kg) || cm <= 0 || kg <= 0) {
        return { ok: false as const, error: 'Enter positive numbers for height (cm) and weight (kg).' };
      }
      meters = cm / 100;
    } else {
      const ft = Number(heightFt);
      const inches = Number(heightIn || 0);
      const lbs = Number(weightLbs);
      const totalInches = ft * 12 + inches;
      if (!Number.isFinite(totalInches) || !Number.isFinite(lbs) || totalInches <= 0 || lbs <= 0) {
        return { ok: false as const, error: 'Enter positive numbers for height (ft/in) and weight (lbs).' };
      }
      meters = totalInches * 0.0254;
      kg = lbs * 0.45359237;
    }

    if (meters < 0.5 || meters > 2.8) {
      return {
        ok: false as const,
        error: 'Please enter a realistic height between 50 cm (1 ft 8 in) and 280 cm (9 ft 2 in).',
      };
    }
    if (kg < 10 || kg > 500) {
      return {
        ok: false as const,
        error: 'Please enter a realistic weight between 10 kg (22 lbs) and 500 kg (1100 lbs).',
      };
    }

    const bmi = kg / (meters * meters);
    let category = 'Normal weight';
    let tone = 'text-emerald-700 dark:text-emerald-400';

    if (bmi < 18.5) {
      category = 'Underweight';
      tone = 'text-blue-700 dark:text-blue-400';
    } else if (bmi < 25) {
      category = 'Normal weight';
      tone = 'text-emerald-700 dark:text-emerald-400';
    } else if (bmi < 30) {
      category = 'Overweight';
      tone = 'text-amber-700 dark:text-amber-400';
    } else {
      category = 'Obesity';
      tone = 'text-red-700 dark:text-red-400';
    }

    const minHealthyKg = 18.5 * meters * meters;
    const maxHealthyKg = 24.9 * meters * meters;

    const healthyRange =
      unit === 'metric'
        ? `${minHealthyKg.toFixed(1)} – ${maxHealthyKg.toFixed(1)} kg`
        : `${(minHealthyKg / 0.45359237).toFixed(1)} – ${(maxHealthyKg / 0.45359237).toFixed(1)} lbs`;

    // Position on 14..40 BMI scale
    const markerPct = Math.min(100, Math.max(0, ((bmi - 14) / (40 - 14)) * 100));

    return {
      ok: true as const,
      bmi,
      category,
      tone,
      healthyRange,
      markerPct,
    };
  }, [unit, heightCm, weightKg, heightFt, heightIn, weightLbs]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setUnit('metric')}
          className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
            unit === 'metric'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          Metric (cm / kg)
        </button>
        <button
          type="button"
          onClick={() => setUnit('imperial')}
          className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
            unit === 'imperial'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          Imperial (ft, in / lbs)
        </button>
      </div>

      {unit === 'metric' ? (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/50">
          <div>
            <label htmlFor="bmi-cm" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Height (cm)
            </label>
            <input
              id="bmi-cm"
              type="number"
              min={50}
              max={280}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="bmi-kg" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Weight (kg)
            </label>
            <input
              id="bmi-kg"
              type="number"
              min={10}
              max={500}
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900/50">
          <div>
            <label htmlFor="bmi-ft" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Height (ft)
            </label>
            <input
              id="bmi-ft"
              type="number"
              min={1}
              max={9}
              value={heightFt}
              onChange={(e) => setHeightFt(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="bmi-in" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Height (in)
            </label>
            <input
              id="bmi-in"
              type="number"
              min={0}
              max={11.9}
              step="0.5"
              value={heightIn}
              onChange={(e) => setHeightIn(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="bmi-lbs" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Weight (lbs)
            </label>
            <input
              id="bmi-lbs"
              type="number"
              min={22}
              max={1100}
              step="0.5"
              value={weightLbs}
              onChange={(e) => setWeightLbs(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>
      )}

      {!analysis.ok ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {analysis.error}
        </div>
      ) : (
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Your BMI Score</p>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-mono text-4xl font-bold text-slate-900 tabular-nums dark:text-white">
                  {analysis.bmi.toFixed(1)}
                </span>
                <span className={`text-sm font-semibold ${analysis.tone}`}>{analysis.category}</span>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500 dark:text-slate-400">Healthy weight range for your height</p>
              <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {analysis.healthyRange}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="relative h-3 w-full overflow-hidden rounded-full flex">
              <div className="h-full bg-blue-400" style={{ width: '17.3%' }} title="Underweight (< 18.5)" />
              <div className="h-full bg-emerald-500" style={{ width: '25%' }} title="Normal (18.5–24.9)" />
              <div className="h-full bg-amber-400" style={{ width: '19.2%' }} title="Overweight (25–29.9)" />
              <div className="h-full bg-red-500" style={{ width: '38.5%' }} title="Obesity (30+)" />
            </div>
            <div className="relative h-3">
              <div
                className="absolute -top-1 h-3 w-3 -translate-x-1/2 rotate-45 border border-white bg-slate-900 dark:border-slate-900 dark:bg-white"
                style={{ left: `${analysis.markerPct}%` }}
                aria-hidden="true"
              />
            </div>
            <div className="grid grid-cols-4 text-xs text-slate-500 dark:text-slate-400">
              <span>Underweight &lt;18.5</span>
              <span>Normal 18.5–24.9</span>
              <span>Overweight 25–29.9</span>
              <span className="text-right">Obesity 30+</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
