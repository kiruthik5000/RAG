import React from 'react'
import { FILE_ICONS } from './constants'

export const fmt = (d) =>
  d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export const fileIcon = (name) => {
  const ext = name.split('.').pop().toLowerCase()
  return FILE_ICONS[ext] || '📁'
}

export const fmtSize = (bytes) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

export const renderText = (text) => {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((p, i) =>
    p.startsWith('**') && p.endsWith('**')
      ? <strong key={i}>{p.slice(2, -2)}</strong>
      : p
  )
}
