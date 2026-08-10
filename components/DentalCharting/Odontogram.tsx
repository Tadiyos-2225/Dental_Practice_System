'use client'

import React, { useState } from 'react'

// ── Types ──
export type Surface = 'M' | 'D' | 'O' | 'B' | 'L'
export type ToothStatus = 'Healthy' | 'Decay' | 'Filled' | 'Crown' | 'RootCanal' | 'Sealant' | 'Extracted' | 'Missing'
export type ToothSurfaceStatus = { [key in Surface]?: ToothStatus } | string
export type ToothData = { [toothId: string]: ToothSurfaceStatus }

interface OdontogramProps {
  data: ToothData
  onChange?: (data: ToothData) => void
  readonly?: boolean
}

// ── ADA (1-32) ↔ FDI (11-48) mapping ──
const ADA_TO_FDI: Record<number, number> = {
  1: 18, 2: 17, 3: 16, 4: 15, 5: 14, 6: 13, 7: 12, 8: 11,
  9: 21, 10: 22, 11: 23, 12: 24, 13: 25, 14: 26, 15: 27, 16: 28,
  17: 38, 18: 37, 19: 36, 20: 35, 21: 34, 22: 33, 23: 32, 24: 31,
  25: 41, 26: 42, 27: 43, 28: 44, 29: 45, 30: 46, 31: 47, 32: 48,
}

// ── Child ADA (A-E per quadrant) ↔ FDI (51-85) mapping ──
const CHILD_ADA_NAMES: Record<number, string> = {
  4: 'E', 5: 'D', 6: 'C', 7: 'B', 8: 'A', 9: 'A', 10: 'B', 11: 'C', 12: 'D', 13: 'E',
  20: 'E', 21: 'D', 22: 'C', 23: 'B', 24: 'A', 25: 'A', 26: 'B', 27: 'C', 28: 'D', 29: 'E',
}

const CHILD_ADA_TO_FDI: Record<number, number> = {
  4: 55, 5: 54, 6: 53, 7: 52, 8: 51, 9: 61, 10: 62, 11: 63, 12: 64, 13: 65,
  20: 75, 21: 74, 22: 73, 23: 72, 24: 71, 25: 81, 26: 82, 27: 83, 28: 84, 29: 85,
}

const STATUS_COLORS: Record<ToothStatus, string> = {
  Healthy: '#FFFFFF',
  Decay: '#8B4513',
  Filled: '#A8A8A8',
  Crown: '#FFD700',
  RootCanal: '#FF6347',
  Sealant: '#87CEEB',
  Extracted: '#FF4444',
  Missing: '#CCCCCC',
}

const ALL_STATUSES: ToothStatus[] = ['Healthy', 'Decay', 'Filled', 'Crown', 'RootCanal', 'Sealant', 'Extracted', 'Missing']

function getDominantStatus(val: ToothSurfaceStatus | undefined): ToothStatus {
  if (!val) return 'Healthy'
  if (typeof val === 'string') return (ALL_STATUSES.includes(val as ToothStatus) ? val as ToothStatus : 'Healthy')
  const statuses = Object.values(val).filter(Boolean) as ToothStatus[]
  if (statuses.length === 0) return 'Healthy'
  for (const s of ['Missing', 'Extracted', 'Crown', 'RootCanal', 'Filled', 'Sealant', 'Decay'] as ToothStatus[]) {
    if (statuses.includes(s)) return s
  }
  return 'Healthy'
}

/* ================================================================== */
/*  TOOTH SVG DATA — Exact polygons & paths from the reference chart   */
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

/* DFM label positions — exterior to the tooth arch (matching reference SVG dmftLabels) */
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

/* ================================================================== */
/*  ANATOMICAL OUTLINE (the full black jaw/root detail paths)          */
/* ================================================================== */

