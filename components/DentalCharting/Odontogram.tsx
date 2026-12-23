'use client'

import React, { useState } from 'react'

// ── Types ──
export type Surface = 'M' | 'D' | 'O' | 'B' | 'L'
export type Quadrant = 'RR' | 'RL' | 'LR' | 'LL'
export type ToothStatus =
  | 'Healthy'
  | 'Decay'
  | 'Filled'
  | 'Crown'
  | 'RootCanal'
  | 'Sealant'
  | 'Extracted'
  | 'Missing'
  | 'Paint'
  | 'Root'
  | 'Stamp'
  | 'Fracture'
  | 'Marker'
  | 'CavityMarker'

export type MobilityGrade = 'G1' | 'G2' | 'G3' | null

export interface ToothRecord {
  quadrant: Quadrant
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
  surfaces: Partial<Record<Surface, ToothStatus>>
  statuses: ToothStatus[]
  mobility: MobilityGrade
  notes?: string
}

export interface OdontogramData {
  [toothKey: string]: ToothRecord
}

export type ToothSurfaceStatus =
  | { [key in Surface]?: ToothStatus }
  | string

export type ToothData = OdontogramData | {
  [toothId: string]: ToothSurfaceStatus | ToothRecord | any
}

export type ToothKey = `${Quadrant}${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`

interface OdontogramProps {
  data?: OdontogramData | ToothData | any
  onChange?: (data: any) => void
  readonly?: boolean
}

export const TOOTH_KEYS: ToothKey[] = [
  'RR8', 'RR7', 'RR6', 'RR5', 'RR4', 'RR3', 'RR2', 'RR1',
  'RL1', 'RL2', 'RL3', 'RL4', 'RL5', 'RL6', 'RL7', 'RL8',
  'LR8', 'LR7', 'LR6', 'LR5', 'LR4', 'LR3', 'LR2', 'LR1',
  'LL1', 'LL2', 'LL3', 'LL4', 'LL5', 'LL6', 'LL7', 'LL8',
]

const SURFACES: Surface[] = ['M', 'D', 'O', 'B', 'L']

// ── Map: ADA (1-32 permanent) ↔ Quadrant Key ──
// ADA Universal numbering (1=Upper Right 3rd molar → 16 Upper Left, 17 Lower Left → 32 Lower Right)
const ADA_TO_QUAD_KEY: Record<number, ToothKey> = {
  // Upper Right (RR): ADA 1-8  =>  RR8, RR7, ... RR1  (since ADA 8 is central incisor = #1 from midline)
  1: 'RR8',  2: 'RR7',  3: 'RR6',  4: 'RR5',  5: 'RR4',  6: 'RR3',  7: 'RR2',  8: 'RR1',
  // Upper Left (RL): ADA 9-16  => RL1, RL2 ... RL8
  9: 'RL1',  10: 'RL2', 11: 'RL3', 12: 'RL4', 13: 'RL5', 14: 'RL6', 15: 'RL7', 16: 'RL8',
  // Lower Left (LL): ADA 17-24 => LL8, LL7 ... LL1
  17: 'LL8', 18: 'LL7', 19: 'LL6', 20: 'LL5', 21: 'LL4', 22: 'LL3', 23: 'LL2', 24: 'LL1',
  // Lower Right (LR): ADA 25-32 => LR1, LR2 ... LR8
  25: 'LR1', 26: 'LR2', 27: 'LR3', 28: 'LR4', 29: 'LR5', 30: 'LR6', 31: 'LR7', 32: 'LR8',
}

const QUAD_KEY_TO_ADA: Record<string, number> = {}
Object.entries(ADA_TO_QUAD_KEY).forEach(([ada, k]) => (QUAD_KEY_TO_ADA[k] = Number(ada)))

// ── Child primary mapping (ADA A-T, simplified) ──
const CHILD_ADA_TO_KEY: Record<string, ToothKey> = {
  // Upper Right: A=central(#1), ..., E=2nd molar(#5)
  A: 'RR1', B: 'RR2', C: 'RR3', D: 'RR4', E: 'RR5',
  // Upper Left
  F: 'RL1', G: 'RL2', H: 'RL3', I: 'RL4', J: 'RL5',
  // Lower Left
  K: 'LL1', L: 'LL2', M: 'LL3', N: 'LL4', O: 'LL5',
  // Lower Right
  P: 'LR1', Q: 'LR2', R: 'LR3', S: 'LR4', T: 'LR5',
}

// ── Status Colors / Labels ──
const STATUS_COLORS: Record<ToothStatus, string> = {
  Healthy: '#FFFFFF',
  Decay: '#5D2E0C',
  Filled: '#7A7A7A',
  Crown: '#D4A017',
  RootCanal: '#DC2626',
  Sealant: '#3B82F6',
  Extracted: '#991B1B',
  Missing: '#D1D5DB',
  Paint: '#8B5CF6',
  Root: '#78350F',
  Stamp: '#059669',
  Fracture: '#EA580C',
  Marker: '#DB2777',
  CavityMarker: '#7C2D12',
}

const STATUS_LABELS: Record<ToothStatus, string> = {
  Healthy: 'Healthy',
  Decay: 'Decay',
  Filled: 'Filled',
  Crown: 'Crown',
  RootCanal: 'Root Canal',
  Sealant: 'Sealant',
  Extracted: 'Extracted',
  Missing: 'Missing',
  Paint: 'Paint',
  Root: 'Root',
  Stamp: 'Stamp',
  Fracture: 'Fracture',
  Marker: 'Marker',
  CavityMarker: 'Cavity Marker',
}

const ALL_STATUSES: ToothStatus[] = [
  'Healthy', 'Decay', 'Filled', 'Crown', 'RootCanal', 'Sealant',
  'Extracted', 'Missing', 'Paint', 'Root', 'Stamp', 'Fracture', 'Marker', 'CavityMarker'
]

const MOBILITY_COLORS: Record<string, string> = {
  G1: '#F59E0B',
  G2: '#EF4444',
  G3: '#991B1B',
}

/* ================================================================== */
/*  ORIGINAL DETAILED TOOTH SVG DATA (realistic anatomical shapes)    */
/* ================================================================== */

