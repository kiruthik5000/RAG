import React from 'react'

export default function Topbar({ storedFiles, setShowAddFiles, setShowClearCache }) {
  return (
    <div className="topbar">
      <div className="topbar-left">
        <div className="model-badge">
          <span className="model-dot" />
          RAG · Gemini 1.5
        </div>
      </div>
      <div className="topbar-right">
        <button className="topbar-action-btn add-files-btn" onClick={() => setShowAddFiles(true)}>
          <span>📁</span> Add Files
          {storedFiles.length > 0 && <span className="file-count-badge">{storedFiles.length}</span>}
        </button>
        <button className="topbar-action-btn clear-cache-btn" onClick={() => setShowClearCache(true)}>
          <span>🗑</span> Clear Cache
        </button>
        <button className="icon-btn" title="Settings">⚙</button>
        <button className="icon-btn" title="Export">↗</button>
      </div>
    </div>
  )
}
