// Projeto Firebase da Glic Games (o mesmo do login dos jogos no navegador).
// A chave é a "Browser key" do Firebase, limitada ao site; não é segredo (vai em todo app web).
export const FIREBASE = {
  apiKey: 'AIzaSyAxMaR4JIlELtYZq3UA1diCMVwU2umgxHg',
  authDomain: 'glic-games.firebaseapp.com',
  projectId: 'glic-games',
  storageBucket: 'glic-games.firebasestorage.app',
  messagingSenderId: '985122334249',
  appId: '1:985122334249:web:b2bd430adb16ec4d6b5e38',
};

// Imagens nos posts e respostas: precisam do Cloud Storage, que exige o plano Blaze do Firebase.
// Desligadas até o Blaze (decisão do Gabriel, 16/12/2026). Para ligar: criar o Storage, publicar storage.rules e o
// CORS (comunidade/README.md), trocar para true e gerar o site.
export const IMAGENS = false;

// Versão dos Termos e das Regras da Comunidade (igual à do firestore.rules e do storage.rules).
export const TERMOS = '2026-12-16';

export const JOGOS = {
  mysquad: 'MySquad 2027',
  'battle-world': 'Battle World',
};

// Propostas de design (ajustáveis): limites que as regras do Firebase também aplicam.
export const LIMITES = {
  intervaloPost: 60, // segundos
  intervaloResposta: 15,
  tituloMax: 120,
  textoMax: 5000,
  respostaMax: 2000,
  imagensPost: 4,
  imagensResposta: 2,
  imagemBytes: 2 * 1024 * 1024,
  prazoRecursoDias: 15,
  porPagina: 20,
};
