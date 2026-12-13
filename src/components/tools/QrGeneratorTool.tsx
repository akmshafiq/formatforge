import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download } from 'lucide-react';
import { downloadBlob } from '../../utils/fileHelpers';

type QrMode = 'text' | 'wifi' | 'email' | 'phone';

export function QrGeneratorTool() {
  const [mode, setMode] = useState<QrMode>('text');
  const [textValue, setTextValue] = useState('https://formatforge.app');

  // Wi-Fi fields
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiSecurity, setWifiSecurity] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');

  // Email fields
  const [emailAddress, setEmailAddress] = useState('');
  const [emailSubject, setEmailSubject] = useState('');

  // Phone field
  const [phoneValue, setPhoneValue] = useState('');

  // Styling options
  const [fgColor, setFgColor] = useState('#0f172a');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [size, setSize] = useState<256 | 512 | 1024>(512);
  const [errorLevel, setErrorLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');

  const [pngUrl, setPngUrl] = useState<string>('');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copiedSvg, setCopiedSvg] = useState(false);

  const payload = (() => {
    switch (mode) {
      case 'text':
        return textValue.trim();
      case 'wifi': {
        if (!wifiSsid.trim()) return '';
        const esc = (v: string) => v.replace(/([\\;,:"])/g, '\\$1');
        return `WIFI:T:${wifiSecurity};S:${esc(wifiSsid.trim())};P:${wifiSecurity === 'nopass' ? '' : esc(wifiPassword)};;`;
      }
      case 'email': {
        if (!emailAddress.trim()) return '';
        const params = emailSubject.trim() ? `?subject=${encodeURIComponent(emailSubject.trim())}` : '';
        return `mailto:${emailAddress.trim()}${params}`;
      }
      case 'phone':
        return phoneValue.trim() ? `tel:${phoneValue.trim()}` : '';
    }
  })();

  useEffect(() => {
    let cancelled = false;

    async function renderQr() {
      if (!payload) {
        setPngUrl('');
        setSvgMarkup('');
        setError(null);
        return;
      }

      if (payload.length > 2000) {
        setError('Content is too long for a reliable QR code (maximum 2,000 characters).');
        setPngUrl('');
        setSvgMarkup('');
        return;
      }

      try {
        const opts = {
          width: size,
          margin: 2,
          errorCorrectionLevel: errorLevel,
          color: {
            dark: fgColor,
            light: bgColor,
          },
        };
        const [dataUrl, svg] = await Promise.all([
          QRCode.toDataURL(payload, opts),
          QRCode.toString(payload, { ...opts, type: 'svg' }),
        ]);

        if (!cancelled) {
          setPngUrl(dataUrl);
          setSvgMarkup(svg);
          setError(null);
        }
      } catch {
        if (!cancelled) {
          setError('Could not generate QR code for the provided input.');
        }
      }
    }

    renderQr();
    return () => {
      cancelled = true;
    };
  }, [payload, size, errorLevel, fgColor, bgColor]);

  const handleDownloadPng = () => {
    if (!pngUrl) return;
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `formatforge-qr-${size}px.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, 'formatforge-qr.svg');
  };

  const handleCopySvg = async () => {
    if (!svgMarkup) return;
    try {
      await navigator.clipboard.writeText(svgMarkup);
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 1800);
    } catch {
      setError('Clipboard access was denied by your browser.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
          {([
            ['text', 'URL / Text'],
            ['wifi', 'Wi-Fi'],
            ['email', 'Email'],
            ['phone', 'Phone'],
          ] as [QrMode, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'text' && (
          <div>
            <label htmlFor="qr-text" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Website URL or Text
            </label>
            <textarea
              id="qr-text"
              rows={3}
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              placeholder="https://example.com or any text"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        )}

        {mode === 'wifi' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="qr-ssid" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Network Name (SSID)
              </label>
              <input
                id="qr-ssid"
                type="text"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                placeholder="Office_Guest_WiFi"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="qr-wifi-sec" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Encryption
              </label>
              <select
                id="qr-wifi-sec"
                value={wifiSecurity}
                onChange={(e) => setWifiSecurity(e.target.value as typeof wifiSecurity)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open)</option>
              </select>
            </div>
            <div>
              <label htmlFor="qr-wifi-pass" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <input
                id="qr-wifi-pass"
                type="text"
                disabled={wifiSecurity === 'nopass'}
                value={wifiPassword}
                onChange={(e) => setWifiPassword(e.target.value)}
                placeholder="Network password"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {mode === 'email' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="qr-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Recipient Email
              </label>
              <input
                id="qr-email"
                type="email"
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                placeholder="hello@company.com"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="qr-subject" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Subject (optional)
              </label>
              <input
                id="qr-subject"
                type="text"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                placeholder="Inquiry"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {mode === 'phone' && (
          <div>
            <label htmlFor="qr-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Phone Number
            </label>
            <input
              id="qr-phone"
              type="tel"
              value={phoneValue}
              onChange={(e) => setPhoneValue(e.target.value)}
              placeholder="+1 555 019 2834"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div>
            <label htmlFor="qr-fg" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Foreground
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="qr-fg"
                type="color"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                className="h-9 w-11 cursor-pointer rounded border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950"
              />
              <span className="font-mono text-xs text-slate-500 uppercase">{fgColor}</span>
            </div>
          </div>

          <div>
            <label htmlFor="qr-bg" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Background
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="qr-bg"
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-9 w-11 cursor-pointer rounded border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950"
              />
              <span className="font-mono text-xs text-slate-500 uppercase">{bgColor}</span>
            </div>
          </div>

          <div>
            <label htmlFor="qr-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Export Size
            </label>
            <select
              id="qr-size"
              value={size}
              onChange={(e) => setSize(Number(e.target.value) as 256 | 512 | 1024)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value={256}>256 × 256 px</option>
              <option value={512}>512 × 512 px</option>
              <option value={1024}>1024 × 1024 px</option>
            </select>
          </div>

          <div>
            <label htmlFor="qr-ecl" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Error Correction
            </label>
            <select
              id="qr-ecl"
              value={errorLevel}
              onChange={(e) => setErrorLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="L">Low (7%)</option>
              <option value="M">Medium (15%)</option>
              <option value="Q">Quartile (25%)</option>
              <option value="H">High (30%)</option>
            </select>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-col items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex w-full flex-1 flex-col items-center justify-center py-4">
          {pngUrl ? (
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-700">
              <img src={pngUrl} alt="Generated QR code" className="h-52 w-52 object-contain" />
            </div>
          ) : (
            <div className="flex h-56 w-56 items-center justify-center rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-400 dark:border-slate-700">
              Enter content to preview QR code
            </div>
          )}
        </div>

        <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={!pngUrl}
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-45 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>PNG</span>
          </button>

          <button
            type="button"
            disabled={!svgMarkup}
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SVG</span>
          </button>

          <button
            type="button"
            disabled={!svgMarkup}
            onClick={handleCopySvg}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {copiedSvg ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{copiedSvg ? 'Copied' : 'Copy SVG'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
