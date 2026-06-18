import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Navbar from './components/Navbar'
import InstallPWA from './components/InstallPWA'
import PrivateRoute from './components/PrivateRoute'
import AdminRoute from './components/AdminRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import RegisterAdmin from './pages/RegisterAdmin'
import Agendar from './pages/Agendar'
import MeusAgendamentos from './pages/MeusAgendamentos'
import Dashboard from './pages/Dashboard'
import MinhaAgenda from './pages/MinhaAgenda'
import Planos from './pages/Planos'
import GerenciarBarbearia from './pages/GerenciarBarbearia'
import Busca from './pages/Busca'
import Calendario from './pages/Calendario'
import './App.css'

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <Navbar />
          <InstallPWA />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/cadastro" element={<Register />} />
            <Route path="/cadastro-barbearia" element={<RegisterAdmin />} />
            <Route path="/planos" element={<Planos />} />
            <Route path="/busca" element={<Busca />} />

            <Route path="/agendar" element={
              <PrivateRoute><Agendar /></PrivateRoute>
            } />
            <Route path="/meus-agendamentos" element={
              <PrivateRoute><MeusAgendamentos /></PrivateRoute>
            } />

            {/* ✨ NOVA: Tela inicial do barbeiro */}
            <Route path="/minha-agenda" element={
              <AdminRoute><MinhaAgenda /></AdminRoute>
            } />

            <Route path="/dashboard" element={
              <AdminRoute><Dashboard /></AdminRoute>
            } />
            <Route path="/calendario" element={
              <AdminRoute><Calendario /></AdminRoute>
            } />
            <Route path="/gerenciar" element={
              <AdminRoute><GerenciarBarbearia /></AdminRoute>
            } />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App