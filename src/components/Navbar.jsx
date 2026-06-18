import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import './Navbar.css'

const Navbar = () => {
  const { user, logout, isAdmin, isDono } = useAuth()
  const { darkMode, toggleDarkMode } = useTheme()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
    setMenuOpen(false)
  }

  const closeMenu = () => setMenuOpen(false)

  const planoProximoVencer = () => {
    if (!user?.planoVencimento || !isDono) return false
    const venc = new Date(user.planoVencimento)
    const hoje = new Date()
    const diff = Math.ceil((venc - hoje) / (1000 * 60 * 60 * 24))
    return diff <= 7 && diff > 0
  }

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          ✂️ BarberShop
        </Link>

        <button
          className={`navbar-hamburguer ${menuOpen ? 'ativo' : ''}`}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <div className={`navbar-menu ${menuOpen ? 'aberto' : ''}`}>
          <Link to="/" className="navbar-link" onClick={closeMenu}>
            Início
          </Link>

          {/* BUSCA: só cliente e visitantes */}
          {(!user || user.role === 'cliente') && (
            <Link to="/busca" className="navbar-link" onClick={closeMenu}>
              🔍 Buscar
            </Link>
          )}

          {/* PLANOS: só admin e visitantes (cliente NÃO vê) */}
          {(!user || isAdmin) && (
            <Link to="/planos" className="navbar-link" onClick={closeMenu}>
              💎 Planos
              {planoProximoVencer() && <span className="navbar-alerta">!</span>}
            </Link>
          )}

          {user ? (
            <>
              {/* MENU CLIENTE */}
              {user.role === 'cliente' && (
                <>
                  <Link to="/agendar" className="navbar-link" onClick={closeMenu}>
                    📅 Agendar
                  </Link>
                  <Link to="/meus-agendamentos" className="navbar-link" onClick={closeMenu}>
                    📋 Meus Agendamentos
                  </Link>
                </>
              )}

              {/* MENU ADMIN */}
              {isAdmin && (
                <>
                  <Link to="/minha-agenda" className="navbar-link destaque" onClick={closeMenu}>
                    🏠 Minha Agenda
                  </Link>
                  <Link to="/dashboard" className="navbar-link" onClick={closeMenu}>
                    📊 Dashboard
                  </Link>
                  <Link to="/calendario" className="navbar-link" onClick={closeMenu}>
                    🗓️ Calendário
                  </Link>
                  {isDono && (
                    <Link to="/gerenciar" className="navbar-link" onClick={closeMenu}>
                      ⚙️ Gerenciar
                    </Link>
                  )}
                </>
              )}

              <div className="navbar-divider"></div>

              <span className="navbar-user">
                👤 {user.nome.split(' ')[0]}
                {isAdmin && (
                  <span className="navbar-role-badge">
                    {isDono ? '👑' : '✂️'}
                  </span>
                )}
              </span>

              <button
                className="dark-toggle"
                onClick={toggleDarkMode}
                title={darkMode ? 'Modo Claro' : 'Modo Escuro'}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>

              <button onClick={handleLogout} className="navbar-btn-logout">
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="navbar-link" onClick={closeMenu}>
                Login
              </Link>

              <button
                className="dark-toggle"
                onClick={toggleDarkMode}
                title={darkMode ? 'Modo Claro' : 'Modo Escuro'}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>

              <div className="navbar-dropdown">
                <button className="navbar-btn">Cadastrar ▾</button>
                <div className="navbar-dropdown-menu">
                  <Link to="/cadastro" onClick={closeMenu}>
                    👤 Sou Cliente
                  </Link>
                  <Link to="/cadastro-barbearia" onClick={closeMenu}>
                    💈 Sou Barbearia
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Navbar