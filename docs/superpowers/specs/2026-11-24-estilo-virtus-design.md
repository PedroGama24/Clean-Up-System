# Estilo Virtus no Sistema CleanUp: etapas 1 e 2 (design curto)

Aprovado pelo Pedro em 24/11/2026 ("Sim, 1 e 2"). A auditoria completa está no vault: `Sistema CleanUp/Mapas/Auditoria de interface.md`.

## Por quê
O Pedro aprovou o visual do Virtus ("muito bom") e quer o mesmo visual e o mesmo padrão em todos os sistemas. A equipe BKO usa o cleanup todos os dias e deve sentir que é o mesmo produto.

## Objetivos
- **Etapa 1, base:** tokens de cor do Virtus (fundo cinza-quente, cartões brancos, azul Virtus, cores de status), Geist + Source Serif 4, menu lateral claro flutuante com pílula escura no item ativo (vira gaveta no celular), topo discreto com sol/lua (troca em círculo) e menu do usuário (nome, papel, e-mail, Aparência, Sair), esmaecer curto ao trocar de página. Tirar degradê, grade, vidro fosco e CAIXA ALTA.
- **Etapa 2, painel de CTOs:** cabeçalho numa linha (título + contexto à esquerda, Exportar + Novo clean up à direita); números em cartões brancos, e só "CTOs críticas" filtra (com estado visível); busca sempre à vista + botão "Filtros (n)" que desliza com Cidade/Técnico/BKO; filtros ligados como pílulas com X; "Limpar filtros" só quando há filtro; tabela com selo de ocupação (cor + ícone + texto) e "N de M livres"; tirar a caixa "Dica".

## Fora do escopo
Regra de negócio, SQL, dados, cálculo de vagas, as etapas 3 a 5, push e publicação.

## Restrições
Next.js 15 App Router e React 19; o build ignora erros de TypeScript, então rodar `tsc --noEmit` à parte. O cleanup não usa `motion` nem `radix` dropdown: usar CSS e `@base-ui/react` (já instalado). O site no ar não muda: tudo fica no branch `estilo-virtus`, mostrado localmente.

## Abordagens
1. **Adaptar os componentes do Virtus ao Next (escolhida):** mesmos tokens e o mesmo comportamento, reescritos como client components do Next com `usePathname`, menu com base-ui e animações em CSS. Nenhuma dependência nova.
2. Copiar tal e qual e instalar `motion` + `radix-ui`: mais perto do código do Virtus, mas são duas dependências novas só para enfeite.
3. Só trocar as cores: pouco trabalho, mas não entrega o menu lateral, o tema nem o topo, e o Pedro pediu o padrão inteiro.

## Decisões minhas (o Pedro pode corrigir)
- **Fontes por `next/font/google`** (Geist já vinha assim; Source Serif 4 entra do mesmo jeito). O Next baixa as fontes no build e as serve pelo próprio site, então não precisa de pacote novo e não há CSP para bloquear.
- **Tema sem piscar:** um script inline no `<head>` lê a escolha do tema antes da página aparecer (a chave é `cleanup-theme`).
- **Logo:** o mesmo `virtus-telecom.png` do Virtus (mesma empresa), com o texto "Sistema CleanUp".
- **Selo de ocupação:** só dois estados, usando a regra que já existe (crítica = 0 ou 1 vaga livre): "Crítica" (laranja, ícone de alerta) e "Com vagas" (verde, ícone de check), sempre com "N de M livres". Ele fica num catálogo único (`lib/status/catalog.ts`) e num componente `StatusBadge`. Nenhum limite novo foi inventado.

---

# Etapas 3 e 4: preenchimento do clean up (24/11/2026)

**Pedido do Pedro:** "desenhar literalmente uma CTO ali na parte das portas", ter um jeito mais rápido de mudar porta e contrato, e melhorar a passagem entre os passos, seguindo as 8 regras e o Estilo Virtus, "do jeito que eu estou querendo". **Como o BKO trabalha:** copia o número do contrato de outro sistema, cola, e escolhe o status de cada porta.

**Objetivo:** o fluxo de cada porta vira clicar → escolher o status (1 clique ou tecla 1–5) → colar o contrato → Enter, que passa para a próxima porta.

## Desenho (decisões minhas, dentro da autorização do Pedro)
- **3 passos em vez de 4**, iguais no Novo clean up e no Atualizar:
  1. **Dados da caixa**, com a capacidade 8/16 incluída;
  2. **Portas**;
  3. **Conferir e salvar**, com o resumo e as observações.
  - Uma barra de passos mostra onde a pessoa está, e os passos já feitos são clicáveis para voltar.
- **A CTO desenhada:** uma caixa com as portas numeradas.
  - Cada porta mostra cor + ícone + número, vindos de um catálogo único de status de porta.
  - Clique seleciona; Ctrl/Shift+clique seleciona várias; as setas movem a seleção.
  - A paleta com os 5 status (teclas 1–5) aplica o status às portas selecionadas.
- **Contratos:** uma lista só com as portas que pedem contrato (as mesmas regras de hoje).
  - Quando o status escolhido pede contrato, o campo da porta já recebe o foco para colar.
  - Enter vai para a próxima porta; espaços colados nas pontas são tirados.
- **No Atualizar:** as portas que mudaram desde o último clean up ganham uma marca "mudou", e o resumo mostra quantas mudaram.
- **No Novo:** voltar ao passo 1 e avançar de novo não apaga mais as portas já marcadas (só quando a capacidade muda).

**Não muda:** as validações (zod), a checagem de duplicidade, as rotas e ações de salvar, os nomes de status gravados no banco, a mensagem para o técnico e a regra de contrato obrigatório.

## Abordagens consideradas
1. **Caixa desenhada + paleta + lista de contratos (escolhida):** serve para quem usa o mouse e para quem usa o teclado, e o colar-e-Enter acompanha o jeito de trabalhar do BKO.
2. Só melhorar a tabela atual, com status em botões por linha: mais simples, mas não atende o "desenhar a CTO".
3. Colar uma lista inteira de contratos de uma vez: o BKO cola um contrato por vez, vindo de outro sistema, então traria complexidade sem ganho.