const OUTLINE_PATH = `M407.7,456.5c5.4-9,6.6-22,0.9-30c-0.6-1.7-1.7-3.4-2.9-4.4c-0.9-0.7-1.8-1.4-2.6-2.1c-0.4-0.4-0.8-0.7-1.2-1c2.4-1.1,4.5-3.1,5.6-5.4c2.5-5.1,1.8-11,0.8-16.6c-1.6-8.7-4.1-17.6-9.8-24.5c-5.6-6.9-15-11.3-23.5-8.9c-9.2,2.6-14.9,12.4-15.5,21.9c-0.6,9.5,3,18.8,7.2,27.4c1,2.1,2.1,4.3,2.2,6.7c0,2.1-0.8,4.2-1.5,6.2c-3.5,9.5-4.8,19.7-4.1,29.8c0.4,4.9,2.8,10.8,6.5,13.2c-0.6,0.6-1.2,1.5-1.8,2.1c-1.2,1.2-2.5,2.3-3.6,3.6c-5,4.6-6.7,12.7-7.1,19.9c-0.5,8.9-0.8,18.9-7.3,24.9c-9.4,8.5-15.3,20.7-16.3,33.3c-0.4,4.8-0.9,10.9-5.5,12.3c-16.4,5.2-26.6,24.8-21.3,41.2c-8.6-1-20.5,0.4-21.6,9c-0.4,3.3,1.1,6.5,0.9,9.8c-0.1,2.3-1.9,4.8-4,5.4c-1.4-1.1-2.7-2.2-4.5-2.8c-1.3-0.4-1.7-0.9-2.4-1.7c0.1,0,0.2,0,0.3,0.1c-1.4-4.1-8-3.8-10.7-0.3c-2.7,3.4-2.7,8.2-2.9,12.5c-0.2,4.4-1,9.2-4.5,11.8c-2.2-4.9-4.5-10-8.7-13.3S238,632,234,635.6c-5.2,4.7-2.9,13.6-6.3,19.8c-4.4-1.8-5.7-7.3-7-11.9c-1.3-4.6-4.6-9.9-9.4-9.1c-2.6,0.4-4.4,2.6-6.1,4.6c-4.8,5.8-9.5,11.6-14.3,17.4c-4.6-9,3.5-22.7-4.5-29c-6.7-5.2-15.8,1.6-21.4,7.9c1-5.8,2.1-11.8,0.3-17.4c-1.8-5.6-7.4-10.4-13.1-9.2c-5.6,1.2-8.2-6.7-8.1-12.4c0.1-4.8-0.7-11.1-4.4-13.2c-1.3-1.9-2.7-3.8-4-5.7c-1.7-2.5-3.2-4.2-6-5.6c0,0-0.1,0-0.1,0c-3.4-2.8-7.7-4.4-12-4.4c3.2-16.9-5.5-35.3-20.6-43.5c4.2-10.4,2.9-22.8-3-32.3c-3.1-5.8-7.1-11.1-12.4-14.8c3.8-12.1,5.3-24.8,4.6-37.5c-0.2-2.9-0.8-6.2-2.4-8.6c-0.4-1.2-1-2.3-1.9-3.1c-1.1-0.9-2.6-1.6-4.1-2.1c1.1-0.7,2.1-1.6,2.9-2.6c3-3.6,4.3-8.2,5.4-12.7c2.4-9.5,4.5-19.9,0.6-28.9c-3.2-7.3-10.3-12.7-18.2-13.8s-16.2,2.2-21.3,8.3c-4.6,5.6-6.4,13.1-7.9,20.2c-2.1,9.3-3.3,20.9,4.5,26.4c2,1.4,1.7,4.7,0.3,6.7s-3.6,3.5-5.1,5.5c-2.6,3.6-2.5,8.5-2,13c1.5,12.7,5.6,25.1,11.8,36.3c-0.4,0.7-0.9,1.3-1.2,2c-0.8,1.5-1,3.2-1.1,4.8c-0.8,3.2-0.2,6.9,0.5,10.2c3,14.2,8.1,30.9,21.9,35.3c-5,5.4-2.4,14,0.5,20.8c2.7,6.4,5.5,12.9,10.3,18c4.8,5,12.1,8.3,18.7,6.4c-4,19.4,13.3,40,33,40.1c-1.1,2.1-2.1,4.2-3.1,6.4c-0.2,0.4-0.1,0.8,0.1,1.1c-2.2,6.2,0.8,14.6,7.4,16.3c7.7,2,18.2-2.8,22.3,3.9c5.4,9,15.4,15,25.9,15.7c-0.2-0.2-0.5-0.3-0.7-0.5c1,0.1,2,0.2,3,0.2c1.5,0.1,2.8,0.2,4.1-0.6c6.6,5.3,15.8,7.3,24,5.3c2.2,0,4.3,0.2,6.5-0.2c2.3-0.4,4.4-1,6.3-2.3c8.3,3.6,18.2,3.2,26.2-1c0.3-0.1,0.5-0.1,0.8-0.2c1.3-0.3,2.5-0.6,3.5-1.5c0.2-0.2,0.3-0.5,0.3-0.7c1.2-0.9,2.3-1.8,3.5-2.7c13.1,6.3,31.1-2.4,34.2-16.7c7.4,3.6,17.1,1.8,22.7-4.2c5.6-6,6.8-15.8,2.7-22.9c19.4-1.8,35.2-21.6,32.6-40.9c21.2-5.9,36-29.1,32.3-50.8c9.8-4.6,14.6-15.7,18.6-25.8c3.1-7.9,5.7-17.9-0.4-23.8C399.1,470.9,404,462.6,407.7,456.5z`

