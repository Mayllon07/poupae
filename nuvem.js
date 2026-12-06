/* ============================================================
   POUPAÊ — contas na nuvem (Firebase)

   Com FIREBASE_CONFIG preenchido, a conta e as metas passam a
   viver no Firebase e aparecem em qualquer aparelho. Sem ele, o
   app segue como sempre foi: tudo só neste navegador.

   O localStorage continua sendo usado como cópia local — é ele
   que deixa o app abrir na hora e funcionar sem internet. A nuvem
   é a fonte da verdade e é sincronizada por cima.

   Estrutura no Firestore:
     users/{uid}                 { name, photo, atualizadoEm }
     users/{uid}/goals/{goalId}  { dados: JSON da meta, atualizadoEm }

   A meta vai como texto JSON, não como campos: o Firestore recusa
   undefined e listas dentro de listas, e qualquer formato novo de
   meta passaria a quebrar a gravação sem aviso.
   ============================================================ */

/* Cole aqui o bloco firebaseConfig do console do Firebase
   (Configurações do projeto → Seus apps → app da Web).
   Esses valores não são segredo: quem protege os dados são as
   regras do Firestore (veja o README). */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAB5NSYT3mJqI5ywU1f3BK5Z62vMs4FPEQ",
  authDomain: "poupae-c7b39.firebaseapp.com",
  projectId: "poupae-c7b39",
  storageBucket: "poupae-c7b39.firebasestorage.app",
  messagingSenderId: "22754733609",
  appId: "1:22754733609:web:2874e018710602f7c17638",
};

const FIREBASE_VERSAO = "13.3.0";

