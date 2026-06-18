import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, ArcElement,
  Title, Tooltip, Legend,
  Filler
} from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import { dashboardAPI, agendamentosAPIRealtime as agendamentosAPI, whatsappAPI } from '../services/api'
import { escutarEventosBarbearia } from '../services/realtime'
import { useAuth } from '../context/AuthContext'
import './Dashboard.css'

ChartJS.register(
  CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, ArcElement,
  Title, Tooltip, Legend,
  Filler
)

const Dashboard = () => {
  const [resumo, setResumo] = useState(null)
  const [financeiro, setFinanceiro] = useState(null)
  const [servicos, setServicos] = useState([])
  const [barbeiros, setBarbeiros] = useState([])
  const [agendamentos, setAgendamentos] = useState([])
  const [periodo, setPeriodo] = useState('mes')
  const [abaGrafico, setAbaGrafico] = useState('financeiro')
  const [loading, setLoading] = useState(true)
  const [exportando, setExportando] = useState(false)
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState(new Date())

  const { user, isDono } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    fetchResumo()
    fetchAgendamentos()
  }, [])

  useEffect(() => {
    fetchGraficos()
  }, [periodo])

  // ⚡ FIRESTORE: Atualização em tempo real
  useEffect(() => {
    if (!user?.barbeariaId) return

    const unsubscribe = escutarEventosBarbearia(user.barbeariaId, (evento) => {
      console.log('🔔 Dashboard recebeu evento:', evento)

      // Atualiza tudo automaticamente
      fetchResumo()
      fetchAgendamentos()
      fetchGraficos()
      setUltimaAtualizacao(new Date())
    })

    return () => unsubscribe()
  }, [user])

  // Backup polling
  useEffect(() => {
    const backup = setInterval(() => {
      fetchResumo()
      fetchAgendamentos()
      fetchGraficos()
    }, 60000)

    return () => clearInterval(backup)
  }, [periodo])

  const fetchResumo = async () => {
    try {
      const result = await dashboardAPI.resumo()
      if (result.sucesso) setResumo(result.dados)
    } catch (err) {
      console.error('Erro:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchAgendamentos = async () => {
    try {
      const result = await agendamentosAPI.todos()
      if (result.sucesso) setAgendamentos(result.dados)
    } catch (err) {
      console.error('Erro:', err)
    }
  }

  const fetchGraficos = async () => {
    try {
      const [finResult, srvResult, brbResult] = await Promise.all([
        dashboardAPI.financeiro(periodo),
        dashboardAPI.servicos(periodo),
        dashboardAPI.barbeiros(periodo)
      ])
      if (finResult.sucesso) setFinanceiro(finResult.dados)
      if (srvResult.sucesso) setServicos(srvResult.dados)
      if (brbResult.sucesso) setBarbeiros(brbResult.dados)
    } catch (err) {
      console.error('Erro:', err)
    }
  }

  const atualizarStatus = async (id, status) => {
    try {
      await agendamentosAPI.atualizarStatus({ id, status })
      // Atualização vem pelo Firestore
    } catch (err) {
      alert('Erro ao atualizar.')
    }
  }

  const abrirWhatsApp = (telefone, nome) => {
    const url = whatsappAPI.abrirCliente(
      telefone,
      `Olá ${nome}! 👋 Falando da barbearia.`
    )
    if (url) window.open(url, '_blank')
    else alert('Telefone inválido!')
  }

  const handleExportarCSV = async () => {
    setExportando(true)
    try {
      const result = await dashboardAPI.exportarCSV(periodo)
      if (!result.sucesso) {
        alert('Erro: ' + result.message)
        return
      }

      const blob = new Blob(['\ufeff' + result.csv], {
        type: 'text/csv;charset=utf-8;'
      })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)

      const dataAtual = new Date().toISOString().split('T')[0]
      link.setAttribute('download', `relatorio_${periodo}_${dataAtual}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      alert(`✅ ${result.totalRegistros} registros exportados!`)
    } catch (err) {
      alert('Erro ao exportar CSV.')
    } finally {
      setExportando(false)
    }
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

  const formatCurrency = (val) => {
    const num = Number(val)
    if (isNaN(num)) return 'R$ 0,00'
    return `R$ ${num.toFixed(2).replace('.', ',')}`
  }

  const diasVencimento = () => {
    if (!user?.planoVencimento) return null
    const venc = new Date(user.planoVencimento)
    const hoje = new Date()
    return Math.ceil((venc - hoje) / (1000 * 60 * 60 * 24))
  }

  const dias = diasVencimento()

  const dadosFinanceiro = {
    labels: financeiro?.detalhado?.map(d => formatDate(d.data)) || [],
    datasets: [{
      label: 'Faturamento (R$)',
      data: financeiro?.detalhado?.map(d => d.total) || [],
      backgroundColor: 'rgba(233,69,96,0.2)',
      borderColor: '#e94560',
      borderWidth: 2,
      fill: true,
      tension: 0.4
    }]
  }

  const dadosServicos = {
    labels: servicos.map(s => s.nome),
    datasets: [{
      label: 'Quantidade',
      data: servicos.map(s => s.quantidade),
      backgroundColor: [
        '#e94560', '#4CAF50', '#2196F3',
        '#FF9800', '#9C27B0', '#00BCD4'
      ]
    }]
  }

  const dadosBarbeiros = {
    labels: barbeiros.map(b => b.nome),
    datasets: [{
      label: 'Faturamento (R$)',
      data: barbeiros.map(b => b.total),
      backgroundColor: 'rgba(233,69,96,0.7)',
      borderRadius: 8
    }]
  }

  const chartOptions = {
    responsive: true,
    plugins: { legend: { position: 'top' } },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.05)' }
      },
      x: { grid: { display: false } }
    }
  }

  if (loading) return (
    <div className="loading-page">
      <div className="spinner"></div>
      <p>Carregando dashboard...</p>
    </div>
  )

  return (
    <div className="dashboard-page">

      <div className="dashboard-header">
        <div>
          <h1>📊 Dashboard <span className="realtime-badge">⚡ Tempo Real</span></h1>
          {isDono && user?.plano && (
            <div className="plano-info">
              <span>Plano: <strong>{user.plano}</strong></span>
              {user.planoVencimento && (
                <span className={dias <= 7 ? 'plano-vencendo' : ''}>
                  • Vence em: <strong>
                    {new Date(user.planoVencimento).toLocaleDateString('pt-BR')}
                  </strong>
                  {dias !== null && dias <= 7 && dias > 0 && (
                    <span className="plano-aviso-text"> ({dias} dia{dias !== 1 ? 's' : ''}!)</span>
                  )}
                </span>
              )}
            </div>
          )}
        </div>

        {isDono && dias !== null && dias <= 7 && (
          <button
            className="btn-renovar"
            onClick={() => navigate('/planos')}
          >
            🔄 Renovar Plano
          </button>
        )}
      </div>

      {/* CARDS RESUMO */}
{resumo && (
  <div className="resumo-cards">
    {[
      {
        label: 'Agendamentos Hoje',
        valor: resumo.agendamentosHoje,
        emoji: '📅',
        cor: '#3b5bdb',
        sub: resumo.confirmadosHoje + ' confirmados'
      },
      {
        label: 'Pendentes Hoje',
        valor: resumo.pendentesHoje,
        emoji: '⏳',
        cor: '#f59f00',
        sub: 'aguardando confirmação'
      },
      {
        label: 'Total Agendamentos',
        valor: resumo.totalAgendamentos,
        emoji: '📋',
        cor: '#2f9e44',
        sub: resumo.totalClientes + ' clientes únicos'
      },
      {
        label: 'Faturamento Total',
        valor: formatCurrency(resumo.faturamentoTotal),
        emoji: '💰',
        cor: '#e94560',
        sub: resumo.concluidos + ' serviços concluídos'
      }
    ].map(card => (
      <div key={card.label} className="resumo-card-item" style={{ borderTop: `4px solid ${card.cor}` }}>
        <div className="resumo-card-emoji">{card.emoji}</div>
        <div className="resumo-card-valor">{card.valor}</div>
        <div className="resumo-card-label">
          {card.label}
          {card.sub && <span className="resumo-card-sub">{card.sub}</span>}
        </div>
      </div>
    ))}
  </div>
)}

      {/* GRÁFICOS */}
      <div className="graficos-section">
        <div className="graficos-header">
          <div className="graficos-abas">
            {[
              { id: 'financeiro', label: '💰 Financeiro' },
              { id: 'servicos', label: '✂️ Serviços' },
              { id: 'barbeiros', label: '💈 Barbeiros' }
            ].map(aba => (
              <button
                key={aba.id}
                className={`aba-btn ${abaGrafico === aba.id ? 'ativo' : ''}`}
                onClick={() => setAbaGrafico(aba.id)}
              >
                {aba.label}
              </button>
            ))}
          </div>

          <div className="graficos-acoes">
            <div className="periodo-select">
              {[
                { id: 'dia', label: 'Hoje' },
                { id: 'semana', label: 'Semana' },
                { id: 'mes', label: 'Mês' },
                { id: 'ano', label: 'Ano' }
              ].map(p => (
                <button
                  key={p.id}
                  className={`periodo-btn ${periodo === p.id ? 'ativo' : ''}`}
                  onClick={() => setPeriodo(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              className="btn-exportar"
              onClick={handleExportarCSV}
              disabled={exportando}
              title="Exportar CSV"
            >
              {exportando ? '⏳' : '📥'} Exportar CSV
            </button>
          </div>
        </div>

        <div className="grafico-container">
          {abaGrafico === 'financeiro' && (
            <div>
              <div className="grafico-stats">
                <div className="stat-item">
                  <span>Total no período</span>
                  <strong>{formatCurrency(financeiro?.totalPeriodo)}</strong>
                </div>
                <div className="stat-item">
                  <span>Serviços realizados</span>
                  <strong>{financeiro?.totalServicos || 0}</strong>
                </div>
                <div className="stat-item">
                  <span>Ticket médio</span>
                  <strong>{formatCurrency(financeiro?.mediaServico)}</strong>
                </div>
              </div>
              <div className="grafico-box">
                {financeiro?.detalhado?.length > 0 ? (
                  <Line data={dadosFinanceiro} options={chartOptions} />
                ) : (
                  <div className="sem-dados">📊 Sem dados no período selecionado</div>
                )}
              </div>
            </div>
          )}

          {abaGrafico === 'servicos' && (
            <div className="grafico-dois">
              <div className="grafico-box">
                {servicos.length > 0 ? (
                  <Doughnut
                    data={dadosServicos}
                    options={{ responsive: true, plugins: { legend: { position: 'right' } } }}
                  />
                ) : (
                  <div className="sem-dados">📊 Sem dados no período</div>
                )}
              </div>
              <div className="tabela-servicos">
                <h4>Ranking de Serviços</h4>
                {servicos.length > 0 ? servicos.map((s, i) => (
                  <div key={i} className="tabela-row">
                    <span className="tabela-pos">#{i + 1}</span>
                    <span className="tabela-nome">{s.nome}</span>
                    <span className="tabela-qtd">{s.quantidade}x</span>
                    <span className="tabela-total">{formatCurrency(s.total)}</span>
                  </div>
                )) : (
                  <p className="sem-dados">Sem dados</p>
                )}
              </div>
            </div>
          )}

          {abaGrafico === 'barbeiros' && (
            <div>
              <div className="grafico-box">
                {barbeiros.length > 0 ? (
                  <Bar data={dadosBarbeiros} options={chartOptions} />
                ) : (
                  <div className="sem-dados">📊 Sem dados no período</div>
                )}
              </div>
              <div className="tabela-servicos" style={{ marginTop: '1rem' }}>
                <h4>Ranking de Barbeiros</h4>
                {barbeiros.length > 0 ? barbeiros.map((b, i) => (
                  <div key={i} className="tabela-row">
                    <span className="tabela-pos">#{i + 1}</span>
                    <span className="tabela-nome">{b.nome}</span>
                    <span className="tabela-qtd">{b.quantidade} atend.</span>
                    <span className="tabela-total">{formatCurrency(b.total)}</span>
                  </div>
                )) : (
                  <p className="sem-dados">Sem dados</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TABELA AGENDAMENTOS */}
      <div className="agendamentos-section">
        <h3>📋 Agendamentos Recentes</h3>
        <div className="tabela-wrapper">
          <table className="tabela-agendamentos">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Serviço</th>
                <th>Barbeiro</th>
                <th>Data</th>
                <th>Hora</th>
                <th>Valor</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {agendamentos.slice(0, 20).map((a, i) => (
                <tr key={a.id} className={i % 2 === 0 ? 'par' : ''}>
                  <td>
                    <div className="cliente-nome">{a.clienteNome}</div>
                    <div className="cliente-tel">{a.clienteTelefone}</div>
                  </td>
                  <td>{a.servicoNome}</td>
                  <td>{a.barbeiroNome}</td>
                  <td>{formatDate(a.data)}</td>
                  <td>{formatHorario(a.horario)}</td>
                  <td className="valor-cell">{formatCurrency(a.servicoPreco)}</td>
                  <td>
                    <span className={`status-tag status-${a.status}`}>
                      {a.status}
                    </span>
                  </td>
                  <td>
                    <div className="acoes-cell">
                      <button
                        className="acao-btn whatsapp"
                        onClick={() => abrirWhatsApp(a.clienteTelefone, a.clienteNome)}
                        title="WhatsApp"
                      >
                        💬
                      </button>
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {agendamentos.length === 0 && (
            <div className="sem-dados">📭 Nenhum agendamento ainda.</div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard