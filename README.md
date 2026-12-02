# Vaga Certa

Sistema web de gestão de estacionamentos privados, com controle de vagas, veículos e operações do dia a dia.

## 🚧 Status

**Primeira versão funcional** — API e telas completas (operação, cadastros, administração e histórico), rodando via Docker. Pronta para testes internos e demonstração; antes de uso com clientes reais, veja [Próximos passos](#-próximos-passos) (hospedagem com HTTPS, backups e limite de tentativas de login).

## ✨ Funcionalidades

**Operação (administrador e porteiro)**
- **Painel de vagas** em tempo real: livres, ocupadas (com placa e tempo) e em manutenção, com **ícone do tipo de veículo** (carro, moto, van, caminhão) em cada vaga; atualiza sozinho a cada 15 s
- **Entrada:** busca pela placa; se não estiver cadastrada, cadastro rápido do cliente e do veículo na hora; só oferece vagas livres do tipo certo
- **Saída:** mostra permanência e **valor calculado** antes de confirmar
- **Estacionados agora** e **histórico** com filtros por placa, status e período
- **Cadastros** de clientes e veículos, com busca, validação de CPF e placa (antiga e Mercosul) e transferência de dono

**Administração (somente administrador)**
- **Vagas:** criar, editar, manutenção e exclusão
- **Usuários:** criar porteiros/administradores, trocar senha, desativar
- **Tabela de preços** por tipo de veículo, com simulação de valores
- Cancelar entradas lançadas por engano e excluir cadastros sem histórico

**Geral:** visual moderno com **tema claro e escuro** (segue o sistema ou o botão ☀/☾, e lembra a escolha); funciona no computador e no celular; textos em português; o banco impede dois veículos na mesma vaga mesmo com cliques simultâneos.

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
│   │   ├── views/        # Telas (admin/ = vagas, usuários e preços)
│   │   ├── components/   # Diálogos de entrada/saída (operacao/) e de cadastro (cadastros/)
│   │   ├── composables/  # Lógica reutilizável: listas paginadas, atualização periódica, tela pequena
│   │   ├── services/     # Cliente da API, sessão e funções de cada recurso
│   │   ├── types/        # Tipos do domínio (cópia de backend/src/domain)
│   │   ├── tema.ts       # Tema PrimeVue (verde-esmeralda, claro/escuro)
│   │   ├── styles/       # CSS global e tokens de design (--vc-*: cores, sombras, status)
│   │   ├── utils/        # Formatação, máscaras, validação de CPF/placa, simulação de preço, textos pt-BR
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
│   │   ├── inicializacao/ # Criação do primeiro administrador num banco vazio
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
- PrimeVue 4 (componentes, tema Aura personalizado em `src/tema.ts`) + PrimeIcons 7 — versões com licença MIT
- Fonte Inter (empacotada no app, licença OFL)
- Vue Router + Pinia
- Vitest (testes)

**Backend**
- NestJS 11 + Node.js 22 + TypeScript
- Prisma ORM 7 + PostgreSQL 17
- Autenticação JWT + senhas com bcrypt
- Jest + Supertest (testes)

**Infraestrutura**
- Docker / Docker Compose
- GitHub Actions

## 🚀 Rodar o sistema completo (Docker)

Só precisa do **Docker Desktop** aberto. Sobe banco, API e frontend juntos.

**1. Configure** — copie o arquivo de exemplo e edite o `devops/.env`:

```bash
cp devops/.env.example devops/.env
```

- `JWT_SECRET`: cole um segredo aleatório (gere com `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`)
- `POSTGRES_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_SENHA`: veja o aviso abaixo

**2. Suba** (a primeira vez demora alguns minutos):

```bash
docker compose -f devops/docker-compose.yml up -d --build
```

**3. Acesse http://localhost:8080** e entre com o administrador.

> ⚠️ **Banco que já existe:** a senha do banco e o primeiro administrador só valem quando o banco é criado.
> Se você já usou o banco no desenvolvimento (passo "Desenvolvimento" abaixo), mantenha `POSTGRES_PASSWORD=vagacerta` e entre com o admin do seed: `admin@vagacerta.local` / `troque-esta-senha`.
> Para **começar do zero** com sua própria senha e administrador, rode antes `docker compose -f devops/docker-compose.yml down -v` (**apaga todos os dados**).

- As **migrations são aplicadas automaticamente** quando a API inicia.
- O **primeiro administrador** (`ADMIN_EMAIL` / `ADMIN_SENHA`) é criado só se o banco não tiver nenhum usuário. Depois, gerencie usuários pela tela *Usuários* — e **troque a senha padrão** no primeiro acesso.
- Os containers voltam sozinhos se o Docker reiniciar. Os dados ficam no volume `postgres-data`.

| Ação | Comando |
|---|---|
| Parar | `docker compose -f devops/docker-compose.yml down` |
| Ligar de novo | `docker compose -f devops/docker-compose.yml up -d` |
| Atualizar após `git pull` | `docker compose -f devops/docker-compose.yml up -d --build` |
| Ver logs da API | `docker compose -f devops/docker-compose.yml logs -f backend` |
| ⚠️ Apagar tudo, inclusive dados | `docker compose -f devops/docker-compose.yml down -v` |

**No celular (mesma rede Wi-Fi):** descubra o IP do computador (`ipconfig` → "Endereço IPv4") e acesse `http://<IP>:8080`. O Windows pode pedir permissão no firewall.

### Primeiro uso

1. Entre como administrador e **troque a senha** em *Usuários* (ícone de lápis → *Nova senha*).
2. Cadastre as **vagas** reais em *Vagas* e ajuste a *Tabela de preços*.
3. Crie os usuários **porteiros** em *Usuários*.
4. No *Painel de vagas*, clique numa vaga livre para registrar uma entrada; clique numa ocupada para registrar a saída.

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

### Variáveis de ambiente

**`backend/.env`** (desenvolvimento) — modelo em `backend/.env.example`:

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | sim | Conexão com o PostgreSQL |
| `JWT_SECRET` | sim | Segredo dos tokens de login (mín. 32 caracteres) |
| `JWT_EXPIRES_IN` | não | Validade do login (padrão `8h`; ex.: `30m`, `1d`) |
| `PORT` | não | Porta da API (padrão `3000`) |
| `CORS_ORIGIN` | não | Origens liberadas, separadas por vírgula (padrão `http://localhost:5173`) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_SENHA` | só para o seed | Administrador criado por `npm run prisma:seed` |
| `ADMIN_EMAIL` / `ADMIN_SENHA` | não | Primeiro administrador, criado ao iniciar se não houver nenhum usuário |

**`devops/.env`** (sistema completo no Docker) — modelo em `devops/.env.example`: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_SENHA` (e opcionalmente `JWT_EXPIRES_IN`, `CORS_ORIGIN` e `FRONTEND_PORTA` — porta do site, padrão 8080).

Os arquivos `.env` têm segredos e **não vão para o Git**.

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

## 🧯 Problemas comuns

| Sintoma | Solução |
|---|---|
| `docker: command not found` ou "Cannot connect to the Docker daemon" | Abra o **Docker Desktop** e espere "Engine running" |
| API não sobe no Docker, log com "authentication failed" | A senha em `devops/.env` difere da usada quando o banco foi criado — veja o aviso em *Rodar o sistema completo* |
| API não sobe: "JWT_SECRET não definida" ou "pelo menos 32 caracteres" | Preencha `JWT_SECRET` no `.env` com um segredo longo |
| Login recusado com o `ADMIN_EMAIL` do `.env` | O banco já tinha usuários, então o primeiro administrador não foi criado — use um usuário existente |
| `Port 5432/8080 is already in use` | Outro programa usa a porta; pare-o, ou para o site defina `FRONTEND_PORTA=8090` (por exemplo) no `devops/.env` |
| `npm test` do backend falha no Windows com "Module ts-jest ... was not found" | Instale o **Microsoft Visual C++ Redistributable (x64)** (necessário para o Jest 30 no Windows) |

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

**Melhorias e funcionalidades** (antes da publicação)
- [ ] Recuperação de senha
- [ ] Forma de pagamento na saída e fechamento de caixa
- [ ] LGPD: aviso de privacidade e exclusão de dados do cliente
- [ ] Relatórios (faturamento, ocupação) e mensalistas

**Preparação para produção**
- [ ] Limite de tentativas de login
- [ ] Backup automático do banco (com restauração testada)
- [ ] Cabeçalhos de segurança no nginx e logs da API

**Publicação (última etapa)**
- [ ] Hospedagem com HTTPS, domínio e deploy automático

## 🤝 Contribuindo

_A definir._

## 📄 Licença

_A definir._
