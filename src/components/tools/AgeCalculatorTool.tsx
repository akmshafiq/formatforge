import React, { useMemo, useState } from 'react';

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AgeCalculatorTool() {
  const [birthDate, setBirthDate] = useState('1996-05-15');
  const [targetDate, setTargetDate] = useState(todayIso());

  const result = useMemo(() => {
    if (!birthDate || !targetDate) {
      return { ok: false as const, error: 'Please select both a birth date and a target date.' };
    }

    const birth = new Date(`${birthDate}T00:00:00`);
    const target = new Date(`${targetDate}T00:00:00`);

    if (Number.isNaN(birth.getTime()) || Number.isNaN(target.getTime())) {
      return { ok: false as const, error: 'One of the entered dates is invalid.' };
    }

    if (birth > target) {
      return { ok: false as const, error: 'Date of birth cannot be later than the target date.' };
    }

    let years = target.getFullYear() - birth.getFullYear();
    let months = target.getMonth() - birth.getMonth();
    let days = target.getDate() - birth.getDate();

    if (days < 0) {
      const prevMonthLastDay = new Date(target.getFullYear(), target.getMonth(), 0).getDate();
      days += prevMonthLastDay;
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    const diffMs = target.getTime() - birth.getTime();
    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const totalWeeks = Math.floor(totalDays / 7);
    const remainingWeekDays = totalDays % 7;
    const totalMonths = years * 12 + months;
    const totalHours = totalDays * 24;

    // Next birthday relative to target date
    let nextBirthday = new Date(target.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBirthday <= target) {
      nextBirthday = new Date(target.getFullYear() + 1, birth.getMonth(), birth.getDate());
    }
    const daysUntilBirthday = Math.round(
      (nextBirthday.getTime() - target.getTime()) / (1000 * 60 * 60 * 24)
    );

    const birthWeekday = birth.toLocaleDateString('en-US', { weekday: 'long' });
    const nextBirthdayWeekday = nextBirthday.toLocaleDateString('en-US', { weekday: 'long' });

    return {
      ok: true as const,
      years,
      months,
      days,
      totalMonths,
      totalWeeks,
      remainingWeekDays,
      totalDays,
      totalHours,
      daysUntilBirthday,
      birthWeekday,
      nextBirthdayWeekday,
    };
  }, [birthDate, targetDate]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/50">
        <div>
          <label htmlFor="age-birth" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Date of Birth
          </label>
          <input
            id="age-birth"
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="age-target" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Age at Date
          </label>
          <input
            id="age-target"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </div>

      {!result.ok ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {result.error}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Exact Age</p>
            <p className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-4xl dark:text-white">
              <span className="text-blue-600 dark:text-blue-400">{result.years}</span> years,{' '}
              <span>{result.months}</span> months, <span>{result.days}</span> days
            </p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Born on a <span className="font-medium text-slate-900 dark:text-slate-200">{result.birthWeekday}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              Next birthday in{' '}
              <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-200">
                {result.daysUntilBirthday}
              </span>{' '}
              days ({result.nextBirthdayWeekday})
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ['Total Months', result.totalMonths.toLocaleString()],
              ['Total Weeks', `${result.totalWeeks.toLocaleString()}w ${result.remainingWeekDays}d`],
              ['Total Days', result.totalDays.toLocaleString()],
              ['Total Hours', result.totalHours.toLocaleString()],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-white">
                  {val}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
