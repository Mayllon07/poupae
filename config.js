/* ============================================================
   POUPAÊ — dados do dono do app

   É o único arquivo que você precisa editar para ligar o apoio
   por Pix e o contato da Política de Privacidade. Campos vazios
   escondem a parte correspondente do app — nada quebra.

   Tudo aqui fica público (qualquer um vê no site), então use só
   o que você aceita mostrar. Uma chave Pix aleatória é a opção
   mais discreta: não expõe CPF, telefone nem e-mail.
   ============================================================ */
window.POUPAE_CONFIG = {
  pix: {
    /* chave Pix: aleatória (recomendada), e-mail, CPF/CNPJ só com
       números, ou telefone no formato +5511999998888 */
    chave: "81496a84-d120-47e5-b149-f1e3c0891634",
    /* nome e cidade do recebedor, como o banco mostra para quem paga
       (até 25 e 15 letras; acentos são removidos automaticamente) */
    nome: "Mayllon Araujo Silva",
    cidade: "Conceição do", // como o Inter grava no código dele
  },

  /* opcional: link de apoio mensal (Apoia.se, Catarse, Ko-fi...) */
  apoioLink: "",

  /* Política de Privacidade: quem responde pelos dados e como falar
     com essa pessoa (e-mail ou link). A lei pede um canal de contato. */
  responsavel: "",
  contato: "",
};
