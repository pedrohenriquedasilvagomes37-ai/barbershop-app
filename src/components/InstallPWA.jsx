import { useState, useEffect } from 'react'
import './InstallPWA.css'

const InstallPWA = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [showBtn, setShowBtn] = useState(false)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    // Verificar se já está instalado
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setInstalled(true)
      return
    }

    const handler = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowBtn(true)
    }

    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setShowBtn(false)
      setInstalled(true)
    }
    setDeferredPrompt(null)
  }

  if (installed || !showBtn) return null

  return (
    <div className="pwa-banner">
      <div className="pwa-banner-content">
        <span className="pwa-icon">📱</span>
        <div className="pwa-text">
          <strong>Instalar BarberShop</strong>
          <span>Acesse mais rápido pelo celular!</span>
        </div>
      </div>
      <div className="pwa-btns">
        <button className="pwa-btn-instalar" onClick={handleInstall}>
          Instalar
        </button>
        <button className="pwa-btn-fechar" onClick={() => setShowBtn(false)}>
          ✕
        </button>
      </div>
    </div>
  )
}

export default InstallPWA