const OUTLINE_PATH_FULL = `M408.9,285.8c7.9-15.8,6-38.2-9.1-47.3c7.5-16.1,2.5-37.1-11.5-48.1c-2.6-15.9-11.2-30.8-23.7-41.1c-3.5-2.9-3.3-8.2-3.9-12.7c-0.3-2.2-1.3-4.7-2.7-6.4c0,0,0-0.1-0.1-0.1c-0.7-1.1-1.7-2-2.6-2.8c-1.4-2-3.1-4-5-5.3c-0.4-0.3-0.8-0.5-1.3-0.8c0.1,0,0.3,0,0.4,0c-0.4-0.2-0.8-0.3-1.2-0.5c-0.8-0.4-1.7-0.8-2.4-1.4c-1.1-0.7-1.9-1.1-2.9-1.1c-1.4-0.8-2.7-1.8-3.8-3c-2.7-3-3.9-7.8-1.4-11c4-5.3,0.2-13.6-5.8-16.5s-13.1-2.1-19.7-1.2c3.3-3.9,3.4-9.8,1.4-14.5c-2.1-4.7-6-8.3-10.2-11.2c-8.1-5.6-17.6-9.1-27.4-10c-2.4-1.7-4.3-3.7-6.5-5.4c-2.5-1.9-5.6-3-8.4-4.3c-0.1,0-0.1,0-0.2,0c-12.1-6.2-27.1-6.6-39.4-0.7c-4.2,2-9-0.1-13.5-1.3c-14.4-4-31,2.2-39.3,14.6c-15.1-3.5-32.1,5.4-37.9,19.8c-1.4,3.4-3.4,7.8-7,7.1c-6.8-1.2-13.3,4.4-15.5,11c-2.2,6.6-1,13.7,0.4,20.5c0.6,2.8-3.4,4-6.2,4.4c-13.6,2-24.2,16.2-22.3,29.8c0.4,2.5,0.9,5.6-1,7.2c-8,6.9-16.4,14.4-19.6,24.5c-1.8,5.7-1.1,12.4,1.7,17.5c0,0-0.1,0-0.1,0.1c-1,0.7-2.1,1.4-3.1,2c-0.4,0.2-0.7,0.5-1.1,0.7c-6.1,0.9-10.5,7.4-11.6,13.7c-1.2,6.9,0.3,14.1-0.4,21.1c-1,10.4-6.6,19.8-9.9,29.7c-3.3,9.9-3.8,22.3,3.8,29.5c-3.6,2.2-6.3,5.9-7.2,10c-0.2,0.2-0.2,0.4-0.3,0.6c-0.2,0.2-0.3,0.4-0.3,0.7c0,2.3,0,4.6,0.8,6.8c0.3,6.8,3.2,13.5,7.8,18.5c0.2,0.5,0.4,0.9,0.7,1.3c0,0,0,0,0,0c1.5,2.6,3.5,4.6,6.1,6.4c2,1.4,4,3.3,6.1,4.7c4.3,4.6,12.1,5.7,18,3c7-3.2,11.5-10.5,13.2-18.1s1-15.4,0.3-23.1c-0.4-4.3-0.7-8.5-1.1-12.8c1.8-2.6,3.1-5.5,4-8.5c0.3-0.7,0.6-1.3,0.8-2c0.4-1.5,0.6-3.2,1-4.7c0.2-0.7,0.3-1.3,0.3-2c3.4-9.7-9.3-22.2-2.6-30.3c8.7-10.4,12.1-25,9-38.2l2-1.8c0.9-0.3,1.7-0.8,2.4-1.6c1-1.2,2.3-2,3.3-3.3c0.6-0.8,1.1-1.6,1.5-2.4c0.5-0.5,1-1,1.5-1.6c0-0.1,0.1-0.1,0.1-0.2c3.6-3.1,4.9-9.4,4.8-14.6c-0.2-7-0.1-15.7,6.2-18.7c11.4-5.6,16.9-21,11.4-32.5c6.1-0.7,12.5-2.7,16.2-7.6c6.6-8.8,1.2-21.2-4.3-30.7c9.3,2.2,16.2,12.8,25.7,11.6c6.5-0.8,11.1-7.3,11.9-13.7s-1.1-13-3.1-19.2c8.3,4.9,11.6,17,21,19.4c6.8,1.8,13.9-2.8,17.4-8.9c3.5-6.1,4.2-13.3,4.9-20.3c5.4,3.6,7,10.6,9,16.7c2,6.1,6,12.9,12.4,13.3c4.8,0.4,9-3,12.5-6.3c5.5-5.4,10.6-11.3,14.9-17.7c3,5.6,1.5,12.3,1,18.6c-0.4,6.3,1.2,13.9,7.2,16.1c7.7,2.7,14.8-6,23-6.9c-3,7.9-7.4,16.3-4.6,24.2c2.5,7.1,10.3,11.1,17.8,11.1c-0.7,0.9-1.3,1.9-1.5,3c-0.4,1.8-0.1,3.8-0.1,5.6c0,0.1,0,0.3,0.1,0.4c-1,9.7,7,19.7,16,25c3.6,2.1,8,5.4,6.6,9.2c-2.5,6.8-1,14.8,3.5,20.4c0.3,2.7,2.6,5.2,4.3,7.2c1.5,1.8,3.2,3.4,5.2,4.5c0.5,1,1,2.1,1.5,3.1c-1.2,1.6-1.1,4.2-0.9,6c0.1,1.3,0.3,2.7,0.7,3.9c0.4,1.1,1.1,2,1.5,3.2c1.5,6.7,4,13.2,7.3,19.1c1.3,2.3,2.8,4.8,2.3,7.5c-2.5,14-1.1,28.8,4.1,42c1.6,4.1-0.5,8.6-2.4,12.6c-2.8,5.6-5.4,11.5-6.1,17.7c-0.7,6.2,0.7,13,5.2,17.4c5.3,5.3,13.3,6.2,20.7,6.7c3.7,0.2,7.4,0.4,10.9-0.7c8-2.5,12.5-10.9,16.1-18.5c4.2-8.8,8.1-20,1.9-27.5C405.4,293.1,407.3,289,408.9,285.8z`

