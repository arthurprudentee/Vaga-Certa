# Vaga Certa

Sistema web de gestão de estacionamentos privados, com controle de vagas, veículos e operações do dia a dia.

## 🚧 Status

Funcional — API e telas completas (operação, cadastros, administração e histórico), com deploy via Docker. Próximo passo: definir onde hospedar.

## 📁 Estrutura do projeto

```
Vaga Certa/
├── frontend/             # Aplicação web (Vite + Vue 3 + TypeScript + PrimeVue)
│   ├── src/
│   │   ├── App.vue
│   │   ├── main.ts       # Inicialização: Pinia, rotas, PrimeVue (tema Aura, textos em pt-BR)
│   │   ├── router/       # Rotas e proteção por login/papel
│   │   ├── stores/       # Estado global (Pinia): sessão do usuário
│   │   ├── layouts/      # Layout com menu (lateral no computador, gaveta no celular)
│   │   ├── views/        # Telas
│   │   ├── components/   # Componentes Vue reutilizáveis
│   │   ├── services/     # Cliente da API e sessão
│   │   ├── types/        # Tipos do domínio (cópia de backend/src/domain)
│   │   ├── styles/       # CSS global
│   │   ├── utils/        # Formatação (moeda, CPF, placa, duração) e textos pt-BR
│   │   └── assets/       # Imagens, ícones etc.
│   ├── index.html
│   ├── package.json
│   └── tsconfig*.json
├── backend/              # API (NestJS + Node + TypeScript)
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── app.controller.ts
│   │   ├── app.service.ts
│   │   ├── app.setup.ts  # Prefixo /api, CORS e validação (usado também nos testes)
│   │   ├── domain/       # Entidades e tipos do domínio
│   │   ├── config/       # Validação das variáveis de ambiente
│   │   ├── auth/         # Login JWT, guards e decorators (@Publica, @Papeis)
│   │   ├── usuarios/     # Gestão de usuários (somente admin)
│   │   ├── vagas/        # Cadastro de vagas
│   │   ├── clientes/     # Cadastro de clientes
│   │   ├── veiculos/     # Cadastro de veículos
│   │   ├── precos/       # Tabela de preços
│   │   ├── registros/    # Entrada, saída, cancelamento, histórico e cálculo do valor
│   │   ├── common/       # Validação de CPF/placa, paginação, erros, conversores
│   │   └── prisma/       # PrismaService (acesso ao banco no Nest)
│   ├── prisma/
│   │   ├── schema.prisma # Modelos do banco (Prisma 7 + PostgreSQL)
│   │   ├── migrations/   # Histórico de alterações do banco
│   │   └── seed.ts       # Dados iniciais
│   ├── test/
│   └── package.json
├── devops/
│   ├── docker-compose.yml  # Banco, API e frontend
│   ├── .env.example        # Variáveis do sistema completo (copie para .env)
│   ├── backend/Dockerfile  # API: aplica migrations ao iniciar
│   └── frontend/           # Dockerfile + nginx.conf (serve o app e repassa /api)
└── .github/workflows/
    └── ci.yml            # Build, lint, testes e imagens Docker a cada push/PR
```

## 🛠️ Tecnologias

**Frontend**
- Vite + Vue 3 + TypeScript
- PrimeVue 4 (componentes, tema Aura) + PrimeIcons 7 — versões com licença MIT
- Vue Router + Pinia
- Vitest (testes)

**Backend**
- NestJS
- Node.js
- TypeScript
- Prisma ORM 7 + PostgreSQL

**Infraestrutura**
- Docker / Docker Compose
- GitHub Actions

## 🚀 Rodar o sistema completo (Docker)

Só precisa do Docker. Sobe banco, API e frontend juntos:

```bash
cp devops/.env.example devops/.env     # edite: senhas, JWT_SECRET e o primeiro administrador
docker compose -f devops/docker-compose.yml up -d --build
```

Acesse **http://localhost:8080** e entre com `ADMIN_EMAIL` / `ADMIN_SENHA`.

- As **migrations são aplicadas automaticamente** quando a API inicia.
- O **primeiro administrador** é criado só se o banco não tiver nenhum usuário (depois, gerencie usuários pela tela *Usuários*).
- Os dados ficam no volume `postgres-data`. Para parar: `docker compose -f devops/docker-compose.yml down` (sem `-v`, para não apagar os dados).

## 📦 Desenvolvimento

**Pré-requisitos:** Node.js 22 e Docker Desktop.

### 1. Banco de dados (PostgreSQL via Docker)

