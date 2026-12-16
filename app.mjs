import { actions, estimate, fields, getState, limits, metrics, presets } from './model.mjs'

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const form = document.querySelector('#usage-form')
const preset = document.querySelector('#preset')
const meters = document.querySelector('#meters')
const status = document.querySelector('#overall-status')
const actionList = document.querySelector('#actions')
const inputError = document.querySelector('#input-error')
const download = document.querySelector('#download')
const priority = document.querySelector('#priority')
const selected = new Set()
let estimates
let lastCustom = { ...presets.custom }
let lastValidUsage = { ...presets.launch }

function fieldMarkup({ key, label, max, step }) {
  return `<div class="field"><label for="${key}">${label}</label><input type="number" required min="0" max="${max}" step="${step}" id="${key}" inputmode="${step === 1 ? 'numeric' : 'decimal'}"></div>`
}

document.querySelector('#fields').innerHTML = `
  <div class="field-grid">${fields.filter(field => !field.advanced).map(fieldMarkup).join('')}</div>
  <details class="advanced"><summary>Build and server details</summary>
    <div class="field-grid">${fields.filter(field => field.advanced).map(fieldMarkup).join('')}</div>
    <p>Use vCPU time, including every core. For a static site, enter zero server hours.</p>
  </details>`

actionList.innerHTML = actions.map(action => `
  <label class="option">
    <input type="checkbox" value="${action.id}">
    <span class="option-copy"><strong>${action.title}</strong><span>${action.detail}</span></span>
    <span class="reduction">${action.reduction}</span>
  </label>`).join('')

function displayAmount(value, key) {
  return key === 'requests' ? integer.format(value) : `${format.format(value)} ${metrics[key].unit}`
}

function fillInputs(values) {
  for (const { key } of fields) form.elements[key].value = values[key]
}

function readUsage() {
  const usage = {}
  let valid = true
  for (const { key } of fields) {
    const input = form.elements[key]
    input.setAttribute('aria-invalid', String(!input.validity.valid))
    if (!input.validity.valid) valid = false
    usage[key] = input.valueAsNumber
  }
  return valid ? usage : null
}

function meterMarkup(key, before, after, barScale) {
  const limit = limits[key]
  const state = getState(after, limit)
  const changed = before !== after
  const percentage = after / limit * 100
  return `<article class="meter">
    <div class="meter-header"><h3>${metrics[key].label}</h3><span class="metric-state ${state.key}">${state.text}</span></div>
    <div class="meter-reading"><strong>${displayAmount(after, key)}</strong><span> / ${displayAmount(limit, key)}${key === 'requests' ? ' requests' : ''}</span>${changed ? `<span class="previous-value">From ${displayAmount(before, key)}</span>` : ''}</div>
    <div class="bar" aria-hidden="true">
      <span class="bar-before" style="width:${before / limit / barScale * 100}%"></span>
      ${changed ? `<span class="bar-after" style="width:${after / limit / barScale * 100}%"></span>` : ''}
      <span class="bar-limit" style="left:${100 / barScale}%"></span>
    </div>
    <p class="meter-foot">${format.format(percentage)}% of allowance${changed ? ` · ${displayAmount(before - after, key)}${key === 'requests' ? ' requests' : ''} saved` : ''}</p>
  </article>`
}

function render() {
  const usage = readUsage()
  inputError.hidden = Boolean(usage)
  download.disabled = !usage
  priority.hidden = true
  if (!usage) {
    status.className = 'overall-status near'
    status.textContent = 'Check your inputs'
    meters.classList.add('stale')
    return
  }
  lastValidUsage = usage
  if (preset.value === 'custom') lastCustom = { ...usage }
  const previous = estimate(usage)
  const updated = estimate(usage, selected)
  estimates = { previous, updated }
  const keys = Object.keys(limits)
  const barScale = Math.max(1.28, ...keys.map(key => previous[key] / limits[key]))
  meters.classList.remove('stale')
  meters.innerHTML = keys.map(key => meterMarkup(key, previous[key], updated[key], barScale)).join('')
  const atLimit = keys.filter(key => updated[key] >= limits[key]).length
  const nearLimit = keys.filter(key => getState(updated[key], limits[key]).key === 'near').length
  const nextAction = actions
    .filter(action => !selected.has(action.id) && updated[action.metric] >= limits[action.metric] * 0.8)
    .filter(action => estimate(usage, new Set([...selected, action.id]))[action.metric] < updated[action.metric])
    .sort((first, second) => updated[second.metric] / limits[second.metric] - updated[first.metric] / limits[first.metric])[0]
  if (nextAction) {
    priority.textContent = `Try first: ${nextAction.title}. ${metrics[nextAction.metric].label} is at ${format.format(updated[nextAction.metric] / limits[nextAction.metric] * 100)}% of its allowance.`
    priority.hidden = false
  }
  status.className = `overall-status ${atLimit ? 'limit' : nearLimit ? 'near' : 'good'}`
  if (atLimit) status.textContent = `${atLimit} at or over limit`
  else if (nearLimit) status.textContent = `${nearLimit} near limit`
  else status.textContent = 'Room across all 3'
}

preset.addEventListener('change', () => {
  fillInputs(preset.value === 'custom' ? lastCustom : presets[preset.value])
  selected.clear()
  for (const checkbox of actionList.querySelectorAll('input')) checkbox.checked = false
  render()
})

form.addEventListener('input', event => {
  if (event.target.type !== 'number') return
  if (preset.value !== 'custom') {
    lastCustom = { ...lastValidUsage }
    preset.value = 'custom'
  }
  render()
})

form.addEventListener('submit', event => event.preventDefault())

actionList.addEventListener('change', event => {
  const { value, checked } = event.target
  if (checked) selected.add(value)
  else selected.delete(value)
  render()
  if (!download.disabled) document.querySelector('#action-announcement').textContent = `${status.textContent}. ${selected.size} changes selected.`
})

download.addEventListener('click', () => {
  const { previous, updated } = estimates
  const lines = [
    '# Amplify Tune optimization plan', '', 'AWS Amplify Gen 3 Basic · Monthly scenario', '',
    '| Metric | Current estimate | With changes | Allowance |', '| --- | ---: | ---: | ---: |',
    ...Object.keys(limits).map(key => `| ${metrics[key].label} | ${displayAmount(previous[key], key)} | ${displayAmount(updated[key], key)} | ${displayAmount(limits[key], key)} |`),
    '', '## Usage inputs', '',
    ...fields.map(field => `- ${field.label} — ${format.format(lastValidUsage[field.key])}`),
    '', '## Selected changes', '',
    ...(selected.size ? actions.filter(action => selected.has(action.id)).map(action => `- **${action.title}** (${action.reduction}). ${action.detail}`) : ['No changes selected.']),
    '', 'Estimates cover transfer, CDN requests, and hosting compute duration. Check actual usage and other allowances in the AWS console.',
    '', '[AWS plan limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html)', '',
  ]
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'amplify-tune-plan.md'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1_000)
})

fillInputs(presets.launch)
render()
