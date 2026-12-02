-- Histórico com o "antes -> agora" de cada atualização (pedido do Pedro, 02/12/2026).
-- Só acrescenta uma coluna opcional; não altera nem apaga nada do que já existe.
-- Formato: {"contrato":{"de":"6888225","para":"7001234"},
--           "tecnico":{"de":"Marcos","para":"João"},
--           "capacidade":{"de":8,"para":16},
--           "portas":[3,5]}

alter table public.historico_cto
  add column if not exists alteracoes jsonb null;

comment on column public.historico_cto.alteracoes is
  'O que mudou na atualização: contrato, técnico e capacidade (de/para) e números das portas alteradas. Só para consulta.';
