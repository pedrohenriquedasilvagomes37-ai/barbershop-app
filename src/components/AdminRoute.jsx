import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando...</p>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" />

  // Apenas admin tem acesso (barbeiro foi removido)
  if (user.role !== 'admin') return <Navigate to="/" />

  return children
}

export default AdminRoute