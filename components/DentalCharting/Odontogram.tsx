'use client'

import React, { useState } from 'react'

/* =========================
   Types
========================= */

export type Surface = 'M' | 'D' | 'O' | 'B' | 'L'

export type ToothStatus =
  | 'Healthy'
  | 'Decay'
  | 'Filled'
  | 'Crown'
  | 'RootCanal'
  | 'Sealant'
  | 'Extracted'
  | 'Missing'

export type ToothSurfaceStatus =
  | { [key in Surface]?: ToothStatus }
  | string

export type ToothData = {
  [toothId: string]: ToothSurfaceStatus
}

interface OdontogramProps {
  data: ToothData
  onChange?: (data: ToothData) => void
  readonly?: boolean
}

/* =========================
   Tooth Visual Metadata
========================= */

const STATUS_META: Record<
  ToothStatus,
  { label: string; fill: string; border: string; bg: string; text: string }
> = {
  Healthy: {
    label: 'Healthy',
    fill: '#ffffff',
    bg: 'bg-white dark:bg-slate-800',
    border: 'border-slate-200 dark:border-slate-600',
    text: 'text-slate-600 dark:text-slate-300'
  },
  Decay: {
    label: 'Decay',
    fill: '#ef4444',
    bg: 'bg-red-500',
    border: 'border-red-600',
    text: 'text-white'
  },
  Filled: {
    label: 'Filled',
    fill: '#3b82f6',
    bg: 'bg-blue-500',
    border: 'border-blue-600',
    text: 'text-white'
  },
  Crown: {
    label: 'Crown',
    fill: '#f59e0b',
    bg: 'bg-amber-500',
    border: 'border-amber-600',
    text: 'text-white'
  },
  RootCanal: {
    label: 'Root Canal',
    fill: '#a855f7',
    bg: 'bg-purple-500',
    border: 'border-purple-600',
    text: 'text-white'
  },
  Sealant: {
    label: 'Sealant',
    fill: '#10b981',
    bg: 'bg-emerald-500',
    border: 'border-emerald-600',
    text: 'text-white'
  },
  Extracted: {
    label: 'Extracted',
    fill: '#1e293b',
    bg: 'bg-slate-800',
    border: 'border-slate-900',
    text: 'text-white'
  },
  Missing: {
    label: 'Missing',
    fill: '#f1f5f9',
    bg: 'bg-slate-100',
    border: 'border-slate-200',
    text: 'text-slate-400'
  }
}

/* =========================
   Tooth Numbering Layout
========================= */

const ADULT = {
  upperRight: [1, 2, 3, 4, 5, 6, 7, 8],
  upperLeft: [9, 10, 11, 12, 13, 14, 15, 16],
  lowerLeft: [17, 18, 19, 20, 21, 22, 23, 24],
  lowerRight: [25, 26, 27, 28, 29, 30, 31, 32]
}

const CHILD = {
  upperRight: [55, 54, 53, 52, 51],
  upperLeft: [61, 62, 63, 64, 65],
  lowerLeft: [85, 84, 83, 82, 81],
  lowerRight: [71, 72, 73, 74, 75]
}

/* =========================
   Main Component
========================= */