const TOOTH_POLYGONS: Record<number, string> = {
  1: "33,314.3 38,325.7 45.7,335.7 55.7,341.7 64.7,343 73.3,340 77.7,335.7 81.3,326.3 82,314.3 81.3,302 80.7,292.7 73.7,292 51.3,293.7 38.7,293.7 34,298 31.7,302.3 32,311",
  2: "79.7,288.3 71.7,291 55,293 40.3,291.3 36,287 33,273.7 36.3,260 42,248.7 44.7,244.7 50.3,246.7 56,249 65.3,250.7 74,249.7 80.3,249.7 82.3,254 85.3,259.3 87,267.7 87.7,274.7 85.3,282.7",
  4: "82,155.3 102.3,163.3 108.7,172 109.3,182 104.7,192 100,199 94,203.7 85.3,201.7 73.7,201 64.3,196.7 60.3,190.7 59,183.3 61.7,175.3 66.3,167.7 71.3,161.3",
  5: "109,116.7 116,122.3 122.7,125.3 127.7,131.3 128.3,141 122.7,153.7 114,161.7 105.7,162.3 96.7,161 85.7,156 82,150 81,139.3 86.3,128 93,121.3 100.7,117.3",
  6: "126.3,82 134.3,86.3 139.7,92.3 144.7,104.7 145.7,115.3 143.7,120.7 138,124.3 131.3,125 121,125 114.7,119.3 110.3,112.3 108.3,104.7 108.7,94.7 110.7,88.7 116,84",
  8: "176.7,46.3 195,41 203.3,39.7 209.3,40.7 215.3,42.7 217,47 217.7,54.3 215,64.7 212.3,75.7 208,83 201.7,85.7 195.7,86.7 189.7,83.3 183.7,74.7 175,62 171.7,54 172.7,49.7",
  9: "273.3,52 266.7,61.7 258.3,72.3 253.3,79.7 247.3,85 239,87.7 232.3,82 224.7,67 222,58.3 219,50 220,44.3 224.3,40.3 230,38.7 237.3,38.7 253,39.3 258.7,41.3 264.3,43.7 268.3,45.7",
  10: "310.3,83.3 298,90.7 286,95 276.3,98.3 270.3,93.3 269,82.7 269,69.3 270,58.7 274.7,54.7 282,53 287.7,54.7 297.3,60.3 304,64.3 308.7,68.7 312.3,74 313,81",
  11: "336,93.3 337.7,100 336,104.7 332.7,113.7 324.3,121.3 315.3,125.7 306.3,126 297.3,120.3 294,112 295.7,102.7 299,95 303.3,90 309.3,88 316.3,87.3 322.7,87.3 328,88.3",
  12: "358.7,134.3 360.3,145.7 357.3,152.7 352,157.3 346.3,161 336,164 329.7,163.3 321.7,157.7 314.3,149 310.7,139.3 310,133.7 312.3,127 318.3,125.7 326,122 332.7,116 334.7,114.3 337.7,117.3 343.3,119.7 348.7,122.7 354.3,127.7",
  13: "386,188.7 383.3,192.7 377.7,196 356.3,203.3 345.7,202.3 341.7,199.7 338.7,196.3 335,188.7 332,177 333.7,169.7 338,164.7 346.3,161 353.7,156.7 360.3,150.3 364,151 370.7,156.3 376.3,164.3 380,170.3 383.3,178.3",
  14: "359.7,243.7 350.7,224 345.7,211.7 348.7,205 358.3,202.7 375.7,197 388.7,193 393,196 399.3,207 401.3,222.7 400,234.3 394.7,240.7 381.7,244.7 371,246",
  15: "362.3,247.3 357.3,251 357,259.3 358.7,268 359.7,279.7 361.3,286.7 365,291.7 371,294.3 392,295 404.3,293.7 410,280.7 412,263.3 407.3,246.7 401,240.3 396,239.7 389.3,243",
  16: "404.3,293.7 408.7,299.3 408.7,308 405.3,318.7 401,329.7 392.3,339.7 382.7,341 369,339.7 359,335 354.7,327.7 354.3,316 358.3,304 363.7,294 368.7,294.7 378.7,296 389,296",
  17: "371.7,417 378.3,417.3 386.7,415.7 391.7,415.3 397.3,417.7 402.7,416.3 407.7,409.7 406.7,395 401,377.7 397.3,373 390.7,367.3 380,365 373,366.7 367.3,369 364,374.3 360,389 363.3,401.3 367.7,412.3",
  18: "410,435 408.7,447.3 404.3,459 399.3,467.7 393.7,468 388,466 376.3,466.3 369.7,466.3 365.7,460 364.7,444.7 366.3,434.3 369,424 378.3,417.3 386.7,415.7 391.7,415.3 396,418 399.7,418 404,421.7 407.7,427.3",
  20: "334,561 338.7,566 346,570 354.7,573 360.7,571.7 368,568.3 383,545 385.3,532.7 381.3,524.3 374,520.7 363.7,516.3 356.3,515.3 351.3,518.3 346.3,524 340.3,534.3 336,546.7",
  21: "331,565.7 335,565.7 341.3,568 349.3,574.3 352.3,578.3 352.7,583.7 350.7,593.7 342.7,604 337.7,609 328,612.7 320,613.3 315,611 308.3,604.7 306.7,598 307.3,591.3 309,584.7 312.7,578.3 318.3,571.7",
  22: "286,629.3 286.7,633.3 291.3,638.7 295.3,642.3 302,644 311.7,643.3 318.3,637.7 321,630 321.3,620.3 317,614.3 308,608 298.3,607 291,609.3 287,612.3 286.7,617.7 287.3,624.7",
  23: "269.3,624 273.3,624.7 275.3,627.3 279,628.7 281.7,631.3 285.3,634.7 289.3,638.3 292,643.3 291.3,650 287,655 280.7,658.7 272,660 265,660.7 261.3,657.3 261.7,650 263.7,637 264.3,627",
  25: "214,637 218,642.7 223,654.3 225.7,664 225.3,666.3 219,668.3 206.7,668 196,665.7 190.3,662.7 193,657.3 199.7,647.3 207,638 210.7,635.5",
  26: "178.3,627 186,629 187.7,633.7 188.7,644 189,657 189.3,662.7 186.3,663.7 176.7,663 168,656.3 159.3,649.7 156.7,644 162,639.3",
  27: "155.7,611 160.3,615.3 165,624.7 161.7,634.3 156,641.3 149,644 140.7,644.3 133.3,641.3 128.7,634.7 128.7,629 132.7,621.3 137.7,615 143.7,611 149.7,610",
  29: "93.3,525 99.3,527.3 108.3,536 114,546.7 115.7,559.3 114.3,567.3 106.3,573 98.3,578.3 88,579 82,575 75,565 69.3,552.3 67.3,542 69.7,536 74.3,531.7 84.3,528.3",
  30: "78.7,476 85,481 90.3,488.3 96.3,499.3 97.7,511.3 93,522 86,526.3 67,533 60.3,529.7 56.3,523.7 51.7,511 47.7,494.7 47.7,488.3 50.3,483.3 55,479.7 67,476.7",
  31: "76,425.7 80.3,427.7 83.3,433 85.3,447.7 84.3,458.7 79.7,472.3 73,475 50.3,479.7 46.7,476.7 37.7,446.3 39.7,438.3 43.3,432 49,426.7 56,424.7 65,424.7",
  32: "66.7,369.7 59,370.3 51,373.7 43.7,384.3 42.3,392 38.7,406 41,415.3 44.3,420.3 47.3,424 51.7,424.3 57.7,424 62.3,422.7 66.7,422.7 71,424.3 76.3,422.7 80.7,419.3 84.7,412.3 85.3,405 87.3,391.7 85,380 80.7,375 73.7,371.3",
}

const TOOTH_PATHS: Record<number, string> = {
  3: "M92.7,207.3l2,5.3l-1.7,8l-1.7,9l-4,8l-5,7.7l-11,4.7l-13.7,0.7l-10-7l-1.7-5L45,220l3-10.7l5-7.3l4-3.3l4.7-2.7l5.3,3.7l6.7,1.3c0,0,7.3,1.3,9.3,1.3s6.3,0.7,6.3,0.7L92.7,207.3z",
  7: "M167,55l6.7,6.3L174,68l0.3,8l1,10l-2,8.3l-4.7,4.3l-6.7,1.7l-8-4.3l-7.3-4.7l-9.3-4.7l-6.3-5.3l-1-4.3l1.3-5c0,0,3.3-6,4.3-6s5.3-6,6.3-6s10.3-4.7,10.3-4.7L167,55z",
  19: "M398,470l4.7,5.7l3,7.7l-0.3,11.7l-6,13.3l-6.3,10.3l-8.3,4.3l-7.3-1l-16.3-7c0,0-2.7-6-3-7.3c-0.3-1.3-0.3-11-0.3-11l3.7-14.3l3.7-7l5.3-6.7l8-2l9.7-0.7L398,470z",
  24: "M235.3,637c0,0,3-2,4-2.3c1-0.3,4.3,0,4.3,0l5,4.3l5.3,7.3l3.3,6.7l2,7.3l-2,3l-7.7,2.7l-10,0.3h-10l-2-6.7l2.7-7.3L235.3,637z",
  28: "M117.3,569.7l7.7,1.3l6.3,3.7l6.3,7.7l4,8.3L144,602l-1.3,6.7l-6.7,6.7l-7.7,3.3l-7.3-1l-7-3l-7.3-7l-5-9l-2-10c0,0-0.7-7,0.3-7.3c1-0.3,5.3-6.7,5.3-6.7l9-5H117.3z",
}

