import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Home.css'

const Home = () => {
  const { user, isAdmin, isDono } = useAuth()

  return (
    <div className="home">

      {/* HERO */}
      <section className="hero">
        <div className="hero-content">
          <h1>💈 Barbearia Premium</h1>
          <p>Agende seu horário de forma rápida e fácil</p>

          {!user ? (
            <div className="hero-btns">
              <Link to="/cadastro" className="hero-btn">
                📅 Sou Cliente
              </Link>
              <Link to="/cadastro-barbearia" className="hero-btn hero-btn-outline">
                💈 Sou Barbearia
              </Link>
            </div>
          ) : user.role === 'cliente' ? (
            <Link to="/agendar" className="hero-btn">
              📅 Agendar Agora
            </Link>
          ) : (
            <Link to="/minha-agenda" className="hero-btn">
              🏠 Ver Minha Agenda
            </Link>
          )}
        </div>
      </section>

      {/* SERVIÇOS */}
      <section className="services-section">
        <h2>Por que escolher o BarberShop?</h2>
        <div className="services-grid">
          <div className="service-card">
            <span className="service-icon">📱</span>
            <h3>Fácil de Usar</h3>
            <p>Agende em segundos pelo celular ou computador</p>
          </div>
          <div className="service-card">
            <span className="service-icon">⏰</span>
            <h3>Sem Filas</h3>
            <p>Escolha seu horário e chegue na hora certa</p>
          </div>
          <div className="service-card">
            <span className="service-icon">💈</span>
            <h3>Vários Barbeiros</h3>
            <p>Escolha seu profissional favorito</p>
          </div>
          <div className="service-card">
            <span className="service-icon">🔔</span>
            <h3>Lembretes</h3>
            <p>Não esqueça nunca mais do seu corte</p>
          </div>
        </div>
      </section>

      {/* PARA BARBEARIAS */}
      {(!user || user.role === 'cliente') && (
        <section className="cta-barbearia">
          <div className="cta-content">
            <h2>💈 Tem uma barbearia?</h2>
            <p>Gerencie seus agendamentos, clientes e faturamento em um só lugar!</p>
            <ul className="cta-features">
              <li>✅ Agendamentos online 24/7</li>
              <li>✅ Dashboard com gráficos</li>
              <li>✅ Múltiplos barbeiros</li>
              <li>✅ Relatórios financeiros</li>
              <li>✅ 7 dias grátis para testar</li>
            </ul>
            <Link to="/planos" className="cta-btn">
              Ver Planos
            </Link>
          </div>
        </section>
      )}

      {/* HORÁRIOS */}
      <section className="schedule-section">
        <h2>Atendimento Flexível</h2>
        <div className="schedule-grid">
          <div className="schedule-item">
            <span>Segunda a Sexta</span>
            <span>08:00 - 20:00</span>
          </div>
          <div className="schedule-item">
            <span>Sábado</span>
            <span>08:00 - 18:00</span>
          </div>
          <div className="schedule-item">
            <span>Domingo</span>
            <span>Fechado ❌</span>
          </div>
        </div>
        <p className="schedule-note">
          ⏰ Cada barbearia pode ter horários diferentes
        </p>
      </section>

    </div>
  )
}

export default Home