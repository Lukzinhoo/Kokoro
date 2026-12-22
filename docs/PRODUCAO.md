# Antes de abrir ao público

Com o banco do próprio código, siga [HOSPEDAGEM.md](HOSPEDAGEM.md); os itens de
Supabase, SMTP e CAPTCHA abaixo são só para quem usar o Supabase.

- [ ] Banco criado pelo Vercel e *Site URL* preenchida (README)
- [ ] SMTP próprio (sem ele, só a equipe recebe e-mails), com SPF, DKIM e DMARC no domínio
- [ ] CAPTCHA em *Authentication → Attack Protection* (exige adicionar o
      desafio ao cadastro)
- [ ] Backups: diários no plano Pro; no gratuito, exporte com
      `npx supabase db dump`
- [ ] Alertas de erro e de uso no Supabase e no Vercel
- [ ] Termos e política revisados por advogado, com responsável e canal de
      contato; depois, atualize `src/domain/legal.ts` e a versão
- [ ] Antes de cobrar: preços definidos, pagamento com confirmação no
      servidor, cancelamento e reembolso nos termos, `trial_open` desligado
      (DATABASE.md) e hospedagem que permita uso comercial
- [ ] Pelo menos uma pessoa na moderação, com rotina diária
- [ ] Teste em aparelhos Android e iPhone reais
- [ ] Decidir sobre verificação de idade por documento

## Voltar atrás

O app volta pelo Vercel, em *Deployments → Promote to Production*. Sem as
variáveis do Supabase ele volta ao modo demonstração. Migrações novas devem
ser arquivos novos em `supabase/migrations`; `rollback/desfazer_tudo.sql`
apaga todos os dados.
