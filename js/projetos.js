// Conteúdo dos quatro projetos. Tudo o que o visitante lê está aqui,
// separado do código gráfico, para ser fácil de corrigir.
window.FIO = window.FIO || {};

FIO.projetos = {
  moda: {
    titulo: "Coleção de fim de curso",
    data: "Julho de 2019 · Lisbon School of Design",
    papel: "Desenho e confeção das peças",
    texto: "Três peças: um body em renda branca, uma saia azul com rosáceas de tule franzido aplicadas à mão e um casaco comprido em organza e cetim pretos com os mesmos motivos. Foi aqui que o fio começou.",
    imagens: [
      {src: "assets/moda/sessao-1.jpg", alt: "Duas modelos vestem a saia azul de tule e o casaco preto de organza."},
      {src: "assets/moda/sessao-2.jpg", alt: "Modelo de perfil com o casaco preto de organza com rosáceas de tule."}
    ],
    creditos: "Fotografia: Bernardo Coelho · Modelos: Central Models · Maquilhagem: Ana Cláudia Santos e Rodolfo Almeida · Cabelo: António Crispin",
    links: []
  },
  circuito: {
    titulo: "Sistema de controlo de acessos",
    data: "Novembro de 2026 · Arquitetura de Computadores (UAb)",
    papel: "Projeto, montagem e teste do circuito no Digital Works",
    texto: "Um contador de 4 bits com divisor por 10, a validação de um código com " +
      "portas XOR e uma máquina de 4 estados com dois flip-flops D, que só abre a " +
      "porta quando o código está certo. A bancada mostra uma versão simplificada, " +
      "o circuito completo está no ficheiro original.",
    imagens: [],
    creditos: "",
    links: [{href: "projetos/circuito/2203977C.dwm", texto: "Descarregar o circuito (Digital Works, .dwm)", download: true}]
  },
  contentores: {
    titulo: "Planeador de carregamento de contentores",
    data: "Em desenvolvimento · 2026 · Programação por Objetos (UAb)",
    papel: "Conceção e programação (Python)",
    texto: "Trabalho num transitário que expede mercadoria para a Madeira e os Açores. " +
      "Esta aplicação diz ao operador o que carregar em cada contentor, e por que ordem, " +
      "respeitando o peso, o volume e as regras de compatibilidade (alimentares não vão " +
      "com químicos), e diz ao chefe de armazém quantos contentores tem de pedir.",
    imagens: [],
    creditos: "",
    links: []
  },
  site: {
    titulo: "Site Afagamentos Abílio Trindade",
    data: "Novembro de 2026",
    papel: "Desenho e programação (HTML, CSS e JavaScript)",
    texto: "O site da empresa do meu pai, que afaga e enverniza pavimentos de madeira desde 1988: " +
      "comparador de antes e depois, galeria de obras, logótipo desenhado em gravura e " +
      "texturas de madeira geradas por código.",
    imagens: [],
    creditos: "",
    links: [{href: "https://trindadejessica.github.io/afagamentos/", texto: "Abrir o site"}]
  }
};

// Dados da aplicação simplificada que aparece no telemóvel do armazém.
FIO.contentores = [
  {
    id: "X",
    codigo: "MUTU 529620/2",
    tipo: "40 pés · temperatura ambiente",
    destino: "Ponta Delgada",
    volumes: [
      {id: 9432, desc: "Palete de mobiliário", peso: 410, sobrepor: false},
      {id: 9433, desc: "Caixas de loiça", peso: 220, sobrepor: true},
      {id: 9460, desc: "Rolos de pavimento", peso: 380, sobrepor: true},
      {id: 9461, desc: "Plantas em vaso", peso: 150, sobrepor: false},
      {id: 9475, desc: "Tintas (químicos)", peso: 300, sobrepor: true}
    ]
  },
  {
    id: "Y",
    codigo: "MUTU 530118/7",
    tipo: "20 pés · refrigerado",
    destino: "Funchal",
    volumes: [
      {id: 9440, desc: "Lacticínios", peso: 640, sobrepor: true},
      {id: 9441, desc: "Fruta", peso: 520, sobrepor: true},
      {id: 9452, desc: "Peixe congelado", peso: 710, sobrepor: true},
      {id: 9458, desc: "Charcutaria", peso: 260, sobrepor: false}
    ]
  }
];
