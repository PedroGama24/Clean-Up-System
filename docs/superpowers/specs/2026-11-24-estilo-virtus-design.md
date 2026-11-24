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
- **Selo de ocupação:** só dois estados, usando a regra que já existe (crítica = 0 ou 1 vaga livre): "Crítica" (laranja, ícone de alerta) e "Com vagas" (verde, ícone de check), sempre com "N de M livres". Ele fica num catálogo único (`lib/status/ocupacao.ts`) e num componente `StatusBadge`. Nenhum limite novo foi inventado.
