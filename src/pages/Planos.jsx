import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { planosAPI, pagamentoAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './Planos.css'

const Planos = () => {
  const [planos, setPlanos] = useState([])
  const [historico, setHistorico] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingPix, setLoadingPix] = useState(false)
  const [pixData, setPixData] = useState(null)
  const [planoSelecionado, setPlanoSelecionado] = useState(null)
  const [pagamentoStatus, setPagamentoStatus] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [erro, setErro] = useState('')
  const [mostrarHistorico, setMostrarHistorico] = useState(false)

  const { user, isDono, isAdmin, atualizarUser } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const fetchData = async () => {
      try {
        const planosResult = await planosAPI.listar()
        if (planosResult.sucesso) setPlanos(planosResult.dados)

        if (isDono) {
          const histResult = await pagamentoAPI.historico()
          if (histResult.sucesso) setHistorico(histResult.dados)
        }
      } catch (err) {
        console.error('Erro')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [isDono])

  useEffect(() => {
    if (!pixData) return

    const interval = setInterval(async () => {
      try {
        const result = await pagamentoAPI.verificar(pixData.pagamentoId)

        if (result.sucesso && result.status === 'aprovado') {
          clearInterval(interval)
          setPagamentoStatus('aprovado')

          if (result.plano) {
            atualizarUser({
              plano: result.plano,
              planoAtivo: 'true',
              planoVencimento: result.vencimento
            })
          }

          const histResult = await pagamentoAPI.historico()
          if (histResult.sucesso) setHistorico(histResult.dados)

          setTimeout(() => navigate('/minha-agenda'), 3000)
        }
      } catch (err) {
        console.error('Erro ao verificar')
      }
    }, 5000)

    const timeout = setTimeout(() => {
      clearInterval(interval)
      if (pagamentoStatus !== 'aprovado') {
        setErro('QR Code expirado. Tente novamente.')
        setPixData(null)
        setPlanoSelecionado(null)
      }
    }, 30 * 60 * 1000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [pixData])

  const handleSelecionarPlano = async (plano) => {
    if (!user) {
      navigate('/cadastro-barbearia')
      return
    }

    if (user.role === 'cliente') {
      setErro('Apenas donos de barbearias podem assinar planos.')
      return
    }

    if (isAdmin && !isDono) {
      setErro('Apenas o dono da barbearia pode assinar planos.')
      return
    }

    setErro('')
    setLoadingPix(true)
    setPlanoSelecionado(plano)
    setPixData(null)
    setPagamentoStatus('')
    setCopiado(false)

    try {
      const result = await pagamentoAPI.gerarPix({
        planoId: plano.id,
        planoNome: plano.nome,
        valor: Number(plano.preco),
        meses: Number(plano.meses) || 1
      })

      if (!result.sucesso) throw new Error(result.message)
      setPixData(result)
    } catch (err) {
      setErro(err.message || 'Erro ao gerar PIX.')
      setPlanoSelecionado(null)
    } finally {
      setLoadingPix(false)
    }
  }

  const handleCopiarPix = () => {
    if (!pixData?.pixCopiaECola) return

    navigator.clipboard.writeText(pixData.pixCopiaECola)
      .then(() => {
        setCopiado(true)
        setTimeout(() => setCopiado(false), 3000)
      })
      .catch(() => {
        const input = document.createElement('textarea')
        input.value = pixData.pixCopiaECola
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
        setCopiado(true)
        setTimeout(() => setCopiado(false), 3000)
      })
  }

  const handleFecharPix = () => {
    if (pagamentoStatus === 'aprovado') return
    setPixData(null)
    setPlanoSelecionado(null)
    setPagamentoStatus('')
  }

  const handleVerificarManual = async () => {
    if (!pixData?.pagamentoId) return

    try {
      const result = await pagamentoAPI.verificar(pixData.pagamentoId)

      if (result.sucesso && result.status === 'aprovado') {
        setPagamentoStatus('aprovado')
        if (result.plano) {
          atualizarUser({
            plano: result.plano,
            planoAtivo: 'true',
            planoVencimento: result.vencimento
          })
        }
        setTimeout(() => navigate('/minha-agenda'), 3000)
      } else {
        setErro('Pagamento ainda não confirmado.')
        setTimeout(() => setErro(''), 5000)
      }
    } catch (err) {
      setErro('Erro ao verificar.')
    }
  }

  const getRecursos = (recursosStr) => {
    if (!recursosStr) return []
    return String(recursosStr).split('|')
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('pt-BR')
  }

  const formatPreco = (val) => {
    return Number(val).toFixed(2).replace('.', ',')
  }

  const getStatusPagamento = (status) => {
    const info = {
      aprovado: { cor: '#2f9e44', emoji: '✅', label: 'Aprovado' },
      pendente: { cor: '#f59f00', emoji: '⏳', label: 'Pendente' },
      cancelado: { cor: '#d32f2f', emoji: '❌', label: 'Cancelado' }
    }
    return info[status] || { cor: '#888', emoji: '❓', label: status }
  }

  if (loading) return (
    <div className="loading-page">
      <div className="spinner"></div>
      <p>Carregando planos...</p>
    </div>
  )

  return (
    <div className="planos-page">

      {/* HERO */}
      <div className="planos-hero">
        <h1>💈 Planos para sua Barbearia</h1>
        <p>Escolha o plano ideal e economize com pagamentos por período!</p>
        <div className="planos-badge">✅ 7 dias grátis para testar</div>

        {user && isDono && user.plano && (
          <div className="plano-atual-info">
            <span>Seu plano: <strong>{user.plano}</strong></span>
            {user.planoVencimento && (
              <span> • Vence em: <strong>
                {new Date(user.planoVencimento).toLocaleDateString('pt-BR')}
              </strong></span>
            )}
          </div>
        )}
      </div>

      <div className="planos-container">

        {erro && <div className="planos-erro">⚠️ {erro}</div>}

        {/* HISTÓRICO */}
        {isDono && historico.length > 0 && (
          <div className="historico-toggle-area">
            <button
              className="historico-toggle"
              onClick={() => setMostrarHistorico(!mostrarHistorico)}
            >
              📊 {mostrarHistorico ? 'Ocultar' : 'Ver'} Histórico de Pagamentos ({historico.length})
            </button>
          </div>
        )}

        {mostrarHistorico && isDono && (
          <div className="historico-section">
            <h3>📋 Histórico de Pagamentos</h3>
            <div className="historico-tabela-wrapper">
              <table className="historico-tabela">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Plano</th>
                    <th>Valor</th>
                    <th>Status</th>
                    <th>Vencimento</th>
                  </tr>
                </thead>
                <tbody>
                  {historico.map((p, i) => {
                    const statusInfo = getStatusPagamento(p.status)
                    return (
                      <tr key={p.id || i}>
                        <td>{formatDate(p.dataCriacao)}</td>
                        <td><strong>{p.planoNome}</strong></td>
                        <td className="valor-cell">
                          R$ {formatPreco(p.valor)}
                        </td>
                        <td>
                          <span
                            className="hist-status"
                            style={{
                              background: statusInfo.cor + '20',
                              color: statusInfo.cor
                            }}
                          >
                            {statusInfo.emoji} {statusInfo.label}
                          </span>
                        </td>
                        <td>{p.status === 'aprovado' ? formatDate(p.dataVencimento) : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL PIX */}
        {(loadingPix || pixData) && (
          <div className="pix-overlay" onClick={(e) => {
            if (e.target === e.currentTarget) handleFecharPix()
          }}>
            <div className="pix-modal">

              {loadingPix && !pixData && (
                <div className="pix-loading">
                  <div className="spinner"></div>
                  <p>Gerando seu PIX...</p>
                  <span>Conectando com Mercado Pago</span>
                </div>
              )}

              {pixData && pagamentoStatus !== 'aprovado' && (
                <>
                  <button className="pix-fechar" onClick={handleFecharPix}>✕</button>

                  <div className="pix-header">
                    <h3>💳 Pagar com PIX</h3>
                    <p>Plano <strong>{planoSelecionado?.nome}</strong></p>
                    {pixData.meses > 1 && (
                      <p className="pix-periodo">
                        🎁 Acesso por {pixData.meses} meses
                      </p>
                    )}
                    <div className="pix-valor">
                      R$ {formatPreco(pixData.valor)}
                    </div>
                  </div>

                  <div className="pix-qrcode">
                    {pixData.qrCodeBase64 ? (
                      <img
                        src={`data:image/png;base64,${pixData.qrCodeBase64}`}
                        alt="QR Code PIX"
                        className="qrcode-img"
                      />
                    ) : (
                      <div className="qrcode-placeholder">
                        <span>📱</span>
                        <p>Use o código abaixo</p>
                      </div>
                    )}
                  </div>

                  <div className="pix-instrucoes">
                    <div className="pix-passo">
                      <span className="passo-num">1</span>
                      <span>Abra o app do seu banco</span>
                    </div>
                    <div className="pix-passo">
                      <span className="passo-num">2</span>
                      <span>Escaneie o QR Code ou copie o código</span>
                    </div>
                    <div className="pix-passo">
                      <span className="passo-num">3</span>
                      <span>Confirme o pagamento</span>
                    </div>
                  </div>

                  {pixData.pixCopiaECola && (
                    <div className="pix-copiacola">
                      <label>PIX Copia e Cola</label>
                      <div className="pix-copiacola-box">
                        <input
                          type="text"
                          value={pixData.pixCopiaECola}
                          readOnly
                          className="pix-input"
                          onClick={handleCopiarPix}
                        />
                        <button
                          className={`pix-copiar-btn ${copiado ? 'copiado' : ''}`}
                          onClick={handleCopiarPix}
                        >
                          {copiado ? '✅ Copiado!' : '📋 Copiar'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pix-verificando">
                    <div className="verificando-dot"></div>
                    <span>Aguardando confirmação...</span>
                  </div>

                  <button
                    className="pix-verificar-btn"
                    onClick={handleVerificarManual}
                  >
                    🔄 Já paguei, verificar agora
                  </button>

                  <p className="pix-validade">⏱ QR Code válido por 30 minutos</p>
                </>
              )}

              {pagamentoStatus === 'aprovado' && (
                <div className="pix-aprovado">
                  <div className="aprovado-icon">✅</div>
                  <h3>Pagamento Confirmado!</h3>
                  <p>Plano <strong>{planoSelecionado?.nome}</strong> ativado!</p>
                  <p className="aprovado-detalhe">
                    Válido por {planoSelecionado?.meses || 1} mês{(planoSelecionado?.meses || 1) > 1 ? 'es' : ''}.
                  </p>
                  <span>Redirecionando...</span>
                  <div className="aprovado-spinner"></div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* CARDS DOS PLANOS */}
        <div className="planos-grid">
          {planos.map(plano => {
            const destaque = plano.destaque === true ||
              plano.destaque === 'TRUE' ||
              plano.destaque === 'true'
            const recursos = getRecursos(plano.recursos)
            const isPlanoAtual = user?.plano === plano.nome
            const meses = Number(plano.meses) || 1
            const precoMensal = Number(plano.precoMensalEquivalente || plano.preco)
            const economia = Number(plano.economia || 0)

            return (
              <div
                key={plano.id}
                className={`plano-card ${destaque ? 'destaque' : ''} ${isPlanoAtual ? 'atual' : ''}`}
              >
                {destaque && !isPlanoAtual && (
                  <div className="plano-badge-popular">⭐ Mais Popular</div>
                )}
                {isPlanoAtual && (
                  <div className="plano-badge-popular plano-badge-atual">
                    ✅ Seu Plano Atual
                  </div>
                )}

                {/* PERÍODO */}
                <div className="plano-periodo">
                  {plano.periodo || 'Mensal'}
                </div>

                <div className="plano-header">
                  <h2>{plano.nome}</h2>
                  <p>{plano.descricao}</p>

                  {/* PREÇO MENSAL EM DESTAQUE */}
                  <div className="plano-preco">
                    <span className="preco-cifrao">R$</span>
                    <span className="preco-valor">
                      {formatPreco(precoMensal)}
                    </span>
                    <span className="preco-periodo">/mês</span>
                  </div>

                  {/* PREÇO TOTAL E ECONOMIA */}
                  {meses > 1 && (
                    <div className="plano-preco-info">
                      <div className="preco-total">
                        💳 R$ {formatPreco(plano.preco)} por {meses} meses
                      </div>
                      {economia > 0 && (
                        <div className="preco-economia">
                          💰 Economize R$ {formatPreco(economia)}
                        </div>
                      )}
                    </div>
                  )}

                  {meses === 1 && (
                    <div className="plano-preco-info">
                      <div className="preco-total mensal">
                        🔄 Cobrança mensal
                      </div>
                    </div>
                  )}
                </div>

                <div className="plano-recursos">
                  {recursos.map((recurso, i) => (
                    <div key={i} className="plano-recurso">
                      <span className="recurso-check">✓</span>
                      <span>{recurso}</span>
                    </div>
                  ))}
                </div>

                <div className="plano-footer">
                  {user && isDono ? (
                    <button
                      className={`plano-btn ${destaque ? 'btn-destaque' : ''}`}
                      onClick={() => handleSelecionarPlano(plano)}
                      disabled={loadingPix}
                    >
                      {loadingPix && planoSelecionado?.id === plano.id
                        ? '⏳ Gerando PIX...'
                        : isPlanoAtual
                          ? '🔄 Renovar Plano'
                          : '💳 Assinar com PIX'
                      }
                    </button>
                  ) : user && isAdmin && !isDono ? (
                    <div className="plano-btn-info">
                      ✂️ Plano gerenciado pelo dono
                    </div>
                  ) : user && user.role === 'cliente' ? (
                    <div className="plano-btn-info">
                      👤 Disponível apenas para barbearias
                    </div>
                  ) : (
                    <Link
                      to="/cadastro-barbearia"
                      className={`plano-btn ${destaque ? 'btn-destaque' : ''}`}
                    >
                      Começar Agora
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <div className="planos-pix-info">
          <div className="pix-info-icon">⚡</div>
          <div>
            <h4>Pagamento via PIX — Mercado Pago</h4>
            <p>Rápido, seguro e sem taxas extras!</p>
          </div>
        </div>

        <div className="planos-faq">
          <h2>Perguntas Frequentes</h2>
          <div className="faq-grid">
            {[
              { q: 'Como funciona o pagamento?', r: 'Geramos um PIX dinâmico via Mercado Pago. Após o pagamento, seu plano é ativado pelo período escolhido.' },
              { q: 'Por que pagar trimestral/anual?', r: 'Você paga uma vez só e usa por mais tempo, sem se preocupar com renovação mensal. Além de economizar!' },
              { q: 'Posso cancelar?', r: 'Sim! Você pode cancelar a renovação quando quiser. O plano fica ativo até o vencimento.' },
              { q: 'Como funciona o período gratuito?', r: 'Você tem 7 dias para testar todas as funcionalidades sem pagar nada.' },
              { q: 'O plano renova automaticamente?', r: 'Não. Você recebe um aviso antes do vencimento para renovar.' },
              { q: 'Posso mudar de plano?', r: 'Sim! Você pode mudar para um plano superior a qualquer momento.' }
            ].map((item, i) => (
              <div key={i} className="faq-item">
                <h4>❓ {item.q}</h4>
                <p>{item.r}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}

export default Planos