const FISSURE_PATHS: Record<number, string> = {
  1: "M43,318l12,0 M55,305l0,25 M55,318l10,-4 M55,318l8,8",
  2: "M45,270l20,0 M55,255l0,30 M55,270l6,-6 M55,270l6,6",
  3: "M55,210l15,4 M65,200l-4,25 M65,212l8,-2",
  4: "M75,185l15,5 M85,175l-4,15",
  5: "M95,145l15,5 M105,135l-4,15",
  6: "M120,105l8,8",
  7: "M150,85l5,5",
  8: "M195,65l0,10",
  9: "M240,65l0,10",
  10: "M280,85l-5,5",
  11: "M320,105l-8,8",
  12: "M335,145l-15,5 M325,135l4,15",
  13: "M355,185l-15,5 M345,175l4,15",
  14: "M370,222l-15,-2 M360,210l2,20 M360,220l-8,4",
  15: "M380,270l-15,0 M370,255l0,30",
  16: "M370,320l15,0 M375,305l0,25 M378,320l8,4",
  17: "M378,390l8,4 M390,380l-4,20",
  18: "M380,448l15,-4 M390,435l-2,25 M390,445l8,4",
  19: "M375,495l12,4 M385,485l-2,20 M385,495l6,-4",
  20: "M355,545l-10,4 M348,535l2,15",
  21: "M325,590l-10,4 M318,580l2,15",
  30: "M68,505l15,-4 M78,495l-2,20",
  31: "M56,455l15,-4 M66,445l-2,20",
  32: "M57,400l15,0 M66,390l0,20",
}

const LABEL_POS: Record<number, { x: number, y: number }> = {
  1: { x: 57, y: 322 }, 2: { x: 60, y: 275 }, 3: { x: 67, y: 222 }, 4: { x: 80, y: 185 },
  5: { x: 100, y: 145 }, 6: { x: 124, y: 108 }, 7: { x: 153, y: 75 }, 8: { x: 192, y: 65 },
  9: { x: 240, y: 65 }, 10: { x: 283, y: 80 }, 11: { x: 310, y: 112 }, 12: { x: 333, y: 145 },
  13: { x: 355, y: 180 }, 14: { x: 370, y: 222 }, 15: { x: 378, y: 272 }, 16: { x: 375, y: 322 },
  17: { x: 378, y: 395 }, 18: { x: 381, y: 448 }, 19: { x: 375, y: 495 }, 20: { x: 355, y: 545 },
  21: { x: 325, y: 590 }, 22: { x: 296, y: 628 }, 23: { x: 272, y: 645 }, 24: { x: 240, y: 655 },
  25: { x: 204, y: 655 }, 26: { x: 170, y: 650 }, 27: { x: 143, y: 630 }, 28: { x: 120, y: 590 },
  29: { x: 88, y: 555 }, 30: { x: 68, y: 505 }, 31: { x: 56, y: 455 }, 32: { x: 57, y: 400 },
}

/* DFM label positions — exterior to the tooth arch */
const DFM_LABEL_POS: Record<number, { x: number, y: number }> = {
  1: { x: 18, y: 335 }, 2: { x: 16, y: 257 }, 3: { x: 22, y: 210 }, 4: { x: 40, y: 164 },
  5: { x: 62, y: 125 }, 6: { x: 85, y: 88 }, 7: { x: 127, y: 49 }, 8: { x: 186, y: 28 },
  9: { x: 242, y: 27 }, 10: { x: 314, y: 51 }, 11: { x: 357, y: 87 }, 12: { x: 374, y: 121 },
  13: { x: 400, y: 163 }, 14: { x: 422, y: 209 }, 15: { x: 427, y: 249 }, 16: { x: 424, y: 323 },
  17: { x: 423, y: 383 }, 18: { x: 429, y: 447 }, 19: { x: 426, y: 491 }, 20: { x: 403, y: 555 },
  21: { x: 373, y: 602 }, 22: { x: 343, y: 642 }, 23: { x: 296, y: 671 }, 24: { x: 246, y: 685 },
  25: { x: 205, y: 685 }, 26: { x: 159, y: 676 }, 27: { x: 122, y: 658 }, 28: { x: 87, y: 624 },
  29: { x: 49, y: 575 }, 30: { x: 23, y: 511 }, 31: { x: 14, y: 447 }, 32: { x: 18, y: 383 },
}

// ── Anatomical outline paths (realistic jaw / gum lines) ──
const OUTLINE_PATH = `M407.7,456.5c5.4-9,6.6-22,0.9-30c-0.6-1.7-1.7-3.4-2.9-4.4c-0.9-0.7-1.8-1.4-2.6-2.1c-0.4-0.4-0.8-0.7-1.2-1c2.4-1.1,4.5-3.1,5.6-5.4c2.5-5.1,1.8-11,0.8-16.6c-1.6-8.7-4.1-17.6-9.8-24.5c-5.6-6.9-15-11.3-23.5-8.9c-9.2,2.6-14.9,12.4-15.5,21.9c-0.6,9.5,3,18.8,7.2,27.4c1,2.1,2.1,4.3,2.2,6.7c0,2.1-0.8,4.2-1.5,6.2c-3.5,9.5-4.8,19.7-4.1,29.8c0.4,4.9,2.8,10.8,6.5,13.2c-0.6,0.6-1.2,1.5-1.8,2.1c-1.2,1.2-2.5,2.3-3.6,3.6c-5,4.6-6.7,12.7-7.1,19.9c-0.5,8.9-0.8,18.9-7.3,24.9c-9.4,8.5-15.3,20.7-16.3,33.3c-0.4,4.8-0.9,10.9-5.5,12.3c-16.4,5.2-26.6,24.8-21.3,41.2c-8.6-1-20.5,0.4-21.6,9c-0.4,3.3,1.1,6.5,0.9,9.8c-0.1,2.3-1.9,4.8-4,5.4c-1.4-1.1-2.7-2.2-4.5-2.8c-1.3-0.4-1.7-0.9-2.4-1.7c0.1,0,0.2,0,0.3,0.1c-1.4-4.1-8-3.8-10.7-0.3c-2.7,3.4-2.7,8.2-2.9,12.5c-0.2,4.4-1,9.2-4.5,11.8c-2.2-4.9-4.5-10-8.7-13.3S238,632,234,635.6c-5.2,4.7-2.9,13.6-6.3,19.8c-4.4-1.8-5.7-7.3-7-11.9c-1.3-4.6-4.6-9.9-9.4-9.1c-2.6,0.4-4.4,2.6-6.1,4.6c-4.8,5.8-9.5,11.6-14.3,17.4c-4.6-9,3.5-22.7-4.5-29c-6.7-5.2-15.8,1.6-21.4,7.9c1-5.8,2.1-11.8,0.3-17.4c-1.8-5.6-7.4-10.4-13.1-9.2c-5.6,1.2-8.2-6.7-8.1-12.4c0.1-4.8-0.7-11.1-4.4-13.2c-1.3-1.9-2.7-3.8-4-5.7c-1.7-2.5-3.2-4.2-6-5.6c0,0-0.1,0-0.1,0c-3.4-2.8-7.7-4.4-12-4.4c3.2-16.9-5.5-35.3-20.6-43.5c4.2-10.4,2.9-22.8-3-32.3c-3.1-5.8-7.1-11.1-12.4-14.8c3.8-12.1,5.3-24.8,4.6-37.5c-0.2-2.9-0.8-6.2-2.4-8.6c-0.4-1.2-1-2.3-1.9-3.1c-1.1-0.9-2.6-1.6-4.1-2.1c1.1-0.7,2.1-1.6,2.9-2.6c3-3.6,4.3-8.2,5.4-12.7c2.4-9.5,4.5-19.9,0.6-28.9c-3.2-7.3-10.3-12.7-18.2-13.8s-16.2,2.2-21.3,8.3c-4.6,5.6-6.4,13.1-7.9,20.2c-2.1,9.3-3.3,20.9,4.5,26.4c2,1.4,1.7,4.7,0.3,6.7s-3.6,3.5-5.1,5.5c-2.6,3.6-2.5,8.5-2,13c1.5,12.7,5.6,25.1,11.8,36.3c-0.4,0.7-0.9,1.3-1.2,2c-0.8,1.5-1,3.2-1.1,4.8c-0.8,3.2-0.2,6.9,0.5,10.2c3,14.2,8.1,30.9,21.9,35.3c-5,5.4-2.4,14,0.5,20.8c2.7,6.4,5.5,12.9,10.3,18c4.8,5,12.1,8.3,18.7,6.4c-4,19.4,13.3,40,33,40.1c-1.1,2.1-2.1,4.2-3.1,6.4c-0.2,0.4-0.1,0.8,0.1,1.1c-2.2,6.2,0.8,14.6,7.4,16.3c7.7,2,18.2-2.8,22.3,3.9c5.4,9,15.4,15,25.9,15.7c-0.2-0.2-0.5-0.3-0.7-0.5c1,0.1,2,0.2,3,0.2c0.7,5.6,4.4,9.3,8.9,9.7c5.2,0.4,9.8-2.4,15-2.8c4.7-0.4,9.4,2.2,14.1,3.5c4.2,1.2,8.7,2.1,13.2,1.9c7.3-0.3,14.5-3.9,21.7-4.8c7-0.9,14.4,0.3,21.4,3.3c6.2,2.7,12.7,5.1,19.7,4c5.9-0.9,11.1-5.1,16.6-8.3c3.2-1.9,6.7-3.5,9.5-6.8c6-7,10.4-16.2,13.2-25.5c1.7-5.5,0.8-11.3,3.6-16.3c2.1-3.7,6.2-5.7,8.6-9.2C397.3,507,399.8,495,407.7,456.5z`

