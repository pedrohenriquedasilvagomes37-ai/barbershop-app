import { createContext, useState, useContext, useEffect } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext()

// Função para normalizar isDono (aceita boolean, string 'true', 'TRUE', etc)
const normalizarIsDono = (valor) => {
  return valor === true || valor === 'true' || valor === 'TRUE'
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    if (token && savedUser) {
      try {
        const parsed = JSON.parse(savedUser)
        // Normalizar isDono ao carregar
        parsed.isDono = normalizarIsDono(parsed.isDono)
        setUser(parsed)
      } catch (e) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      }
    }
    setLoading(false)
  }, [])

  const login = async (email, senha) => {
    const result = await authAPI.login({ email, senha })
    if (!result.sucesso) {
      const error = new Error(result.message)
      error.planoInativo = result.planoInativo || false
      throw error
    }

    // Normalizar isDono
    result.usuario.isDono = normalizarIsDono(result.usuario.isDono)

    localStorage.setItem('token', result.token)
    localStorage.setItem('user', JSON.stringify(result.usuario))
    setUser(result.usuario)
    return result.usuario
  }

  const registro = async (dados) => {
    const result = await authAPI.registro(dados)
    if (!result.sucesso) throw new Error(result.message)

    result.usuario.isDono = normalizarIsDono(result.usuario.isDono)

    localStorage.setItem('token', result.token)
    localStorage.setItem('user', JSON.stringify(result.usuario))
    setUser(result.usuario)
    return result.usuario
  }

  const registroAdmin = async (dados) => {
    const result = await authAPI.registroAdmin(dados)
    if (!result.sucesso) throw new Error(result.message)

    result.usuario.isDono = normalizarIsDono(result.usuario.isDono)

    localStorage.setItem('token', result.token)
    localStorage.setItem('user', JSON.stringify(result.usuario))
    setUser(result.usuario)
    return result.usuario
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  const atualizarUser = (novosDados) => {
    const updated = { ...user, ...novosDados }
    updated.isDono = normalizarIsDono(updated.isDono)
    localStorage.setItem('user', JSON.stringify(updated))
    setUser(updated)
  }

  return (
    <AuthContext.Provider value={{
      user,
      login,
      registro,
      registroAdmin,
      logout,
      atualizarUser,
      loading,
      isAdmin: user?.role === 'admin',
      isDono: normalizarIsDono(user?.isDono)
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)