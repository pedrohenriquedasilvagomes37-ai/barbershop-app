import axios from 'axios'

// ✅ URL do Google Apps Script
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyj1OvMu86H0g124twqq92_PKItPEnSiKvh7gGo7J_PGlgkBYUwE3siwsdXoJGWnach/exec'

// ============================================
// FUNÇÃO BASE
// ============================================

const apiCall = async (path, action, dados = {}, extraParams = {}) => {
  try {
    const token = localStorage.getItem('token') || ''
    const params = { path, action, token, ...extraParams }
    if (Object.keys(dados).length > 0) {
      params.dados = JSON.stringify(dados)
    }
    const response = await axios.get(SCRIPT_URL, { params })
    return response.data
  } catch (error) {
    console.error(`Erro ${path}/${action}:`, error)
    throw error
  }
}

// ============================================
// AUTH
// ============================================

export const authAPI = {
  registro: (dados) => apiCall('auth', 'registro', dados),
  registroAdmin: (dados) => apiCall('auth', 'registroAdmin', dados),
  login: (dados) => apiCall('auth', 'login', dados),
  perfil: () => apiCall('auth', 'perfil')
}

// ============================================
// BARBEARIAS
// ============================================

export const barbeariasAPI = {
  listar: () => apiCall('barbearias', 'listar'),
  buscar: (id) => apiCall('barbearias', 'buscar', {}, { id }),
  atualizar: (dados) => apiCall('barbearias', 'atualizar', dados)
}

// ============================================
// BARBEIROS
// ============================================

export const barbeirosAPI = {
  listar: (barbeariaId) => apiCall(
    'barbeiros', 'listar', {},
    barbeariaId ? { barbeariaId } : {}
  ),
  criar: (dados) => apiCall('barbeiros', 'criar', dados),
  deletar: (id) => apiCall('barbeiros', 'deletar', { id }),

  // Horário do barbeiro
  configurarHorario: (dados) => apiCall('barbeiros', 'configurarHorario', dados),
  meuHorario: () => apiCall('barbeiros', 'meuHorario')
}

// ============================================
// SERVIÇOS
// ============================================

export const servicosAPI = {
  listar: (barbeariaId) => apiCall(
    'servicos', 'listar', {},
    barbeariaId ? { barbeariaId } : {}
  ),
  criar: (dados) => apiCall('servicos', 'criar', dados),
  deletar: (id) => apiCall('servicos', 'deletar', { id })
}

// ============================================
// AGENDAMENTOS
// ============================================

export const agendamentosAPI = {
  criar: (dados) => apiCall('agendamentos', 'criar', dados),
  meus: () => apiCall('agendamentos', 'meus'),
  todos: () => apiCall('agendamentos', 'todos'),

  // ✨ NOVO: Agendamentos de hoje (para tela inicial)
  hoje: () => apiCall('agendamentos', 'hoje'),

  horarios: (barbeiroId, data) => apiCall(
    'agendamentos', 'horarios', {}, { barbeiroId, data }
  ),
  atualizarStatus: (dados) => apiCall('agendamentos', 'atualizarStatus', dados),
  cancelar: (id) => apiCall('agendamentos', 'cancelar', { id }),

  // ✨ NOVO: Reagendar
  reagendar: (dados) => apiCall('agendamentos', 'reagendar', dados)
}

// ============================================
// PLANOS
// ============================================

export const planosAPI = {
  listar: () => apiCall('planos', 'listar')
}

// ============================================
// AVALIAÇÕES
// ============================================

export const avaliacoesAPI = {
  criar: (dados) => apiCall('avaliacoes', 'criar', dados),
  listar: (barbeariaId) => apiCall(
    'avaliacoes', 'listar', {},
    barbeariaId ? { barbeariaId } : {}
  )
}

// ============================================
// DASHBOARD
// ============================================

export const dashboardAPI = {
  resumo: () => apiCall('dashboard', 'resumo'),
  financeiro: (periodo) => apiCall('dashboard', 'financeiro', {}, { periodo }),
  servicos: (periodo) => apiCall('dashboard', 'servicos', {}, { periodo }),
  barbeiros: (periodo) => apiCall('dashboard', 'barbeiros', {}, { periodo }),

  // ✨ NOVO: Exportar CSV
  exportarCSV: (periodo) => apiCall('dashboard', 'exportarCSV', {}, { periodo })
}

// ============================================
// UPLOAD
// ============================================

export const uploadAPI = {
  foto: (dados) => apiCall('upload', 'foto', dados)
}

// ============================================
// PAGAMENTO
// ============================================

export const pagamentoAPI = {
  gerarPix: (dados) => apiCall('pagamento', 'gerarPix', dados),
  verificar: (pagamentoId) => apiCall('pagamento', 'verificar', { pagamentoId }),

  // ✨ NOVO: Histórico de pagamentos
  historico: () => apiCall('pagamento', 'historico')
}

