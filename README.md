# O Fio · portefólio de Jéssica Trindade

E-fólio B de Computação Gráfica (UAb, 2026/27).

Um único fio atravessa uma manta de retalhos e liga os meus quatro projetos. O fio muda de material de projeto para projeto: lã na moda, cobre no circuito de Arquitetura de Computadores, aço de contentor no planeador de carregamentos e madeira no site da empresa do meu pai. Em cada projeto o fio dá um nó, e cada nó é uma porta para uma sala em 3D onde o projeto se descobre fazendo alguma coisa:

| Nó | Sala | O que se faz |
|---|---|---|
| Moda | Atelier com croquis, mesa de corte e máquina de costura | Sentar à máquina e carregar no pedal até coser |
| Arquitetura de Computadores | Oficina de eletrónica | Ligar a placa, escolher o código nos interruptores e validar |
| Planeador de contentores | Armazém de logística | Andar como operador, pegar no telemóvel e usar a aplicação |
| Site Afagamentos | Quarto com soalho envernizado | Abrir a caixa da mesa de cabeceira e raspar a madeira |

## Como executar

**Um comando:** abrir o ficheiro `index.html` num browser (duplo clique). Não precisa de servidor nem de instalação, todos os scripts são clássicos e nenhum ficheiro é carregado por `fetch`.

Em alternativa, com Python instalado, na pasta do portefólio:

```
python3 -m http.server 8000
```

e abrir `http://localhost:8000`.

## Requisitos do browser

- WebGL 2 (Chrome, Edge ou Firefox recentes, Safari 16.4 ou mais recente).
- Rato ou trackpad. Há atalhos de teclado em todas as salas, mas raspar e olhar em volta são mais naturais com o rato.
- Som: os sons começam no primeiro clique (regra dos browsers). Há um botão para desligar.
- Em computadores mais fracos, o botão **Qualidade** muda para o modo baixo (o mesmo que abrir `index.html?q=baixa`): menos resolução, sem sombras, menos geometria no fio e no tecido e reflexo do chão em menor resolução.

## Controlos

**No fio:** roda do rato, setas ou arrastar para seguir o fio · teclas 1 a 4 para saltar para um nó · Enter ou clique no nó para entrar.
**Explorar livremente** (botão ou tecla F): WASD ou setas para voar sobre a manta · Q e E para descer e subir · Shift para ir mais depressa · arrastar para olhar · F ou 1 a 4 para voltar ao fio. Perto de um nó aparece o botão para entrar.

**Em todas as salas:** WASD ou setas para andar · arrastar para olhar (também para cima e para baixo) · roda do rato para avançar · clicar no chão para ir até lá (aparece um anel no sítio) · cada sala tem uma **porta "Voltar ao fio"**: clicar nela ou chegar-se a ela abre-a e o portal leva de volta ao fio. O botão **Voltar (Esc)** no canto recua um passo (levantar da cadeira, sair da vista de cima, fechar a caixa) e, se não houver nada para recuar, sai da sala.

**Moda:** clicar na cadeira (ou Enter) para sentar · manter o pedal premido (ou a barra de espaço) para coser · ao fim da costura, carregar outra vez no pedal começa um retalho novo · Esc ou WASD para levantar.

**Arquitetura:** clicar na placa (ou T) para a ver de cima · L liga e desliga · 1 a 4 mudam os interruptores C3 a C0 · V valida · o post-it tem o código certo.

**Armazém:** E (ou clique) para pegar no telemóvel · o operador pára quando nos aproximamos.

**Quarto:** clicar na caixa (ou Enter) aproxima a câmara e abre-a · arrastar sobre a tábua para raspar (ou barra de espaço) · Esc, WASD ou clicar fora da tábua fecha a caixa e volta-se a andar pelo quarto.

**Tecla P** em qualquer sítio mostra o painel de medição: mediana e percentil 95 dos tempos de frame, chamadas de desenho e triângulos.

**Sons:** cada sala tem o seu ambiente (pássaros e rua na moda, zumbido das lâmpadas na oficina, pavilhão com eco no armazém, relógio e vento no quarto), passos diferentes em madeira e betão, a porta a abrir e o portal. Tudo sintetizado.

## Estrutura

```
index.html            página, estilos e interface HTML (painéis, telemóvel)
js/three.min.js       Three.js r160 (o ficheiro dado nas aulas, semana 14)
js/projetos.js        textos dos projetos e dados da aplicação dos contentores
js/sons.js            todos os sons, sintetizados com a Web Audio API
js/texturas.js        texturas desenhadas por código (canvas)
js/comum.js           interface, olhar com o rato, raycasting, divisões
js/mundo.js           o tecido, o fio, os nós, o céu e a câmara no fio
js/sala-moda.js       atelier de moda
js/oficina.js         oficina com a placa do circuito
js/armazem.js         armazém, empilhador e telemóvel
js/quarto.js          quarto, soalho com reflexo e tábua para raspar
js/app.js             arranque, estados, transição cosida, entrada, medição
assets/moda/          fotografias da coleção (só na interface HTML)
projetos/circuito/    ficheiro original do Digital Works (.dwm)
NOTAS-TECNICAS.md     os três destaques técnicos
PROCESSO.md           registo do processo
LICENCAS.md           ferramentas e recursos de terceiros
```

## Limitações conhecidas

- A placa da oficina é uma simulação simplificada do circuito (está dito na própria ficha). O circuito completo está no ficheiro `.dwm`.
- O ficheiro `three.min.js` mostra um aviso na consola a dizer que a versão em script clássico está obsoleta. É o ficheiro dado nas aulas e funciona normalmente. Foi mantido para o portefólio abrir por duplo clique, sem servidor.
- No telemóvel funciona com toque (arrastar o dedo para olhar, tocar no chão para andar, tocar nos objetos), em qualidade baixa por omissão. O modo de explorar livremente precisa de teclado e não aparece em ecrãs táteis.
- No telemóvel tem de ser aberto a partir de um endereço (GitHub Pages ou outro servidor). Os gestores de ficheiros do Android abrem só o `index.html`, sem a pasta `js/`, e a página fica parada em "A preparar…".
