import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { agendamentosAPIRealtime as agendamentosAPI, whatsappAPI } from '../services/api'
import { escutarEventosBarbearia } from '../services/realtime'
import { useAuth } from '../context/AuthContext'
import {
  pedirPermissaoNotificacao,
  statusNotificacao,
  notificarNovoAgendamento,
  notificar,
  desbloquearAudio
} from '../utils/notificacoes'
import './MinhaAgenda.css'

const MinhaAgenda = () => {
  const [dados, setDados] = useState(null)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [horaAtual, setHoraAtual] = useState(new Date())
  const [permissaoNotif, setPermissaoNotif] = useState('default')
  const [audioAtivo, setAudioAtivo] = useState(false)

  const { user, isDono } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    carregarAgenda()
    setPermissaoNotif(statusNotificacao())
    setAudioAtivo(localStorage.getItem('audio_desbloqueado') === 'true')

    // Atualizar relógio
    const interval = setInterval(() => {
      setHoraAtual(new Date())
    }, 60000)

    // ⚡ FIRESTORE: Escuta eventos em TEMPO REAL
    let unsubscribe = () => {}
    if (user?.barbeariaId) {
      unsubscribe = escutarEventosBarbearia(user.barbeariaId, (evento) => {
        console.log('🔔 Evento recebido:', evento)

        // Notifica novo agendamento
        if (evento.tipo === 'novo_agendamento') {
          notificarNovoAgendamento(evento.dados)
        } else if (evento.tipo === 'cancelamento') {
          notificar('❌ Agendamento Cancelado', `${evento.dados.clienteNome} cancelou`)
        } else if (evento.tipo === 'reagendamento') {
          notificar('🔄 Reagendamento', `${evento.dados.clienteNome} reagendou`)
        }

        // Recarrega a agenda
        carregarAgenda()
      })
    }

    // Backup: polling de 30s
    const backup = setInterval(carregarAgenda, 30000)

    return () => {
      clearInterval(interval)
      clearInterval(backup)
      unsubscribe()
    }
  }, [user])

  // Detectar clique do usuário para desbloquear áudio
  useEffect(() => {
    const handleClickDesbloquear = () => {
      if (!audioAtivo) {
        desbloquearAudio()
        localStorage.setItem('audio_desbloqueado', 'true')
        setAudioAtivo(true)
      }
    }

    document.addEventListener('click', handleClickDesbloquear, { once: true })
    return () => document.removeEventListener('click', handleClickDesbloquear)
  }, [audioAtivo])

  const carregarAgenda = async () => {
    try {
      const result = await agendamentosAPI.hoje()
      if (result.sucesso) {
        setDados(result.dados)
      } else {
        setErro(result.message)
      }
    } catch (err) {
      setErro('Erro ao carregar agenda')
    } finally {
      setLoading(false)
    }
  }

  const ativarNotificacoes = async () => {
    desbloquearAudio()
    localStorage.setItem('audio_desbloqueado', 'true')
    setAudioAtivo(true)

    const ok = await pedirPermissaoNotificacao()
    if (ok) {
      setPermissaoNotif('granted')
      notificar('🎉 Notificações ativadas!', 'Você será avisado em tempo real!')
    } else {
      alert('Você precisa permitir notificações nas configurações do navegador.')
    }
  }

  const testarSom = () => {
    desbloquearAudio()
    localStorage.setItem('audio_desbloqueado', 'true')
    setAudioAtivo(true)
    setTimeout(() => {
      notificarNovoAgendamento({
        id: 'teste',
        clienteNome: 'Cliente Teste',
        servicoNome: 'Corte de Cabelo',
        horario: '14:00'
      })
    }, 100)
  }

  const atualizarStatus = async (id, status) => {
    try {
      await agendamentosAPI.atualizarStatus({ id, status })
      // Atualização será disparada pelo Firestore
    } catch (err) {
      alert('Erro ao atualizar.')
    }
  }

  const abrirWhatsApp = (telefone, nome, servico, horario) => {
    const mensagem = `Olá ${nome}! 👋\n\nFalando da barbearia sobre seu agendamento de hoje às ${horario} para ${servico}. 💈`
    const url = whatsappAPI.abrirCliente(telefone, mensagem)
    if (url) {
      window.open(url, '_blank')
    } else {
      alert('Telefone inválido!')
    }
  }

  const saudacao = () => {
    const h = horaAtual.getHours()
    if (h < 12) return '☀️ Bom dia'
    if (h < 18) return '🌤️ Boa tarde'
    return '🌙 Boa noite'
  }

  const formatHora = () => {
    return horaAtual.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatData = () => {
    return horaAtual.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    })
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

  const getStatusInfo = (status) => {
    const info = {
      pendente: { classe: 'pendente', emoji: '⏳', label: 'Pendente' },
      confirmado: { classe: 'confirmado', emoji: '✅', label: 'Confirmado' },
      cancelado: { classe: 'cancelado', emoji: '❌', label: 'Cancelado' },
      concluido: { classe: 'concluido', emoji: '🏆', label: 'Concluído' }
    }
    return info[status] || { classe: '', emoji: '❓', label: status }
  }

  if (loading) return (
    <div className="loading-page">
      <div className="spinner"></div>
      <p>Carregando sua agenda...</p>
    </div>
  )

  if (erro) {
    return (
      <div className="minha-agenda-erro">
        <span>⚠️</span>
        <h2>Ops!</h2>
        <p>{erro}</p>
        <button onClick={carregarAgenda}>Tentar novamente</button>
      </div>
    )
  }

  return (
    <div className="minha-agenda-page">

      <div className="agenda-header">
        <div className="agenda-saudacao">
          <h1>{saudacao()}, {user?.nome.split(' ')[0]}! 👋</h1>
          <p className="agenda-data">{formatData()}</p>
        </div>
        <div className="agenda-hora">
          <span className="hora-numero">{formatHora()}</span>
          <span className="hora-label">Agora</span>
        </div>
      </div>

      {/* BANNERS DE NOTIFICAÇÃO */}
      {permissaoNotif === 'default' && (
        <div className="notif-banner">
          <span>🔔 <strong>Ative as notificações</strong> para receber novos agendamentos em tempo real!</span>
          <button onClick={ativarNotificacoes}>Ativar</button>
        </div>
      )}

      {permissaoNotif === 'granted' && (
        <div className="notif-banner sucesso">
          <span>⚡ Tempo real ativo! Sincronização instantânea.</span>
          <button onClick={testarSom}>🔊 Testar som</button>
        </div>
      )}

      {permissaoNotif === 'denied' && (
        <div className="notif-banner aviso">
          <span>⚠️ Notificações bloqueadas. Ative nas configurações do navegador.</span>
        </div>
      )}

      {/* AVISO PLANO */}
      {isDono && user?.planoVencimento && (() => {
        const venc = new Date(user.planoVencimento)
        const hoje = new Date()
        const diff = Math.ceil((venc - hoje) / (1000 * 60 * 60 * 24))

        if (diff <= 7 && diff > 0) {
          return (
            <div className="plano-aviso">
              <span>⚠️ Seu plano vence em <strong>{diff} dia{diff !== 1 ? 's' : ''}</strong></span>
              <button onClick={() => navigate('/planos')}>Renovar</button>
            </div>
          )
        }
        if (diff <= 0) {
          return (
            <div className="plano-aviso urgente">
              <span>🚨 Seu plano <strong>vence hoje</strong>!</span>
              <button onClick={() => navigate('/planos')}>Renovar urgente</button>
            </div>
          )
        }
        return null
      })()}

      <div className="agenda-cards">
        <div className="agenda-card total">
          <div className="card-icon">📅</div>
          <div className="card-info">
            <div className="card-numero">{dados?.total || 0}</div>
            <div className="card-label">Total Hoje</div>
          </div>
        </div>

        <div className="agenda-card concluidos">
          <div className="card-icon">✅</div>
          <div className="card-info">
            <div className="card-numero">{dados?.concluidos || 0}</div>
            <div className="card-label">Concluídos</div>
          </div>
        </div>

        <div className="agenda-card pendentes">
          <div className="card-icon">⏳</div>
          <div className="card-info">
            <div className="card-numero">{dados?.pendentes || 0}</div>
            <div className="card-label">Pendentes</div>
          </div>
        </div>

        <div className="agenda-card faturamento">
          <div className="card-icon">💰</div>
          <div className="card-info">
            <div className="card-numero">
              R$ {formatPreco(dados?.faturamentoConcluido || 0)}
            </div>
            <div className="card-label">
              Recebido
              <span className="card-sub">
                de R$ {formatPreco(dados?.faturamentoPrevisto || 0)} previsto
              </span>
            </div>
          </div>
        </div>
      </div>

      {dados?.proximo && (
        <div className="proximo-card">
          <div className="proximo-badge">⏰ PRÓXIMO</div>
          <div className="proximo-info">
            <div className="proximo-horario">{formatHorario(dados.proximo.horario)}</div>
            <div className="proximo-cliente">
              <strong>{dados.proximo.clienteNome}</strong>
              <span>{dados.proximo.servicoNome}</span>
            </div>
          </div>
          <button
            className="proximo-whatsapp"
            onClick={() => abrirWhatsApp(
              dados.proximo.clienteTelefone,
              dados.proximo.clienteNome,
              dados.proximo.servicoNome,
              formatHorario(dados.proximo.horario)
            )}
            title="WhatsApp do cliente"
          >
            💬
          </button>
        </div>
      )}

      <div className="agenda-lista">
        <div className="lista-header">
          <h3>📋 Agendamentos de Hoje</h3>
          <button className="lista-refresh" onClick={carregarAgenda} title="Atualizar">
            🔄
          </button>
        </div>

        {!dados?.agendamentos || dados.agendamentos.length === 0 ? (
          <div className="agenda-vazia">
            <span>🎉</span>
            <p>Você não tem agendamentos hoje!</p>
            <p className="vazia-sub">Aproveite o dia.</p>
          </div>
        ) : (
          <div className="agenda-items">
            {dados.agendamentos.map(a => {
              const statusInfo = getStatusInfo(a.status)
              const horarioFormatado = formatHorario(a.horario)
              const passou = horarioFormatado < formatHora() && a.status !== 'concluido'

              return (
                <div
                  key={a.id}
                  className={`agenda-item ${statusInfo.classe} ${passou ? 'passou' : ''}`}
                >
                  <div className="item-horario">
                    <span className="horario-num">{horarioFormatado}</span>
                    <span className={`item-status ${statusInfo.classe}`}>
                      {statusInfo.emoji}
                    </span>
                  </div>

                  <div className="item-info">
                    <div className="item-cliente">
                      <strong>{a.clienteNome}</strong>
                      <span className="item-telefone">📱 {a.clienteTelefone}</span>
                    </div>
                    <div className="item-detalhes">
                      <span className="item-servico">✂️ {a.servicoNome}</span>
                      <span className="item-preco">
                        💰 R$ {formatPreco(a.servicoPreco)}
                      </span>
                    </div>
                    {a.observacoes && (
                      <div className="item-obs">📝 {a.observacoes}</div>
                    )}
                  </div>

                  <div className="item-acoes">
                    <button
                      className="acao-whatsapp"
                      onClick={() => abrirWhatsApp(
                        a.clienteTelefone, a.clienteNome,
                        a.servicoNome, horarioFormatado
                      )}
                      title="WhatsApp"
                    >
                      💬
                    </button>

                    {a.status === 'pendente' && (
                      <>
                        <button
                          className="acao-confirmar"
                          onClick={() => atualizarStatus(a.id, 'confirmado')}
                          title="Confirmar"
                        >
                          ✅
                        </button>
                        <button
                          className="acao-cancelar"
                          onClick={() => {
                            if (window.confirm('Cancelar este agendamento?')) {
                              atualizarStatus(a.id, 'cancelado')
                            }
                          }}
                          title="Cancelar"
                        >
                          ❌
                        </button>
                      </>
                    )}

                    {a.status === 'confirmado' && (
                      <button
                        className="acao-concluir"
                        onClick={() => atualizarStatus(a.id, 'concluido')}
                        title="Concluir"
                      >
                        🏆
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="agenda-atalhos">
        <button onClick={() => navigate('/calendario')}>🗓️ Calendário</button>
        <button onClick={() => navigate('/dashboard')}>📊 Dashboard</button>
        {isDono && (
          <button onClick={() => navigate('/gerenciar')}>⚙️ Gerenciar</button>
        )}
      </div>

    </div>
  )
}

export default MinhaAgenda