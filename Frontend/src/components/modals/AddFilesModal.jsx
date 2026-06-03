import React, { useState, useRef } from 'react'
import { fileIcon, fmtSize } from '../../utils/helpers'
import { uploadFilesAPI } from '../../api/ragApi'

export default function AddFilesModal({ onClose, storedFiles, setStoredFiles }) {
  const [dragging, setDragging]   = useState(false)
  const [uploading, setUploading] = useState(false)
  const [staged, setStaged]       = useState([])
  const [uploadDone, setUploadDone] = useState(false)
  const fileInputRef = useRef(null)

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList).map(f => ({
      id: Date.now() + Math.random(),
      name: f.name,
      size: f.size,
      type: f.type,
      file: f,
      status: 'ready',
      progress: 0,
    }))
    setStaged(prev => [...prev, ...incoming])
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const removeStaged = (id) => setStaged(prev => prev.filter(f => f.id !== id))

  const simulateUpload = async () => {
    if (staged.length === 0) return
    setUploading(true)
    setUploadDone(false)

    setStaged(prev => prev.map(f => ({ ...f, status: 'uploading', progress: 50 })))

    let newStored = [];
    for (let i = 0; i < staged.length; i++) {
      const file = staged[i];
      try {
        const data = await uploadFilesAPI(file.file);
        setStaged(prev => prev.map(f => f.id === file.id ? { ...f, status: 'done', progress: 100 } : f));
        newStored.push({
          id: file.id,
          name: data.filename || file.name,
          size: file.size,
          addedAt: new Date().toLocaleString(),
        });
      } catch (err) {
        setStaged(prev => prev.map(f => f.id === file.id ? { ...f, status: 'error', progress: 0 } : f));
      }
    }

    setTimeout(() => {
      setStoredFiles(prev => [...prev, ...newStored])
      setUploading(false)
      setUploadDone(true)
      setStaged(prev => prev.filter(f => f.status === 'error'))
    }, 400)
  }

  const removeStored = (id) => setStoredFiles(prev => prev.filter(f => f.id !== id))

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal add-files-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <span className="modal-title-icon">📁</span>
            <div>
              <div className="modal-title-text">Add Files</div>
              <div className="modal-title-sub">Upload documents to your knowledge base</div>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div
          className={`drop-zone ${dragging ? 'dragging' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf"
            style={{ display: 'none' }}
            onChange={e => addFiles(e.target.files)}
          />
          <div className="drop-icon">{dragging ? '📂' : '☁'}</div>
          <div className="drop-title">{dragging ? 'Drop files here' : 'Drag & drop files'}</div>
          <div className="drop-sub">or <span className="drop-link">browse</span> · PDF only</div>
        </div>

        {staged.length > 0 && (
          <div className="file-section">
            <div className="file-section-title">Staged ({staged.length})</div>
            <div className="file-list">
              {staged.map(f => (
                <div key={f.id} className={`file-item ${f.status}`}>
                  <span className="file-item-icon">{fileIcon(f.name)}</span>
                  <div className="file-item-info">
                    <span className="file-item-name">{f.name}</span>
                    <span className="file-item-meta">{fmtSize(f.size)}</span>
                    {f.status === 'uploading' && (
                      <div className="progress-bar-wrap">
                        <div className="progress-bar" style={{ width: f.progress + '%' }} />
                      </div>
                    )}
                  </div>
                  <div className="file-item-right">
                    {f.status === 'ready'     && <button className="file-remove-btn" onClick={() => removeStaged(f.id)}>✕</button>}
                    {f.status === 'uploading' && <span className="file-status uploading">{f.progress}%</span>}
                    {f.status === 'done'      && <span className="file-status done">✓</span>}
                  </div>
                </div>
              ))}
            </div>
            <button
              className="upload-btn"
              onClick={simulateUpload}
              disabled={uploading}
            >
              {uploading ? '⏳ Uploading…' : `⬆ Upload ${staged.length} file${staged.length > 1 ? 's' : ''}`}
            </button>
          </div>
        )}

        {uploadDone && (
          <div className="upload-success">
            ✅ Files successfully added to your knowledge base!
          </div>
        )}

        {storedFiles.length > 0 && (
          <div className="file-section">
            <div className="file-section-title">Knowledge Base ({storedFiles.length} files)</div>
            <div className="file-list stored">
              {storedFiles.map(f => (
                <div key={f.id} className="file-item done">
                  <span className="file-item-icon">{fileIcon(f.name)}</span>
                  <div className="file-item-info">
                    <span className="file-item-name">{f.name}</span>
                    <span className="file-item-meta">{fmtSize(f.size)} · Added {f.addedAt}</span>
                  </div>
                  <button className="file-remove-btn" onClick={() => removeStored(f.id)}>🗑</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {storedFiles.length === 0 && staged.length === 0 && !uploadDone && (
          <div className="empty-kb">
            <span>📭</span>
            <span>No files in knowledge base yet. Upload files above to get started.</span>
          </div>
        )}

      </div>
    </div>
  )
}
