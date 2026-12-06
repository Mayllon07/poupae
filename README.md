# Poupaê

App de metas financeiras. Você define quanto quer juntar e até quando; ele monta
um plano de depósitos, mostra a rota com marcos, acompanha o progresso e libera
conquistas. A conta e as metas ficam salvas na nuvem (Firebase) e aparecem em
qualquer aparelho; uma cópia local deixa o app abrir na hora e funcionar sem
internet.

Instalável como aplicativo (PWA) e funciona offline.

No ar em <https://mayllon07.github.io/poupae/>

## Telas

- **Início** — anel de progresso, indicadores, rota com os marcos e a ação
  recomendada do momento. Cada meta tem uma capa (emoji, cor ou foto) e pode
  dizer onde o dinheiro está guardado
- **Metas** — todas as metas criadas, com progresso de cada uma, e o resumo
  "Onde o dinheiro está" (o guardado somado por lugar)
- **Plano** — gráfico do planejado contra o realizado, detalhes, recálculo, a
  projeção da inflação até o prazo (com opção de corrigir a meta) e o
  simulador "E se...?" (depositar a mais ou pausar, sem mexer no plano)
- **Depósitos** — agenda completa, com busca e filtros
- **Conquistas** — nível e experiência (XP) e os marcos liberados na jornada
- **Conta** — dados de acesso, preferências do aparelho (tema escuro, claro
  ou automático; esconder valores; tom das mensagens), o cartão **Apoie o
  Poupaê** (Pix) e os links da política de privacidade

Na criação da meta há desafios prontos: 52 semanas, 100 envelopes (valores
sorteados) e 30 dias sem gastar. O olho no topo esconde todos os valores
("R$ •••"), e as mensagens do app têm personalidade — dá para desligar em
Conta.

Atalho de teclado: `Ctrl + K` abre a paleta de comandos.

O app segue os hábitos dos outros apps (lei de Jakob): o **Voltar** do
celular ou do navegador fecha a janela ou o menu aberto, volta uma etapa no
assistente e, nas abas, volta para o Início. Só a partir do Início ele sai do
app. Tocar no logo leva ao Início, `Esc` fecha qualquer janela ou menu, a nova
meta tem **Cancelar** e o título da aba mostra a tela atual.

## Conteúdo

| Arquivo | O que é |
|---|---|
| `index.html` | Estrutura de todas as telas |
| `styles.css` | Sistema visual e animações |
| `core.js` | Cálculo do plano — lógica pura, sem DOM |
| `app.js` | Interface, render e motor de animação |
| `nuvem.js` | Contas e sincronização com o Firebase (e onde fica o `firebaseConfig`) |
| `config.js` | Seus dados como dono do app: chave Pix do apoio, responsável e contato da política |
| `privacidade.html` | Política de privacidade (LGPD), com a seção de exclusão de conta |
| `vendor/qrcode.js` | Gerador de QR Code (MIT, Kazuhiko Arase), baixado só ao abrir o Pix |
| `loja/` | Capturas de tela e imagem de destaque para a Play Store |
| `PLAY-STORE.md` | Passo a passo e textos prontos para publicar na Play Store |
| `testes.html` | Suíte de testes do `core.js` |
| `manifest.webmanifest` | Torna o app instalável (nome, ícones, atalhos) |
| `sw.js` | Service worker — cache offline |
| `icons/logo-mark.png` | Marca exibida dentro do app |
| `icons/icon-*.png` | Ícones do PWA, incluindo o *maskable* do Android |
| `.nojekyll` | Impede o GitHub Pages de processar a pasta como Jekyll |

Os caminhos são todos relativos, então funciona tanto na raiz de um domínio
quanto numa subpasta (`https://usuario.github.io/poupae/`).

## Tema

Escuro (fundo preto, o padrão), claro ou automático, escolhido em **Conta →
Preferências**. O script no `<head>` aplica o tema antes da primeira pintura e
ajusta as metas `color-scheme` e `theme-color`. O `only` em `only dark` /
`only light` não é decoração: sem ele, o Tema escuro automático do Chrome no
Android reinterpreta as cores do modo claro por conta própria.

## Apoio por Pix

O cartão **Apoie o Poupaê** (em Conta) gera um Pix Copia e Cola com QR Code,
no padrão BR Code do Banco Central. O dinheiro cai direto na sua chave, sem
intermediário e sem taxa. Para ligar, preencha `pix.chave`, `pix.nome` e
`pix.cidade` em `config.js`. Com a chave vazia, o cartão fica escondido.
`apoioLink` (opcional) mostra o botão "Apoiar todo mês" para um link do
Apoia.se, Catarse ou similar.

O `config.js` é público, como todo o site. Uma chave Pix aleatória não expõe
CPF, telefone nem e-mail.

