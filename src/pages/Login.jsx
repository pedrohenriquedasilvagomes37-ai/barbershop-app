import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

const Login = () => {
  const [formData, setFormData] = useState({ email: '', senha: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const userData = await login(formData.email, formData.senha)

      // Redireciona baseado no role
      if (userData.role === 'admin') {
        navigate('/dashboard')
      } else {
        navigate('/agendar')
      }
    } catch (err) {
      setError(err.message || 'Erro ao fazer login.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">✂️</div>
        <h2>Bem-vindo de volta!</h2>
        <p className="auth-subtitle">Faça login na sua conta</p>

        {error && <div className="auth-error">⚠️ {error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              placeholder="seu@email.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Senha</label>
            <input
              type="password"
              name="senha"
              placeholder="Sua senha"
              value={formData.senha}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? (
              <span className="btn-loading">
                <span className="btn-spinner"></span> Entrando...
              </span>
            ) : 'Entrar'}
          </button>
        </form>

        <div className="auth-divider">ou</div>

        <div className="auth-options">
          <p>Não tem conta?</p>
          <div className="auth-options-btns">
            <Link to="/cadastro" className="auth-option-btn cliente">
              👤 Sou Cliente
            </Link>
            <Link to="/cadastro-barbearia" className="auth-option-btn admin">
              💈 Sou Barbearia
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login