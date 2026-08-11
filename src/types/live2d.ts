export interface Hourly2DResult {
  id: string
  date: string
  hour: number
  number: string
  setIndex: number
  value: number
  capturedAt: string
  /** True when `number` is only the locked tens digit before the scheduled release. */
  previewTensOnly?: boolean
  /** Stored ones digit to exclude from the rolling preview so the full winner never appears early. */
  excludedPreviewOnes?: number
}
