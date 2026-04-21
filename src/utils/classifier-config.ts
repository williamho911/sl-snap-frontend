import type { ClassifierConfig } from '@/api/classifier-template/classifier-template.types'

/**
 * Strip surrounding whitespace from each config entry's `name` field.
 *
 * User-typed names (e.g. imported from a spreadsheet) can carry trailing
 * tabs/spaces. Those names are forwarded downstream as OpenSearch `term`
 * filters and fail to match cleanly-indexed rows, producing spurious
 * "No data available" states in the chart UI.
 *
 * Applied wherever classifier config arrays enter or leave the form —
 * on template load, on create/edit submit, and on classify-job submit —
 * so the dirty value never escapes the frontend boundary.
 */
export function trimConfigNames<T extends ClassifierConfig>(config: T[]): T[]
export function trimConfigNames<T extends ClassifierConfig>(
  config: T[] | undefined,
): T[] | undefined
export function trimConfigNames<T extends ClassifierConfig>(
  config: T[] | undefined,
): T[] | undefined {
  if (!Array.isArray(config)) return config
  return config.map((item) =>
    item && typeof item.name === 'string'
      ? { ...item, name: item.name.trim() }
      : item,
  )
}
