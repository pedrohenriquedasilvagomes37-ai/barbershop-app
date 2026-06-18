import { useState, useEffect } from 'react'
import { agendamentosAPIRealtime as agendamentosAPI } from '../services/api'
import { escutarEventosCliente } from '../services/realtime'
import { useAuth } from '../context/AuthContext'
import { notificar } from '../utils/notificacoes'
import './MeusAgendamentos.css'

const MeusAgendamentos = () => {
  const [agendamentos, setAgendamentos] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtro, setFiltro] = useState('todos')

  // Modal de reagendamento
  const [reagendarModal, setReagendarModal] = useState(null)
  const [novaData, setNovaData] = useState('')
  const [novoHorario, setNovoHorario] = useState('')
  const [horariosDisp, setHorariosDisp] = useState([])
  const [loadingHorarios, setLoadingHorarios] = useState(false)
  const [salvandoReagendar, setSalvandoReagendar] = useState(false)
  const [erroReagendar, setErroReagendar] = useState('')

  const { user } = useAuth()

  useEffect(() => {
    fetchAgendamentos()

    // ⚡ FIRESTORE: Escuta eventos em TEMPO REAL
    let unsubscribe = () => {}
    if (user?.id) {
      unsubscribe = escutarEventosCliente(user.id, (evento) => {
        console.log('🔔 Evento recebido:', evento)

        if (evento.tipo === 'cancelamento') {
          notificar('❌ Agendamento Cancelado', 'A barbearia cancelou seu agendamento')
        } else if (evento.tipo === 'status_alterado') {
          const status = evento.dados.novoStatus
          if (status === 'confirmado') {
            notificar('✅ Agendamento Confirmado!', `${evento.dados.servicoNome} foi confirmado`)
          } else if (status === 'concluido') {
            notificar('🏆 Serviço Concluído!', 'Obrigado pela preferência!')
          } else if (status === 'cancelado') {
            notificar('❌ Cancelado', 'Agendamento cancelado pela barbearia')
          }
        }

        // Atualiza a lista
        fetchAgendamentos()
      })
    }

    // Backup polling
    const backup = setInterval(fetchAgendamentos, 30000)

    return () => {
      clearInterval(backup)
      unsubscribe()
    }
  }, [user])

  const fetchAgendamentos = async () => {
    try {
      const result = await agendamentosAPI.meus()
      if (result.sucesso) setAgendamentos(result.dados)
    } catch (err) {
      console.error('Erro:', err)
    } finally {
      setLoading(false)
    }
  }

  const cancelar = async (id) => {
    if (!window.confirm('Tem certeza que deseja cancelar este agendamento?')) return
    try {
      const result = await agendamentosAPI.cancelar(id)
      if (result.sucesso) {
        notificar('✅ Cancelado', 'Agendamento cancelado com sucesso')
      } else {
        alert(result.message)
      }
    } catch (err) {
      alert('Erro ao cancelar.')
    }
  }

  const abrirReagendar = (ag) => {
    setReagendarModal(ag)
    setNovaData('')
    setNovoHorario('')
    setHorariosDisp([])
    setErroReagendar('')
  }

  const fecharReagendar = () => {
    setReagendarModal(null)
    setNovaData('')
    setNovoHorario('')
    setHorariosDisp([])
    setErroReagendar('')
  }

  useEffect(() => {
    const buscarHorarios = async () => {
      if (reagendarModal && novaData) {
        setLoadingHorarios(true)
        setHorariosDisp([])
        setNovoHorario('')

        try {
          const result = await agendamentosAPI.horarios(
            reagendarModal.barbeiroId,
            novaData
          )
          if (result.sucesso) setHorariosDisp(result.dados)
        } catch (err) {
          console.error('Erro horários')
        } finally {
          setLoadingHorarios(false)
        }
      }
    }
    buscarHorarios()
  }, [novaData, reagendarModal])

  const confirmarReagendar = async (confirmarMultiplo = false) => {
  if (!novaData || !novoHorario) {
    setErroReagendar('Selecione data e horário.')
    return
  }

  setSalvandoReagendar(true)
  setErroReagendar('')

  try {
    const result = await agendamentosAPI.reagendar({
      id: reagendarModal.id,
      novaData,
      novoHorario,
      confirmarMultiplo: confirmarMultiplo // ✨ Novo
    })

    // ✨ Se precisa de confirmação
    if (result.precisaConfirmar) {
      const confirmou = window.confirm(
        '⚠️ ATENÇÃO!\n\n' +
        result.message + '\n\n' +
        'OK = Continuar mesmo assim\n' +
        'CANCELAR = Escolher outro horário'
      )

      if (confirmou) {
        return confirmarReagendar(true)
      } else {
        setSalvandoReagendar(false)
        return
      }
    }

    if (!result.sucesso) throw new Error(result.message)

    fecharReagendar()
    notificar('✅ Reagendado!', 'Agendamento reagendado com sucesso')
  } catch (err) {
    setErroReagendar(err.message || 'Erro ao reagendar.')
  } finally {
    setSalvandoReagendar(false)
  }
}

  const getStatusInfo = (status) => {
    const info = {
      pendente: { classe: 'status-pendente', emoji: '⏳', label: 'Pendente' },
      confirmado: { classe: 'status-confirmado', emoji: '✅', label: 'Confirmado' },
      cancelado: { classe: 'status-cancelado', emoji: '❌', label: 'Cancelado' },
      concluido: { classe: 'status-concluido', emoji: '🏆', label: 'Concluído' }
    }
    return info[status] || { classe: '', emoji: '❓', label: status }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('pt-BR')
  }

  const formatHorario = (horario) => {
    if (!horario) return '—'
    const str = String(horario)
    if (/^\d{1,2}:\d{2}$/.test(str)) return str
    try {
      const d = new Date(str)
      if (!isNaN(d.getTime())) {
        return String(d.getHours()).padStart(2, '0') + ':' +
               String(d.getMinutes()).padStart(2, '0')
      }
    } catch (e) {}
    return str
  }

  const filtrados = filtro === 'todos'
    ? agendamentos
    : agendamentos.filter(a => a.status === filtro)

  const hoje = new Date().toISOString().split('T')[0]

  if (loading) return (
    <div className="loading-page">
      <div className="spinner"></div>
      <p>Carregando seus agendamentos...</p>
    </div>
  )

  return (
    <div className="agendamentos-container">
      <h2>📋 Meus Agendamentos</h2>

      <div className="filtros">
        {['todos', 'pendente', 'confirmado', 'concluido', 'cancelado'].map(f => (
          <button
            key={f}
            className={`filtro-btn ${filtro === f ? 'ativo' : ''}`}
            onClick={() => setFiltro(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filtrados.length === 0 ? (
        <div className="sem-agendamentos">
          <span>📭</span>
          <p>Nenhum agendamento encontrado.</p>
        </div>
      ) : (
        <div className="agendamentos-grid">
          {filtrados.map(a => {
            const statusInfo = getStatusInfo(a.status)
            const podeAlterar = a.status === 'pendente' || a.status === 'confirmado'

            return (
              <div key={a.id} className="agendamento-card">
                <div className="agendamento-header">
                  <span className={`status-badge ${statusInfo.classe}`}>
                    {statusInfo.emoji} {statusInfo.label}
                  </span>
                  <span className="agendamento-data">{formatDate(a.data)}</span>
                </div>

                <div className="agendamento-info">
                  {a.barbeariaNome && (
                    <div className="info-row">
                      <span>💈</span>
                      <span><strong>{a.barbeariaNome}</strong></span>
                    </div>
                  )}
                  <div className="info-row">
                    <span>✂️</span>
                    <span><strong>{a.servicoNome}</strong></span>
                  </div>
                  <div className="info-row">
                    <span>👤</span>
                    <span>{a.barbeiroNome}</span>
                  </div>
                  <div className="info-row">
                    <span>🕐</span>
                    <span>{formatHorario(a.horario)}</span>
                  </div>
                  <div className="info-row">
                    <span>💰</span>
                    <span>R$ {Number(a.servicoPreco).toFixed(2).replace('.', ',')}</span>
                  </div>
                  {a.observacoes && (
                    <div className="info-row">
                      <span>📝</span>
                      <span>{a.observacoes}</span>
                    </div>
                  )}
                </div>

                {podeAlterar && (
                  <div className="agendamento-acoes">
                    <button
                      className="reagendar-btn"
                      onClick={() => abrirReagendar(a)}
                    >
                      🔄 Reagendar
                    </button>
                    <button
                      className="cancelar-btn"
                      onClick={() => cancelar(a.id)}
                    >
                      ❌ Cancelar
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* MODAL REAGENDAR */}
      {reagendarModal && (
        <div className="reagendar-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) fecharReagendar()
        }}>
          <div className="reagendar-modal">
            <button className="reagendar-fechar" onClick={fecharReagendar}>✕</button>

            <h3>🔄 Reagendar</h3>
            <p className="reagendar-info">
              Escolha nova data e horário para:<br />
              <strong>{reagendarModal.servicoNome}</strong> com <strong>{reagendarModal.barbeiroNome}</strong>
            </p>

            <div className="reagendar-atual">
              <span>Atual:</span>
              <strong>
                {formatDate(reagendarModal.data)} às {formatHorario(reagendarModal.horario)}
              </strong>
            </div>

            {erroReagendar && (
              <div className="reagendar-erro">⚠️ {erroReagendar}</div>
            )}

            <div className="form-group">
              <label>Nova data</label>
              <input
                type="date"
                min={hoje}
                value={novaData}
                onChange={(e) => setNovaData(e.target.value)}
              />
            </div>

            {novaData && (
              <div className="form-group">
                <label>Novo horário</label>
                {loadingHorarios ? (
                  <div className="loading-inline">
                    <div className="spinner-small"></div>
                    Carregando horários...
                  </div>
                ) : (
                  <div className="reagendar-horarios">
                    {horariosDisp.length > 0 ? (
                      horariosDisp.map(h => (
                        <button
                          key={h}
                          type="button"
                          className={`horario-btn ${novoHorario === h ? 'selected' : ''}`}
                          onClick={() => setNovoHorario(h)}
                        >
                          {h}
                        </button>
                      ))
                    ) : (
                      <p className="sem-horarios">😔 Sem horários disponíveis nesta data.</p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="reagendar-btns">
              <button className="btn-cancelar" onClick={fecharReagendar}>
                Cancelar
              </button>
              <button
                className="btn-confirmar"
                onClick={() => confirmarReagendar(false)}
                disabled={!novoHorario || salvandoReagendar}
              >
                {salvandoReagendar ? '⏳ Salvando...' : '✅ Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MeusAgendamentos