// ============================================
// UTILITÁRIO — WHATSAPP
// ============================================

export const whatsappAPI = {
  // Gera link para WhatsApp do cliente (apenas barbeiro usa)
  abrirCliente: (telefone, mensagem) => {
    if (!telefone) return null
    const numeroLimpo = String(telefone).replace(/\D/g, '')
    if (numeroLimpo.length < 10) return null
    
    const numeroCompleto = numeroLimpo.length === 11 || numeroLimpo.length === 10
      ? '55' + numeroLimpo
      : numeroLimpo
    
    const msg = encodeURIComponent(mensagem || 'Olá!')
    return `https://wa.me/${numeroCompleto}?text=${msg}`
  },

  // Mensagens prontas
  mensagens: {
    confirmacaoAgendamento: (cliente, servico, data, horario, barbearia) => {
      const dataFormatada = new Date(data + 'T12:00:00').toLocaleDateString('pt-BR')
      return `Olá ${cliente}! 👋\n\n` +
        `Confirmando seu agendamento na *${barbearia}*:\n\n` +
        `✂️ Serviço: ${servico}\n` +
        `📅 Data: ${dataFormatada}\n` +
        `🕐 Horário: ${horario}\n\n` +
        `Te esperamos! 💈`
    },

    lembrete: (cliente, servico, horario) => {
      return `Olá ${cliente}! 👋\n\n` +
        `Lembrando do seu agendamento *hoje às ${horario}*:\n` +
        `✂️ ${servico}\n\n` +
        `Te esperamos! 💈`
    },

    cancelamento: (cliente, data, horario) => {
      const dataFormatada = new Date(data + 'T12:00:00').toLocaleDateString('pt-BR')
      return `Olá ${cliente}! 👋\n\n` +
        `Seu agendamento de ${dataFormatada} às ${horario} foi *cancelado*.\n\n` +
        `Reagende quando quiser pelo app! 💈`
    }
  }
}

// ============================================
// UTILITÁRIO — FORMATAR DADOS
// ============================================

export const formatarHorario = (horario) => {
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

export const formatarPreco = (preco) => {
  const num = Number(preco)
  if (isNaN(num)) return '0,00'
  return num.toFixed(2).replace('.', ',')
}

import { emitirEvento } from './realtime'

// Wrapper para criar agendamento com evento em tempo real
export const agendamentosAPIRealtime = {
  ...agendamentosAPI,

  criar: async (dados) => {
    const result = await agendamentosAPI.criar(dados)

    // Se sucesso, emite evento para barbearia
    if (result.sucesso && result.dados) {
      await emitirEvento('novo_agendamento', dados.barbeariaId, {
        agendamentoId: result.dados.id,
        clienteId: result.dados.clienteId,
        clienteNome: result.dados.clienteNome,
        clienteTelefone: result.dados.clienteTelefone,
        servicoNome: result.dados.servicoNome,
        horario: result.dados.horario,
        data: result.dados.data
      })
    }

    return result
  },

  cancelar: async (id) => {
    // Buscar agendamento para pegar dados antes de cancelar
    const todos = await agendamentosAPI.meus()
    const ag = todos.sucesso ? todos.dados.find(a => a.id === id) : null

    const result = await agendamentosAPI.cancelar(id)

    if (result.sucesso && ag) {
      // Notificar barbearia E cliente
      await emitirEvento('cancelamento', ag.barbeariaId, {
        agendamentoId: id,
        clienteId: ag.clienteId,
        clienteNome: ag.clienteNome,
        servicoNome: ag.servicoNome,
        data: ag.data,
        horario: ag.horario
      })
    }

    return result
  },

  atualizarStatus: async (dados) => {
    // Buscar agendamento
    const todos = await agendamentosAPI.todos()
    const ag = todos.sucesso ? todos.dados.find(a => a.id === dados.id) : null

    const result = await agendamentosAPI.atualizarStatus(dados)

    if (result.sucesso && ag) {
      await emitirEvento('status_alterado', ag.barbeariaId, {
        agendamentoId: dados.id,
        clienteId: ag.clienteId,
        clienteNome: ag.clienteNome,
        novoStatus: dados.status,
        servicoNome: ag.servicoNome
      })
    }

    return result
  },

  reagendar: async (dados) => {
    const todos = await agendamentosAPI.meus()
    const ag = todos.sucesso ? todos.dados.find(a => a.id === dados.id) : null

    const result = await agendamentosAPI.reagendar(dados)

    if (result.sucesso && ag) {
      await emitirEvento('reagendamento', ag.barbeariaId, {
        agendamentoId: dados.id,
        clienteId: ag.clienteId,
        clienteNome: ag.clienteNome,
        novaData: dados.novaData,
        novoHorario: dados.novoHorario
      })
    }

    return result
  }
}