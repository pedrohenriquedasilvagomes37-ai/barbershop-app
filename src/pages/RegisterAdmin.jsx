import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

const RegisterAdmin = () => {
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    senha: '',
    confirmarSenha: '',
    nomeBarbearia: '',
    endereco: '',
    cidade: '',
    estado: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { registroAdmin } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleNextStep = (e) => {
    e.preventDefault()
    setError('')

    if (formData.senha !== formData.confirmarSenha) {
      setError('As senhas não coincidem.')
      return
    }
    if (formData.senha.length < 6) {
      setError('Senha deve ter mínimo 6 caracteres.')
      return
    }

    setStep(2)
    window.scrollTo(0, 0)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await registroAdmin(formData)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Erro ao criar conta.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card auth-card-wide">

        {/* Steps */}
        <div className="steps-header">
          <div className={`step ${step >= 1 ? 'ativo' : ''}`}>
            <div className="step-numero">1</div>
            <span>Seus dados</span>
          </div>
          <div className="step-linha"></div>
          <div className={`step ${step >= 2 ? 'ativo' : ''}`}>
            <div className="step-numero">2</div>
            <span>Sua barbearia</span>
          </div>
        </div>

        <div className="auth-logo">💈</div>

        {step === 1 && (
          <>
            <h2>Criar Conta Admin</h2>
            <p className="auth-subtitle">Passo 1 — Seus dados pessoais</p>

            {error && <div className="auth-error">⚠️ {error}</div>}

            <form onSubmit={handleNextStep}>
              <div className="form-group">
                <label>Seu nome completo</label>
                <input
                  type="text"
                  name="nome"
                  placeholder="Nome do responsável"
                  value={formData.nome}
                  onChange={handleChange}
                  required
                />
              </div>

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
                <label>Telefone</label>
                <input
                  type="tel"
                  name="telefone"
                  placeholder="(11) 99999-9999"
                  value={formData.telefone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Senha</label>
                <input
                  type="password"
                  name="senha"
                  placeholder="Mínimo 6 caracteres"
                  value={formData.senha}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Confirmar Senha</label>
                <input
                  type="password"
                  name="confirmarSenha"
                  placeholder="Repita a senha"
                  value={formData.confirmarSenha}
                  onChange={handleChange}
                  required
                />
              </div>

              <button type="submit" className="auth-btn">
                Próximo →
              </button>
            </form>
          </>
        )}

        {step === 2 && (
          <>
            <h2>Sua Barbearia</h2>
            <p className="auth-subtitle">Passo 2 — Dados da barbearia</p>

            {error && <div className="auth-error">⚠️ {error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nome da barbearia</label>
                <input
                  type="text"
                  name="nomeBarbearia"
                  placeholder="Ex: Barbearia do João"
                  value={formData.nomeBarbearia}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Endereço</label>
                <input
                  type="text"
                  name="endereco"
                  placeholder="Rua, número, bairro"
                  value={formData.endereco}
                  onChange={handleChange}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Cidade</label>
                  <input
                    type="text"
                    name="cidade"
                    placeholder="Sua cidade"
                    value={formData.cidade}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>Estado</label>
                  <select name="estado" value={formData.estado} onChange={handleChange}>
                    <option value="">UF</option>
                    {['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS',
                      'MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC',
                      'SP','SE','TO'].map(uf => (
                      <option key={uf} value={uf}>{uf}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-btns">
                <button
                  type="button"
                  className="auth-btn-secondary"
                  onClick={() => setStep(1)}
                >
                  ← Voltar
                </button>
                <button type="submit" className="auth-btn" disabled={loading}>
                  {loading ? (
                    <span className="btn-loading">
                      <span className="btn-spinner"></span> Criando...
                    </span>
                  ) : '✅ Criar Barbearia'}
                </button>
              </div>
            </form>
          </>
        )}

        <p className="auth-footer" style={{ marginTop: '1.5rem' }}>
          Já tem conta? <Link to="/login">Faça login</Link>
        </p>
      </div>
    </div>
  )
}

export default RegisterAdmin