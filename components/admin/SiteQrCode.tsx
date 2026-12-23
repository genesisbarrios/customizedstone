"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import config from "@/config";

// QR code linking to this client's website, shown top-right on /admin so the
// client can download it for flyers, business cards, signs, etc. Generated in
// the browser from config.domainName — nothing to upload or keep in sync.
// The code's color can be picked; the background stays white so it scans.
const SITE_URL = `https://${config.domainName}`;
const COLOR_KEY = "enigma_qr_color";
const DEFAULT_COLOR = "#000000";

// Contrast against the white background (WCAG formula). Phone cameras need a
// clearly darker code, so very light colors get a warning.
const contrastOnWhite = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};

export default function SiteQrCode() {
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem(COLOR_KEY);
    if (saved && /^#[0-9a-f]{6}$/i.test(saved)) setColor(saved);
  }, []);

  useEffect(() => {
    QRCode.toDataURL(SITE_URL, { width: 160, margin: 1, color: { dark: color, light: "#ffffff" } })
      .then(setPreview)
      .catch(() => setPreview(""));
  }, [color]);

  const pickColor = (value: string) => {
    setColor(value);
    localStorage.setItem(COLOR_KEY, value);
  };

  const tooLight = contrastOnWhite(color) < 3;

  // Print-quality PNG (1024px, chosen color on white) generated on click.
  const download = async () => {
    const dataUrl = await QRCode.toDataURL(SITE_URL, {
      width: 1024,
      margin: 2,
      color: { dark: color, light: "#ffffff" },
    });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${config.domainName.replace(/^www\./, "")}-qr-code.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (!preview) return null;

  return (
    <div className="ml-auto flex items-center gap-3" title={`QR code for ${SITE_URL}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={preview}
        alt={`QR code linking to ${SITE_URL}`}
        width={64}
        height={64}
        className="h-16 w-16 rounded bg-white p-1"
      />
      <div className="flex flex-col items-start gap-1">
        <span className="text-xs text-base-content/60">Website QR code</span>
        <div className="flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1 text-xs text-base-content/60" title="QR code color">
            <input
              type="color"
              value={color}
              onChange={(e) => pickColor(e.target.value)}
              className="h-6 w-6 cursor-pointer rounded border border-base-content/20 bg-transparent p-0"
              aria-label="QR code color"
            />
            Color
          </label>
          {color !== DEFAULT_COLOR && (
            <button type="button" onClick={() => pickColor(DEFAULT_COLOR)} className="text-xs underline text-base-content/60">
              Reset
            </button>
          )}
          <button type="button" onClick={download} className="btn btn-outline btn-xs">
            Download QR
          </button>
        </div>
        {tooLight && <span className="text-xs text-warning">Too light, phones may not scan it.</span>}
      </div>
    </div>
  );
}
