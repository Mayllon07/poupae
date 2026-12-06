# Publicar o Poupaê na Play Store

O Poupaê é um PWA, então ele vai para a loja como **TWA** (Trusted Web
Activity): um pacote Android pequeno que abre o próprio site em tela cheia,
sem barra de endereço. Toda atualização publicada no site chega ao app da loja
sozinha, sem enviar versão nova para o Google.

O que já está pronto no repositório:

| Item | Onde |
|---|---|
| Política de privacidade (com seção de exclusão de conta) | `privacidade.html` → https://mayllon07.github.io/poupae/privacidade.html |
| Link direto de exclusão de conta | https://mayllon07.github.io/poupae/privacidade.html#excluir |
| Ícone 512×512 | `icons/icon-512.png` |
| Imagem de destaque 1024×500 | `loja/destaque-1024x500.png` |
| 5 capturas de tela de celular (1080×1920) | `loja/1-inicio.jpg` … `loja/5-desafios.jpg` |
| Manifesto com `id`, cores e capturas | `manifest.webmanifest` |
| Nome do pacote já usado no .apk atual | `io.github.mayllon07.poupae` |

---

## 1. Antes de tudo: preencha o `config.js`

Abra `config.js` e preencha:

- `responsavel`: seu nome (aparece na política como quem responde pelos dados).
- `contato`: um e-mail para assuntos de privacidade. A Play Store também pede um e-mail público na ficha.
- `pix.chave`, `pix.nome`, `pix.cidade`: ligam o cartão **Apoie o Poupaê**. Uma chave aleatória é a mais discreta.

Enquanto a chave Pix estiver vazia, o cartão de apoio fica escondido.

## 2. Conta de desenvolvedor

1. Crie a conta em https://play.google.com/console. A taxa é de **US$ 25, paga uma vez**.
2. Escolha conta **pessoal**. O Google pede verificação de identidade e de um celular Android.
3. **Contas pessoais novas precisam de um teste fechado antes de publicar:** pelo menos **12 testadores** com o app instalado por **14 dias seguidos**. Amigos e família servem: cada um precisa de um e-mail Google e precisa aceitar o convite.

## 3. Gerar o pacote (.aab)

1. Abra https://www.pwabuilder.com, cole `https://mayllon07.github.io/poupae/` e vá em **Package for stores → Android → Google Play**.
2. Em **Package ID**, use `io.github.mayllon07.poupae`, o mesmo do .apk atual.
3. **Chave de assinatura:**
   - Se você ainda tem o arquivo `signing.keystore` (e a senha) do .apk que já está no site, escolha **Use mine** e envie esse arquivo.
   - Se não tem, deixe o PWABuilder criar uma chave nova e **guarde o .zip em lugar seguro**. Perder a chave significa não conseguir mais atualizar o pacote.
4. Baixe o .zip. Ele contém o `.aab` (é isso que vai para a loja), o `.apk` de teste, a chave e um `assetlinks.json`.

## 4. Tirar a barra de endereço (Digital Asset Links)

Para o app abrir sem barra de endereço, o Android confere o arquivo
`/.well-known/assetlinks.json` **na raiz do domínio**, ou seja, em
`https://mayllon07.github.io/.well-known/assetlinks.json`. A cópia que existe
neste repositório fica em `/poupae/.well-known/`, e o Android não procura lá.
Sem esse arquivo o app funciona, mas mostra uma barra de endereço no topo.

Há dois caminhos:

- **Grátis:** crie um repositório público chamado exatamente `mayllon07.github.io` com dois arquivos:
  - `.well-known/assetlinks.json`
  - `.nojekyll` (vazio; garante que o GitHub publique a pasta que começa com ponto)

  Ative o GitHub Pages nele.
- **Mais profissional:** compre um domínio (por exemplo `poupae.com.br`, cerca de R$ 40 por ano no registro.br) e aponte para o GitHub Pages. O `assetlinks.json` passa a morar neste próprio repositório.

O `assetlinks.json` precisa ter **duas** impressões digitais SHA-256:

1. A da sua chave (vem no .zip do PWABuilder; a atual é `E6:36:1A:2B:…:64:A1`).
2. A da **Assinatura de apps do Google Play**. O Google assina de novo o pacote que você envia. Ela aparece no Play Console em **Testar e lançar → Configuração → Integridade do app → Assinatura de apps**.