const OUTLINE_PATH_FULL = `M408.9,285.8c7.9-15.8,6-38.2-9.1-47.3c7.5-16.1,2.5-37.1-11.5-48.1c-2.6-15.9-11.2-30.8-23.7-41.1c-3.5-2.9-3.3-8.2-3.9-12.7c-0.3-2.2-1.3-4.7-2.7-6.4c0,0,0-0.1-0.1-0.1c-0.7-1.1-1.7-2-2.6-2.8c-1.4-2-3.1-4-5-5.3c-0.4-0.3-0.8-0.5-1.3-0.8c0.1,0,0.3,0,0.4,0c-0.4-0.2-0.8-0.3-1.2-0.5c-0.8-0.4-1.7-0.8-2.4-1.4c-1.1-0.7-1.9-1.1-2.9-1.1c-1.4-0.8-2.7-1.8-3.8-3c-2.7-3-3.9-7.8-1.4-11c4-5.3,0.2-13.6-5.8-16.5s-13.1-2.1-19.7-1.2c3.3-3.9,3.4-9.8,1.4-14.5c-2.1-4.7-6-8.3-10.2-11.2c-8.1-5.6-17.6-9.1-27.4-10c-2.4-1.7-4.3-3.7-6.5-5.4c-2.5-1.9-5.6-3-8.4-4.3c-0.1,0-0.1,0-0.2,0c-12.1-6.2-27.1-6.6-39.4-0.7c-4.2,2-9-0.1-13.5-1.3c-14.4-4-31,2.2-39.3,14.6c-15.1-3.5-32.1,5.4-37.9,19.8c-1.4,3.4-3.4,7.8-7,7.1c-6.8-1.2-13.3,4.4-15.5,11c-2.2,6.6-1,13.7,0.4,20.5c0.6,2.8-3.4,4-6.2,4.4c-13.6,2-24.2,16.2-22.3,29.8c0.4,2.5,0.9,5.6-1,7.2c-8,6.9-16.4,14.4-19.6,24.5c-1.8,5.7-1.1,12.4,1.7,17.5c0,0-0.1,0-0.1,0.1c-1,0.7-2.1,1.4-3.1,2c-0.4,0.2-0.7,0.5-1.1,0.7c-6.1,0.9-10.5,7.4-11.6,13.7c-1.2,6.9,0.3,14.1-0.4,21.1c-1,10.4-6.6,19.8-9.9,29.7c-3.3,9.9-3.8,22.3,3.8,29.5c-3.6,2.2-6.3,5.9-7.2,10c-0.2,0.2-0.2,0.4-0.3,0.6c-0.2,0.2-0.3,0.4-0.3,0.7c0,2.3,0,4.6,0.8,6.8c0.3,6.8,3.2,13.5,7.8,18.5c0.2,0.5,0.4,0.9,0.7,1.3c0,0,0,0,0,0c1.5,2.6,3.5,4.6,6.1,6.4c2,1.4,4,3.3,6.1,4.7c4.3,4.6,12.1,5.7,18,3c7-3.2,11.5-10.5,13.2-18.1s1-15.4,0.3-23.1c-0.4-4.3-0.7-8.5-1.1-12.8c1.8-2.6,3.1-5.5,4-8.5c0.3-0.7,0.6-1.3,0.8-2c0.4-1.5,0.6-3.2,1-4.7c0.2-0.7,0.3-1.3,0.3-2c3.4-9.7-9.3-22.2-2.6-30.3c8.7-10.4,12.1-25,9-38.2l2-1.8c0.9-0.3,1.7-0.8,2.4-1.6c1-1.2,2.3-2,3.3-3.3c0.6-0.8,1.1-1.6,1.5-2.4c0.5-0.5,1-1,1.5-1.6c0-0.1,0.1-0.1,0.1-0.2c3.6-3.1,4.9-9.4,4.8-14.6c-0.2-7-0.1-15.7,6.2-18.7c11.4-5.6,16.9-21,11.4-32.5c6.1-0.7,12.5-2.7,16.2-7.6c6.6-8.8,1.2-21.2-4.3-30.7c9.3,2.2,16.2,12.8,25.7,11.6c6.5-0.8,11.1-7.3,11.9-13.7s-1.1-13-3.1-19.2c8.3,4.9,11.6,17,21,19.4c6.8,1.8,13.9-2.8,17.4-8.9c3.5-6.1,4.2-13.3,4.9-20.3c5.4,3.6,7,10.6,9,16.7c2,6.1,6,12.9,12.4,13.3c4.8,0.4,9-3,12.5-6.3c5.5-5.4,10.6-11.3,14.9-17.7c3,5.6,1.5,12.3,1,18.6c-0.4,7.4-3.6,13.6-1.8,20.4c1.8,7.1,10.8,10.2,16.2,14.6c4.5,3.7,7.3,9.3,8.1,15.4c1.1,7.8-0.2,15.8,3.9,22.7c2.7,4.6,7.9,7.9,10.8,13c1.5,2.7,0.8,6.5,1.7,9.7c1.4,4.6,5.1,8.2,8.4,11.4c5.4,5.2,10.3,10.8,11.7,18.6c1,5.5,0,11.2,0.6,16.8c0.4,4.1,2,8,4.6,11.4c5.5,7,9.7,15.1,9.1,24.7c-0.3,4.7-1.2,9.4-1.8,14c-0.6,3.9,0,8,2.2,11.1c2.2,3.2,6.7,5.8,8.9,9.7C414.1,325.4,411.4,299.2,408.9,285.8z`

