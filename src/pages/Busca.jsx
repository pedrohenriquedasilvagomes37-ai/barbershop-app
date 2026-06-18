import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { barbeariasAPI } from '../services/api'
import './Busca.css'

const Busca = () => {
  const [barbearias, setBarbearias] = useState([])
  const [filtradas, setFiltradas] = useState([])
  const [busca, setBusca] = useState('')
  const [cidade, setCidade] = useState('')
  const [cidades, setCidades] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const fetchBarbearias = async () => {
      try {
        const result = await barbeariasAPI.listar()
        if (result.sucesso) {
          setBarbearias(result.dados)
          setFiltradas(result.dados)

          // Extrair cidades únicas
          const cidadesUnicas = [...new Set(
            result.dados
              .map(b => b.cidade)
              .filter(c => c && c.trim() !== '')
          )].sort()
          setCidades(cidadesUnicas)
        }
      } catch (err) {
        console.error('Erro:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchBarbearias()
  }, [])

  useEffect(() => {
    let resultado = barbearias

    if (busca.trim()) {
      resultado = resultado.filter(b =>
        b.nome.toLowerCase().includes(busca.toLowerCase()) ||
        b.cidade?.toLowerCase().includes(busca.toLowerCase()) ||
        b.bairro?.toLowerCase().includes(busca.toLowerCase())
      )
    }

    if (cidade) {
      resultado = resultado.filter(b =>
        b.cidade?.toLowerCase() === cidade.toLowerCase()
      )
    }

    setFiltradas(resultado)
  }, [busca, cidade, barbearias])

  const limparFiltros = () => {
    setBusca('')
    setCidade('')
  }

  const handleAgendar = (barbearia) => {
    navigate('/agendar', { state: { barbeariaSelecionada: barbearia } })
  }

  return (
    <div className="busca-page">

      {/* HERO BUSCA */}
      <div className="busca-hero">
        <h1>🔍 Encontre sua Barbearia</h1>
        <p>Busque por nome ou cidade e agende em segundos</p>

        <div className="busca-inputs">
          <div className="busca-input-wrapper">
            <span className="busca-input-icon">🔍</span>
            <input
              type="text"
              placeholder="Buscar por nome da barbearia..."
              value={busca}
              onChange={e => setBusca(e.target.value)}
              className="busca-input"
            />
            {busca && (
              <button
                className="busca-clear"
                onClick={() => setBusca('')}
              >✕</button>
            )}
          </div>

          <div className="busca-input-wrapper">
            <span className="busca-input-icon">📍</span>
            <select
              value={cidade}
              onChange={e => setCidade(e.target.value)}
              className="busca-select"
            >
              <option value="">Todas as cidades</option>
              {cidades.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* RESULTADOS */}
      <div className="busca-container">

        {/* HEADER RESULTADOS */}
        <div className="busca-header">
          <span className="busca-count">
            {loading ? 'Carregando...' : `${filtradas.length} barbearia${filtradas.length !== 1 ? 's' : ''} encontrada${filtradas.length !== 1 ? 's' : ''}`}
          </span>
          {(busca || cidade) && (
            <button className="busca-limpar" onClick={limparFiltros}>
              ✕ Limpar filtros
            </button>
          )}
        </div>

        {/* CARDS */}
        {loading ? (
          <div className="busca-loading">
            <div className="spinner"></div>
            <p>Buscando barbearias...</p>
          </div>
        ) : filtradas.length === 0 ? (
          <div className="busca-vazio">
            <span>😔</span>
            <p>Nenhuma barbearia encontrada.</p>
            <button onClick={limparFiltros}>Limpar filtros</button>
          </div>
        ) : (
          <div className="barbearias-grid">
            {filtradas.map(b => (
              <div key={b.id} className="barbearia-card">
                <div className="barbearia-card-header">
                  <div className="barbearia-avatar">
                    {b.logo ? (
                      <img src={b.logo} alt={b.nome} />
                    ) : (
                      <span>💈</span>
                    )}
                  </div>
                  <div className="barbearia-card-info">
                    <h3>{b.nome}</h3>
                    {b.cidade && (
                      <span className="barbearia-cidade">
                        📍 {b.cidade}{b.estado ? ` - ${b.estado}` : ''}
                      </span>
                    )}
                    {b.endereco && (
                      <span className="barbearia-endereco">🏠 {b.endereco}</span>
                    )}
                  </div>
                </div>

                <div className="barbearia-card-detalhes">
                  {b.horarioAbertura && b.horarioFechamento && (
                    <div className="barbearia-detalhe">
                      <span>🕐</span>
                      <span>{b.horarioAbertura} - {b.horarioFechamento}</span>
                    </div>
                  )}
                  {b.telefone && (
                    <div className="barbearia-detalhe">
                      <span>📱</span>
                      <span>{b.telefone}</span>
                    </div>
                  )}
                </div>

                {/* WHATSAPP */}
                {b.whatsapp && (
                  <a
                    href={`https://wa.me/55${b.whatsapp.replace(/\D/g, '')}?text=Olá! Vi sua barbearia no app e gostaria de informações.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="barbearia-whatsapp"
                  >
                    <span>💬</span> WhatsApp
                  </a>
                )}

                <button
                  className="barbearia-agendar-btn"
                  onClick={() => handleAgendar(b)}
                >
                  📅 Agendar Horário
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Busca