import { playNotificationSound, desbloquearAudio } from './sounds'

// Re-exportar para usar em outros lugares
export { desbloquearAudio }

const tocarSom = () => {
  playNotificationSound()
}

const vibrar = (padrao = [200, 100, 200]) => {
  if (navigator.vibrate) {
    navigator.vibrate(padrao)
  }
}

const mostrarNotificacao = (titulo, opcoes = {}) => {
  if (!('Notification' in window)) {
    console.log('Navegador não suporta notificações')
    return
  }

  if (Notification.permission === 'granted') {
    try {
      const notif = new Notification(titulo, {
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: 'barbershop-' + Date.now(),
        requireInteraction: false,
        silent: false,
        vibrate: [200, 100, 200],
        ...opcoes
      })

      setTimeout(() => notif.close(), 8000)

      notif.onclick = () => {
        window.focus()
        notif.close()
      }
    } catch (e) {
      console.log('Erro notificação:', e)
    }
  }
}

export const pedirPermissaoNotificacao = async () => {
  if (!('Notification' in window)) return false

  if (Notification.permission === 'granted') return true

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission()
    return permission === 'granted'
  }

  return false
}

export const statusNotificacao = () => {
  if (!('Notification' in window)) return 'nao-suportado'
  return Notification.permission
}

export const notificarNovoAgendamento = (agendamento) => {
  tocarSom()
  vibrar([200, 100, 200, 100, 200])

  mostrarNotificacao('🔔 Novo Agendamento!', {
    body: `${agendamento.clienteNome} - ${agendamento.servicoNome}\n${agendamento.horario}`,
    tag: 'novo-agendamento-' + agendamento.id
  })
}

export const notificar = (titulo, mensagem, comSom = true) => {
  if (comSom) tocarSom()
  vibrar()
  mostrarNotificacao(titulo, { body: mensagem })
}