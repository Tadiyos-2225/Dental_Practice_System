'use client'

import React, { useState, useEffect, useRef } from 'react'

// Types from the original component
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

export interface DentalGap {
  start: number;
  end: number;
  teeth: number[];
  type: 'Single' | 'Multiple' | 'Continuous';
  location: string;
}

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

// Extended tooth state based on the vanilla JS implementation
interface ToothState {
  toothSelection: string
  pulpInflam: boolean
  endoResection: boolean
  mods: Set<string>
  endo: string
  caries: Set<string>
  fillingMaterial: string
  fillingSurfaces: Set<string>
  fissureSealing: boolean
  contactMesial: boolean
  contactDistal: boolean
  bruxismWear: boolean
  bruxismNeckWear: boolean
  brokenMesial: boolean
  brokenIncisal: boolean
  brokenDistal: boolean
  extractionWound: boolean
  extractionPlan: boolean
  parapulpalPin: boolean
  crownReplace: boolean
  crownNeeded: boolean
  missingClosed: boolean
  bridgePillar: boolean
  bridgeUnit: string
  mobility: string
  crownMaterial: string
}

// Tooth mapping (simplified for 3D rendering)
const TOOTH_TYPES = {
  incisors: [11,12,21,22,31,32,41,42],
  canines: [13,23,33,43],
  premolars: [14,15,24,25,34,35,44,45],
  molars: [16,17,18,26,27,28,36,37,38,46,47,48]
}

const ALL_TEETH = [
  18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28,
  48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38
]

// Default state factory
function defaultState(): ToothState {
  return {
    toothSelection: "tooth-base",
    pulpInflam: false,
    endoResection: false,
    mods: new Set(),
    endo: "none",
    caries: new Set(),
    fillingMaterial: "none",
    fillingSurfaces: new Set(),
    fissureSealing: false,
    contactMesial: false,
    contactDistal: false,
    bruxismWear: false,
    bruxismNeckWear: false,
    brokenMesial: false,
    brokenIncisal: false,
    brokenDistal: false,
    extractionWound: false,
    extractionPlan: false,
    parapulpalPin: false,
    crownReplace: false,
    crownNeeded: false,
    missingClosed: false,
    bridgePillar: false,
    bridgeUnit: "none",
    mobility: "none",
    crownMaterial: "natural",
  }
}

// Convert complex state to simple status for compatibility
function getDominantStatus(state: ToothState): ToothStatus {
  if (state.toothSelection === "none") return "Missing"
  if (state.extractionWound) return "Extracted"
  if (state.crownMaterial !== "natural") return "Crown"
  if (state.endo !== "none") return "RootCanal"
  if (state.fillingMaterial !== "none") return "Filled"
  if (state.fissureSealing) return "Sealant"
  if (state.caries.size > 0) return "Decay"
  return "Healthy"
}

// Convert simple data to complex state
function dataToStates(data: ToothData): Map<number, ToothState> {
  const states = new Map<number, ToothState>()
  ALL_TEETH.forEach(toothNo => {
    const toothId = toothNo.toString()
    const status = data[toothId]
    const state = defaultState()

    if (typeof status === 'string') {
      switch (status) {
        case 'Missing':
          state.toothSelection = "none"
          break
        case 'Extracted':
          state.extractionWound = true
          break
        case 'Crown':
          state.crownMaterial = "zircon" // default crown type
          break
        case 'RootCanal':
          state.endo = "endo-filling"
          break
        case 'Filled':
          state.fillingMaterial = "composite"
          break
        case 'Sealant':
          state.fissureSealing = true
          break
        case 'Decay':
          state.caries.add("caries-occlusal") // default surface
          break
      }
    }
    states.set(toothNo, state)
  })
  return states
}

// Convert states back to simple data
function statesToData(states: Map<number, ToothState>): ToothData {
  const data: ToothData = {}
  states.forEach((state, toothNo) => {
    const status = getDominantStatus(state)
    if (status !== 'Healthy') {
      data[toothNo.toString()] = status
    }
  })
  return data
}

