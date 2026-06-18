import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { barbeariasAPI, barbeirosAPI, servicosAPI, agendamentosAPIRealtime as agendamentosAPI } from '../services/api'
import './Agendar.css'

const Agendar = () => {
  const [barbearias, setBarbearias] = useState([])
  const [barbeiros, setBarbeiros] = useState([])
  const [servicos, setServicos] = useState([])
  const [horarios, setHorarios] = useState([])

  const [loadingBarbeiros, setLoadingBarbeiros] = useState(false)
  const [loadingHorarios, setLoadingHorarios] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingInicial, setLoadingInicial] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [selecionados, setSelecionados] = useState({
    barbearia: null,
    barbeiro: null,
    servico: null,
    data: '',
    horario: '',
    observacoes: ''
  })

  const navigate = useNavigate()

  const getStep = () => {
    if (!selecionados.barbearia) return 1
    if (!selecionados.barbeiro) return 2
    if (!selecionados.servico) return 3
    if (!selecionados.horario) return 4
    return 5
  }

  const step = getStep()

  useEffect(() => {
    const fetchBarbearias = async () => {
      try {
        const result = await barbeariasAPI.listar()
        if (result.sucesso) setBarbearias(result.dados)
      } catch (err) {
        setError('Erro ao carregar barbearias.')
      } finally {
        setLoadingInicial(false)
      }
    }
    fetchBarbearias()
  }, [])

  const handleSelecionarBarbearia = async (barbearia) => {
    setSelecionados({
      barbearia,
      barbeiro: null,
      servico: null,
      data: '',
      horario: '',
      observacoes: ''
    })
    setBarbeiros([])
    setServicos([])
    setHorarios([])
    setLoadingBarbeiros(true)
    setError('')

    try {
      const [brbResult, srvResult] = await Promise.all([
        barbeirosAPI.listar(barbearia.id),
        servicosAPI.listar(barbearia.id)
      ])
      if (brbResult.sucesso) setBarbeiros(brbResult.dados)
      if (srvResult.sucesso) setServicos(srvResult.dados)
    } catch (err) {
      setError('Erro ao carregar dados da barbearia.')
    } finally {
      setLoadingBarbeiros(false)
    }
  }

  const handleSelecionarBarbeiro = (barbeiro) => {
    setSelecionados(prev => ({
      ...prev,
      barbeiro: barbeiro,
      servico: null,
      data: '',
      horario: ''
    }))
  }

  const handleSelecionarServico = (servico) => {
    setSelecionados(prev => ({
      ...prev,
      servico: servico,
      data: '',
      horario: ''
    }))
  }

  useEffect(() => {
    const fetchHorarios = async () => {
      if (selecionados.barbeiro && selecionados.data) {
        setLoadingHorarios(true)
        setHorarios([])
        setSelecionados(prev => ({ ...prev, horario: '' }))

        try {
          const result = await agendamentosAPI.horarios(
            selecionados.barbeiro.id,
            selecionados.data
          )
          if (result.sucesso) setHorarios(result.dados)
        } catch (err) {
          console.error('Erro ao buscar horários')
        } finally {
          setLoadingHorarios(false)
        }
      }
    }
    fetchHorarios()
  }, [selecionados.barbeiro, selecionados.data])

  const handleVoltar = () => {
    setError('')
    setSuccess('')

    if (step === 1) {
      navigate(-1)
    } else if (step === 2) {
      setSelecionados({
        barbearia: null, barbeiro: null, servico: null,
        data: '', horario: '', observacoes: ''
      })
      setBarbeiros([])
      setServicos([])
      setHorarios([])
    } else if (step === 3) {
      setSelecionados(prev => ({
        ...prev, barbeiro: null, servico: null,
        data: '', horario: ''
      }))
      setHorarios([])
    } else if (step === 4) {
      setSelecionados(prev => ({
        ...prev, servico: null, data: '', horario: ''
      }))
    } else if (step === 5) {
      setSelecionados(prev => ({
        ...prev, data: '', horario: ''
      }))
      setHorarios([])
    }
  }

  const handleSubmit = async (confirmarMultiplo = false) => {
  setError('')
  setSuccess('')

  if (!selecionados.barbearia) return setError('Selecione uma barbearia.')
  if (!selecionados.barbeiro) return setError('Selecione um barbeiro.')
  if (!selecionados.servico) return setError('Selecione um serviço.')
  if (!selecionados.data) return setError('Selecione uma data.')
  if (!selecionados.horario) return setError('Selecione um horário.')

  setLoading(true)

  try {
    const result = await agendamentosAPI.criar({
      barbeariaId: selecionados.barbearia.id,
      barbeariaNome: selecionados.barbearia.nome,
      barbeiroId: selecionados.barbeiro.id,
      barbeiroNome: selecionados.barbeiro.nome,
      servicoId: selecionados.servico.id,
      servicoNome: selecionados.servico.nome,
      servicoPreco: Number(selecionados.servico.preco),
      data: selecionados.data,
      horario: selecionados.horario,
      observacoes: selecionados.observacoes,
      confirmarMultiplo: confirmarMultiplo // ✨ Novo
    })

    // ✨ Se precisa de confirmação, mostra modal bonito
    if (result.precisaConfirmar) {
      const confirmou = window.confirm(
        '⚠️ ATENÇÃO!\n\n' +
        result.message + '\n\n' +
        'Clique OK se você quer mesmo agendar outro horário (ex: para familiar).\n' +
        'Clique CANCELAR se foi engano.'
      )

      if (confirmou) {
        // Tenta de novo confirmando
        return handleSubmit(true)
      } else {
        setLoading(false)
        return
      }
    }

    if (!result.sucesso) throw new Error(result.message)

    setSuccess('✅ Agendamento realizado com sucesso!')
    setTimeout(() => navigate('/meus-agendamentos'), 2000)

  } catch (err) {
    setError(err.message || 'Erro ao agendar.')
  } finally {
    setLoading(false)
  }
}

  const hoje = new Date().toISOString().split('T')[0]

  if (loadingInicial) return (
    <div className="loading-page">
      <div className="spinner"></div>
      <p>Carregando barbearias...</p>
    </div>
  )

  return (
    <div className="agendar-page">

      <button className="agendar-voltar" onClick={handleVoltar}>
        ← {step === 1 ? 'Voltar' : 'Voltar etapa'}
      </button>

      {/* PROGRESSO */}
      <div className="agendar-progress">
        <div className={`progress-step ${step > 1 ? 'concluido' : step === 1 ? 'ativo' : ''}`}>
          <span>1</span> Barbearia
        </div>
        <div className="progress-linha"></div>
        <div className={`progress-step ${step > 2 ? 'concluido' : step === 2 ? 'ativo' : ''}`}>
          <span>2</span> Profissional
        </div>
        <div className="progress-linha"></div>
        <div className={`progress-step ${step > 3 ? 'concluido' : step === 3 ? 'ativo' : ''}`}>
          <span>3</span> Serviço
        </div>
        <div className="progress-linha"></div>
        <div className={`progress-step ${step > 4 ? 'concluido' : step === 4 ? 'ativo' : ''}`}>
          <span>4</span> Horário
        </div>
        <div className="progress-linha"></div>
        <div className={`progress-step ${step === 5 ? 'ativo' : ''}`}>
          <span>5</span> Confirmar
        </div>
      </div>

      <div className="agendar-container">

        {success && <div className="agendar-success">{success}</div>}
        {error && (
          <div className="agendar-error">
            ⚠️ {error}
            {error.includes('já tem um agendamento') && (
              <button
                className="error-btn-ver"
                onClick={() => navigate('/meus-agendamentos')}
              >
                Ver meus agendamentos →
              </button>
            )}
          </div>
        )}

        {/* ========== STEP 1: ESCOLHER BARBEARIA ========== */}
        {!selecionados.barbearia && (
          <div className="agendar-section">
            <h3>💈 Escolha a Barbearia</h3>
            {barbearias.length === 0 ? (
              <div className="agendar-vazio">
                <p>😔 Nenhuma barbearia disponível.</p>
              </div>
            ) : (
              <div className="cards-grid">
                {barbearias.map(b => (
                  <div
                    key={b.id}
                    className="selecao-card"
                    onClick={() => handleSelecionarBarbearia(b)}
                  >
                    <div className="selecao-card-icon">💈</div>
                    <div className="selecao-card-info">
                      <strong>{b.nome}</strong>
                      {b.cidade && (
                        <span>📍 {b.cidade}{b.estado ? ` - ${b.estado}` : ''}</span>
                      )}
                      {b.endereco && <span>🏠 {b.endereco}</span>}
                      {b.telefone && <span>📱 {b.telefone}</span>}
                    </div>
                    <div className="selecao-arrow">→</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MINI CARD BARBEARIA */}
        {selecionados.barbearia && (
          <div className="selecionado-mini">
            <span>💈 {selecionados.barbearia.nome}</span>
            <button onClick={handleVoltar}>Trocar</button>
          </div>
        )}

        {/* ========== STEP 2: ESCOLHER BARBEIRO ========== */}
        {selecionados.barbearia && !selecionados.barbeiro && (
          <div className="agendar-section">
            <h3>✂️ Escolha o Barbeiro</h3>
            {loadingBarbeiros ? (
              <div className="loading-inline">
                <div className="spinner-small"></div>
                Carregando barbeiros...
              </div>
            ) : barbeiros.length === 0 ? (
              <div className="agendar-vazio">
                <p>😔 Nenhum barbeiro disponível nesta barbearia.</p>
              </div>
            ) : (
              <div className="cards-grid">
                {barbeiros.map(b => (
                  <div
                    key={b.id}
                    className="selecao-card"
                    onClick={() => handleSelecionarBarbeiro(b)}
                  >
                    <div className="selecao-card-avatar">
                      {b.nome.charAt(0).toUpperCase()}
                    </div>
                    <div className="selecao-card-info">
                      <strong>{b.nome}</strong>
                      {b.horarioInicio && b.horarioFim && (
                        <span>🕐 {b.horarioInicio} - {b.horarioFim}</span>
                      )}
                    </div>
                    <div className="selecao-arrow">→</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MINI CARD BARBEIRO */}
        {selecionados.barbeiro && (
          <div className="selecionado-mini">
            <span>✂️ {selecionados.barbeiro.nome}</span>
            <button onClick={() => setSelecionados(prev => ({
              ...prev, barbeiro: null, servico: null, data: '', horario: ''
            }))}>Trocar</button>
          </div>
        )}

        {/* ========== STEP 3: ESCOLHER SERVIÇO ========== */}
        {selecionados.barbearia && selecionados.barbeiro && !selecionados.servico && (
          <div className="agendar-section">
            <h3>📋 Escolha o Serviço</h3>
            {servicos.length === 0 ? (
              <div className="agendar-vazio">
                <p>😔 Nenhum serviço disponível nesta barbearia.</p>
              </div>
            ) : (
              <div className="servicos-grid">
                {servicos.map(s => (
                  <div
                    key={s.id}
                    className="servico-card"
                    onClick={() => handleSelecionarServico(s)}
                  >
                    <div className="servico-nome">{s.nome}</div>
                    {s.descricao && <div className="servico-desc">{s.descricao}</div>}
                    <div className="servico-detalhes">
                      <span className="servico-preco">R$ {Number(s.preco).toFixed(2).replace('.', ',')}</span>
                      <span className="servico-tempo">⏱ {s.duracao} min</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MINI CARD SERVIÇO */}
        {selecionados.servico && (
          <div className="selecionado-mini">
            <span>📋 {selecionados.servico.nome} - R$ {Number(selecionados.servico.preco).toFixed(2).replace('.', ',')}</span>
            <button onClick={() => setSelecionados(prev => ({
              ...prev, servico: null, data: '', horario: ''
            }))}>Trocar</button>
          </div>
        )}

        {/* ========== STEP 4: DATA E HORÁRIO ========== */}
        {selecionados.barbeiro && selecionados.servico && !selecionados.horario && (
          <div className="agendar-section">
            <h3>📅 Escolha a Data e Horário</h3>

            <div className="info-box">
              ℹ️ Você só pode ter <strong>1 agendamento por dia</strong>.
            </div>

            <div className="form-group">
              <label>Selecione a data</label>
              <input
                type="date"
                min={hoje}
                value={selecionados.data}
                onChange={(e) => setSelecionados(prev => ({
                  ...prev, data: e.target.value, horario: ''
                }))}
              />
            </div>

            {selecionados.data && (
              <div className="horarios-section">
                <label>Horários disponíveis</label>
                {loadingHorarios ? (
                  <div className="loading-inline">
                    <div className="spinner-small"></div>
                    Buscando horários...
                  </div>
                ) : (
                  <div className="horarios-grid">
                    {horarios.length > 0 ? (
                      horarios.map(h => (
                        <button
                          key={h}
                          type="button"
                          className="horario-btn"
                          onClick={() => setSelecionados(prev => ({ ...prev, horario: h }))}
                        >
                          {h}
                        </button>
                      ))
                    ) : (
                      <p className="sem-horarios">
                        😔 Sem horários disponíveis. Tente outro dia.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ========== STEP 5: RESUMO ========== */}
        {selecionados.barbearia && selecionados.barbeiro &&
          selecionados.servico && selecionados.data && selecionados.horario && (
            <>
              <div className="agendar-section">
                <h3>📝 Observações (opcional)</h3>
                <div className="form-group">
                  <input
                    type="text"
                    placeholder="Ex: Cabelo bem curto nas laterais..."
                    value={selecionados.observacoes}
                    onChange={(e) => setSelecionados(prev => ({
                      ...prev, observacoes: e.target.value
                    }))}
                  />
                </div>
              </div>

              <div className="resumo-card">
                <h4>📋 Resumo do Agendamento</h4>
                <div className="resumo-grid">
                  <div className="resumo-item">
                    <span className="resumo-label">Barbearia</span>
                    <span className="resumo-valor">💈 {selecionados.barbearia.nome}</span>
                  </div>
                  <div className="resumo-item">
                    <span className="resumo-label">Barbeiro</span>
                    <span className="resumo-valor">✂️ {selecionados.barbeiro.nome}</span>
                  </div>
                  <div className="resumo-item">
                    <span className="resumo-label">Serviço</span>
                    <span className="resumo-valor">📋 {selecionados.servico.nome}</span>
                  </div>
                  <div className="resumo-item">
                    <span className="resumo-label">Data</span>
                    <span className="resumo-valor">
                      📅 {new Date(selecionados.data + 'T12:00:00').toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  <div className="resumo-item">
                    <span className="resumo-label">Horário</span>
                    <span className="resumo-valor">🕐 {selecionados.horario}</span>
                  </div>
                  <div className="resumo-item">
                    <span className="resumo-label">Valor</span>
                    <span className="resumo-valor destaque">
                      💰 R$ {Number(selecionados.servico.preco).toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>

                {selecionados.observacoes && (
                  <div className="resumo-obs">
                    <span className="resumo-label">Observações</span>
                    <span className="resumo-valor">📝 {selecionados.observacoes}</span>
                  </div>
                )}

                <div className="resumo-btns">
                  <button className="resumo-btn-voltar" onClick={handleVoltar}>
                    ← Alterar
                  </button>
                  <button
                    className="confirmar-btn"
                    onClick={() => handleSubmit(false)}
                    disabled={loading}
                  >
                    {loading ? (
                      <span className="btn-loading">
                        <span className="btn-spinner"></span> Agendando...
                      </span>
                    ) : '✅ Confirmar Agendamento'}
                  </button>
                </div>
              </div>
            </>
          )}
      </div>
    </div>
  )
}

export default Agendar