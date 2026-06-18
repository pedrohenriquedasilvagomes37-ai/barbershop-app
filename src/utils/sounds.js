// ============================================
// SISTEMA DE SONS DE NOTIFICAÇÃO
// ============================================

let audioContextDesbloqueado = false
let audioContext = null

// Inicializa o contexto de áudio
const initAudioContext = () => {
  if (!audioContext) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      audioContext = new AudioContextClass()
    } catch (e) {
      console.log('AudioContext não suportado:', e)
    }
  }
  return audioContext
}

// Desbloqueia o áudio (chamar uma vez após interação do usuário)
export const desbloquearAudio = () => {
  if (audioContextDesbloqueado) return

  const ctx = initAudioContext()
  if (!ctx) return

  // Resume se estiver suspenso
  if (ctx.state === 'suspended') {
    ctx.resume()
  }

  // Toca um som silencioso para desbloquear
  try {
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()
    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)
    gainNode.gain.value = 0 // Silencioso
    oscillator.frequency.value = 440
    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.001)

    audioContextDesbloqueado = true
    console.log('🔊 Áudio desbloqueado!')
  } catch (e) {
    console.log('Erro ao desbloquear áudio:', e)
  }
}

// Toca som de notificação (3 notas em sequência)
export const playNotificationSound = () => {
  try {
    const ctx = initAudioContext()
    if (!ctx) {
      console.log('Sem contexto de áudio')
      return
    }

    if (ctx.state === 'suspended') {
      ctx.resume()
    }

    const tocarNota = (freq, duracao, delay = 0) => {
      setTimeout(() => {
        try {
          const oscillator = ctx.createOscillator()
          const gainNode = ctx.createGain()

          oscillator.connect(gainNode)
          gainNode.connect(ctx.destination)

          oscillator.frequency.value = freq
          oscillator.type = 'sine'

          // Volume mais alto e duradouro
          gainNode.gain.setValueAtTime(0, ctx.currentTime)
          gainNode.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.01)
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duracao)

          oscillator.start(ctx.currentTime)
          oscillator.stop(ctx.currentTime + duracao)
        } catch (e) {
          console.log('Erro ao tocar nota:', e)
        }
      }, delay)
    }

    // Toca 3 notas crescentes (DING DING DING)
    tocarNota(800, 0.2, 0)
    tocarNota(1000, 0.2, 200)
    tocarNota(1200, 0.3, 400)

    console.log('🔔 Som tocado!')

  } catch (e) {
    console.log('Erro ao tocar som:', e)
  }
}