```bash
docker compose -f devops/docker-compose.yml up -d postgres
```

Sobe um PostgreSQL 17 em `localhost:5432` (usuário, senha e banco: `vagacerta`). Os dados ficam no volume `postgres-data` e sobrevivem a reinicializações. Para parar: `docker compose -f devops/docker-compose.yml stop postgres`.

### 2. Backend

```bash
cd backend
cp .env.example .env       # os valores padrão já batem com o banco do Docker;
                           # troque o JWT_SECRET (o comando para gerar está no arquivo)
npm install
npm run prisma:deploy      # cria as tabelas
npm run prisma:seed        # dados iniciais: admin, 15 vagas e um cliente de exemplo
npm run start:dev
```

A API fica em `http://localhost:3000/api`. O usuário administrador do seed usa `SEED_ADMIN_EMAIL` / `SEED_ADMIN_SENHA` do `.env`.

### Endpoints disponíveis

Todas as rotas exigem o header `Authorization: Bearer <token>`, exceto as marcadas como públicas.

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/health` | público | Status da API e do banco |
| POST | `/api/auth/login` | público | `{ email, senha }` → `{ accessToken, usuario }` |
| GET | `/api/auth/me` | logado | Dados do usuário do token |
| GET | `/api/usuarios` | admin | Lista usuários |
| GET | `/api/usuarios/:id` | admin | Detalha um usuário |
| POST | `/api/usuarios` | admin | `{ nome, email, senha, papel }` — cria usuário |
| PATCH | `/api/usuarios/:id` | admin | Altera `nome`, `senha`, `papel` e/ou `ativo` (desativar = `{ "ativo": false }`) |
| GET | `/api/vagas` | logado | Lista vagas (`?status=livre&tipo=carro`) |
| GET | `/api/vagas/resumo` | logado | Contagem de vagas por status |
| GET | `/api/vagas/:id` | logado | Detalha uma vaga |
| POST | `/api/vagas` | admin | `{ numero, tipo, status?, observacoes? }` |
| PATCH | `/api/vagas/:id` | admin | Altera número, tipo, status (`livre`/`manutencao`) e observações; status e tipo não mudam com a vaga ocupada |
| DELETE | `/api/vagas/:id` | admin | Exclui vaga sem histórico (com histórico: use manutenção) |
| GET | `/api/clientes` | logado | Lista paginada; `?busca=` por nome, CPF ou telefone |
| GET | `/api/clientes/:id` | logado | Detalha o cliente com seus veículos |
| POST | `/api/clientes` | logado | `{ nome, cpf, telefone, email? }` — CPF e telefone aceitam máscara |
| PATCH | `/api/clientes/:id` | logado | Altera dados do cliente (`email: null` apaga) |
| DELETE | `/api/clientes/:id` | admin | Exclui cliente sem veículos |
| GET | `/api/veiculos` | logado | Lista paginada com o dono; `?busca=` por placa ou modelo, `?clienteId=` |
| GET | `/api/veiculos/placa/:placa` | logado | Busca exata pela placa (aceita `abc-1d23`) |
| GET | `/api/veiculos/:id` | logado | Detalha o veículo com o dono |
| POST | `/api/veiculos` | logado | `{ placa, tipo, clienteId, modelo?, cor? }` |
| PATCH | `/api/veiculos/:id` | logado | Altera dados ou transfere para outro cliente (`clienteId`) |
| DELETE | `/api/veiculos/:id` | admin | Exclui veículo sem histórico de registros |
| GET | `/api/precos` | logado | Tabela de preços por tipo de veículo |
| PUT | `/api/precos/:tipo` | admin | `{ primeiraHora, horaAdicional, diariaMaxima, toleranciaMinutos }` |
| POST | `/api/registros/entrada` | logado | `{ placa, vagaId }` — ocupa a vaga e abre o registro |
| GET | `/api/registros/:id/valor` | logado | Prévia: quanto custaria sair agora (não grava) |
| POST | `/api/registros/:id/saida` | logado | Calcula o valor, finaliza o registro e libera a vaga |
| POST | `/api/registros/:id/cancelar` | admin | Cancela entrada lançada por engano (libera a vaga sem cobrar) |
| GET | `/api/registros` | logado | Histórico paginado; `?status=`, `?placa=`, `?vagaId=`, `?clienteId=`, `?de=`, `?ate=` (datas ISO) |
| GET | `/api/registros/:id` | logado | Detalha um registro |

Listagens paginadas aceitam `?pagina=1&porPagina=20` (máx. 100) e respondem `{ itens, total, pagina, porPagina }`.

Exemplo de login:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@vagacerta.local","senha":"troque-esta-senha"}'
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173
```