## Publicar

A instalação como aplicativo **exige HTTPS**. Qualquer uma das opções abaixo
resolve, e todas são gratuitas. Publique **o conteúdo desta pasta** na raiz do
site.

### GitHub Pages (o que está em uso)

```bash
git push
```

A configuração já está feita em **Settings → Pages → Deploy from a branch →
`main` / `/ (root)`**. Em um ou dois minutos a mudança está no ar.

Para começar um repositório do zero:

```bash
git init
git add .
git commit -m "Poupaê"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/poupae.git
git push -u origin main
```

O repositório precisa ser público (ou ter GitHub Pro, se for privado).

### Netlify (sem terminal)

1. Acesse <https://app.netlify.com/drop>
2. Arraste esta pasta para a área indicada
3. Copie o endereço `https://....netlify.app` que aparecer

### Cloudflare Pages

**Create a project → Direct Upload**, arraste esta pasta e publique.

## Instalar no aparelho

Abra o endereço HTTPS e:

- **Android / Chrome** — menu ⋮ → *Instalar app*, ou o botão **Instalar** na
  barra superior do próprio app
- **iPhone / Safari** — Compartilhar → *Adicionar à Tela de Início*
  (precisa ser o Safari; o iOS não oferece o botão automático)
- **Windows / macOS** — Chrome ou Edge: ícone de instalar na barra de endereço

Segurando o ícone instalado aparecem os atalhos **Depósitos**, **Plano** e
**Nova meta**.

Em alguns aparelhos (Xiaomi/MIUI principalmente) aparece um aviso de segurança
na instalação. Ele vem da camada do fabricante, que reage a **qualquer** pacote
instalado fora da Play Store — não há nada no código que o evite. É só escolher
continuar. A única forma de eliminá-lo em todos os aparelhos seria publicar na
Play Store como TWA — o passo a passo está em `PLAY-STORE.md`.

## Atualizar depois de publicado

O service worker busca `index.html`, `app.js`, `styles.css` e o manifesto **pela
rede primeiro**, usando o cache só como reserva quando está offline. Então
mudanças em código aparecem sozinhas na próxima abertura, sem passo extra.

Ícones e imagens vêm do cache primeiro (por velocidade). Se você trocar um
ícone, incremente a versão na primeira linha de `sw.js` para descartar o cache
antigo:

```js
const VERSION = "poupae-v25";
```

No app já instalado no celular, a versão nova só assume quando **todas** as
janelas dele são fechadas. Feche pelos aplicativos recentes e abra de novo;
voltar à tela inicial não basta.

## Testes

Abra `testes.html` — direto do disco ou pelo servidor local, funciona nos dois.
Ele carrega o `core.js` de verdade, o mesmo que o app usa, e cobre o cálculo do
plano: divisão dos valores, contagem de períodos, progresso, sequência no prazo,
leitura de comportamento e a higienização da importação.

Rode depois de qualquer mudança em `core.js`. Todo cálculo novo deve nascer lá,
não no `app.js` — é essa separação que permite testar sem montar a interface.

## Rodar localmente

```bash
py -m http.server 5500
```

E abra `http://localhost:5500/`. O `localhost` também conta como origem segura,
então dá para instalar e testar o modo offline sem publicar nada.

## Dados

Com `FIREBASE_CONFIG` preenchido em `nuvem.js`, a conta é do Firebase
Authentication (e-mail e senha ou Google) e os dados ficam no Firestore:

| Caminho | Conteúdo |
|---|---|
| `users/{uid}` | nome e foto |
| `users/{uid}/goals/{id}` | cada meta, como texto JSON no campo `dados` |

O `localStorage` segue como cópia local. As mudanças sobem na hora; sem
internet, ficam na fila e sobem quando a conexão volta. O que muda em outro
aparelho aparece sozinho na tela.

Contas antigas, criadas quando tudo era só local, migram sozinhas: ao entrar
com o mesmo e-mail e senha, a conta é criada na nuvem e as metas sobem junto.

Com `FIREBASE_CONFIG = null`, o app volta ao modo antigo: tudo só no navegador.

### Configurar o Firebase

1. Authentication → Método de login: ativar **E-mail/senha** e **Google**.
2. Authentication → Configurações → Domínios autorizados: adicionar
   `mayllon07.github.io`.
3. Firestore Database → Regras:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

O `firebaseConfig` não é segredo: ele aparece no código de qualquer app que usa
Firebase. Quem protege os dados são essas regras — cada conta só lê e grava o
que é dela.

### Testar com o emulador

Com os emuladores do Firebase rodando (`firebase emulators:start --only
auth,firestore --project demo-poupae`), abra `http://localhost:5500/?emulador=1`.
O app passa a usar os emuladores em vez do projeto real.
