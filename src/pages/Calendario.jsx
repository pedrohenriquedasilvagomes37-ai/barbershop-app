import { useState, useEffect } from 'react'
import Calendar from 'react-calendar'
import 'react-calendar/dist/Calendar.css'
import { agendamentosAPIRealtime as agendamentosAPI } from '../services/api'
import { escutarEventosBarbearia } from '../services/realtime'
import { useAuth } from '../context/AuthContext'
import './Calendario.css'

const Calendario = () => {
  const [dataSelecionada, setDataSelecionada] = useState(new Date())
  const [agendamentos, setAgendamentos] = useState([])
  const [agendamentosData, setAgendamentosData] = useState([])
  const [loading, setLoading] = useState(true)

  const { user } = useAuth()

  useEffect(() => {
    fetchAgendamentos()

    // ⚡ FIRESTORE: Tempo real
    let unsubscribe = () => {}
    if (user?.barbeariaId) {
      unsubscribe = escutarEventosBarbearia(user.barbeariaId, () => {
        console.log('🔔 Calendário atualizando...')
        fetchAgendamentos()
      })
    }

    // Backup
    const backup = setInterval(fetchAgendamentos, 60000)

    return () => {
      clearInterval(backup)
      unsubscribe()
    }
  }, [user])

  useEffect(() => {
    const dataStr = formatDateStr(dataSelecionada)
    const filtrados = agendamentos.filter(a => a.data === dataStr)
    setAgendamentosData(filtrados)
  }, [dataSelecionada, agendamentos])

  const fetchAgendamentos = async () => {
    try {
      const result = await agendamentosAPI.todos()
      if (result.sucesso) setAgendamentos(result.dados)
    } catch (err) {
      console.error('Erro:', err)
    } finally {
      setLoading(false)
    }
  }

  const formatDateStr = (date) => {
    const d = new Date(date)
    const ano = d.getFullYear()
    const mes = String(d.getMonth() + 1).padStart(2, '0')
    const dia = String(d.getDate()).padStart(2, '0')
    return `${ano}-${mes}-${dia}`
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

  const formatPreco = (preco) => {
    const num = Number(preco)
    if (isNaN(num)) return '0,00'
    return num.toFixed(2).replace('.', ',')
  }

  const contarAgendamentos = (date) => {
    const dataStr = formatDateStr(date)
    return agendamentos.filter(a => a.data === dataStr).length
  }

  const tileContent = ({ date, view }) => {
    if (view !== 'month') return null
    const count = contarAgendamentos(date)
    if (count === 0) return null

    return (
      <div className="tile-badge">
        {count > 9 ? '9+' : count}
      </div>
    )
  }

  const tileClassName = ({ date, view }) => {
    if (view !== 'month') return ''
    const dataStr = formatDateStr(date)
    const hoje = formatDateStr(new Date())

    const classes = []

    if (dataStr === hoje) classes.push('dia-hoje')

    const agendsDia = agendamentos.filter(a => a.data === dataStr)
    if (agendsDia.length > 0) {
      const temPendente = agendsDia.some(a => a.status === 'pendente')
      const temConfirmado = agendsDia.some(a => a.status === 'confirmado')

      if (temPendente) classes.push('dia-pendente')
      else if (temConfirmado) classes.push('dia-confirmado')
      else classes.push('dia-com-agendamentos')
    }

    return classes.join(' ')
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

  const atualizarStatus = async (id, status) => {
    try {
      await agendamentosAPI.atualizarStatus({ id, status })
      // Atualização vem pelo Firestore
    } catch (err) {
      alert('Erro ao atualizar.')
    }
  }

  const stats = {
    pendentes: agendamentos.filter(a => a.status === 'pendente').length,
    confirmados: agendamentos.filter(a => a.status === 'confirmado').length,
    concluidos: agendamentos.filter(a => a.status === 'concluido').length,
  }

  if (loading) return (
    <div className="loading-page">
      <div className="spinner"></div>
      <p>Carregando calendário...</p>
    </div>
  )

  return (
    <div className="calendario-page">
      <h1>🗓️ Calendário <span className="realtime-badge">⚡ Tempo Real</span></h1>

      <div className="calendario-legenda">
        <div className="legenda-item">
          <span className="legenda-dot pendente"></span>
          <span>Pendente ({stats.pendentes})</span>
        </div>
        <div className="legenda-item">
          <span className="legenda-dot confirmado"></span>
          <span>Confirmado ({stats.confirmados})</span>
        </div>
        <div className="legenda-item">
          <span className="legenda-dot concluido"></span>
          <span>Concluído ({stats.concluidos})</span>
        </div>
      </div>

      <div className="calendario-layout">

        <div className="calendario-wrapper">
          <Calendar
            onChange={setDataSelecionada}
            value={dataSelecionada}
            tileContent={tileContent}
            tileClassName={tileClassName}
            locale="pt-BR"
            minDetail="month"
          />
        </div>

        <div className="calendario-detalhes">
          <div className="detalhes-header">
            <h3>
              📅 {dataSelecionada.toLocaleDateString('pt-BR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long'
              })}
            </h3>
            <span className="detalhes-count">
              {agendamentosData.length} agendamento{agendamentosData.length !== 1 ? 's' : ''}
            </span>
          </div>

          {agendamentosData.length === 0 ? (
            <div className="detalhes-vazio">
              <span>📭</span>
              <p>Nenhum agendamento neste dia.</p>
            </div>
          ) : (
            <div className="detalhes-lista">
              {agendamentosData
                .sort((a, b) => formatHorario(a.horario).localeCompare(formatHorario(b.horario)))
                .map(a => {
                  const statusInfo = getStatusInfo(a.status)
                  return (
                    <div key={a.id} className={`detalhe-item ${statusInfo.classe}`}>
                      <div className="detalhe-horario">{formatHorario(a.horario)}</div>
                      <div className="detalhe-info">
                        <div className="detalhe-cliente">
                          <strong>{a.clienteNome}</strong>
                          <span>{a.clienteTelefone}</span>
                        </div>
                        <div className="detalhe-servico">
                          <span>✂️ {a.servicoNome}</span>
                          <span>💈 {a.barbeiroNome}</span>
                          <span className="detalhe-preco">
                            R$ {formatPreco(a.servicoPreco)}
                          </span>
                        </div>
                      </div>
                      <div className="detalhe-status">
                        <span className={`status-badge ${statusInfo.classe}`}>
                          {statusInfo.emoji} {statusInfo.label}
                        </span>
                        <div className="detalhe-acoes">
                          {a.status === 'pendente' && (
                            <>
                              <button
                                className="acao-btn confirmar"
                                onClick={() => atualizarStatus(a.id, 'confirmado')}
                                title="Confirmar"
                              >✅</button>
                              <button
                                className="acao-btn cancelar"
                                onClick={() => atualizarStatus(a.id, 'cancelado')}
                                title="Cancelar"
                              >❌</button>
                            </>
                          )}
                          {a.status === 'confirmado' && (
                            <button
                              className="acao-btn concluir"
                              onClick={() => atualizarStatus(a.id, 'concluido')}
                              title="Concluir"
                            >🏆</button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Calendario