Com o backend rodando, acesse `http://localhost:5173` e entre com o administrador do seed. Em desenvolvimento, o Vite repassa as chamadas `/api` para `http://localhost:3000` (para outra porta, defina `VITE_API_PROXY`).

> **Licença do PrimeVue:** a partir da versão 5, PrimeVue e PrimeIcons passaram a exigir chave de licença. O projeto usa as últimas versões MIT (PrimeVue 4.x e PrimeIcons 7.x) — não atualize para PrimeVue 5 / PrimeIcons 8 sem avaliar a licença.

### Scripts disponíveis

**Backend**
- `npm run start:dev` — ambiente de desenvolvimento com reload automático
- `npm run build` — build de produção (gera o Prisma Client antes)
- `npm run start:prod` — roda o build de produção
- `npm run test` — testes unitários
- `npm run test:e2e` — testes end-to-end (precisa do banco rodando)
- `npm run lint:check` — lint sem alterar arquivos (usado no CI)
- `npm run prisma:migrate` — após alterar o `schema.prisma`: cria e aplica uma nova migration e regenera o client
- `npm run prisma:deploy` — aplica as migrations existentes (sem criar novas)
- `npm run prisma:seed` — popula o banco com dados iniciais (pode rodar várias vezes)
- `npm run prisma:generate` — regenera o Prisma Client

**Frontend**
- `npm run dev` — ambiente de desenvolvimento
- `npm run build` — checagem de tipos + build de produção
- `npm test` — testes unitários (Vitest)
- `npm run preview` — pré-visualização do build

## 💰 Regra de cobrança

1. **Tolerância:** permanência até a tolerância (padrão 15 min) não é cobrada.
2. **Primeira hora** (ou fração) com valor fixo; cada **hora adicional** (ou fração) soma o valor adicional.
3. **Diária máxima:** cada período de 24h nunca passa do teto.
4. **Acima de 24h:** cada 24h completas custa uma diária máxima, e o tempo restante é cobrado de novo a partir da primeira hora (sem nova tolerância).

| Tipo | 1ª hora | Hora adicional | Diária máx. | Tolerância |
|---|---|---|---|---|
| carro | R$ 10,00 | R$ 5,00 | R$ 50,00 | 15 min |
| moto | R$ 6,00 | R$ 3,00 | R$ 30,00 | 15 min |
| van | R$ 15,00 | R$ 7,00 | R$ 70,00 | 15 min |
| caminhão | R$ 20,00 | R$ 10,00 | R$ 100,00 | 15 min |

Valores iniciais criados pela migration; o administrador altera via `PUT /api/precos/:tipo`. O cálculo está em `backend/src/registros/calculo-preco.ts` (com testes unitários).

## 🗄️ Modelo de dados

| Tabela | Descrição |
|---|---|
| `usuarios` | Quem opera o sistema (administrador ou porteiro), com login |
| `clientes` | Donos dos veículos (sem login) |
| `veiculos` | Veículos, cada um pertencente a um cliente |
| `vagas` | Vagas do estacionamento, com tipo de veículo e status |
| `tabela_precos` | Preço por tipo de veículo (editável pelo admin) |
| `registros` | Entradas e saídas; o banco impede dois registros em aberto na mesma vaga ou para o mesmo veículo |

O schema completo está em `backend/prisma/schema.prisma`.

## 🔄 Integração contínua

O workflow `.github/workflows/ci.yml` roda a cada `push` ou `pull request` na branch `main`:

- **Backend:** build, lint, testes unitários, migrations e testes e2e (com um PostgreSQL temporário)
- **Frontend:** testes, checagem de tipos e build
- **Docker:** construção das imagens de produção

## 🎯 Próximos passos

- [x] Modelar o banco com as entidades reais (vagas, veículos, clientes, registros, usuários)
- [x] Autenticação (login JWT, papéis administrador/porteiro, gestão de usuários)
- [x] Cadastros de vagas, clientes e veículos
- [x] Entrada/saída de veículos e tabela de preços
- [x] Frontend: base, login e menu por papel (4A)
- [x] Frontend: painel de vagas, entrada e saída (4B)
- [x] Frontend: cadastros de clientes e veículos (4C)
- [x] Frontend: administração e histórico (4D)
- [x] Sistema completo via Docker (migrations automáticas, nginx, primeiro administrador)
- [ ] Definir hospedagem e publicar (deploy)

## 🤝 Contribuindo

_A definir._

## 📄 Licença

_A definir._
