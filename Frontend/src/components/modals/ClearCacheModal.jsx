import React from 'react'

export default function ClearCacheModal({ onClose, onConfirm }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal confirm-modal" onClick={e => e.stopPropagation()}>
        <div className="confirm-icon">🗑</div>
        <h3 className="confirm-title">Clear Cache?</h3>
        <p className="confirm-desc">
          This will permanently delete all cached embeddings, vector indexes,
          and temporary data. Your source files will remain safe.
        </p>
        <div className="confirm-warning">
          ⚠ This action cannot be undone.
        </div>
        <div className="confirm-actions">
          <button className="confirm-cancel" onClick={onClose}>Cancel</button>
          <button className="confirm-ok" onClick={onConfirm}>Yes, Clear Cache</button>
        </div>
      </div>
    </div>
  )
}
