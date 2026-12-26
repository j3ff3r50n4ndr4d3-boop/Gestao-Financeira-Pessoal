# Meu Financeiro Pessoal — v3

Reconstrução com Cloudflare Pages Functions, Supabase Auth e Neon PostgreSQL.

## Estrutura
- `public/`: interface web.
- `functions/api/health.ts`: verificação da aplicação.
- `functions/api/finance.ts`: API financeira autenticada.
- `package.json`: dependências e comandos.

## Variáveis de ambiente (Cloudflare Pages)
Configure como secrets/variáveis de ambiente do projeto:
- `DATABASE_URL`: conexão pooled do Neon com o usuário restrito `meu_financeiro_app`.
- `SUPABASE_URL`: URL do projeto Supabase.
- `SUPABASE_PUBLISHABLE_KEY`: chave publicável do Supabase.

Nunca coloque credenciais no código do navegador ou no repositório.

## Banco
A API utiliza a tabela `public.personal_finance_data`:
```sql
CREATE TABLE IF NOT EXISTS public.personal_finance_data (
  user_id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{"accounts":[],"transactions":[],"cards":[],"debts":[],"goals":[]}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

## Desenvolvimento
```bash
npm install
npx wrangler pages dev public
```

## Publicação
Conecte o repositório ao Cloudflare Pages, defina a pasta de saída como `public` e configure as variáveis no painel. A pasta `functions` é detectada automaticamente pelo Pages.
