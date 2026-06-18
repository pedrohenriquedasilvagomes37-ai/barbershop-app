import { useState, useRef } from 'react'
import { uploadAPI } from '../services/api'
import './UploadFoto.css'

const UploadFoto = ({ fotoAtual, tipo = 'perfil', onUploadSuccess }) => {
  const [preview, setPreview] = useState(fotoAtual || null)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')
  const inputRef = useRef(null)

  const handleFileChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validar tipo
    if (!file.type.startsWith('image/')) {
      setErro('Selecione apenas imagens.')
      return
    }

    // Validar tamanho (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setErro('Imagem muito grande. Máximo 2MB.')
      return
    }

    setErro('')
    setLoading(true)

    try {
      // Converter para base64
      const base64 = await fileToBase64(file)

      // Fazer preview local imediato
      setPreview(base64)

      // Upload para o servidor
      const result = await uploadAPI.foto({ fotoBase64: base64, tipo })

      if (!result.sucesso) throw new Error(result.message)

      if (onUploadSuccess) onUploadSuccess(result.url)

    } catch (err) {
      setErro(err.message || 'Erro ao fazer upload.')
      setPreview(fotoAtual)
    } finally {
      setLoading(false)
    }
  }

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
    })
  }

  return (
    <div className="upload-foto">
      <div
        className={`upload-area ${loading ? 'loading' : ''}`}
        onClick={() => !loading && inputRef.current?.click()}
      >
        {preview ? (
          <img src={preview} alt="Foto de perfil" className="upload-preview" />
        ) : (
          <div className="upload-placeholder">
            <span className="upload-icon">
              {tipo === 'barbearia' ? '💈' : '👤'}
            </span>
            <span>Clique para adicionar foto</span>
          </div>
        )}

        {loading && (
          <div className="upload-overlay">
            <div className="spinner"></div>
            <span>Enviando...</span>
          </div>
        )}

        <div className="upload-edit-btn">
          📷 {preview ? 'Trocar' : 'Adicionar'}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      {erro && <p className="upload-erro">⚠️ {erro}</p>}
    </div>
  )
}

export default UploadFoto