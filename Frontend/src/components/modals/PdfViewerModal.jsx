import React, { useState, useEffect } from 'react'
import { getPdfPageUrl } from '../../api/ragApi'

export default function PdfViewerModal({ chunkId, onClose }) {
  const [imgSrc, setImgSrc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [zoom, setZoom] = useState(100)

  useEffect(() => {
    if (chunkId === null) {
      setImgSrc(null)
      setZoom(100)
      return
    }
    
    let active = true;
    setLoading(true);
    setZoom(100);
    
    getPdfPageUrl(chunkId)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch image");
        const blob = await res.blob();
        if (active) {
          setImgSrc(URL.createObjectURL(blob));
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error(err);
        if (active) setLoading(false);
      });
      
    return () => {
      active = false;
    }
  }, [chunkId]);

  if (chunkId === null) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal pdf-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '1200px', width: '95%', height: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <div className="modal-title">
            <span className="modal-title-icon">🖼</span>
            <div className="modal-title-text">Source Preview</div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {imgSrc && !loading && (
              <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-elevated)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <button className="icon-btn" style={{ width: '28px', height: '28px', fontSize: '18px' }} onClick={() => setZoom(z => Math.max(50, z - 25))} title="Zoom Out">−</button>
                <span style={{ fontSize: '12px', fontWeight: '600', padding: '0 8px', alignSelf: 'center', color: 'var(--text-secondary)' }}>{zoom}%</span>
                <button className="icon-btn" style={{ width: '28px', height: '28px', fontSize: '18px' }} onClick={() => setZoom(z => z + 25)} title="Zoom In">+</button>
              </div>
            )}
            <button className="modal-close" onClick={onClose} style={{ marginLeft: '10px' }}>✕</button>
          </div>
        </div>
        <div className="pdf-viewer" style={{ 
            flex: 1,
            overflow: 'auto', 
            padding: '24px', 
            display: 'flex', 
            alignItems: loading ? 'center' : 'flex-start', 
            justifyContent: 'center',
            backgroundColor: 'rgba(99, 120, 255, 0.03)'
        }}>
          {loading ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Loading preview...</p>
          ) : imgSrc ? (
            <img src={imgSrc} alt="PDF Preview" style={{ 
                width: `${zoom}%`,
                minWidth: '300px',
                height: 'auto',
                objectFit: 'contain',
                borderRadius: '8px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                transition: 'width 0.2s ease-out'
            }} />
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Failed to load preview.</p>
          )}
        </div>
      </div>
    </div>
  )
}