const RADIAL_CENTER_UPPER = { x: 225, y: 190 }
const RADIAL_CENTER_LOWER = { x: 225, y: 535 }

/* ─── helpers ─────────────────────────────────────────────────────── */

const DEFAULT_TOOTH = (quadrant: Quadrant, num: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8): ToothRecord => ({
  quadrant,
  number: num,
  surfaces: {},
  statuses: [],
  mobility: null,
})

const keyToQuadNum = (key: string): { q: Quadrant, n: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 } => ({
  q: key.slice(0, 2) as Quadrant,
  n: parseInt(key.slice(2), 10) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
})

const getRecord = (data: OdontogramData, key: ToothKey): ToothRecord => {
  if (data[key]) return data[key]
  const { q, n } = keyToQuadNum(key)
  return DEFAULT_TOOTH(q, n)
}

const getDominantStatus = (rec: ToothRecord): ToothStatus => {
  const all: ToothStatus[] = [...rec.statuses, ...Object.values(rec.surfaces).filter(Boolean) as ToothStatus[]]
  if (all.length === 0) return 'Healthy'
  const priority: ToothStatus[] = ['Missing', 'Extracted', 'Crown', 'RootCanal', 'Filled', 'Sealant', 'Decay', 'CavityMarker', 'Fracture', 'Stamp', 'Root', 'Paint', 'Marker']
  for (const s of priority) if (all.includes(s)) return s
  return all[0]
}

/* ================================================================== */
/*  COMPONENT                                                          */
/* ================================================================== */