Se faltar a segunda, o app baixado da loja volta a mostrar a barra de endereço.

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "io.github.mayllon07.poupae",
    "sha256_cert_fingerprints": [
      "SHA-256 DA SUA CHAVE",
      "SHA-256 DA ASSINATURA DO GOOGLE PLAY"
    ]
  }
}]
```

## 5. Ficha da loja (textos prontos)

**Nome do app** (até 30 caracteres)
> Poupaê: metas de economia

**Descrição curta** (até 80)
> Divida seu sonho em pequenos depósitos e acompanhe cada passo até a meta.

**Descrição completa**
> Quer juntar dinheiro para uma viagem, a reserva de emergência ou aquele sonho que parece distante? O Poupaê transforma o valor total em uma rota de pequenos depósitos que cabem no seu bolso.
>
> COMO FUNCIONA
> • Diga quanto quer juntar, até quando e quanto consegue guardar por mês.
> • O Poupaê calcula o plano: depósitos semanais, quinzenais ou mensais, fixos ou crescentes.
> • A cada depósito feito, você marca no app e vê a meta enchendo.
>
> DESAFIOS PRONTOS
> • Desafio das 52 semanas
> • Desafio dos envelopes
> • Dias sem gastar
>
> MOTIVAÇÃO DE VERDADE
> • Níveis e experiência: suba de Semente a Lenda do Poupaê.
> • Conquistas a cada marco: 25%, 50%, 75% e meta concluída.
> • Sequência de depósitos no prazo.
> • Mensagens com personalidade (dá para desligar).
>
> FEITO PARA A VIDA REAL
> • Veja quanto sua meta vai custar com a inflação e corrija o valor com um toque.
> • Anote onde o dinheiro está guardado e veja tudo somado.
> • Esconda os valores com um toque quando estiver em público.
> • Tema escuro, claro ou automático.
> • Funciona sem internet e sincroniza entre celular e computador.
>
> SEM PEGADINHA
> • Gratuito e sem anúncios.
> • Não pede acesso ao seu banco e não movimenta dinheiro.
> • Seus dados não são vendidos. Exclua a conta quando quiser, pelo próprio app.
>
> O Poupaê é uma ferramenta de organização. Não é banco e não faz recomendação de investimento.

**Categoria:** Finanças.
**Tags sugeridas:** orçamento, poupança, metas.

## 6. Formulários do Play Console

**Política de privacidade:** `https://mayllon07.github.io/poupae/privacidade.html`

**Acesso ao app:** o app pede login. Informe uma conta de teste (e-mail e senha) criada só para o revisor, com uma meta de exemplo. Sem isso o Google rejeita o envio.

**Anúncios:** o app **não** contém anúncios.

**Classificação de conteúdo:** categoria "Utilitário, produtividade, comunicação ou outro". Responda "não" a violência, sexo, apostas e compras. O resultado esperado é Livre.

**Público-alvo:** marque **18 anos ou mais** ou, se quiser alcançar adolescentes, de 13 em diante. Não marque faixas abaixo de 13, porque isso ativa as regras do programa Famílias.

**Recursos financeiros:** declare que o app é de organização e planejamento pessoal e que **não** oferece conta bancária, empréstimo, pagamentos, investimentos nem cripto.

**Segurança dos dados:**

| Pergunta | Resposta |
|---|---|
| Coleta ou compartilha dados? | Coleta: sim. Compartilha: não. O Firebase é prestador de serviço e não conta como compartilhamento. |
| Dados criptografados em trânsito? | Sim |
| Usuário pode pedir exclusão? | Sim, no app e pelo link `privacidade.html#excluir` |
| Informações pessoais: **Nome** | Coletado, obrigatório. Finalidade: funcionalidade do app e gerenciamento da conta |
| Informações pessoais: **Endereço de e-mail** | Coletado, obrigatório. Finalidade: gerenciamento da conta |
| Fotos e vídeos: **Fotos** | Coletado, opcional (foto de perfil e capa da meta). Finalidade: funcionalidade do app |
| Informações financeiras: **Outras informações financeiras** | Coletado, obrigatório (valores das metas que a pessoa digita). Finalidade: funcionalidade do app |
| Todo o resto (local, contatos, atividade, IDs de dispositivo etc.) | Não coletado |

**Aplicativo de notícias, saúde, governo:** não.

## 7. Enviar

1. Em **Teste fechado**, crie uma versão e envie o `.aab`.
2. Adicione os 12 testadores (uma lista de e-mails) e mande para eles o link de participação.
3. Depois de 14 dias, peça acesso à **produção** no painel. O Google faz algumas perguntas sobre o teste.
4. A primeira revisão leva de alguns dias a uma semana.

Depois de publicado, as atualizações do app vêm do site. Só é preciso enviar
um `.aab` novo se mudar algo do pacote Android em si (nome, ícone ou cor da
barra).
