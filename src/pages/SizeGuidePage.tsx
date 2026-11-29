import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  Ruler,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { SIZE_CHART, FIT_NOTES } from '../data/sizeChart';
import { siteConfig } from '../config/site';
import { POLICY_CONSTANTS } from '../config/policyCopy';
import { formatPrice } from '../lib/format';

export const SizeGuidePage: React.FC = () => {
  const [unit, setUnit] = useState<'in' | 'cm'>('in');

  return (
    <>
      <Helmet>
        <title>{`Size Guide & Fit Chart | ${siteConfig.name}`}</title>
        <meta
          name="description"
          content="Find your perfect fit with our comprehensive men's t-shirt size chart in inches and centimeters. Tips on chest, length, and shoulder measurements."
        />
      </Helmet>

      <div className="py-12 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-16">
        {/* Header */}
        <div className="text-center space-y-3.5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-ivory border border-sandstone text-xs font-bold text-gold uppercase tracking-wider">
            <Ruler className="w-3.5 h-3.5" />
            <span>Tailored Fit System</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-obsidian tracking-tight">
            Size Guide & Fit Chart
          </h1>
          <p className="text-xs sm:text-base text-graphite/80 max-w-lg mx-auto font-sans">
            Ateevibes silhouettes are patterned specifically for contemporary menswear proportions, offering clean contours without clinging or distortion.
          </p>
        </div>

        {/* Interactive Measurement Table */}
        <div className="bg-white rounded-3xl border border-sandstone p-6 sm:p-10 shadow-luxury space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sandstone">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-obsidian tracking-tight">
                Garment Measurements
              </h2>
              <p className="text-xs text-graphite/70 font-sans mt-0.5">Measured flat across relaxed garments</p>
            </div>

            {/* Unit Toggle Switch */}
            <div className="flex items-center gap-1 p-1 bg-ivory rounded-xl border border-sandstone self-start sm:self-auto">
              <button
                onClick={() => setUnit('in')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  unit === 'in'
                    ? 'bg-obsidian text-ivory shadow-luxury'
                    : 'text-graphite/70 hover:text-obsidian'
                }`}
              >
                Inches (in)
              </button>
              <button
                onClick={() => setUnit('cm')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  unit === 'cm'
                    ? 'bg-obsidian text-ivory shadow-luxury'
                    : 'text-graphite/70 hover:text-obsidian'
                }`}
              >
                Centimeters (cm)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-sandstone text-[11px] font-bold uppercase text-graphite/60 tracking-wider">
                  <th className="py-3.5 px-3">Size</th>
                  <th className="py-3.5 px-3">Chest ({unit})</th>
                  <th className="py-3.5 px-3">Length ({unit})</th>
                  <th className="py-3.5 px-3">Shoulder ({unit})</th>
                  <th className="py-3.5 px-3">Half Sleeve ({unit})</th>
                  <th className="py-3.5 px-3">Full Sleeve ({unit})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sandstone">
                {SIZE_CHART.map((row) => (
                  <tr key={row.size} className="hover:bg-ivory/60 transition-colors">
                    <td className="py-4 px-3 font-serif font-normal text-obsidian text-lg">
                      {row.size}
                    </td>
                    <td className="py-4 px-3 tabular-nums font-semibold text-graphite">
                      {unit === 'in' ? `${row.chestInches}"` : `${row.chestCm} cm`}
                    </td>
                    <td className="py-4 px-3 tabular-nums font-semibold text-graphite">
                      {unit === 'in' ? `${row.lengthInches}"` : `${row.lengthCm} cm`}
                    </td>
                    <td className="py-4 px-3 tabular-nums font-semibold text-graphite">
                      {unit === 'in' ? `${row.shoulderInches}"` : `${row.shoulderCm} cm`}
                    </td>
                    <td className="py-4 px-3 tabular-nums font-semibold text-graphite">
                      {unit === 'in' ? `${row.sleeveHalfInches}"` : `${Math.round(row.sleeveHalfInches * 2.54 * 10) / 10} cm`}
                    </td>
                    <td className="py-4 px-3 tabular-nums font-semibold text-graphite">
                      {unit === 'in' ? `${row.sleeveFullInches}"` : `${Math.round(row.sleeveFullInches * 2.54 * 10) / 10} cm`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-graphite/60 italic pt-2 font-sans">
            * All measurements are taken on un-stretched garments lying flat. A tolerance of ±0.5 inches (±1.2 cm) is normal across industrial knitting batches.
          </p>
        </div>

        {/* Exchange Policy Note */}
        <div className="p-5 rounded-2xl bg-ivory border border-sandstone flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-luxury">
          <div className="space-y-1">
            <p className="font-bold text-xs uppercase tracking-wider text-obsidian">
              Choose Your Size Carefully
            </p>
            <p className="text-xs text-graphite/80 leading-relaxed font-sans">
              Size exchanges are allowed only within our exchange rules ({POLICY_CONSTANTS.EXCHANGE_WINDOW_HOURS} hours from delivery, {formatPrice(POLICY_CONSTANTS.EXCHANGE_FEE)} exchange fee, maximum {POLICY_CONSTANTS.MAX_EXCHANGES_PER_ORDER} per order, subject to stock availability).
            </p>
          </div>
          <Link
            to="/shipping-returns"
            className="text-xs font-bold text-gold underline hover:text-obsidian whitespace-nowrap self-start sm:self-auto"
          >
            Review Policy →
          </Link>
        </div>

        {/* How to Measure Section */}
        <div className="bg-ivory rounded-3xl border border-sandstone p-6 sm:p-10 space-y-6 shadow-luxury">
          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-gold">
              Measuring Instructions
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-obsidian tracking-tight">
              How To Measure Accurately
            </h3>
            <p className="text-xs text-graphite/70 font-sans">
              Take a t-shirt that fits you best at home, lay it flat on a table, and compare its dimensions:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-sandstone space-y-1.5 shadow-sm">
              <h4 className="font-bold text-xs sm:text-sm text-obsidian uppercase tracking-wider">1. Chest Width</h4>
              <p className="text-xs text-graphite/70 leading-relaxed font-sans">
                Measure straight across the chest from armpit seam to armpit seam, then double that measurement for the full circumference.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-sandstone space-y-1.5 shadow-sm">
              <h4 className="font-bold text-xs sm:text-sm text-obsidian uppercase tracking-wider">2. Garment Length</h4>
              <p className="text-xs text-graphite/70 leading-relaxed font-sans">
                Measure from the highest point where the collar rib meets the shoulder seam, straight down to the bottom hemline.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-sandstone space-y-1.5 shadow-sm">
              <h4 className="font-bold text-xs sm:text-sm text-obsidian uppercase tracking-wider">3. Shoulder Width</h4>
              <p className="text-xs text-graphite/70 leading-relaxed font-sans">
                Measure straight across the back from the tip of the left shoulder seam to the tip of the right shoulder seam.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-sandstone space-y-1.5 shadow-sm">
              <h4 className="font-bold text-xs sm:text-sm text-obsidian uppercase tracking-wider">4. Sleeve Length</h4>
              <p className="text-xs text-graphite/70 leading-relaxed font-sans">
                Measure along the outside of the sleeve, starting from the shoulder top seam down to the sleeve cuff opening.
              </p>
            </div>
          </div>
        </div>

        {/* Fit Guidelines & WhatsApp Concierge */}
        <div className="bg-white rounded-3xl border border-sandstone p-6 sm:p-10 shadow-luxury space-y-6">
          <h3 className="font-serif text-2xl font-normal text-obsidian tracking-tight">
            Fit Recommendations
          </h3>

          <div className="space-y-3.5">
            {FIT_NOTES.map((note, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-graphite leading-relaxed font-sans">{note}</p>
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-sandstone flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-bold text-xs text-obsidian uppercase tracking-wider">Still unsure of which size to pick?</p>
              <p className="text-xs text-graphite/70 font-sans mt-0.5">Our fit specialists can recommend your ideal size in 2 minutes.</p>
            </div>

            <a
              href={`https://wa.me/${siteConfig.contact.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Hi Ateevibes team, can you help me choose the right size?')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary px-6 py-2.5 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 shadow-luxury"
            >
              <MessageCircle className="w-3.5 h-3.5 text-gold" />
              <span>Ask Sizing Concierge</span>
            </a>
          </div>
        </div>
      </div>
    </>
  );
};
