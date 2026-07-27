import type { DrawSlot } from './lottery'

export type LiveDrawState = 'final' | 'live' | 'waiting'

export interface LiveDraw {
  slot: DrawSlot
  number: string | null
  set: number | null
  value: number | null
  state: LiveDrawState
}

export interface Live2DData {
  date: string
  updatedAt: string
  currentNumber: string | null
  setIndex: number
  value: number
  isLive: boolean
  draws: LiveDraw[]
}

export interface Hourly2DResult {
  id: string
  date: string
  hour: number
  number: string
  setIndex: number
  value: number
  capturedAt: string
}
