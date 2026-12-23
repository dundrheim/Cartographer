# Cartographer

Cartographer 0.1.0 personaliza as Map Notes do Foundry VTT V14. A mesma nota mantém sua posição, suas permissões e o vínculo com o Journal. O módulo funciona sem dependências externas ou vínculo obrigatório com um sistema de jogo.

## Instalação

O diretório `Data/modules/cartographer` deve apontar para a raiz que contém `module.json`. A instalação local usa um link simbólico. Em uma sessão de GM com permissão para gerenciar módulos, abra **Settings → Manage Modules**, marque **Cartographer** e salve. Se o Foundry ainda não listar o módulo, programe a reinicialização do servidor fora da sessão de jogo. Após a recarga, abra uma Map Note e confira a aba **Appearance**.

## Editar um pin

A galeria começa com 24 símbolos do Cartographer em duas versões SVG. Pesquise **Color** para ver as variantes coloridas ou **Monochrome** para encontrar as brancas e aplicar uma cor. Os ícones nativos continuam disponíveis. Os cinco presets gráficos iniciais usam as variantes coloridas. Catálogos já salvos preservam suas escolhas.

1. Abra a configuração nativa de uma nota. **Note** mantém vínculo, posição e visibilidade. **Appearance** reúne ícone e legenda.
2. Pesquise uma miniatura ou escolha a opção personalizada no seletor de ícone para abrir o File Picker. Ajuste tamanho visual, opacidade, rotação, contorno, sombra, formato e preenchimento.
3. Em **Label**, ajuste texto, fonte, peso, cor, opacidade, contorno, sombra, fundo, distância e posição. Passe o cursor pela prévia para conferir **Hover**. **Always** exige texto explícito para evitar a exibição permanente de nomes herdados.
4. Para nomear uma região, aplique **District** e escreva o nome. **Text only** centraliza o texto e mantém a área de clique. O ícone nativo continua salvo para uso sem Cartographer.
5. Use **Map Scale** para acompanhar o mapa ou **Screen Scale** para manter o tamanho na tela de cada cliente. O zoom da amostra afeta somente a prévia.
6. Confira **Use style** e salve a ficha. **Reset** desativa os efeitos e mantém os valores dos campos nativos. Fechar sem salvar descarta o rascunho da nota.

## Presets

O catálogo inicial traz Institution, Threat, Investigation, Safehouse, Point of Interest e District. **Apply** e **Paste** alteram o rascunho. **Copy** guarda o estilo durante a sessão local.

O GM pode abrir **Shared presets & scene**, informar um nome e usar **Save as** para salvar o visual atual. **Update** substitui o visual do preset selecionado pelo rascunho. Também há ações para duplicar, renomear e excluir. As ações compartilhadas são independentes do salvamento da nota.

**Set scene default** guarda uma cópia do preset selecionado para novas notas. Alterar ou apagar o preset preserva a cópia e as notas existentes. Uma nova nota incompatível mantém o visual nativo. **Clear default** remove o padrão da cena.

Para aplicar em lote, selecione o preset e marque os destinos na lista da cena. Confira a quantidade na confirmação. A validação de permissões e compatibilidade antecede o envio. O estilo exclui texto, coordenadas, Journal, página, permissões, alcance de visão e flags de terceiros.

## Desativar

Desmarque Cartographer pelo gerenciador nativo e recarregue. As propriedades nativas salvas continuam nos documentos. Os efeitos adicionais ficam armazenados para a reativação.

## Referência

- [Desenho técnico](docs/designs/cartographer.md)
- [APIs da build 14.371](docs/FOUNDRY-V14.md)
- [Implementação, testes e pendências](docs/VALIDACAO.md)
- [Histórico](CHANGELOG.md)
