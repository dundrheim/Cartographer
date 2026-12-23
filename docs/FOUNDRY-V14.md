# Cartographer no Foundry VTT 14.371

## Inspeção de planejamento

A versão instalada foi conferida em `resources/app/package.json`. Os caminhos abaixo são relativos a `resources/app`. As referências públicas são [Note](https://foundryvtt.com/api/v14/classes/foundry.canvas.placeables.Note.html) e [NoteConfig](https://foundryvtt.com/api/v14/classes/foundry.applications.sheets.NoteConfig.html). As observações de código ainda precisam de testes dentro do canvas.

| Fonte local | Comportamento observado | Implicação |
| --- | --- | --- |
| `common/documents/note.mjs` | O esquema aceita `iconSize` a partir de 32 e `fontSize` de 8 a 128. A criação consulta NOTE_CREATE. O GM e o autor recebem nível de proprietário fora de compêndios. | Validar permissões no momento da gravação. Ocultar o ícone visualmente sem gravar tamanho zero. |
| `client/documents/note.mjs` | O rótulo usa texto, nome da página, nome do Journal ou tradução de desconhecido, nessa ordem. | Resolver o rótulo em cada cliente. Nunca copiar o rótulo resolvido para um preset. |
| `client/applications/sheets/note-config.mjs` e `templates/scene/note/config.hbs` | A janela de 480 px reúne conteúdo, posição, ícone e legenda. O formulário combina `icon.selected` e `icon.custom` em `texture.src`. | Reaproveitar os controles e o File Picker. Testar a troca de uma imagem personalizada por um ícone nativo, inclusive ao cancelar. |
| `client/canvas/placeables/note.mjs` | A visibilidade considera acesso, visão, exploração e tolerância de um quarto de `iconSize`. A seleção retangular usa limites derivados desse tamanho. | Preservar o cálculo nativo. Comparar acesso perto do limite da visão antes e depois de aplicar um preset. |
| `client/canvas/placeables/placeable-object.mjs` e `client/canvas/placeables/note.mjs` | Existem hooks de desenho, atualização visual e destruição. A atualização de uma Note não agenda explicitamente um redesenho para alterações apenas em flags. | Verificar atualizações de flags vindas de outro cliente e evitar renderização duplicada. |
| `client/canvas/containers/elements/control-icon.mjs` | O controle mantém sua própria área de interação e pivô. | Conferir clique, hover e arraste em pins de texto e em ambos os modos de escala. |
| `client/canvas/board.mjs` | O hook `canvasPan` recebe a posição após o ajuste da escala do palco. | Ignorar deslocamentos sem alteração de escala. Em zoom, atualizar apenas transformações locais. |

## Verificação no servidor

A consulta de leitura ao endpoint local `/api/status` confirmou a build 14.371 e o mundo ativo. Essa consulta não comprova que um cliente esteja pronto, que o módulo esteja carregado ou que haja uma sessão de GM disponível. A ativação e os testes funcionais permanecem pendentes.

## Ativação e reversão

Na build inspecionada, `client/applications/sidebar/apps/module-management.mjs` identifica a configuração mundial como `core.moduleConfiguration`. O gerenciador verifica dependências e solicita recarga do mundo quando há diferenças (linhas 488–507).

Antes de ativar, conferir o ID do mundo na sessão GM e a presença de `cartographer` no catálogo. Comparar os módulos marcados antes e depois, com diferenças restritas ao Cartographer. Coordenar a recarga para preservar a sessão ativa. Após a recarga, verificar `game.ready` e `game.modules.get("cartographer")?.active`. Para reverter, desmarcar apenas Cartographer pelo mesmo gerenciador. Não restaurar uma cópia antiga de todas as configurações sobre alterações posteriores.
