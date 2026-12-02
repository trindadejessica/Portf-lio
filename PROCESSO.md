# Registo do processo

> Registo das decisões, dos problemas e de como foram resolvidos. Completar com as minhas notas, datas e o que eu própria testei e mudei.

## Novembro de 2026 · ideia

- Comecei por pensar em "vários mundos no meu mundo": um mundo por projeto, cada um com som e história.
- Pesquisei portefólios 3D existentes para não repetir ideias comuns (salas de exposição, ilhas, sistemas solares).
- Pus de lado a metáfora da madeira e do afagamento: o site é da empresa do meu pai e o trabalho com madeira é dele, não meu.
- Desisti da aplicação de cores de unhas: dava muito trabalho e não acrescentava a uma área técnica nova.
- Escolhi **O Fio**: fio de costura (moda), fio elétrico (circuito), o fio condutor da minha formação. O fio muda de material em cada projeto.
- Fiquei com quatro projetos: a coleção de fim de curso de moda, o circuito de controlo de acessos de Arquitetura de Computadores, o planeador de contentores (em desenvolvimento em Programação por Objetos) e o site Afagamentos.

## Paisagem

- Queria uma paisagem à volta do fio, e não espaço vazio. Ficou uma manta de retalhos ondulada que o fio cose: cada retalho tem a cor do projeto mais próximo e costuras pontilhadas nas bordas.
- A altura do tecido é uma soma de senos. A mesma função está escrita em JavaScript e em GLSL, porque o fio e a câmara precisam de saber a altura do tecido sem perguntar à GPU.

## Salas

- **Moda.** Atelier com quadros de cortiça e croquis a lápis (desenhados por código), mesa de corte com um molde aberto, manequim com saia de tule e máquina de costura. O pedal faz a máquina coser e o tecido avança um ponto por volta do volante.
- **Arquitetura.** Oficina com a placa montada: relógio, divisor por 10, contador de 4 bits, validação com XOR e OR (CC = /CE) e máquina de estados com dois flip-flops. A placa é simplificada e isso está escrito na ficha.
- **Contentores.** Armazém com estantes, contentor de 40 pés à porta do cais, empilhador com operador que faz o ciclo pegar, levar, largar, voltar. O operador pára quando me aproximo e pergunta se já usei a aplicação.
- **Site.** Quarto com chão de madeira em espinha com reflexo. A caixa abre-se e a tábua raspa-se.

## Problemas encontrados e como os resolvi

| Problema | Causa | Solução |
|---|---|---|
| A página não arrancava | `-x ** 2` é um erro de sintaxe em JavaScript | Parênteses: `-(x ** 2)` |
| Cores diferentes durante as transições | O tone mapping do Three.js não se aplica quando se desenha para um render target | Desliguei o tone mapping em todo o lado e converti para sRGB no fim do shader da transição |
| Tecidos muito escuros | A cor do material multiplicava a textura que já tinha essa cor | Cor do material a branco quando há textura de tecido |
| Sentada à máquina via-se as costas da cadeira | A câmara estava atrás da cadeira | Câmara no lugar do assento e campo de visão maior para ver o pedal |
| O chão parecia água | Ondulação do verniz demasiado forte | Mostrei só o reflexo para confirmar a câmara espelhada e reduzi a ondulação |
| O cobre parecia plástico cor de pêssego | Pouco contraste entre difusa e reflexo | Menos difusa, mais reflexo do céu e um céu de reflexo com chão escuro e horizonte claro |

## 1 de dezembro · revisão depois de experimentar

O que mudei depois de experimentar a primeira versão:

- **Andar livremente nas salas.** Na primeira versão a câmara estava presa num ponto. Fiz um controlador em primeira pessoa comum às salas (WASD, arrastar para olhar, clicar no chão para ir até lá, com um anel a marcar o destino), com colisões contra os móveis.
- **Explorar livremente no fio.** Para além de seguir o fio, pode-se voar sobre a manta e voltar ao fio quando se quiser.
- **Portas de saída com portal.** Cada sala tem uma porta. Ao abrir, a sala roda em espiral à volta da porta e o fio aparece lá dentro. É o mesmo shader da transição, com um segundo modo.
- **Luz da moda.** Não se percebia de onde vinha a luz. A parede da janela passou a ter um vão verdadeiro e as paredes fazem sombra, por isso o sol só entra pela janela. Há um feixe com pó a flutuar, candeeiros pendentes por cima da mesa de corte e uma lâmpada visível no candeeiro da máquina.
- **Tecido da máquina.** O tecido continuava a recuar depois de a costura acabar. Agora avança um ponto de cada vez, só quando a agulha está em cima, pára no fim da costura, e um novo toque no pedal começa um retalho novo.
- **Circuito.** Vista de cima da placa (clique ou T) e post-it redesenhado, porque o último dígito do código ficava cortado.
- **Armazém.** Clicar no rolo de etiquetas fazia andar sozinha (o clique passava para o chão). O rolo e a mesa passaram a ter mensagem própria e o destino ficou marcado no chão.
- **Quarto.** A caixa ficou sozinha na mesa de cabeceira. A câmara aproxima-se da caixa antes de a tampa abrir, e a tampa abre devagar com um pequeno ressalto. Depois de raspar, pode-se fechar a caixa e voltar a andar pelo quarto.
- **Sons de ambiente** em cada sala, passos, porta e portal.

## 1 de dezembro · segunda revisão

- **O fio parecia ter falhas.** O fio entrava e saía do tecido, e as partes meio enterradas pareciam uma fita rasgada. Agora corre sempre por cima, numa ondulação suave, e cada amostra da curva é empurrada para cima da superfície com uma margem que cobre a barra quadrada de aço.
- **Moda.** Os candeeiros pendentes eram luzes pontuais e iluminavam o tecto por cima do abajur. Passaram a ser luzes de foco viradas para baixo. O pó do feixe de sol agora entra de fora pela janela e desce ao longo do feixe. Acrescentei o body de renda branca ao texto da coleção.
- **Oficina.** A luz vinha de uma luz direcional sem fonte visível, e as sombras não batiam certo com as armaduras do tecto. Agora há duas armaduras fluorescentes (luzes de foco para baixo, a da bancada faz sombras) e um candeeiro articulado na bancada com a lâmpada à vista. As gavetas passaram a ter o móvel.
- **Armazém.** As paletes carregadas no contentor passaram a ser sólidas.
- **Quarto.** A luz do sol vinha do lado do armário (direção errada). Agora vem de fora da janela, e as paredes e o tecto fazem sombra. No shader do chão, a mancha de sol é calculada de forma exata: para cada ponto do chão, sigo o raio até ao plano da janela e vejo se passa pelo vão.

## Testes

- Testei cada sala com o modo de qualidade alto e baixo.
- Medi os tempos de frame com a tecla P (ver NOTAS-TECNICAS.md).
- Testei a abertura por duplo clique (`file://`) e com `python3 -m http.server`.

## Ferramentas

Ver LICENCAS.md. O código foi escrito com a ajuda de um assistente de IA (Claude, da Anthropic). As decisões de conceito, os conteúdos dos projetos e a revisão final são meus.
