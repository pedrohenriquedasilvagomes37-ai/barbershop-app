import { db } from './firebase'
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  limit
} from 'firebase/firestore'

// ============================================
// EMITIR EVENTOS
// ============================================

export const emitirEvento = async (tipo, barbeariaId, dados = {}) => {
  try {
    await addDoc(collection(db, 'eventos'), {
      tipo,
      barbeariaId,
      dados,
      timestamp: serverTimestamp(),
      criadoEm: new Date().toISOString(),
      criadoEmMs: Date.now()
    })
    console.log('📡 Evento emitido:', tipo)
  } catch (e) {
    console.error('Erro ao emitir evento:', e)
  }
}

// ============================================
// ESCUTAR EVENTOS (sem precisar de índice)
// ============================================

export const escutarEventosBarbearia = (barbeariaId, callback) => {
  if (!barbeariaId) {
    console.log('barbeariaId obrigatório')
    return () => {}
  }

  // Query simples - apenas filtra por barbeariaId
  const q = query(
    collection(db, 'eventos'),
    where('barbeariaId', '==', barbeariaId),
    limit(50)
  )

  const unsubscribe = onSnapshot(q, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') {
        const data = change.doc.data()

        // Ignora eventos muito antigos (mais de 30 segundos)
        if (data.criadoEmMs) {
          const agora = Date.now()
          if (agora - data.criadoEmMs > 30000) return
        }

        callback(data)
      }
    })
  }, (error) => {
    console.error('Erro ao escutar:', error)
  })

  return unsubscribe
}

export const escutarEventosCliente = (clienteId, callback) => {
  if (!clienteId) return () => {}

  // Escuta TODOS os eventos e filtra no cliente
  const q = query(
    collection(db, 'eventos'),
    limit(100)
  )

  const unsubscribe = onSnapshot(q, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') {
        const data = change.doc.data()

        // Só notifica eventos do próprio cliente
        if (data.dados?.clienteId !== clienteId) return

        // Ignora eventos antigos
        if (data.criadoEmMs) {
          const agora = Date.now()
          if (agora - data.criadoEmMs > 30000) return
        }

        callback(data)
      }
    })
  }, (error) => {
    console.error('Erro ao escutar:', error)
  })

  return unsubscribe
}