export default function Odontogram({
  data,
  onChange,
  readonly = false
}: OdontogramProps) {
  const [brush, setBrush] = useState<ToothStatus>('Decay')
  const [patientType, setPatientType] = useState<'Adult' | 'Child'>('Adult')

  const applyWhole = (id: string) => {
    if (!onChange || readonly) return
    const currentStatus = data[id];

    // Toggle off if clicking the same brush
    if (typeof currentStatus === 'string' && currentStatus === brush) {
      const newData = { ...data };
      delete newData[id]; // Revert to healthy implicitly
      onChange(newData);
    } else {
      onChange({ ...data, [id]: brush })
    }
  }

  const getDominantStatus = (status: ToothSurfaceStatus | undefined): ToothStatus => {
    if (!status) return 'Healthy'
    if (typeof status === 'string') return status as ToothStatus

    // If it's a surface object from older data, just pick the first non-healthy status
    const values = Object.values(status).filter(s => s && s !== 'Healthy')
    return values.length > 0 ? (values[0] as ToothStatus) : 'Healthy'
  }

  const currentLayout = patientType === 'Adult' ? ADULT : CHILD

  /* Render Quadrant Block */
  const quad = (title: string, teeth: (number | string)[]) => (
    <div className='flex flex-col items-center gap-3 w-full'>
      <span className='text-[10px] sm:text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest'>
        {title}
      </span>

      <div className='flex gap-2 sm:gap-3 flex-wrap justify-center'>
        {teeth.map((t) => {
          const dominantStatus = getDominantStatus(data[String(t)]);
          const meta = STATUS_META[dominantStatus];

          return (
            <button
              type="button"
              key={t}
              onClick={() => applyWhole(String(t))}
              disabled={readonly}
              title={dominantStatus}
              className={`w-10 h-12 sm:w-12 sm:h-14 rounded-lg md:rounded-xl border-2 font-bold text-sm sm:text-base flex items-center justify-center transition-all ${dominantStatus === 'Healthy'
                ? 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                : `${meta.bg} ${meta.border} ${meta.text} shadow-md`
                }`}
            >
              {t}
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className='space-y-8 select-none' onPointerDown={(e) => e.stopPropagation()}>

      {/* Controls Header */}
      <div className='flex flex-col md:flex-row justify-between items-center gap-6'>

        {/* Dentition Toggle */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => setPatientType('Adult')}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${patientType === 'Adult' ? 'bg-white dark:bg-slate-700 text-brand-dark dark:text-white shadow-sm scale-105' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Adult Chart
          </button>
          <button
            type="button"
            onClick={() => setPatientType('Child')}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${patientType === 'Child' ? 'bg-white dark:bg-slate-700 text-brand-dark dark:text-white shadow-sm scale-105' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Child Chart
          </button>
        </div>

        {/* Brush Selector */}
        {!readonly && (
          <div className='flex flex-wrap gap-2 justify-center'>
            {Object.entries(STATUS_META).map(([k, meta]) => {
              if (k === 'Healthy') return null; // Used for erasing, but handled by toggling in this simple mode
              return (
                <button
                  type="button"
                  key={k}
                  onClick={() => setBrush(k as ToothStatus)}
                  className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl border-2 text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all
                ${brush === k
                      ? `${meta.bg} ${meta.border} text-white shadow-md scale-105`
                      : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
                    }`}
                >
                  {meta.label}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 flex flex-col gap-10">

        {/* Placeholder for Exact Chart Image */}
        <div className="w-full flex justify-center mb-4">
          <div className="relative w-full max-w-2xl aspect-[16/9] border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl flex flex-col items-center justify-center bg-white dark:bg-slate-800/50 overflow-hidden">
            <img
              src={patientType === 'Adult' ? '/adult-chart.png' : '/child-chart.png'}
              alt={`${patientType} Dental Chart`}
              className="object-contain w-full h-full opacity-80"
              onError={(e) => {
                // Hide broken image icon if image doesn't exist yet
                (e.target as HTMLImageElement).style.display = 'none';
                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
              }}
            />
            <div className="absolute flex flex-col items-center text-slate-400 dark:text-slate-500 hidden pointer-events-none">
              <svg className="w-10 h-10 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
              <span className="text-sm font-bold uppercase tracking-widest">Place {patientType.toLowerCase()}-chart.png in public folder</span>
            </div>
          </div>
        </div>

        <div className='text-center w-full'>
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-200 dark:border-slate-800 pb-2">Upper Jaw</p>
          <div className='flex flex-col lg:flex-row justify-between w-full gap-8 lg:gap-12'>
            {quad('Upper Right', currentLayout.upperRight)}
            {quad('Upper Left', currentLayout.upperLeft)}
          </div>
        </div>

        <div className='text-center w-full'>
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-200 dark:border-slate-800 pb-2">Lower Jaw</p>
          <div className='flex flex-col lg:flex-row justify-between w-full gap-8 lg:gap-12'>
            {quad('Lower Right', currentLayout.lowerRight)}
            {quad('Lower Left', currentLayout.lowerLeft)}
          </div>
        </div>

      </div>

    </div>
  )
}
