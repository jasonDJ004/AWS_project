export const limits = { transfer: 100, requests: 1_000_000, compute: 5 }

export const metrics = {
  transfer: { label: 'Data transfer', unit: 'GB' },
  requests: { label: 'CDN requests', unit: 'requests' },
  compute: { label: 'Hosting compute', unit: 'vCPU-hours' },
}

export const fields = [
  { key: 'views', label: 'Monthly page views', max: 1_000_000_000, step: 1 },
  { key: 'pageMb', label: 'Delivered MB per view', max: 10_000, step: 'any' },
  { key: 'requestsPerView', label: 'Requests per view', max: 10_000, step: 'any' },
  { key: 'deploys', label: 'Deploys per month', max: 100_000, step: 1 },
  { key: 'buildMinutes', label: 'vCPU-minutes per deploy', max: 100_000, step: 'any', advanced: true },
  { key: 'runtimeHours', label: 'Monthly server vCPU-hours', max: 100_000, step: 'any', advanced: true },
]

export const presets = {
  launch: { views: 85_000, pageMb: 1.3, requestsPerView: 14, deploys: 22, buildMinutes: 9, runtimeHours: 2 },
  portfolio: { views: 8_000, pageMb: 0.8, requestsPerView: 9, deploys: 4, buildMinutes: 5, runtimeHours: 0 },
  buildHeavy: { views: 22_000, pageMb: 1.1, requestsPerView: 11, deploys: 42, buildMinutes: 10, runtimeHours: 0.3 },
  custom: { views: 0, pageMb: 0, requestsPerView: 0, deploys: 0, buildMinutes: 0, runtimeHours: 0 },
}

export const actions = [
  { id: 'compress', metric: 'transfer', title: 'Make pages lighter', reduction: '35% fewer MB per view', detail: 'Resize images, use WebP or AVIF where appropriate, and check transferred size in DevTools.', factor: 0.65 },
  { id: 'requests', metric: 'requests', title: 'Make fewer requests', reduction: '25% fewer requests per view', detail: 'Remove unused scripts and combine small requests where it helps. Verify the result in the Network panel.', factor: 0.75 },
  { id: 'deploys', metric: 'compute', title: 'Group routine deploys', reduction: 'Half as many builds, rounded up', detail: 'Group related changes into one planned release. Server runtime stays the same in this estimate.', factor: 0.5 },
]

export function estimate(usage, selected = new Set()) {
  const [compress, requests, deploys] = actions
  const pageMb = usage.pageMb * (selected.has(compress.id) ? compress.factor : 1)
  const requestsPerView = usage.requestsPerView * (selected.has(requests.id) ? requests.factor : 1)
  const buildCount = selected.has(deploys.id) ? Math.ceil(usage.deploys * deploys.factor) : usage.deploys
  return {
    transfer: usage.views * pageMb / 1_000,
    requests: usage.views * requestsPerView,
    compute: buildCount * usage.buildMinutes / 60 + usage.runtimeHours,
  }
}

export function getState(value, limit) {
  if (value >= limit) return { key: 'limit', text: value > limit ? 'Over limit' : 'At limit' }
  if (value >= limit * 0.8) return { key: 'near', text: 'Near limit' }
  return { key: 'good', text: 'Within limit' }
}