const RADIAL_CENTER_UPPER = { x: 225, y: 190 }
const RADIAL_CENTER_LOWER = { x: 225, y: 535 }


/* ================================================================== */
/*  COMPONENT                                                          */
/* ================================================================== */

export default function Odontogram({ data, onChange, readonly = false }: OdontogramProps) {
  const [activeTooth, setActiveTooth] = useState<number | null>(null)
  const [activeStatus, setActiveStatus] = useState<ToothStatus>('Decay')
  const [isChild, setIsChild] = useState(false)
  // New tools
  const [activeTool, setActiveTool] = useState<'paint' | 'root' | 'fracture' | 'cavity' | 'mobility'>('paint')
  const [mobilityGrade, setMobilityGrade] = useState<'G1' | 'G2' | 'G3'>('G1')

  const getStatus = (ada: number): ToothStatus => {
    const fdi = isChild ? CHILD_ADA_TO_FDI[ada] : ADA_TO_FDI[ada]
    if (!fdi) return 'Healthy'
    return getDominantStatus(data[fdi.toString()])
  }

  const handleToothClick = (ada: number) => {
    if (readonly) return
    if (isChild && !CHILD_ADA_NAMES[ada]) return
    
    // If a paint status is active, apply it immediately to the clicked tooth
    if (onChange && activeStatus !== 'Healthy') {
      const fdi = isChild ? CHILD_ADA_TO_FDI[ada] : ADA_TO_FDI[ada]
      if (!fdi) return
      const newData = { ...data }
      newData[fdi.toString()] = activeStatus
      onChange(newData)
    } else if (onChange && activeStatus === 'Healthy') {
      // If Healthy is selected, clear the status
      const fdi = isChild ? CHILD_ADA_TO_FDI[ada] : ADA_TO_FDI[ada]
      if (!fdi) return
      const newData = { ...data }
      delete newData[fdi.toString()]
      onChange(newData)
    }
    
    // Still set as active tooth for detailed controls
    setActiveTooth(ada)
  }

  const applyStatus = (status: ToothStatus) => {
    if (!activeTooth || readonly || !onChange) return
    const fdi = isChild ? CHILD_ADA_TO_FDI[activeTooth] : ADA_TO_FDI[activeTooth]
    if (!fdi) return
    const newData = { ...data }
    if (status === 'Healthy') {
      delete newData[fdi.toString()]
    } else {
      newData[fdi.toString()] = status
    }
    onChange(newData)
    setActiveStatus(status)
  }

  const renderTooth = (ada: number) => {
    if (isChild && !CHILD_ADA_NAMES[ada]) return null
    const status = getStatus(ada)
    const fill = STATUS_COLORS[status]
    const isActive = activeTooth === ada
    const strokeColor = isActive ? '#DE183B' : '#222222'
    const strokeWidth = isActive ? '2.5' : '1'
    const opacity = status === 'Missing' ? '0.3' : '1'

    const commonProps = {
      fill,
      stroke: strokeColor,
      strokeWidth,
      opacity,
      'data-key': ada.toString(),
      className: 'odonto-tooth',
      onClick: () => handleToothClick(ada),
    }

    if (TOOTH_PATHS[ada]) {
      return (
        <g key={ada} onClick={() => handleToothClick(ada)} style={{ cursor: readonly ? 'default' : 'pointer' }}>
          <path d={TOOTH_PATHS[ada]} {...commonProps} onClick={undefined} />
          {FISSURE_PATHS[ada] && (
            <path 
              d={FISSURE_PATHS[ada]} 
              fill="none" 
              stroke="#333" 
              strokeWidth="1.2" 
              strokeLinecap="round" 
              opacity={opacity === '1' ? '0.6' : (Number(opacity) * 0.6).toString()} 
              style={{ pointerEvents: 'none' }} 
            />
          )}
        </g>
      )
    }
    if (TOOTH_POLYGONS[ada]) {
      return (
        <g key={ada} onClick={() => handleToothClick(ada)} style={{ cursor: readonly ? 'default' : 'pointer' }}>
          <polygon points={TOOTH_POLYGONS[ada]} {...commonProps} onClick={undefined} />
          {FISSURE_PATHS[ada] && (
            <path 
              d={FISSURE_PATHS[ada]} 
              fill="none" 
              stroke="#333" 
              strokeWidth="1.2" 
              strokeLinecap="round" 
              opacity={opacity === '1' ? '0.6' : (Number(opacity) * 0.6).toString()} 
              style={{ pointerEvents: 'none' }} 
            />
          )}
        </g>
      )
    }
    return null
  }

  return (
    <div className="space-y-4">

      {/* ── Inline styles matching the reference exactly ── */}
      <style>{`
        .odonto-tooth {
          -webkit-transition: fill .25s;
          transition: fill .25s;
          cursor: ${readonly ? 'default' : 'pointer'};
        }
        .odonto-tooth:hover,
        .odonto-tooth:active {
          fill: #dddddd !important;
        }
        .tooth-chart {
          width: 100%;
          max-width: 500px;
          margin: 0 auto;
        }
        .vertical-text {
          writing-mode: vertical-lr;
          transform: rotate(180deg);
        }
      `}</style>

      {/* ── Menu Bar: Mode Toggle + Status Paint + New Tools ── */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        {!readonly && (
          <>
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">Tools:</span>
              <button key="paint" type="button" onClick={() => setActiveTool('paint')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${activeTool === 'paint' ? 'border-gray-900 bg-gray-900 text-white shadow-lg' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400'}`}>
                Paint
              </button>
              <button key="root" type="button" onClick={() => setActiveTool('root')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${activeTool === 'root' ? 'border-gray-900 bg-gray-900 text-white shadow-lg' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400'}`}>
                Root Stamp
              </button>
              <button key="fracture" type="button" onClick={() => setActiveTool('fracture')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${activeTool === 'fracture' ? 'border-gray-900 bg-gray-900 text-white shadow-lg' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400'}`}>
                Fracture Marker
              </button>
              <button key="cavity" type="button" onClick={() => setActiveTool('cavity')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${activeTool === 'cavity' ? 'border-gray-900 bg-gray-900 text-white shadow-lg' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400'}`}>
                Cavity Marker
              </button>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">Mobility:</span>
                {(['G1', 'G2', 'G3'] as const).map(g => (
                  <button key={g} type="button" onClick={() => { setActiveTool('mobility'); setMobilityGrade(g); }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${activeTool === 'mobility' && mobilityGrade === g ? 'border-gray-900 bg-gray-900 text-white shadow-lg' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400'}`}>
                    {g}
                  </button>
                ))}
              </div>
            </div>
            {activeTool === 'paint' && (
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">Paint Status:</span>
                {ALL_STATUSES.map(s => (
                  <button key={s} type="button" onClick={() => setActiveStatus(s)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${activeStatus === s ? 'border-gray-900 bg-gray-900 text-white shadow-lg' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-400'}`}>
                    <span className="w-3 h-3 rounded-full border border-gray-300" style={{ backgroundColor: STATUS_COLORS[s] }} />
                    {s}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Dentition Switcher */}
        <div className="flex bg-gray-100 p-1 rounded-xl">
          <button onClick={() => { setIsChild(false); setActiveTooth(null); }}
            className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${!isChild ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}>
            Adult
          </button>
          <button onClick={() => { setIsChild(true); setActiveTooth(null); }}
            className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${isChild ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}>
            Child
          </button>
        </div>
      </div>

      {/* ── SVG Chart ── */}
      <div className="relative bg-white rounded-2xl border border-gray-100 shadow-sm p-6 overflow-hidden">

        {/* R / L labels */}
        <div className="absolute top-1/2 left-4 -translate-y-1/2 pointer-events-none">
          <span className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em] vertical-text">RIGHT</span>
        </div>
        <div className="absolute top-1/2 right-4 -translate-y-1/2 pointer-events-none">
          <span className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em] vertical-text">LEFT</span>
        </div>

        <div className="tooth-chart">
          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 700" style={{ width: '100%', height: 'auto' }}>

            {/* Radial Measurement Guides (Rays from photo) */}
            <g id="radialGuides" opacity="0.1" style={{ pointerEvents: 'none' }}>
              {/* Primary Axis (Crosshair) */}
              <line x1="225" y1="50" x2="225" y2="650" stroke="#333" strokeWidth="1.5" />
              <line x1="50" y1="357" x2="400" y2="357" stroke="#333" strokeWidth="1.5" />
              
              {/* Secondary Diagonal Axis (Quadrant sub-divisions) */}
              <line x1="100" y1="232" x2="350" y2="482" stroke="#333" strokeWidth="1" strokeDasharray="4,2" />
              <line x1="100" y1="482" x2="350" y2="232" stroke="#333" strokeWidth="1" strokeDasharray="4,2" />

              {/* Rays for all teeth */}
              {Object.entries(LABEL_POS).map(([ada, pos]) => {
                const num = Number(ada);
                const isUpper = num >= 1 && num <= 16;
                const center = isUpper ? RADIAL_CENTER_UPPER : RADIAL_CENTER_LOWER;
                return (
                  <line 
                    key={`ray-${ada}`} 
                    x1={center.x} 
                    y1={center.y} 
                    x2={pos.x} 
                    y2={pos.y} 
                    stroke="#333" 
                    strokeWidth="0.5" 
                  />
                );
              })}
            </g>

            {/* Anatomical outlines — behind the teeth */}

            <g id="adult-outlines" opacity={isChild ? "0.05" : "0.15"}>
              <path fill="#010101" d={OUTLINE_PATH} />
              <path fill="#010101" d={OUTLINE_PATH_FULL} />
            </g>

            {/* Clickable tooth spots */}
            <g id="Spots">
              {Array.from({ length: 32 }, (_, i) => i + 1).map(ada => renderTooth(ada))}
            </g>

            {/* Tooth number labels */}
            <g id="toothLabels" style={{ pointerEvents: 'none' }}>
              {Object.entries(LABEL_POS).map(([ada, pos]) => {
                const num = Number(ada)
                if (isChild && !CHILD_ADA_NAMES[num]) return null
                const status = getStatus(num)
                const isActive = activeTooth === num
                const displayText = isChild ? CHILD_ADA_NAMES[num] : ada

                return (
                  <text
                    key={ada}
                    x={pos.x}
                    y={pos.y}
                    fontFamily="'Avenir-Heavy', system-ui, -apple-system, sans-serif"
                    fontWeight="800"
                    fontSize={num >= 22 && num <= 27 || isChild ? '14' : '16'}
                    fill={isActive ? '#DE183B' : status !== 'Healthy' ? '#ffffff' : '#1e293b'}
                    textAnchor="middle"
                    dominantBaseline="central"
                    style={{ pointerEvents: 'none' }}>
                    {displayText}
                  </text>
                )
              })}
            </g>

            {/* DFM (Decayed/Filled/Missing) annotation labels — outside the arch */}
            {!isChild && (
              <g id="dmftLabels" style={{ pointerEvents: 'none' }}>
                {Object.entries(LABEL_POS).map(([ada]) => {
                  const num = Number(ada)
                  const status = getStatus(num)
                  // Show DFM status letter if not Healthy
                  const dmfText = status === 'Healthy' ? 'DFM' :
                    status === 'Decay' ? 'D' :
                      status === 'Filled' ? 'F' :
                        status === 'Missing' || status === 'Extracted' ? 'M' :
                          status === 'Crown' ? 'C' :
                            status === 'RootCanal' ? 'RC' :
                              status === 'Sealant' ? 'S' : 'DFM'

                  const dmfColor = status === 'Healthy' ? '#9CA3AF' :
                    status === 'Decay' ? '#8B4513' :
                      status === 'Filled' ? '#6B7280' :
                        status === 'Missing' || status === 'Extracted' ? '#EF4444' :
                          '#6B7280'

                  return (
                    <text
                      key={`dfm-${ada}`}
                      x={DFM_LABEL_POS[num]?.x ?? 0}
                      y={DFM_LABEL_POS[num]?.y ?? 0}
                      fontFamily="'MyriadPro-Regular', system-ui, sans-serif"
                      fontWeight="400"
                      fontSize="12"
                      fill={dmfColor}
                      textAnchor="middle"
                      dominantBaseline="central"
                      style={{ pointerEvents: 'none' }}>
                      {dmfText}
                    </text>
                  )
                })}
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* ── Active tooth controls ── */}
      {activeTooth && !readonly && (
        <div className="bg-gray-50 border border-gray-100 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black text-gray-900">
              {isChild ? `Child Tooth ${CHILD_ADA_NAMES[activeTooth]} (ADA Primary)` : `Tooth ${activeTooth} (ADA)`}
              <span className="text-gray-400 font-bold text-xs ml-2">
                [FDI: {isChild ? CHILD_ADA_TO_FDI[activeTooth] : ADA_TO_FDI[activeTooth]}]
              </span>
            </h4>
            <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg"
              style={{ backgroundColor: STATUS_COLORS[getStatus(activeTooth)] + '30', color: getStatus(activeTooth) === 'Healthy' ? '#666' : STATUS_COLORS[getStatus(activeTooth)] }}>
              {getStatus(activeTooth)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_STATUSES.map(s => (
              <button key={s} type="button" onClick={() => applyStatus(s)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all ${getStatus(activeTooth) === s ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-400'}`}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[s] }} />
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Legend ── */}
      <div className="flex flex-wrap gap-3 px-1">
        {ALL_STATUSES.filter(s => s !== 'Healthy').map(s => (
          <div key={s} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full border border-gray-200" style={{ backgroundColor: STATUS_COLORS[s] }} />
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">{s}</span>
          </div>
        ))}
      </div>
    </div>
  )
}