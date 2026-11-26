-- Preços iniciais (regra aprovada na Etapa 3). Podem ser alterados pelo admin em PUT /api/precos/:tipo.
-- ON CONFLICT: não sobrescreve valores que já tenham sido ajustados.
INSERT INTO "tabela_precos" ("tipo", "primeira_hora", "hora_adicional", "diaria_maxima", "tolerancia_minutos", "atualizado_em") VALUES
  ('carro',    10.00,  5.00,  50.00, 15, NOW()),
  ('moto',      6.00,  3.00,  30.00, 15, NOW()),
  ('van',      15.00,  7.00,  70.00, 15, NOW()),
  ('caminhao', 20.00, 10.00, 100.00, 15, NOW())
ON CONFLICT ("tipo") DO NOTHING;