export default function Odontogram({ data, onChange, readonly = false }: OdontogramProps) {
  const [toothStates, setToothStates] = useState<Map<number, ToothState>>(() => dataToStates(data))
  const [activeTooth, setActiveTooth] = useState<number | null>(null)
  const [selectedTeeth, setSelectedTeeth] = useState<Set<number>>(new Set())
  const [showOcclusal, setShowOcclusal] = useState(false)
  const [showBase, setShowBase] = useState(true)
  const [showHealthyPulp, setShowHealthyPulp] = useState(true)

  const [zoom, setZoom] = useState(1)

  // Update data when toothStates change
  useEffect(() => {
    if (onChange) {
      const newData = statesToData(toothStates)
      onChange(newData)
    }
  }, [toothStates, onChange])

  // Update toothStates when data prop changes
  useEffect(() => {
    setToothStates(dataToStates(data))
  }, [data])

  const onToothClick = (toothNo: number) => {
    if (readonly) return
    setActiveTooth(toothNo)
    setSelectedTeeth(new Set([toothNo]))
  }

  // 3D Tooth SVG Components
  const renderToothSvg = (toothNo: number, state: ToothState, isSelected: boolean) => {
    const status = getDominantStatus(state)
    const toothType = toothNo >= 11 && toothNo <= 28 ? 'upper' : 'lower'
    const isIncisor = [11,12,21,22,31,32,41,42].includes(toothNo)
    const isCanine = [13,23,33,43].includes(toothNo)
    const isPremolar = [14,15,24,25,34,35,44,45].includes(toothNo)
    const isMolar = [16,17,18,26,27,28,36,37,38,46,47,48].includes(toothNo)

    // Base colors based on status with enhanced realism
    let enamelColor = '#ffffff'
    let dentinColor = '#f5f5dc'
    let pulpColor = '#ffb6c1'
    let rootColor = '#e6d7c3'

    switch (status) {
      case 'Decay':
        enamelColor = '#654321'
        dentinColor = '#3d2817'
        rootColor = '#2d1b0f'
        break
      case 'Filled':
        enamelColor = '#c0c0c0'
        dentinColor = '#a0a0a0'
        rootColor = '#808080'
        break
      case 'Crown':
        enamelColor = '#ffd700'
        dentinColor = '#daa520'
        rootColor = '#b8860b'
        break
      case 'RootCanal':
        enamelColor = '#ffffff'
        dentinColor = '#f5f5dc'
        pulpColor = '#8b0000'
        rootColor = '#654321'
        break
      case 'Extracted':
        enamelColor = '#ff0000'
        dentinColor = '#8b0000'
        pulpColor = '#ff0000'
        rootColor = '#8b0000'
        break
      case 'Missing':
        return (
          <g opacity="0.3">
            <circle cx="25" cy="25" r="20" fill="#cccccc" stroke="#999999" strokeWidth="2"/>
            <text x="25" y="30" textAnchor="middle" fontSize="12" fill="#666666">X</text>
          </g>
        )
    }

    // 3D tooth shape based on type
    if (isIncisor) {
      return (
        <g transform={toothType === 'lower' ? 'scale(1, -1) translate(0, -50)' : ''}>
          {/* 3D Incisor */}
          <defs>
            <linearGradient id={`incisor-gradient-${toothNo}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={enamelColor} />
              <stop offset="50%" stopColor={dentinColor} />
              <stop offset="100%" stopColor={enamelColor} />
            </linearGradient>
            <filter id={`incisor-shadow-${toothNo}`}>
              <feDropShadow dx="2" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.3"/>
            </filter>
          </defs>

          {/* Crown */}
          <path
            d="M15 5 L35 5 L32 25 L28 35 L22 35 L18 25 Z"
            fill={`url(#incisor-gradient-${toothNo})`}
            stroke="#cccccc"
            strokeWidth="1"
            filter={`url(#incisor-shadow-${toothNo})`}
          />
          {/* Enamel texture overlay */}
          <path
            d="M15 5 L35 5 L32 25 L28 35 L22 35 L18 25 Z"
            fill="url(#enamel-texture)"
            opacity="0.3"
          />

          {/* Root */}
          <path
            d="M22 35 L28 35 L26 45 L24 45 Z"
            fill={rootColor}
            stroke="#cccccc"
            strokeWidth="1"
          />

          {/* Pulp chamber (if visible) */}
          {showHealthyPulp && (
            <ellipse cx="25" cy="20" rx="3" ry="5" fill={pulpColor} opacity="0.7"/>
          )}

          {/* Selection indicator */}
          {isSelected && (
            <circle cx="25" cy="25" r="22" fill="none" stroke="#007bff" strokeWidth="3" strokeDasharray="5,5"/>
          )}
        </g>
      )
    }

    if (isCanine) {
      return (
        <g transform={toothType === 'lower' ? 'scale(1, -1) translate(0, -50)' : ''}>
          {/* 3D Canine */}
          <defs>
            <linearGradient id={`canine-gradient-${toothNo}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={enamelColor} />
              <stop offset="70%" stopColor={dentinColor} />
              <stop offset="100%" stopColor={enamelColor} />
            </linearGradient>
            <filter id={`canine-shadow-${toothNo}`}>
              <feDropShadow dx="2" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.3"/>
            </filter>
          </defs>

          {/* Crown */}
          <path
            d="M12 8 L38 8 L35 20 L32 30 L28 35 L22 35 L18 30 L15 20 Z"
            fill={`url(#canine-gradient-${toothNo})`}
            stroke="#cccccc"
            strokeWidth="1"
            filter={`url(#canine-shadow-${toothNo})`}
          />
          {/* Enamel texture overlay */}
          <path
            d="M12 8 L38 8 L35 20 L32 30 L28 35 L22 35 L18 30 L15 20 Z"
            fill="url(#enamel-texture)"
            opacity="0.3"
          />

          {/* Root */}
          <path
            d="M22 35 L28 35 L26 50 L24 50 Z"
            fill={rootColor}
            stroke="#cccccc"
            strokeWidth="1"
          />

          {/* Pulp chamber */}
          {showHealthyPulp && (
            <ellipse cx="25" cy="22" rx="4" ry="6" fill={pulpColor} opacity="0.7"/>
          )}

          {/* Selection indicator */}
          {isSelected && (
            <circle cx="25" cy="25" r="22" fill="none" stroke="#007bff" strokeWidth="3" strokeDasharray="5,5"/>
          )}
        </g>
      )
    }

    if (isPremolar) {
      return (
        <g transform={toothType === 'lower' ? 'scale(1, -1) translate(0, -50)' : ''}>
          {/* 3D Premolar */}
          <defs>
            <radialGradient id={`premolar-gradient-${toothNo}`} cx="50%" cy="30%" r="60%">
              <stop offset="0%" stopColor={enamelColor} />
              <stop offset="60%" stopColor={dentinColor} />
              <stop offset="100%" stopColor={enamelColor} />
            </radialGradient>
            <filter id={`premolar-shadow-${toothNo}`}>
              <feDropShadow dx="2" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.3"/>
            </filter>
          </defs>

          {/* Crown */}
          <path
            d="M10 10 L40 10 L38 25 L35 35 L30 38 L20 38 L15 35 L12 25 Z"
            fill={`url(#premolar-gradient-${toothNo})`}
            stroke="#cccccc"
            strokeWidth="1"
            filter={`url(#premolar-shadow-${toothNo})`}
          />
          {/* Enamel texture overlay */}
          <path
            d="M10 10 L40 10 L38 25 L35 35 L30 38 L20 38 L15 35 L12 25 Z"
            fill="url(#enamel-texture)"
            opacity="0.3"
          />

          {/* Cusps */}
          <circle cx="18" cy="18" r="3" fill={enamelColor} stroke="#cccccc" strokeWidth="1"/>
          <circle cx="32" cy="18" r="3" fill={enamelColor} stroke="#cccccc" strokeWidth="1"/>

          {/* Root */}
          <path
            d="M20 38 L30 38 L28 48 L22 48 Z"
            fill={rootColor}
            stroke="#cccccc"
            strokeWidth="1"
          />

          {/* Pulp chamber */}
          {showHealthyPulp && (
            <ellipse cx="25" cy="25" rx="5" ry="8" fill={pulpColor} opacity="0.7"/>
          )}

          {/* Selection indicator */}
          {isSelected && (
            <circle cx="25" cy="25" r="22" fill="none" stroke="#007bff" strokeWidth="3" strokeDasharray="5,5"/>
          )}
        </g>
      )
    }

    if (isMolar) {
      return (
        <g transform={toothType === 'lower' ? 'scale(1, -1) translate(0, -50)' : ''}>
          {/* 3D Molar */}
          <defs>
            <radialGradient id={`molar-gradient-${toothNo}`} cx="50%" cy="40%" r="70%">
              <stop offset="0%" stopColor={enamelColor} />
              <stop offset="50%" stopColor={dentinColor} />
              <stop offset="100%" stopColor={enamelColor} />
            </radialGradient>
            <filter id={`molar-shadow-${toothNo}`}>
              <feDropShadow dx="3" dy="3" stdDeviation="3" floodColor="#000000" floodOpacity="0.3"/>
            </filter>
          </defs>

          {/* Crown */}
          <path
            d="M8 12 L42 12 L40 30 L38 40 L32 42 L18 42 L12 40 L10 30 Z"
            fill={`url(#molar-gradient-${toothNo})`}
            stroke="#cccccc"
            strokeWidth="1"
            filter={`url(#molar-shadow-${toothNo})`}
          />
          {/* Enamel texture overlay */}
          <path
            d="M8 12 L42 12 L40 30 L38 40 L32 42 L18 42 L12 40 L10 30 Z"
            fill="url(#enamel-texture)"
            opacity="0.3"
          />

          {/* Cusps */}
          <circle cx="16" cy="20" r="4" fill={enamelColor} stroke="#cccccc" strokeWidth="1"/>
          <circle cx="25" cy="18" r="4" fill={enamelColor} stroke="#cccccc" strokeWidth="1"/>
          <circle cx="34" cy="20" r="4" fill={enamelColor} stroke="#cccccc" strokeWidth="1"/>
          <circle cx="20" cy="30" r="3" fill={enamelColor} stroke="#cccccc" strokeWidth="1"/>
          <circle cx="30" cy="30" r="3" fill={enamelColor} stroke="#cccccc" strokeWidth="1"/>

          {/* Roots */}
          <path d="M18 42 L22 42 L20 55 L18 55 Z" fill={rootColor} stroke="#cccccc" strokeWidth="1"/>
          <path d="M28 42 L32 42 L30 55 L28 55 Z" fill={rootColor} stroke="#cccccc" strokeWidth="1"/>
          <path d="M23 42 L27 42 L25 50 L23 50 Z" fill={rootColor} stroke="#cccccc" strokeWidth="1"/>

          {/* Pulp chamber */}
          {showHealthyPulp && (
            <ellipse cx="25" cy="30" rx="6" ry="10" fill={pulpColor} opacity="0.7"/>
          )}

          {/* Selection indicator */}
          {isSelected && (
            <circle cx="25" cy="25" r="22" fill="none" stroke="#007bff" strokeWidth="3" strokeDasharray="5,5"/>
          )}
        </g>
      )
    }

    // Default tooth shape
    return (
      <g>
        <circle cx="25" cy="25" r="18" fill={enamelColor} stroke="#cccccc" strokeWidth="2"/>
        <text x="25" y="30" textAnchor="middle" fontSize="10" fill="#666666">{toothNo}</text>
        {isSelected && (
          <circle cx="25" cy="25" r="22" fill="none" stroke="#007bff" strokeWidth="3" strokeDasharray="5,5"/>
        )}
      </g>
    )
  }

  // Anatomical tooth positions for 3D mouth layout
  const TOOTH_POSITIONS_3D = {
    // Upper right
    18: { x: 650, y: 80 }, 17: { x: 600, y: 75 }, 16: { x: 550, y: 70 },
    15: { x: 500, y: 68 }, 14: { x: 450, y: 65 }, 13: { x: 400, y: 65 },
    12: { x: 350, y: 65 }, 11: { x: 300, y: 65 },
    // Upper left
    21: { x: 250, y: 65 }, 22: { x: 200, y: 65 }, 23: { x: 150, y: 65 },
    24: { x: 100, y: 68 }, 25: { x: 50, y: 70 }, 26: { x: 0, y: 75 },
    27: { x: -50, y: 80 }, 28: { x: -100, y: 85 },
    // Lower right
    48: { x: 650, y: 220 }, 47: { x: 600, y: 225 }, 46: { x: 550, y: 230 },
    45: { x: 500, y: 232 }, 44: { x: 450, y: 235 }, 43: { x: 400, y: 235 },
    42: { x: 350, y: 235 }, 41: { x: 300, y: 235 },
    // Lower left
    31: { x: 250, y: 235 }, 32: { x: 200, y: 235 }, 33: { x: 150, y: 235 },
    34: { x: 100, y: 232 }, 35: { x: 50, y: 230 }, 36: { x: 0, y: 225 },
    37: { x: -50, y: 220 }, 38: { x: -100, y: 215 },
  }

  const renderToothGrid = () => {
    return (
      <div className="relative bg-gradient-to-b from-blue-50 to-blue-100 rounded-2xl p-6 shadow-lg">
        {/* 3D Mouth Structure */}
        <svg viewBox="-120 0 880 320" className="w-full h-80" style={{ filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1))', transform: `scale(${zoom})`, transformOrigin: 'center' }}>
          {/* Background gradient */}
          <defs>
            <radialGradient id="mouth-bg-new" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fef7ed" />
              <stop offset="100%" stopColor="#fed7aa" />
            </radialGradient>
            <linearGradient id="gum-gradient-new" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="50%" stopColor="#f87171" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
            <filter id="gum-shadow-new">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.3"/>
            </filter>
            {/* Tooth enamel texture pattern */}
            <pattern id="enamel-texture" patternUnits="userSpaceOnUse" width="4" height="4">
              <circle cx="2" cy="2" r="0.5" fill="#ffffff" opacity="0.1"/>
            </pattern>
          </defs>

          {/* Mouth background */}
          <rect x="-120" y="0" width="880" height="320" fill="url(#mouth-bg-new)" rx="20" />

          {/* Upper palate */}
          <path
            d="M50 40 Q420 20 750 40 L750 80 Q420 60 50 80 Z"
            fill="#fed7aa"
            stroke="#f97316"
            strokeWidth="2"
            opacity="0.8"
          />

          {/* Upper gum line */}
          <path
            d="M50 80 Q80 85 110 88 Q140 90 170 92 Q200 93 230 94 Q260 95 290 96 Q320 97 350 98 Q380 99 410 100 Q440 101 470 102 Q500 103 530 104 Q560 103 590 102 Q620 101 650 100 Q680 99 710 98 Q740 97 770 96 Q800 95 830 94 Q860 93 890 92 Q920 90 950 88 Q980 85 1010 80"
            fill="url(#gum-gradient-new)"
            stroke="#dc2626"
            strokeWidth="1"
            filter="url(#gum-shadow-new)"
          />

          {/* Lower gum line */}
          <path
            d="M50 240 Q80 235 110 232 Q140 230 170 228 Q200 227 230 226 Q260 225 290 224 Q320 223 350 222 Q380 221 410 220 Q440 219 470 218 Q500 217 530 216 Q560 217 590 218 Q620 219 650 220 Q680 221 710 222 Q740 223 770 224 Q800 225 830 226 Q860 227 890 228 Q920 230 950 232 Q980 235 1010 240"
            fill="url(#gum-gradient-new)"
            stroke="#dc2626"
            strokeWidth="1"
            filter="url(#gum-shadow-new)"
          />

          {/* Lower mandible */}
          <path
            d="M50 240 Q420 260 750 240 L750 280 Q420 300 50 280 Z"
            fill="#fed7aa"
            stroke="#f97316"
            strokeWidth="2"
            opacity="0.8"
          />

          {/* Teeth rendering with enhanced 3D effects */}
          {ALL_TEETH.map(toothNo => {
            const state = toothStates.get(toothNo) || defaultState()
            const status = getDominantStatus(state)
            const isSelected = selectedTeeth.has(toothNo)
            const position = TOOTH_POSITIONS_3D[toothNo as keyof typeof TOOTH_POSITIONS_3D]

            if (!position) return null

            return (
              <g
                key={toothNo}
                transform={`translate(${position.x}, ${position.y})`}
                onClick={() => onToothClick(toothNo)}
                style={{ cursor: readonly ? 'default' : 'pointer' }}
              >
                {renderToothSvg(toothNo, state, isSelected)}
                {/* Enhanced tooth number label with background */}
                <rect x="18" y="-8" width="14" height="10" fill="rgba(255,255,255,0.8)" stroke="#cccccc" strokeWidth="1" rx="2"/>
                <text
                  x="25"
                  y="-1"
                  textAnchor="middle"
                  fontSize="9"
                  fill="#333333"
                  fontWeight="bold"
                >
                  {toothNo}
                </text>
                {/* Status indicator */}
                {status !== 'Healthy' && (
                  <circle cx="40" cy="-3" r="4" fill={
                    status === 'Decay' ? '#8b4513' :
                    status === 'Filled' ? '#c0c0c0' :
                    status === 'Crown' ? '#ffd700' :
                    status === 'RootCanal' ? '#ff6347' :
                    status === 'Extracted' ? '#ff0000' :
                    '#666666'
                  } stroke="#ffffff" strokeWidth="1"/>
                )}
              </g>
            )
          })}

          {/* Anatomical reference lines */}
          <line x1="50" y1="80" x2="750" y2="80" stroke="#cccccc" strokeWidth="1" strokeDasharray="5,5" opacity="0.5"/>
          <line x1="50" y1="240" x2="750" y2="240" stroke="#cccccc" strokeWidth="1" strokeDasharray="5,5" opacity="0.5"/>
          <text x="400" y="75" textAnchor="middle" fontSize="10" fill="#666666" opacity="0.7">Maxillary</text>
          <text x="400" y="250" textAnchor="middle" fontSize="10" fill="#666666" opacity="0.7">Mandibular</text>
        </svg>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-4 flex-wrap mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Zoom:</label>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={zoom}
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="w-24"
          />
          <span className="text-sm text-gray-600">{zoom.toFixed(1)}x</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setZoom(1)
            setShowOcclusal(false)
            setShowBase(true)
            setShowHealthyPulp(true)
          }}
          className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
        >
          Reset View
        </button>
      </div>

      <div className="bg-blue-50 p-3 rounded-lg mb-4">
        <h4 className="font-semibold text-sm mb-2">3D Dental Chart Controls:</h4>
        <div className="text-xs text-gray-600 grid grid-cols-2 gap-2">
          <div>• <strong>Zoom:</strong> Adjust magnification (0.5x - 2x)</div>
          <div>• <strong>Show Base:</strong> Toggle dentin layer visibility</div>
          <div>• <strong>Show Pulp:</strong> Toggle pulp chamber visibility</div>
          <div>• <strong>Reset View:</strong> Return to default settings</div>
          <div>• <strong>Click Teeth:</strong> Select individual teeth for editing</div>
        </div>
      </div>

      <div className="flex gap-4 flex-wrap">
        <button
          onClick={() => setShowOcclusal(!showOcclusal)}
          className={`px-4 py-2 rounded ${showOcclusal ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
        >
          {showOcclusal ? 'Lateral View' : 'Occlusal View'}
        </button>
        <button
          onClick={() => setShowBase(!showBase)}
          className={`px-4 py-2 rounded ${showBase ? 'bg-green-500 text-white' : 'bg-gray-200'}`}
        >
          {showBase ? 'Hide Dentin' : 'Show Dentin'}
        </button>
        <button
          onClick={() => setShowHealthyPulp(!showHealthyPulp)}
          className={`px-4 py-2 rounded ${showHealthyPulp ? 'bg-purple-500 text-white' : 'bg-gray-200'}`}
        >
          {showHealthyPulp ? 'Hide Pulp' : 'Show Pulp'}
        </button>
      </div>

      <div className="border rounded-lg p-4">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
          <span className="text-2xl">🦷</span>
          3D Anatomical Dental Chart
        </h3>
        {renderToothGrid()}
      </div>

      {activeTooth && (
        <div className="border rounded-lg p-4">
          <h4 className="text-md font-bold mb-2">Tooth {activeTooth} Controls</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Tooth Selection</label>
              <select
                value={toothStates.get(activeTooth)?.toothSelection || "tooth-base"}
                onChange={(e) => {
                  setToothStates(prev => {
                    const newStates = new Map(prev)
                    const state = newStates.get(activeTooth) || defaultState()
                    state.toothSelection = e.target.value
                    newStates.set(activeTooth, state)
                    return newStates
                  })
                }}
                className="w-full p-2 border rounded"
                disabled={readonly}
              >
                <option value="none">None</option>
                <option value="tooth-base">Permanent</option>
                <option value="milktooth">Milk</option>
                <option value="implant">Implant</option>
                <option value="tooth-crownprep">Crown Prep</option>
                <option value="tooth-under-gum">Under Gum</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Crown Material</label>
              <select
                value={toothStates.get(activeTooth)?.crownMaterial || "natural"}
                onChange={(e) => {
                  setToothStates(prev => {
                    const newStates = new Map(prev)
                    const state = newStates.get(activeTooth) || defaultState()
                    state.crownMaterial = e.target.value
                    newStates.set(activeTooth, state)
                    return newStates
                  })
                }}
                className="w-full p-2 border rounded"
                disabled={readonly}
              >
                <option value="natural">Natural</option>
                <option value="zircon">Zircon</option>
                <option value="metal">Metal</option>
                <option value="emax">Emax</option>
                <option value="temporary">Temporary</option>
                <option value="telescope">Telescope</option>
                <option value="broken">Broken</option>
                <option value="radix">Radix</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Endodontic Treatment</label>
              <select
                value={toothStates.get(activeTooth)?.endo || "none"}
                onChange={(e) => {
                  setToothStates(prev => {
                    const newStates = new Map(prev)
                    const state = newStates.get(activeTooth) || defaultState()
                    state.endo = e.target.value
                    newStates.set(activeTooth, state)
                    return newStates
                  })
                }}
                className="w-full p-2 border rounded"
                disabled={readonly}
              >
                <option value="none">None</option>
                <option value="endo-medical-filling">Medical Filling</option>
                <option value="endo-filling">Filling</option>
                <option value="endo-filling-incomplete">Incomplete Filling</option>
                <option value="endo-glass-pin">Glass Pin</option>
                <option value="endo-metal-pin">Metal Pin</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Filling Material</label>
              <select
                value={toothStates.get(activeTooth)?.fillingMaterial || "none"}
                onChange={(e) => {
                  setToothStates(prev => {
                    const newStates = new Map(prev)
                    const state = newStates.get(activeTooth) || defaultState()
                    state.fillingMaterial = e.target.value
                    newStates.set(activeTooth, state)
                    return newStates
                  })
                }}
                className="w-full p-2 border rounded"
                disabled={readonly}
              >
                <option value="none">None</option>
                <option value="amalgam">Amalgam</option>
                <option value="composite">Composite</option>
                <option value="gic">GIC</option>
                <option value="temporary">Temporary</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Conditions</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={toothStates.get(activeTooth)?.pulpInflam || false}
                    onChange={(e) => {
                      setToothStates(prev => {
                        const newStates = new Map(prev)
                        const state = newStates.get(activeTooth) || defaultState()
                        state.pulpInflam = e.target.checked
                        newStates.set(activeTooth, state)
                        return newStates
                      })
                    }}
                    disabled={readonly}
                    className="mr-2"
                  />
                  Pulp Inflammation
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={toothStates.get(activeTooth)?.fissureSealing || false}
                    onChange={(e) => {
                      setToothStates(prev => {
                        const newStates = new Map(prev)
                        const state = newStates.get(activeTooth) || defaultState()
                        state.fissureSealing = e.target.checked
                        newStates.set(activeTooth, state)
                        return newStates
                      })
                    }}
                    disabled={readonly}
                    className="mr-2"
                  />
                  Fissure Sealing
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={toothStates.get(activeTooth)?.extractionWound || false}
                    onChange={(e) => {
                      setToothStates(prev => {
                        const newStates = new Map(prev)
                        const state = newStates.get(activeTooth) || defaultState()
                        state.extractionWound = e.target.checked
                        newStates.set(activeTooth, state)
                        return newStates
                      })
                    }}
                    disabled={readonly}
                    className="mr-2"
                  />
                  Extraction Wound
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={toothStates.get(activeTooth)?.extractionPlan || false}
                    onChange={(e) => {
                      setToothStates(prev => {
                        const newStates = new Map(prev)
                        const state = newStates.get(activeTooth) || defaultState()
                        state.extractionPlan = e.target.checked
                        newStates.set(activeTooth, state)
                        return newStates
                      })
                    }}
                    disabled={readonly}
                    className="mr-2"
                  />
                  Extraction Plan
                </label>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}