export default function Odontogram({ data: dataProp, onChange, readonly = false }: OdontogramProps) {
  const data: OdontogramData = dataProp || {}
  const [activeTooth, setActiveTooth] = useState<ToothKey | null>(null)
  const [activeStatus, setActiveStatus] = useState<ToothStatus>('Decay')
  const [activeTool, setActiveTool] = useState<'paint' | 'mobility' | 'eraser'>('paint')
  const [mobilityGrade, setMobilityGrade] = useState<Exclude<MobilityGrade, null>>('G1')
  const [targetSurface, setTargetSurface] = useState<Surface | 'whole'>('whole')
  const [isChild, setIsChild] = useState(false)

  const updateRecord = (key: ToothKey, updater: (prev: ToothRecord) => ToothRecord) => {
    if (readonly || !onChange) return
    const prev = getRecord(data, key)
    const next = updater(prev)
    const allEmpty =
      next.statuses.length === 0 &&
      Object.keys(next.surfaces).length === 0 &&
      next.mobility === null &&
      (!next.notes || next.notes.length === 0)
    const newData = { ...data }
    if (allEmpty) delete newData[key]
    else newData[key] = next
    onChange(newData)
  }

  const applyToTooth = (key: ToothKey) => {
    if (readonly || !onChange) return
    if (activeTool === 'eraser') {
      updateRecord(key, (prev) => ({ ...prev, statuses: [], surfaces: {}, mobility: null }))
      return
    }
    if (activeTool === 'mobility') {
      updateRecord(key, (prev) => ({ ...prev, mobility: prev.mobility === mobilityGrade ? null : mobilityGrade }))
      return
    }
    // Paint
    updateRecord(key, (prev) => {
      if (targetSurface === 'whole') {
        if (activeStatus === 'Healthy') return { ...prev, statuses: prev.statuses.filter(s => s !== 'Healthy'), surfaces: {} }
        const exists = prev.statuses.includes(activeStatus)
        return {
          ...prev,
          statuses: exists ? prev.statuses.filter(s => s !== activeStatus) : [...prev.statuses, activeStatus],
          surfaces: {},
        }
      }
      const ns = { ...prev.surfaces }
      if (activeStatus === 'Healthy' || ns[targetSurface] === activeStatus) delete ns[targetSurface]
      else ns[targetSurface] = activeStatus
      return { ...prev, surfaces: ns }
    })
  }

  const removeStatusFromTooth = (key: ToothKey, status: ToothStatus) => {
    updateRecord(key, (prev) => ({ ...prev, statuses: prev.statuses.filter(s => s !== status) }))
  }
  const removeSurfaceStatus = (key: ToothKey, surface: Surface) => {
    updateRecord(key, (prev) => {
      const ns = { ...prev.surfaces }; delete ns[surface]; return { ...prev, surfaces: ns }
    })
  }
  const clearMobility = (key: ToothKey) => {
    updateRecord(key, (prev) => ({ ...prev, mobility: null }))
  }

  /* ───────── Render a realistic tooth from original SVG data ─────── */

  const renderToothByADA = (ada: number) => {
    const key = ADA_TO_QUAD_KEY[ada]
    if (!key) return null
    const rec = getRecord(data, key as ToothKey)
    const dominant = getDominantStatus(rec)
    const fill = dominant === 'Healthy' ? '#FFFFFF' : STATUS_COLORS[dominant]
    const isSelected = activeTooth === key
    const strokeColor = isSelected ? '#DE183B' : '#222222'
    const strokeWidth = isSelected ? '2.5' : '1'
    const opacity = dominant === 'Missing' ? '0.3' : '1'

    const commonProps = {
      fill,
      stroke: strokeColor,
      strokeWidth,
      opacity,
      'data-key': ada.toString(),
      className: 'odonto-tooth',
    }

    const element = (
      TOOTH_PATHS[ada]
        ? <path d={TOOTH_PATHS[ada]} {...commonProps} />
        : TOOTH_POLYGONS[ada]
        ? <polygon points={TOOTH_POLYGONS[ada]} {...commonProps} />
        : null
    )

    // Status decorations drawn on top
    const decorations: React.ReactNode[] = []
    const pos = LABEL_POS[ada]

    if (rec.statuses.includes('Crown') && pos) {
      decorations.push(
        <rect key="crown"
          x={pos.x - 14} y={pos.y - 8} width="28" height="14" rx="4"
          fill="none" stroke="#8C6D14" strokeWidth="2.2" strokeDasharray="4 2" style={{ pointerEvents: 'none' }} />
      )
    }
    if (rec.statuses.includes('Extracted') && pos) {
      decorations.push(
        <g key="ext" style={{ pointerEvents: 'none' }}>
          <line x1={pos.x - 10} y1={pos.y - 10} x2={pos.x + 10} y2={pos.y + 10} stroke="#7F1D1D" strokeWidth="2.5" />
          <line x1={pos.x + 10} y1={pos.y - 10} x2={pos.x - 10} y2={pos.y + 10} stroke="#7F1D1D" strokeWidth="2.5" />
        </g>
      )
    }
    if (rec.statuses.includes('Missing') && pos) {
      decorations.push(
        <line key="miss" style={{ pointerEvents: 'none' }}
          x1={pos.x - 12} y1={pos.y} x2={pos.x + 12} y2={pos.y}
          stroke="#64748B" strokeWidth="1.8" strokeDasharray="3 3" />
      )
    }
    if (rec.statuses.includes('Fracture') && pos) {
      decorations.push(
        <path key="frac" style={{ pointerEvents: 'none' }}
          d={`M ${pos.x - 12} ${pos.y - 10} L ${pos.x - 2} ${pos.y - 1} L ${pos.x + 3} ${pos.y - 4} L ${pos.x + 12} ${pos.y + 10}`}
          fill="none" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
      )
    }
    if (rec.statuses.includes('CavityMarker') && pos) {
      decorations.push(
        <circle key="cavm" style={{ pointerEvents: 'none' }}
          cx={pos.x} cy={pos.y} r={5} fill="#7C2D12" opacity={0.85} />
      )
    }
    if (rec.statuses.includes('Stamp') && pos) {
      decorations.push(
        <text key="stamp" style={{ pointerEvents: 'none' }}
          x={pos.x} y={pos.y + 4} textAnchor="middle" fontSize="14" fontWeight="900" fill="#059669">✓</text>
      )
    }
    if (rec.statuses.includes('Sealant') && pos) {
      decorations.push(
        <path key="seal" style={{ pointerEvents: 'none' }}
          d={`M ${pos.x - 11} ${pos.y + 2} Q ${pos.x} ${pos.y - 8} ${pos.x + 11} ${pos.y + 2}`}
          fill="none" stroke="#1E40AF" strokeWidth="2.2" strokeLinecap="round" />
      )
    }
    if (rec.statuses.includes('RootCanal') && pos) {
      decorations.push(
        <path key="rc" style={{ pointerEvents: 'none' }}
          d={`M ${pos.x - 3} ${pos.y + 12} L ${pos.x - 2} ${pos.y - 2} L ${pos.x + 2} ${pos.y - 2} L ${pos.x + 3} ${pos.y + 12}`}
          fill="none" stroke="#991B1B" strokeWidth="2" strokeLinecap="round" />
      )
    }

    // Surface overlays (simple small markers near the label)
    SURFACES.forEach((sf) => {
      const st = rec.surfaces[sf]
      if (!st || !pos) return
      const offs: Record<Surface, { dx: number, dy: number }> = {
        M: { dx: -12, dy: 0 },
        D: { dx: 12, dy: 0 },
        O: { dx: 0, dy: -12 },
        B: { dx: 6, dy: 8 },
        L: { dx: -6, dy: 8 },
      }
      const o = offs[sf]
      decorations.push(
        <g key={`s-${sf}`} style={{ pointerEvents: 'none' }}>
          <rect x={pos.x + o.dx - 4} y={pos.y + o.dy - 4} width="8" height="8" rx="2"
            fill={STATUS_COLORS[st]} stroke="#1E293B" strokeWidth="0.6" opacity="0.95" />
          <text x={pos.x + o.dx} y={pos.y + o.dy + 2} textAnchor="middle"
            fontSize="7" fontWeight="900" fill={st === 'Healthy' || st === 'Sealant' || st === 'Crown' || st === 'Stamp' ? '#1E293B' : '#fff'}>
            {sf}
          </text>
        </g>
      )
    })

    // Mobility pill
    if (rec.mobility && pos) {
      const mcolor = MOBILITY_COLORS[rec.mobility]
      decorations.push(
        <g key="mob" style={{ pointerEvents: 'none' }}>
          <rect x={pos.x + 16} y={pos.y - 8} width="20" height="16" rx="4"
            fill={mcolor} stroke="#1E293B" strokeWidth="1" />
          <text x={pos.x + 26} y={pos.y + 3} textAnchor="middle"
            fontSize="10" fontWeight="900" fill="#fff">{rec.mobility}</text>
        </g>
      )
    }

    // Fissures
    const fissure = FISSURE_PATHS[ada] ? (
      <path d={FISSURE_PATHS[ada]} fill="none" stroke="#333" strokeWidth="1.2" strokeLinecap="round"
        opacity={opacity === '1' ? '0.55' : (Number(opacity) * 0.55).toString()}
        style={{ pointerEvents: 'none' }} />
    ) : null

    return (
      <g key={key} onClick={() => { setActiveTooth(key as ToothKey); applyToTooth(key as ToothKey) }}
        style={{ cursor: readonly ? 'default' : 'pointer' }}>
        {element}
        {fissure}
        {decorations}
      </g>
    )
  }

  const toothLabelColorFor = (ada: number) => {
    const key = ADA_TO_QUAD_KEY[ada] as ToothKey
    const rec = getRecord(data, key)
    const status = getDominantStatus(rec)
    const isActive = activeTooth === key
    const NUM_TO_PRIMARY: Record<string, string> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', '5': 'E' }
    let display: string
    if (isChild) {
      // Per-quadrant A-E from midline (1 -> A, 2 -> B, ... 5 -> E)
      const numPart = key ? key.slice(2) : ''
      display = NUM_TO_PRIMARY[numPart] || ''
    } else {
      // Adult: show the 1-8 quadrant number
      display = key ? key.slice(2) : ada.toString()
    }
    return {
      fill: isActive ? '#DE183B' : status !== 'Healthy' ? '#ffffff' : '#1e293b',
      display,
      isActive,
    }
  }

  const childVisible = (ada: number) => {
    const show = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]
    return show.includes(ada)
  }

  /* ─────────────────────────────────────────────────────── UI ──────── */

  return (
    <div className="space-y-5 w-full">
      <style>{`
        .odonto-tooth {
          -webkit-transition: fill .25s;
          transition: fill .25s;
          cursor: ${readonly ? 'default' : 'pointer'};
        }
        .odonto-tooth:hover,
        .odonto-tooth:active {
          filter: brightness(0.94);
        }
        .tooth-chart {
          width: 100%;
          max-width: 560px;
          margin: 0 auto;
        }
        .vertical-text {
          writing-mode: vertical-lr;
          transform: rotate(180deg);
        }
      `}</style>

      {/* ── Toolbar ───────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-4">
        {!readonly && (
          <>
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-1">Tool Mode:</span>
                {(['paint', 'eraser', 'mobility'] as const).map(t => (
                  <button key={t} type="button" onClick={() => setActiveTool(t)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${
                      activeTool === t
                        ? 'border-gray-900 bg-gray-900 text-white shadow-md'
                        : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400'
                    }`}>{t}</button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-1">Target:</span>
                {(['whole', 'M', 'D', 'O', 'B', 'L'] as const).map(t => (
                  <button key={t} type="button" disabled={activeTool !== 'paint'}
                    onClick={() => setTargetSurface(t)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${
                      targetSurface === t && activeTool === 'paint'
                        ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                        : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400 disabled:opacity-40 disabled:cursor-not-allowed'
                    }`}>
                    {t === 'whole' ? 'Whole Tooth' : t}
                  </button>
                ))}
              </div>
              <div className="flex bg-gray-100 p-1 rounded-xl">
                <button type="button" onClick={() => { setIsChild(false); setActiveTooth(null) }}
                  className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                    !isChild ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400 hover:text-gray-600'
                  }`}>Adult</button>
                <button type="button" onClick={() => { setIsChild(true); setActiveTooth(null) }}
                  className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                    isChild ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400 hover:text-gray-600'
                  }`}>Child</button>
              </div>
            </div>

            {activeTool === 'paint' && (
              <div className="flex flex-wrap gap-2 items-center pt-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2 w-32">Paint Status:</span>
                <div className="flex flex-wrap gap-2">
                  {ALL_STATUSES.map(s => (
                    <button key={s} type="button" onClick={() => setActiveStatus(s)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${
                        activeStatus === s
                          ? 'border-gray-900 bg-gray-900 text-white shadow-md'
                          : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400'
                      }`}>
                      <span className="w-3 h-3 rounded border border-gray-300" style={{
                        backgroundColor: STATUS_COLORS[s],
                        backgroundImage: s === 'Extracted' ? 'linear-gradient(45deg, #991B1B 25%, #fff 25%, #fff 50%, #991B1B 50%, #991B1B 75%, #fff 75%)' : undefined,
                        backgroundSize: s === 'Extracted' ? '6px 6px' : undefined,
                      }} />
                      {STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {activeTool === 'mobility' && (
              <div className="flex flex-wrap gap-2 items-center pt-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">Mobility Grade:</span>
                {(['G1', 'G2', 'G3'] as const).map(g => (
                  <button key={g} type="button" onClick={() => setMobilityGrade(g)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${
                      mobilityGrade === g
                        ? 'border-gray-900 bg-gray-900 text-white shadow-md'
                        : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400'
                    }`}>
                    <span className="w-3 h-3 rounded border border-gray-300" style={{ backgroundColor: MOBILITY_COLORS[g] }} />
                    {g}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── SVG Chart (realistic anatomical layout) ───────────────── */}
      <div className="relative bg-white rounded-2xl border border-gray-100 shadow-sm p-6 overflow-hidden">

        {/* Quadrant labels */}
        <div className="absolute top-4 left-4 pointer-events-none">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">RR — Upper Right</span>
        </div>
        <div className="absolute top-4 right-4 pointer-events-none text-right">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">RL — Upper Left</span>
        </div>
        <div className="absolute bottom-4 left-4 pointer-events-none">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">LR — Lower Right</span>
        </div>
        <div className="absolute bottom-4 right-4 pointer-events-none text-right">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">LL — Lower Left</span>
        </div>

        {/* R / L vertical labels */}
        <div className="absolute top-1/2 left-2 -translate-y-1/2 pointer-events-none">
          <span className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em] vertical-text">RIGHT</span>
        </div>
        <div className="absolute top-1/2 right-2 -translate-y-1/2 pointer-events-none">
          <span className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em] vertical-text">LEFT</span>
        </div>

        <div className="tooth-chart">
          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 780" style={{ width: '100%', height: 'auto' }}>

            {/* ============================================================= */}
            {/* PROFESSIONAL DENTAL CHART LAYOUT — TEXT STRUCTURE             */}
            {/* ============================================================= */}

            {/* ───── UPPER JAW ───── */}
            <text x="225" y="28" textAnchor="middle"
              fontSize="15" fontWeight="900" fill="#0F172A" letterSpacing="8">
              UPPER JAW
            </text>

            {/* Quadrant labels above upper teeth */}
            <text x="110" y="52" textAnchor="middle"
              fontSize="13" fontWeight="900" fill="#334155" letterSpacing="4">
              RR
            </text>
            <text x="340" y="52" textAnchor="middle"
              fontSize="13" fontWeight="900" fill="#334155" letterSpacing="4">
              RL
            </text>

            {/* Upper tooth-number sequence: 8 7 6 5 4 3 2 1 │ 1 2 3 4 5 6 7 8 */}
            <g fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fontWeight="800" fontSize="14" fill="#1E293B">
              {/* Upper Right: 8 7 6 5 4 3 2 1 (RR, left side of SVG) */}
              {[8,7,6,5,4,3,2,1].map((n, i) => (
                <text key={`UR-num-${n}`} x={55 + i * 21.5} y="72" textAnchor="middle">{n}</text>
              ))}
              <text x="225" y="72" textAnchor="middle" fill="#94A3B8">│</text>
              {/* Upper Left: 1 2 3 4 5 6 7 8 (RL, right side of SVG) */}
              {[1,2,3,4,5,6,7,8].map((n, i) => (
                <text key={`UL-num-${n}`} x={235 + i * 21.5} y="72" textAnchor="middle">{n}</text>
              ))}
            </g>

            {/* Upper MIDDLE arrow (↓ pointing toward teeth from above) */}
            <g style={{ pointerEvents: 'none' }}>
              <line x1="225" y1="80" x2="225" y2="98" stroke="#64748B" strokeWidth="1.8" />
              <polygon points="225,104 219,94 231,94" fill="#64748B" />
              <text x="225" y="120" textAnchor="middle"
                fontSize="10" fontWeight="900" fill="#475569" letterSpacing="4">
                MIDDLE
              </text>
            </g>

            {/* ───── LOWER JAW ───── */}
            <text x="225" y="405" textAnchor="middle"
              fontSize="15" fontWeight="900" fill="#0F172A" letterSpacing="8">
              LOWER JAW
            </text>

            {/* Lower MIDDLE arrow (↑ pointing toward teeth from below upper) */}
            <g style={{ pointerEvents: 'none' }}>
              <text x="225" y="426" textAnchor="middle"
                fontSize="10" fontWeight="900" fill="#475569" letterSpacing="4">
                MIDDLE
              </text>
              <polygon points="225,432 219,442 231,442" fill="#64748B" />
              <line x1="225" y1="438" x2="225" y2="456" stroke="#64748B" strokeWidth="1.8" />
            </g>

            {/* Quadrant labels above lower teeth */}
            <text x="110" y="450" textAnchor="middle"
              fontSize="13" fontWeight="900" fill="#334155" letterSpacing="4">
              LR
            </text>
            <text x="340" y="450" textAnchor="middle"
              fontSize="13" fontWeight="900" fill="#334155" letterSpacing="4">
              LL
            </text>

            {/* Lower tooth-number sequence: 8 7 6 5 4 3 2 1 │ 1 2 3 4 5 6 7 8 */}
            <g fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fontWeight="800" fontSize="14" fill="#1E293B">
              {/* Lower Right: 8 7 6 5 4 3 2 1 (LR) */}
              {[8,7,6,5,4,3,2,1].map((n, i) => (
                <text key={`LR-num-${n}`} x={55 + i * 21.5} y="470" textAnchor="middle">{n}</text>
              ))}
              <text x="225" y="470" textAnchor="middle" fill="#94A3B8">│</text>
              {/* Lower Left: 1 2 3 4 5 6 7 8 (LL) */}
              {[1,2,3,4,5,6,7,8].map((n, i) => (
                <text key={`LL-num-${n}`} x={235 + i * 21.5} y="470" textAnchor="middle">{n}</text>
              ))}
            </g>

            {/* Translate the original realistic tooth chart DOWN so it sits within the labels */}
            <g transform="translate(0, 55)">
              {/* Midline */}
              <line x1="225" y1="-35" x2="225" y2="620" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="6 4" opacity="0.6" />

              {/* Radial guides (subtle) */}
              <g opacity="0.06" style={{ pointerEvents: 'none' }}>
                <line x1="225" y1="50" x2="225" y2="650" stroke="#333" strokeWidth="1.5" />
                <line x1="50" y1="357" x2="400" y2="357" stroke="#333" strokeWidth="1.5" />
                {Object.entries(LABEL_POS).map(([ada, pos]) => {
                  const num = Number(ada)
                  const c = num >= 1 && num <= 16 ? RADIAL_CENTER_UPPER : RADIAL_CENTER_LOWER
                  return <line key={`ray-${ada}`} x1={c.x} y1={c.y} x2={pos.x} y2={pos.y} stroke="#333" strokeWidth="0.5" />
                })}
              </g>

              {/* Anatomical outlines */}
              <g opacity={isChild ? '0.04' : '0.13'}>
                <path fill="#010101" d={OUTLINE_PATH} />
                <path fill="#010101" d={OUTLINE_PATH_FULL} />
              </g>

              {/* Teeth */}
              <g id="teeth-group">
                {Array.from({ length: 32 }, (_, i) => i + 1).map(ada => {
                  if (isChild && !childVisible(ada)) return null
                  return renderToothByADA(ada)
                })}
              </g>

              {/* Tooth number labels */}
              <g style={{ pointerEvents: 'none' }}>
                {Object.entries(LABEL_POS).map(([ada, pos]) => {
                  const num = Number(ada)
                  if (isChild && !childVisible(num)) return null
                  const { fill, display } = toothLabelColorFor(num)
                  return (
                    <text key={ada} x={pos.x} y={pos.y}
                      fontFamily="'Avenir-Heavy', system-ui, -apple-system, sans-serif"
                      fontWeight="800"
                      fontSize={num >= 22 && num <= 27 || isChild ? '14' : '16'}
                      fill={fill}
                      textAnchor="middle"
                      dominantBaseline="central">
                      {display}
                    </text>
                  )
                })}
              </g>

              {/* DFM annotation labels outside arch (adult only) */}
              {!isChild && (
                <g style={{ pointerEvents: 'none' }}>
                  {Object.entries(DFM_LABEL_POS).map(([ada, pos]) => {
                    const num = Number(ada)
                    const key = ADA_TO_QUAD_KEY[num] as ToothKey
                    const rec = getRecord(data, key)
                    const st = getDominantStatus(rec)
                    const txt =
                      st === 'Healthy' ? 'DFM' :
                      st === 'Decay' ? 'D' :
                      st === 'Filled' ? 'F' :
                      st === 'Missing' || st === 'Extracted' ? 'M' :
                      st === 'Crown' ? 'C' :
                      st === 'RootCanal' ? 'RC' :
                      st === 'Sealant' ? 'S' :
                      st === 'Fracture' ? 'F×' :
                      st === 'CavityMarker' ? 'Cv' :
                      st === 'Stamp' ? '✓' :
                      st === 'Paint' ? 'P' : 'DFM'
                    const color =
                      st === 'Healthy' ? '#9CA3AF' :
                      st === 'Decay' ? '#5D2E0C' :
                      st === 'Filled' ? '#4B5563' :
                      st === 'Missing' || st === 'Extracted' ? '#EF4444' :
                      st === 'Crown' ? '#A16207' :
                      st === 'RootCanal' ? '#DC2626' :
                      '#6B7280'
                    return (
                      <text key={`dfm-${ada}`} x={pos.x} y={pos.y}
                        fontFamily="'MyriadPro-Regular', system-ui, sans-serif"
                        fontWeight="600" fontSize="11" fill={color}
                        textAnchor="middle" dominantBaseline="central">
                        {txt}
                      </text>
                    )
                  })}
                </g>
              )}
            </g>

            {/* Bottom MIDDLE label for lower jaw (↑ pointing up) */}
            <g style={{ pointerEvents: 'none' }} transform="translate(0, 55)">
              <text x="225" y="685" textAnchor="middle"
                fontSize="10" fontWeight="900" fill="#475569" letterSpacing="4">
                MIDDLE
              </text>
              <line x1="225" y1="677" x2="225" y2="660" stroke="#64748B" strokeWidth="1.8" />
              <polygon points="225,654 219,664 231,664" fill="#64748B" />
            </g>
          </svg>
        </div>
      </div>

      {/* ── Selected Tooth Panel ──────────────────────────────────── */}
      {activeTooth && !readonly && (() => {
        const rec = getRecord(data, activeTooth)
        const { q, n } = keyToQuadNum(activeTooth)
        const qLabel = q === 'RR' ? 'Upper Right' : q === 'RL' ? 'Upper Left' : q === 'LR' ? 'Lower Right' : 'Lower Left'
        return (
          <div className="bg-gray-50 border border-gray-100 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-black text-gray-900 flex items-center gap-3">
                  <span className="px-3 py-1 bg-gray-900 text-white rounded-lg text-xs tracking-wider">{q}-{n}</span>
                  <span className="text-gray-500 text-xs tracking-widest font-bold uppercase">
                    {qLabel} — Tooth #{n} from Midline
                  </span>
                </h4>
              </div>
              <div className="flex gap-2">
                {rec.mobility && (
                  <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg text-white"
                    style={{ backgroundColor: MOBILITY_COLORS[rec.mobility] }}>
                    Mobility: {rec.mobility}
                  </span>
                )}
              </div>
            </div>

            {rec.statuses.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Applied Statuses</p>
                <div className="flex flex-wrap gap-2">
                  {rec.statuses.map(s => (
                    <div key={s} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-white">
                      <span className="w-2.5 h-2.5 rounded" style={{ backgroundColor: STATUS_COLORS[s] }} />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-700">{STATUS_LABELS[s]}</span>
                      <button type="button" onClick={() => removeStatusFromTooth(activeTooth, s)}
                        className="ml-1 w-4 h-4 rounded-full bg-gray-100 hover:bg-red-100 text-gray-500 hover:text-red-600 text-[9px] font-black transition-colors" title="Remove">×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {Object.keys(rec.surfaces).length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Surface Conditions</p>
                <div className="flex flex-wrap gap-2">
                  {(Object.entries(rec.surfaces) as [Surface, ToothStatus][]).map(([sf, st]) => (
                    <div key={sf} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50">
                      <span className="text-[10px] font-black uppercase tracking-widest text-blue-900">{sf}</span>
                      <span className="text-gray-400 text-xs">→</span>
                      <span className="w-2.5 h-2.5 rounded" style={{ backgroundColor: STATUS_COLORS[st] }} />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-700">{STATUS_LABELS[st]}</span>
                      <button type="button" onClick={() => removeSurfaceStatus(activeTooth, sf)}
                        className="ml-1 w-4 h-4 rounded-full bg-gray-100 hover:bg-red-100 text-gray-500 hover:text-red-600 text-[9px] font-black transition-colors" title="Remove">×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest self-center mr-2">Quick Apply:</span>
              {ALL_STATUSES.filter(s => s !== 'Healthy').slice(0, 10).map(s => (
                <button key={s} type="button" onClick={() => {
                  setActiveStatus(s); setActiveTool('paint'); setTargetSurface('whole');
                  updateRecord(activeTooth, (prev) => ({
                    ...prev,
                    statuses: prev.statuses.includes(s) ? prev.statuses.filter(x => x !== s) : [...prev.statuses, s],
                  }))
                }} className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${
                  rec.statuses.includes(s) ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-400'
                }`}>
                  <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: STATUS_COLORS[s] }} />
                  {STATUS_LABELS[s]}
                </button>
              ))}
              <div className="flex items-center gap-1 ml-auto">
                {(['G1', 'G2', 'G3'] as const).map(g => (
                  <button key={g} type="button" onClick={() => updateRecord(activeTooth, (prev) => ({
                    ...prev, mobility: prev.mobility === g ? null : g,
                  }))} className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${
                    rec.mobility === g ? 'border-gray-900 text-white' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-400'
                  }`} style={rec.mobility === g ? { backgroundColor: MOBILITY_COLORS[g] } : undefined}>{g}</button>
                ))}
                <button type="button" onClick={() => clearMobility(activeTooth)}
                  className="px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border border-gray-200 bg-white text-gray-400 hover:border-red-400 hover:text-red-600">
                  Clear Mobility
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* ── Legend ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Legend — Statuses</p>
        <div className="flex flex-wrap gap-3">
          {ALL_STATUSES.map(s => (
            <div key={s} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border border-gray-200" style={{
                backgroundColor: STATUS_COLORS[s],
                backgroundImage: s === 'Extracted' ? 'linear-gradient(45deg, #991B1B 25%, #fff 25%, #fff 50%, #991B1B 50%, #991B1B 75%, #fff 75%)' : undefined,
                backgroundSize: s === 'Extracted' ? '6px 6px' : undefined,
              }} />
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">{STATUS_LABELS[s]}</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest pt-2 border-t border-gray-100">Mobility</p>
        <div className="flex flex-wrap gap-3">
          {(['G1', 'G2', 'G3'] as const).map(g => (
            <div key={g} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border border-gray-200" style={{ backgroundColor: MOBILITY_COLORS[g] }} />
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">
                {g} {g === 'G1' ? '(Slight)' : g === 'G2' ? '(Moderate)' : '(Severe)'}
              </span>
            </div>
          ))}
        </div>
        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest pt-2 border-t border-gray-100">Surfaces</p>
        <div className="flex flex-wrap gap-3">
          {(['M', 'D', 'O', 'B', 'L'] as const).map(s => (
            <div key={s} className="flex items-center gap-1.5 px-2 py-1 rounded bg-blue-50 border border-blue-100">
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-900">{s}</span>
              <span className="text-[9px] font-bold text-blue-700">
                {s === 'M' ? 'Mesial' : s === 'D' ? 'Distal' : s === 'O' ? 'Occlusal' : s === 'B' ? 'Buccal' : 'Lingual'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
