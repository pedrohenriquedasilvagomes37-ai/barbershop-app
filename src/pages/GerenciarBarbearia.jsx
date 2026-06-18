import { useState, useEffect } from 'react'
import { barbeirosAPI, servicosAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './GerenciarBarbearia.css'

const GerenciarBarbearia = () => {
  const { user, isDono } = useAuth()

  const [barbeiros, setBarbeiros] = useState([])
  const [servicos, setServicos] = useState([])
  const [aba, setAba] = useState('barbeiros')
  const [loading, setLoading] = useState(true)

  const [novoBarbeiro, setNovoBarbeiro] = useState({
    nome: '', email: '', telefone: '', criarLogin: false, senha: ''
  })

  const [novoServico, setNovoServico] = useState({
    nome: '', descricao: '', preco: '', duracao: '30'
  })

  // Meu horário
  const [meuHorario, setMeuHorario] = useState({
    horarioInicio: '08:00',
    horarioFim: '20:00',
    diasTrabalho: ['seg', 'ter', 'qua', 'qui', 'sex', 'sab']
  })
  const [salvandoHorario, setSalvandoHorario] = useState(false)

  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  useEffect(() => {
    fetchDados()
  }, [])

  const fetchDados = async () => {
    setLoading(true)
    try {
      const [brbResult, srvResult, horarioResult] = await Promise.all([
        barbeirosAPI.listar(),
        servicosAPI.listar(),
        barbeirosAPI.meuHorario()
      ])
      if (brbResult.sucesso) setBarbeiros(brbResult.dados)
      if (srvResult.sucesso) setServicos(srvResult.dados)
      if (horarioResult.sucesso && horarioResult.dados) {
        setMeuHorario({
          horarioInicio: horarioResult.dados.horarioInicio || '08:00',
          horarioFim: horarioResult.dados.horarioFim || '20:00',
          diasTrabalho: (horarioResult.dados.diasTrabalho || 'seg,ter,qua,qui,sex,sab').split(',')
        })
      }
    } catch (err) {
      setErro('Erro ao carregar dados.')
    } finally {
      setLoading(false)
    }
  }

  const mostrarSucesso = (msg) => {
    setSucesso(msg)
    setErro('')
    setTimeout(() => setSucesso(''), 3000)
  }

  // BARBEIROS
  const handleAdicionarBarbeiro = async (e) => {
    e.preventDefault()
    setErro('')

    if (!novoBarbeiro.nome.trim()) {
      setErro('Nome do barbeiro é obrigatório.')
      return
    }
    if (novoBarbeiro.criarLogin) {
      if (!novoBarbeiro.email.trim()) {
        setErro('Email é obrigatório para criar login.')
        return
      }
      if (!novoBarbeiro.senha || novoBarbeiro.senha.length < 6) {
        setErro('Senha deve ter mínimo 6 caracteres.')
        return
      }
    }

    try {
      const dadosEnviar = {
        nome: novoBarbeiro.nome,
        email: novoBarbeiro.email,
        telefone: novoBarbeiro.telefone
      }
      if (novoBarbeiro.criarLogin) {
        dadosEnviar.senha = novoBarbeiro.senha
      }

      const result = await barbeirosAPI.criar(dadosEnviar)
      if (!result.sucesso) throw new Error(result.message)

      setNovoBarbeiro({ nome: '', email: '', telefone: '', criarLogin: false, senha: '' })
      fetchDados()
      mostrarSucesso(
        novoBarbeiro.criarLogin
          ? '✅ Barbeiro adicionado com login criado!'
          : '✅ Barbeiro adicionado!'
      )
    } catch (err) {
      setErro(err.message || 'Erro ao adicionar barbeiro.')
    }
  }

  const handleRemoverBarbeiro = async (id) => {
    if (!window.confirm('Remover este barbeiro?')) return
    try {
      await barbeirosAPI.deletar(id)
      fetchDados()
      mostrarSucesso('✅ Barbeiro removido!')
    } catch (err) {
      setErro('Erro ao remover.')
    }
  }

  // SERVIÇOS
  const handleAdicionarServico = async (e) => {
    e.preventDefault()
    setErro('')

    if (!novoServico.nome.trim() || !novoServico.preco) {
      setErro('Nome e preço são obrigatórios.')
      return
    }

    try {
      const result = await servicosAPI.criar({
        nome: novoServico.nome,
        descricao: novoServico.descricao,
        preco: Number(novoServico.preco),
        duracao: Number(novoServico.duracao)
      })
      if (!result.sucesso) throw new Error(result.message)
      setNovoServico({ nome: '', descricao: '', preco: '', duracao: '30' })
      fetchDados()
      mostrarSucesso('✅ Serviço adicionado!')
    } catch (err) {
      setErro(err.message || 'Erro ao adicionar serviço.')
    }
  }

  const handleRemoverServico = async (id) => {
    if (!window.confirm('Remover este serviço?')) return
    try {
      await servicosAPI.deletar(id)
      fetchDados()
      mostrarSucesso('✅ Serviço removido!')
    } catch (err) {
      setErro('Erro ao remover.')
    }
  }

  // HORÁRIO PRÓPRIO
  const toggleDia = (dia) => {
    setMeuHorario(prev => ({
      ...prev,
      diasTrabalho: prev.diasTrabalho.includes(dia)
        ? prev.diasTrabalho.filter(d => d !== dia)
        : [...prev.diasTrabalho, dia]
    }))
  }

  const salvarHorario = async () => {
    if (meuHorario.diasTrabalho.length === 0) {
      setErro('Selecione pelo menos um dia de trabalho.')
      return
    }
    if (meuHorario.horarioInicio >= meuHorario.horarioFim) {
      setErro('Horário final deve ser maior que o inicial.')
      return
    }

    setSalvandoHorario(true)
    setErro('')

    try {
      const result = await barbeirosAPI.configurarHorario({
        horarioInicio: meuHorario.horarioInicio,
        horarioFim: meuHorario.horarioFim,
        diasTrabalho: meuHorario.diasTrabalho.join(',')
      })
      if (!result.sucesso) throw new Error(result.message)
      mostrarSucesso('✅ Horário salvo com sucesso!')
    } catch (err) {
      setErro(err.message || 'Erro ao salvar.')
    } finally {
      setSalvandoHorario(false)
    }
  }

  const diasSemana = [
    { id: 'seg', label: 'Segunda' },
    { id: 'ter', label: 'Terça' },
    { id: 'qua', label: 'Quarta' },
    { id: 'qui', label: 'Quinta' },
    { id: 'sex', label: 'Sexta' },
    { id: 'sab', label: 'Sábado' },
    { id: 'dom', label: 'Domingo' }
  ]

  if (loading) return (
    <div className="loading-page">
      <div className="spinner"></div>
      <p>Carregando...</p>
    </div>
  )

  return (
    <div className="gerenciar-page">
      <h1>⚙️ Gerenciar Barbearia</h1>

      {erro && <div className="gerenciar-erro">⚠️ {erro}</div>}
      {sucesso && <div className="gerenciar-sucesso">{sucesso}</div>}

      {/* ABAS */}
      <div className="gerenciar-abas">
        <button
          className={`gerenciar-aba ${aba === 'meuhorario' ? 'ativo' : ''}`}
          onClick={() => { setAba('meuhorario'); setErro(''); setSucesso('') }}
        >
          🕐 Meu Horário
        </button>
        <button
          className={`gerenciar-aba ${aba === 'barbeiros' ? 'ativo' : ''}`}
          onClick={() => { setAba('barbeiros'); setErro(''); setSucesso('') }}
        >
          ✂️ Barbeiros ({barbeiros.length})
        </button>
        <button
          className={`gerenciar-aba ${aba === 'servicos' ? 'ativo' : ''}`}
          onClick={() => { setAba('servicos'); setErro(''); setSucesso('') }}
        >
          📋 Serviços ({servicos.length})
        </button>
      </div>

      {/* ABA MEU HORÁRIO */}
      {aba === 'meuhorario' && (
        <div className="gerenciar-content">
          <div className="gerenciar-form-card">
            <h3>🕐 Meu Horário de Trabalho</h3>
            <p className="aba-desc">
              Configure seus horários e dias de trabalho. Isso afetará os horários disponíveis para agendamento.
            </p>

            <div className="form-row-2">
              <div className="form-group">
                <label>Horário de Início</label>
                <input
                  type="time"
                  value={meuHorario.horarioInicio}
                  onChange={e => setMeuHorario(p => ({ ...p, horarioInicio: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Horário de Término</label>
                <input
                  type="time"
                  value={meuHorario.horarioFim}
                  onChange={e => setMeuHorario(p => ({ ...p, horarioFim: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Dias de Trabalho</label>
              <div className="dias-grid">
                {diasSemana.map(dia => (
                  <button
                    key={dia.id}
                    type="button"
                    className={`dia-btn ${meuHorario.diasTrabalho.includes(dia.id) ? 'ativo' : ''}`}
                    onClick={() => toggleDia(dia.id)}
                  >
                    {dia.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="horario-preview">
              <strong>📅 Resumo:</strong>
              <p>
                {meuHorario.diasTrabalho.length === 0
                  ? 'Nenhum dia selecionado'
                  : `Trabalho de ${meuHorario.diasTrabalho.map(d =>
                      diasSemana.find(ds => ds.id === d)?.label
                    ).join(', ')}`
                }
                <br />
                das <strong>{meuHorario.horarioInicio}</strong> às <strong>{meuHorario.horarioFim}</strong>
              </p>
            </div>

            <button
              className="gerenciar-btn"
              onClick={salvarHorario}
              disabled={salvandoHorario}
            >
              {salvandoHorario ? '⏳ Salvando...' : '💾 Salvar Horário'}
            </button>
          </div>
        </div>
      )}

      {/* ABA BARBEIROS */}
      {aba === 'barbeiros' && (
        <div className="gerenciar-content">

          {isDono && (
            <div className="gerenciar-form-card">
              <h3>➕ Adicionar Barbeiro</h3>
              <form onSubmit={handleAdicionarBarbeiro}>
                <div className="form-row-3">
                  <div className="form-group">
                    <label>Nome *</label>
                    <input
                      type="text"
                      placeholder="Nome do barbeiro"
                      value={novoBarbeiro.nome}
                      onChange={e => setNovoBarbeiro(p => ({ ...p, nome: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      placeholder="email@barbeiro.com"
                      value={novoBarbeiro.email}
                      onChange={e => setNovoBarbeiro(p => ({ ...p, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Telefone</label>
                    <input
                      type="tel"
                      placeholder="(11) 99999-9999"
                      value={novoBarbeiro.telefone}
                      onChange={e => setNovoBarbeiro(p => ({ ...p, telefone: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="toggle-login">
                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={novoBarbeiro.criarLogin}
                      onChange={e => setNovoBarbeiro(p => ({
                        ...p, criarLogin: e.target.checked, senha: ''
                      }))}
                    />
                    <span>🔑 Criar login para este barbeiro</span>
                  </label>
                  <p className="toggle-hint">
                    Com login, o barbeiro acessa o app e gerencia seus próprios agendamentos.
                  </p>
                </div>

                {novoBarbeiro.criarLogin && (
                  <div className="login-fields">
                    <div className="form-group">
                      <label>Senha do barbeiro *</label>
                      <input
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        value={novoBarbeiro.senha}
                        onChange={e => setNovoBarbeiro(p => ({ ...p, senha: e.target.value }))}
                        required minLength={6}
                      />
                    </div>
                    <div className="login-info">
                      ℹ️ O barbeiro vai usar o <strong>email</strong> e esta <strong>senha</strong> para entrar no app.
                    </div>
                  </div>
                )}

                <button type="submit" className="gerenciar-btn">
                  {novoBarbeiro.criarLogin ? '➕ Adicionar com Login' : '➕ Adicionar'}
                </button>
              </form>
            </div>
          )}

          {!isDono && (
            <div className="aviso-permissao">
              ℹ️ Apenas o dono da barbearia pode adicionar ou remover barbeiros.
            </div>
          )}

          <div className="gerenciar-lista">
            <h3>👥 Barbeiros Cadastrados</h3>
            {barbeiros.length === 0 ? (
              <div className="gerenciar-vazio">
                <span className="vazio-icon">✂️</span>
                <p>Nenhum barbeiro cadastrado ainda.</p>
              </div>
            ) : (
              <div className="gerenciar-cards">
                {barbeiros.map(b => (
                  <div key={b.id} className="gerenciar-item">
                    <div className="gerenciar-item-avatar">
                      {b.nome.charAt(0).toUpperCase()}
                    </div>
                    <div className="gerenciar-item-info">
                      <strong>{b.nome}</strong>
                      {b.email && <span>📧 {b.email}</span>}
                      {b.telefone && <span>📱 {b.telefone}</span>}
                      {b.horarioInicio && b.horarioFim && (
                        <span>🕐 {b.horarioInicio} - {b.horarioFim}</span>
                      )}
                    </div>
                    <div className="gerenciar-item-actions">
                      <span className="barbeiro-status ativo">Ativo</span>
                      {isDono && (
                        <button
                          className="gerenciar-btn-remover"
                          onClick={() => handleRemoverBarbeiro(b.id)}
                          title="Remover"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA SERVIÇOS */}
      {aba === 'servicos' && (
        <div className="gerenciar-content">
          <div className="gerenciar-form-card">
            <h3>➕ Adicionar Serviço</h3>
            <form onSubmit={handleAdicionarServico}>
              <div className="form-row-3">
                <div className="form-group">
                  <label>Nome *</label>
                  <input
                    type="text"
                    placeholder="Ex: Corte de Cabelo"
                    value={novoServico.nome}
                    onChange={e => setNovoServico(p => ({ ...p, nome: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Preço (R$) *</label>
                  <input
                    type="number"
                    placeholder="35.00"
                    min="0" step="0.01"
                    value={novoServico.preco}
                    onChange={e => setNovoServico(p => ({ ...p, preco: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Duração (min)</label>
                  <select
                    value={novoServico.duracao}
                    onChange={e => setNovoServico(p => ({ ...p, duracao: e.target.value }))}
                  >
                    {[15, 20, 30, 45, 60, 90, 120].map(d => (
                      <option key={d} value={d}>{d} minutos</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Descrição (opcional)</label>
                <input
                  type="text"
                  placeholder="Breve descrição..."
                  value={novoServico.descricao}
                  onChange={e => setNovoServico(p => ({ ...p, descricao: e.target.value }))}
                />
              </div>
              <button type="submit" className="gerenciar-btn">
                ➕ Adicionar Serviço
              </button>
            </form>
          </div>

          <div className="gerenciar-lista">
            <h3>📋 Serviços Cadastrados</h3>
            {servicos.length === 0 ? (
              <div className="gerenciar-vazio">
                <span className="vazio-icon">📋</span>
                <p>Nenhum serviço cadastrado ainda.</p>
              </div>
            ) : (
              <div className="gerenciar-cards">
                {servicos.map(s => (
                  <div key={s.id} className="gerenciar-item servico-item">
                    <div className="gerenciar-item-avatar servico-avatar">✂️</div>
                    <div className="gerenciar-item-info">
                      <strong>{s.nome}</strong>
                      <span className="servico-preco-tag">
                        💰 R$ {Number(s.preco).toFixed(2)} · ⏱ {s.duracao} min
                      </span>
                      {s.descricao && <span className="servico-desc-text">{s.descricao}</span>}
                    </div>
                    <div className="gerenciar-item-actions">
                      <button
                        className="gerenciar-btn-remover"
                        onClick={() => handleRemoverServico(s.id)}
                        title="Remover"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default GerenciarBarbearia