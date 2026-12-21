/* =====================================================================
   DADOS DO PLANO: este é o único arquivo que precisa ser editado.

   1. Mude o que precisar, entre aspas.
   2. Atualize "atualizadoEm" (ano-mês-dia).
   3. Clique em "Commit changes". A página muda em alguns minutos.

   Campo sem informação: deixe "" ou null. A página mostra "a definir".
   ===================================================================== */
const DADOS = {
  titulo: "Plano Brasil–Canadá 2027",
  meta: "Meta: cinco idas de Isabel a Calgary, em blocos.",
  regraCriancas: "A rotina das crianças em Vitória da Conquista não muda.",

  // ano-mês-dia da última edição destes dados
  atualizadoEm: "2026-12-20",

  // "nao" ou "sim"
  rendaConfirmada: "nao",
  textoLiberacao: "Renda líquida conjunta suficiente e confirmada. Até lá, e enquanto o trabalho de Isabel na EXSAT impedir viagens, os blocos ficam sem data.",

  // Valores em CAD. A sobra mensal e a meta total são calculadas a partir daqui.
  numeros: {
    rendaLiquida: 6760,
    custoCasas: 5300,
    viagens: 5,
    custoPorViagem: 2500,
    reservaDocumentos: 5000
  },

  // status: "nao-iniciado" | "em-andamento" | "travado" | "concluido"
  colunas: [
    {
      titulo: "Fazer agora",
      etapas: [
        { id: "renda-remota", titulo: "Buscar renda remota", responsaveis: ["Isabel", "Kim"], prazo: "nesta semana", status: "nao-iniciado",
          descricao: "Montar um currículo por pessoa e testar 5 candidaturas bem escolhidas por semana, cada um." },
        { id: "exsat", titulo: "EXSAT e caixa da transição", responsaveis: ["Isabel"], prazo: "nesta semana", status: "nao-iniciado",
          previsao: "primeiro pagamento em março de 2027",
          descricao: "Confirmar o primeiro pagamento. Até receber, esse dinheiro não entra nas contas." },
        { id: "ingles-custos", titulo: "Inglês + redução de custos", responsaveis: ["Isabel", "Kim"], prazo: "rotina semanal", status: "nao-iniciado",
          descricao: "Isabel estuda 1h por dia. Juntos, escolhem 3 cortes nas contas e anotam quanto liberam por mês." }
      ]
    },
    {
      titulo: "Resolver em paralelo",
      etapas: [
        { id: "divorcio", titulo: "Divórcio", responsaveis: ["Isabel"], prazo: "nesta semana", status: "nao-iniciado",
          previsao: "finalização em janeiro de 2027",
          descricao: "Confirmar andamento, próximo passo e documentos que faltam." },
        { id: "casamento-civil", titulo: "Casamento civil", responsaveis: ["Isabel", "Kim"], prazo: "cotar agora", status: "nao-iniciado",
          descricao: "Pedir orçamento e lista ao cartório, em R$. Marcar depois do divórcio." },
        { id: "imigracao", titulo: "Imigração e assessoria", responsaveis: ["Isabel", "Kim"], prazo: "próximas 2 semanas", status: "nao-iniciado",
          descricao: "Separar documentos, verificar elegibilidade e comparar 2 orçamentos com fazer por conta própria.",
          links: [
            { texto: "IRCC: checklist e assessoria (em inglês)", url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship/spouse-partner-children/apply.html" }
          ] }
      ]
    },
    {
      titulo: "Depois de liberar",
      dependeDaRenda: true,
      etapas: [
        { id: "aportes", titulo: "Começar os aportes", responsaveis: ["Isabel", "Kim"], prazo: "sem mês fixo", status: "nao-iniciado",
          descricao: "Depois de confirmar a renda líquida, definir a data do primeiro aporte." },
        { id: "primeira-viagem", titulo: "Comprar a primeira viagem", responsaveis: ["Isabel", "Kim"], prazo: "antes da compra", status: "nao-iniciado",
          descricao: "Confirmar trabalho compatível, rotina das crianças, documento de entrada e dinheiro separado.",
          links: [
            { texto: "IRCC: documento de entrada (em inglês)", url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/check-visa-eta.html" }
          ] },
        { id: "proximos-blocos", titulo: "Planejar os próximos blocos", responsaveis: ["Isabel", "Kim"], prazo: "após a volta", status: "nao-iniciado",
          descricao: "Usar o custo real e a rotina do primeiro encontro para decidir os próximos." }
      ]
    }
  ],

  // rendaLiquida: valor mensal conjunto em CAD, quando houver proposta concreta
  cenarios: [
    { titulo: "Isabel no remoto", descricao: "Kim continua na Beerworx.", rendaLiquida: null },
    { titulo: "Os dois mudam", descricao: "Cada um encontra uma nova opção.", rendaLiquida: null },
    { titulo: "Kim muda de trabalho", descricao: "Isabel foca na Femik se a renda líquida cobrir contas e reserva.", rendaLiquida: null },
    { titulo: "Outra combinação", descricao: "Comparar renda líquida e se o trabalho permite as viagens.", rendaLiquida: null }
  ],

  passosCandidatura: [
    { titulo: "Filtrar", descricao: "Salário, país onde pode trabalhar, horário e flexibilidade." },
    { titulo: "Adaptar", descricao: "A IA destaca experiências reais para a vaga." },
    { titulo: "Revisar e enviar", descricao: "Cada um revisa e envia a própria candidatura." },
    { titulo: "Acompanhar", descricao: "Registrar vaga, link, data e status. Rever juntos, 20 min por semana." }
  ],

  // Exemplo de linha:
  // { pessoa: "Isabel", vaga: "...", empresa: "...", link: "https://...", data: "2027-01-31", status: "enviada" }
  // status: "a-enviar" | "enviada" | "em-conversa" | "proposta" | "encerrada"
  candidaturas: [],

  // status: "a-definir" | "janela-escolhida" | "comprada" | "realizada"
  // custoReal: em CAD, preenchido depois da viagem
  blocos: [
    { id: "01", janelaPrincipal: "", janelaReserva: "", status: "a-definir", custoReal: null },
    { id: "02", janelaPrincipal: "", janelaReserva: "", status: "a-definir", custoReal: null },
    { id: "03", janelaPrincipal: "", janelaReserva: "", status: "a-definir", custoReal: null },
    { id: "04", janelaPrincipal: "", janelaReserva: "", status: "a-definir", custoReal: null },
    { id: "05", janelaPrincipal: "", janelaReserva: "", status: "a-definir", custoReal: null }
  ],
  regraCompra: "Só comprar com dinheiro separado e condições confirmadas. Uma decisão de cada vez.",
  condicoesCompra: "Condições: trabalho compatível, rotina das crianças, documento de entrada e dinheiro separado."
};