window.Nuvem = (() => {
  /* ?emulador=1 em localhost liga o app aos emuladores locais do
     Firebase — é como os testes rodam sem tocar no projeto real */
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const emulador = local && new URLSearchParams(location.search).has("emulador");
  const config = emulador
    ? { apiKey: "demo-chave", authDomain: "localhost", projectId: "demo-poupae", appId: "demo" }
    : FIREBASE_CONFIG;

  const ativa = Boolean(config);
  let sdk = null;
  let carregando = null;

  function carregar() {
    if (sdk) return Promise.resolve(sdk);
    if (carregando) return carregando;
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSAO}`;
    carregando = Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`),
    ]).then(([fApp, fa, ff]) => {
      const app = fApp.initializeApp(config);
      const auth = fa.getAuth(app);
      auth.languageCode = "pt";
      let db;
      try {
        /* cache persistente: gravações feitas sem internet ficam na
           fila e sobem sozinhas quando a conexão volta, mesmo que o
           app seja fechado nesse meio tempo */
        db = ff.initializeFirestore(app, {
          localCache: ff.persistentLocalCache({ tabManager: ff.persistentMultipleTabManager() }),
        });
      } catch {
        db = ff.getFirestore(app);
      }
      if (emulador) {
        fa.connectAuthEmulator(auth, `http://${location.hostname}:9099`, { disableWarnings: true });
        ff.connectFirestoreEmulator(db, location.hostname, 8080);
      }
      sdk = { app, auth, db, fa, ff };
      return sdk;
    }).catch((erro) => {
      carregando = null;
      throw erro;
    });
    return carregando;
  }

  const refPerfil = (s, uid) => s.ff.doc(s.db, "users", uid);
  const refMetas = (s, uid) => s.ff.collection(s.db, "users", uid, "goals");

  /* ── estado da sincronização ────────────────────────────
     Conta as gravações que ainda não tiveram resposta do servidor.
     Sem internet, a promessa da gravação só se resolve quando a
     conexão volta — então "pendente" e "na fila" são a mesma coisa. */
  let pendentes = 0;
  let falhou = false;
  const ouvintesStatus = new Set();

  function status() {
    if (falhou) return "erro";
    if (navigator.onLine === false) return pendentes ? "fila" : "offline";
    return pendentes ? "salvando" : "salvo";
  }
  function avisarStatus() {
    const atual = status();
    ouvintesStatus.forEach((fn) => fn(atual));
  }
  function acompanhar(promessa) {
    pendentes++;
    falhou = false;
    avisarStatus();
    return promessa.then(
      (valor) => { pendentes = Math.max(0, pendentes - 1); avisarStatus(); return valor; },
      (erro) => { pendentes = Math.max(0, pendentes - 1); falhou = true; avisarStatus(); throw erro; }
    );
  }
  function aoMudarStatus(fn) {
    ouvintesStatus.add(fn);
    fn(status());
    return () => ouvintesStatus.delete(fn);
  }
  addEventListener("online", avisarStatus);
  addEventListener("offline", avisarStatus);

  /* o que a nuvem tem de cada meta, para só enviar o que mudou */
  let enviado = new Map();

  /* uma meta corrompida na nuvem quebraria o app em todos os
     aparelhos da conta; passa pela mesma higienização da importação */
  const lerMeta = (snap) => {
    try {
      return sanitizeGoal(JSON.parse(snap.data().dados));
    } catch {
      return null;
    }
  };

  async function persistencia(s, lembrar) {
    await s.fa.setPersistence(s.auth, lembrar ? s.fa.browserLocalPersistence : s.fa.browserSessionPersistence);
  }

  /* ── conta ─────────────────────────────────────────────── */
  function iniciar(aoMudar) {
    return carregar().then((s) => s.fa.onAuthStateChanged(s.auth, aoMudar));
  }

  async function entrar(email, senha, lembrar) {
    const s = await carregar();
    await persistencia(s, lembrar);
    return (await s.fa.signInWithEmailAndPassword(s.auth, email, senha)).user;
  }

  async function criar(nome, email, senha, lembrar) {
    const s = await carregar();
    await persistencia(s, lembrar);
    const { user } = await s.fa.createUserWithEmailAndPassword(s.auth, email, senha);
    await s.fa.updateProfile(user, { displayName: nome }).catch(() => {});
    return user;
  }

  /* A janela do Google precisa abrir no MESMO toque: navegadores de
     celular bloqueiam janelas abertas depois de uma espera, e o botão
     "não fazia nada". Por isso nenhuma espera antes do signInWithPopup
     (o SDK já foi carregado na abertura do app) e o "manter conectado"
     só é aplicado depois do login — o Firebase move a sessão. */
  function entrarGoogle(lembrar) {
    const abrir = (s) => {
      const provedor = new s.fa.GoogleAuthProvider();
      provedor.setCustomParameters({ prompt: "select_account" });
      return s.fa.signInWithPopup(s.auth, provedor).then(async ({ user }) => {
        if (!lembrar) await persistencia(s, false).catch(() => {});
        return user;
      });
    };
    return sdk ? abrir(sdk) : carregar().then(abrir);
  }

  async function redefinirSenha(email) {
    const s = await carregar();
    await s.fa.sendPasswordResetEmail(s.auth, email);
  }

  async function sair() {
    enviado = new Map();
    pendentes = 0;
    falhou = false;
    if (!sdk) return;
    await sdk.fa.signOut(sdk.auth);
  }

  const usaSenha = () =>
    Boolean(sdk?.auth.currentUser?.providerData.some((p) => p.providerId === "password"));

  async function trocarSenha(atual, nova) {
    const s = await carregar();
    const user = s.auth.currentUser;
    const credencial = s.fa.EmailAuthProvider.credential(user.email, atual);
    await s.fa.reauthenticateWithCredential(user, credencial);
    await s.fa.updatePassword(user, nova);
  }

  /* O Firebase só deixa excluir a conta com login recente. Conferir
     antes de apagar os dados evita o pior caso: metas apagadas e a
     conta ainda de pé. */
  function loginRecente() {
    const quando = Date.parse(sdk?.auth.currentUser?.metadata.lastSignInTime || "");
    return Number.isFinite(quando) && Date.now() - quando < 4 * 60 * 1000;
  }

  async function excluirConta(uid) {
    const s = await carregar();
    const metas = await s.ff.getDocs(refMetas(s, uid));
    const lote = s.ff.writeBatch(s.db);
    metas.forEach((d) => lote.delete(d.ref));
    lote.delete(refPerfil(s, uid));
    await lote.commit();
    await s.fa.deleteUser(s.auth.currentUser);
    enviado = new Map();
  }

  /* ── perfil ────────────────────────────────────────────── */
  async function lerPerfil(uid) {
    const s = await carregar();
    const snap = await s.ff.getDoc(refPerfil(s, uid));
    return snap.exists() ? snap.data() : null;
  }

  async function salvarPerfil(uid, dados) {
    const s = await carregar();
    const limpo = {};
    if ("name" in dados) limpo.name = String(dados.name || "");
    if ("photo" in dados) limpo.photo = dados.photo || null;
    limpo.atualizadoEm = s.ff.serverTimestamp();
    if (limpo.name && s.auth.currentUser) {
      s.fa.updateProfile(s.auth.currentUser, { displayName: limpo.name }).catch(() => {});
    }
    return acompanhar(s.ff.setDoc(refPerfil(s, uid), limpo, { merge: true }));
  }

  /* ── metas ─────────────────────────────────────────────── */
  async function lerMetas(uid) {
    const s = await carregar();
    const snap = await s.ff.getDocs(refMetas(s, uid));
    const metas = [];
    enviado = new Map();
    snap.forEach((d) => {
      const meta = lerMeta(d);
      if (!meta) return;
      metas.push(meta);
      enviado.set(d.id, d.data().dados);
    });
    return metas;
  }

  /* Grava só as metas que mudaram e apaga as que sumiram. Não espera
     a resposta do servidor: sem internet a promessa só se resolve
     quando a conexão voltar, e a gravação já está na fila local. */
  async function salvarMetas(uid, metas) {
    const s = await carregar();
    const lote = s.ff.writeBatch(s.db);
    const agora = new Map(metas.map((m) => [m.id, JSON.stringify(m)]));
    let mudancas = 0;

    agora.forEach((dados, id) => {
      if (enviado.get(id) === dados) return;
      lote.set(s.ff.doc(refMetas(s, uid), id), { dados, atualizadoEm: s.ff.serverTimestamp() });
      mudancas++;
    });
    enviado.forEach((_, id) => {
      if (agora.has(id)) return;
      lote.delete(s.ff.doc(refMetas(s, uid), id));
      mudancas++;
    });

    if (!mudancas) return;
    enviado = agora;
    return acompanhar(lote.commit());
  }

  /* Acompanha as mudanças vindas de outros aparelhos. Ignora o eco
     das próprias gravações (hasPendingWrites) — elas já estão na tela. */
  async function ouvir(uid, { aoMudarMetas, aoMudarPerfil }) {
    const s = await carregar();
    /* gravações que ficaram na fila de uma sessão anterior (app
       fechado sem internet) também contam como pendentes */
    acompanhar(s.ff.waitForPendingWrites(s.db)).catch(() => {});
    const pararMetas = s.ff.onSnapshot(refMetas(s, uid), (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      const metas = [];
      const vistos = new Map();
      snap.forEach((d) => {
        const meta = lerMeta(d);
        if (!meta) return;
        metas.push(meta);
        vistos.set(d.id, d.data().dados);
      });
      enviado = vistos;
      aoMudarMetas(metas, snap.metadata.fromCache);
    }, () => {});
    const pararPerfil = s.ff.onSnapshot(refPerfil(s, uid), (snap) => {
      if (snap.metadata.hasPendingWrites || !snap.exists()) return;
      aoMudarPerfil(snap.data());
    }, () => {});
    return () => { pararMetas(); pararPerfil(); };
  }

  /* ── mensagens de erro em português ────────────────────── */
  const MENSAGENS = {
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/wrong-password": "E-mail ou senha incorretos.",
    "auth/user-not-found": "E-mail ou senha incorretos.",
    "auth/invalid-email": "Esse e-mail não parece válido.",
    "auth/email-already-in-use": "Já existe uma conta com este e-mail.",
    "auth/weak-password": "Use uma senha com pelo menos 6 caracteres.",
    "auth/too-many-requests": "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
    "auth/network-request-failed": "Sem conexão. Verifique a internet e tente de novo.",
    "auth/popup-closed-by-user": "Login com o Google cancelado.",
    "auth/cancelled-popup-request": "Login com o Google cancelado.",
    "auth/popup-blocked": "A janela do Google foi bloqueada. Toque de novo em Entrar com Google; se continuar, permita pop-ups ou entre com e-mail e senha.",
    "auth/web-storage-unsupported": "Seu navegador está bloqueando o login do Google (cookies desligados ou aba anônima). Entre com e-mail e senha.",
    "auth/operation-not-supported-in-this-environment": "Este navegador não abre o login do Google. Entre com e-mail e senha ou use o Chrome.",
    "auth/unauthorized-domain": "Este endereço ainda não foi autorizado no Firebase.",
    "auth/operation-not-allowed": "Esse jeito de entrar não está ativado no Firebase.",
    "auth/requires-recent-login": "Por segurança, saia e entre de novo antes de fazer isso.",
    "auth/user-disabled": "Esta conta foi desativada.",
    "permission-denied": "A nuvem recusou o acesso. Confira as regras do Firestore.",
    "unavailable": "Sem conexão com a nuvem agora. As mudanças sobem quando a internet voltar.",
  };
  function mensagem(erro) {
    return MENSAGENS[erro?.code] || "Não consegui falar com a nuvem. Tente de novo.";
  }

  return {
    ativa,
    carregar,
    iniciar,
    entrar,
    criar,
    entrarGoogle,
    redefinirSenha,
    sair,
    usaSenha,
    trocarSenha,
    loginRecente,
    excluirConta,
    lerPerfil,
    salvarPerfil,
    lerMetas,
    salvarMetas,
    ouvir,
    mensagem,
    aoMudarStatus,
  };
})();
