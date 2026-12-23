# Implementação e validação de Cartographer 0.1.0

## Ambiente local em 23/12/2026

| Item | Evidência |
| --- | --- |
| Repositório independente | `~/Projects/Cartographer`, branch main |
| Instalação | `~/Downloads/FoundryVTT-Linux-14.371`, pacote 14.371.0 |
| Dados | `~/.local/share/FoundryVTT/Data` |
| Link | `~/.local/share/FoundryVTT/Data/modules/cartographer` aponta para o repositório |
| Servidor local | Status da API em localhost na porta 30000 confirmou Foundry 14.371 com o mundo ativo |
| Publicação dos arquivos | HTTP 200 para o manifesto e carregamento dos scripts e CSS pelo link |

O conteúdo do mundo não foi copiado nem alterado. O navegador de teste recebeu a página de entrada sem autenticação e sem catálogo de módulos. Nenhuma janela de gerência do Foundry estava acessível na interface gráfica consultada. A ativação no mundo está pendente. Não houve reinício, alteração direta do banco ou modificação do Core ou do sistema.

## Inspeção e revisão

A proposta teve sete revisores independentes. A revisão de prontidão teve três revisores em contexto novo. O pedido de execução contínua orientou a escolha do formato Classic e a consolidação das etapas sem confirmações intermediárias. A inspeção local consta em [FOUNDRY-V14.md](FOUNDRY-V14.md).

A revisão de código tratou de entradas de estilo fora dos limites, compatibilidade do formulário, cancelamento, eventos no controle nativo e descarte de texturas. A interface usa campo de nome no próprio painel para permitir edição de presets no Electron. O escopo continua limitado a Map Notes.

## Testes locais

Execute na raiz do repositório com Node 22.

```sh
node tests/style.test.mjs
for file in scripts/*.mjs tests/*.mjs tests/*.cjs; do node --check "$file" || exit 1; done
git diff --check
```

Oito testes de lógica passaram. Cobrem manifesto, serialização dos seis presets, lista permitida de campos, compatibilidade do modo textual, permissões simuladas, rejeição de lote inválido, escala, limites, versões e entradas malformadas e registro dos 48 SVGs.

## Chromium e Foundry

O teste opcional usa Playwright já instalado na máquina. O módulo distribuído não depende dele. Para reproduzir, aponte NODE_PATH para a pasta node_modules que contém playwright, CHROMIUM para o executável disponível e FOUNDRY_APP para resources/app da instalação local. Com o servidor ativo, execute `node tests/browser.cjs`. FOUNDRY_URL permite escolher a origem local.

O teste usa uma página descartável de entrada, o template de NoteConfig da instalação, os campos do esquema BaseNote, FormDataExtended, o carregador de texturas, ícones nativos e PIXI 7.4.3. A sessão não entra no mundo. Hooks, cena, notas, catálogo e ações de gravação usam objetos em memória. O File Picker exige autenticação e foi substituído pelo campo de caminho na simulação.

Passaram montagem sem duplicação, prévia com pixels, serialização de District, alvo de clique simulado, escala de tela, hover, atualização por flags, descarte, reset, criação, atualização, duplicação, renomeação, exclusão, cópia e colagem de presets, padrão por cena e lote simulado. Não houve erro de página ou console na execução final desta bateria.

Uma amostra de 100 marcadores de texto executou 200 mudanças de escala e 200 eventos adicionais com escala idêntica em cerca de 2,2 ms no navegador de teste. Os sprites conservaram a identidade e o pai oculto permaneceu oculto. A medição abrange os callbacks locais. Não mede FPS, consumo de GPU ou impacto em uma cena real.

## Pendências de execução autenticada

1. Em sessão GM autorizada, verificar o catálogo e ativar somente Cartographer. Conferir os demais módulos antes e depois da recarga.
2. Em ambiente de desenvolvimento com dados descartáveis, criar e editar notas, cancelar alterações, testar o File Picker e recarregar para conferir persistência, imagem e fontes reais.
3. Comparar GM e jogador com níveis, permissões, exploração e zoom distintos. Verificar clique duplo, abertura do Journal, seleção, arraste e visibilidade ao mudar o acesso.
4. Testar gravação individual e coletiva, sincronização, conflitos de catálogo, desativação e reativação. Conferir vínculos, posições e flags alheias.
5. Medir tempo de quadro e memória com e sem o módulo, observar console e validar coexistência com os módulos ativos.

O limite da seleção retangular nativa continua ligado ao tamanho original do documento. O padrão da cena é uma cópia. Alterações simultâneas por dois GMs ainda podem disputar a última gravação.

## Biblioteca de ícones

O Chromium decodificou os 48 SVGs servidos pelo módulo. Na ficha simulada, a busca por safehouse retornou as duas variantes, a seleção monocromática atualizou o campo nativo e o preset Investigation carregou a textura colorida. O teste usa um catálogo de ícones em memória e preserva as entradas nativas.
