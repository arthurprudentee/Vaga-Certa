# Vaga Certa

Sistema web de gestão de estacionamentos privados, com controle de vagas, veículos e operações do dia a dia.

## 🚧 Status

Em desenvolvimento — infraestrutura inicial de backend e frontend montada. Devops em andamento.

## 📁 Estrutura do projeto

```
Vaga Certa/
├── frontend/             # Aplicação web (Vite + Vue 3 + TypeScript)
│   ├── src/
│   │   ├── App.vue
│   │   ├── main.ts
│   │   ├── components/   # Componentes Vue reutilizáveis
│   │   ├── services/     # Comunicação com a API do backend
│   │   ├── types/        # Interfaces e tipos TypeScript do domínio
│   │   ├── styles/       # CSS global e de componentes
│   │   ├── utils/        # Funções auxiliares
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
│   │   ├── domain/       # Entidades e tipos do domínio
│   │   └── prisma/       # Cliente do banco (db.ts)
│   ├── prisma/
│   │   └── schema.prisma # Modelos do banco (Prisma 7 + PostgreSQL)
│   ├── test/
│   └── package.json
├── devops/               # Dockerfiles e docker-compose
└── .github/workflows/
    └── ci.yml            # Build automático de backend e frontend a cada push/PR
```

## 🛠️ Tecnologias

**Frontend**
- Vite
- Vue 3
- TypeScript

**Backend**
- NestJS
- Node.js
- TypeScript
- Prisma ORM 7 + PostgreSQL

**Infraestrutura**
- Docker / Docker Compose
- GitHub Actions

## 📦 Instalação e uso

### Backend

```bash
cd backend
cp .env.example .env   # ajuste a DATABASE_URL
npm install
npm run start:dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Scripts disponíveis

**Backend**
- `npm run start:dev` — ambiente de desenvolvimento com reload automático
- `npm run build` — build de produção
- `npm run start:prod` — roda o build de produção
- `npm run test` — testes unitários
- `npm run test:e2e` — testes end-to-end
- `npm run lint:check` — lint sem alterar arquivos (usado no CI)
- `npm run prisma:generate` — gera o Prisma Client a partir do schema (o build já roda isso)
- `npm run prisma:migrate` — cria/aplica migrations no banco (requer `DATABASE_URL`)

**Frontend**
- `npm run dev` — ambiente de desenvolvimento
- `npm run build` — build de produção
- `npm run preview` — pré-visualização do build

## 🔄 Integração contínua

O workflow `.github/workflows/ci.yml` roda a cada `push` ou `pull request` na branch `master`:

- **Backend:** build, lint (`npm run lint:check`), testes unitários e e2e
- **Frontend:** checagem de tipos e build

## 🎯 Próximos passos

- [ ] Modelar o banco com as entidades reais (vagas, veículos, registros, usuários)
- [ ] Definir autenticação (admin/porteiro)
- [ ] Implementar módulos do backend (vagas, veículos, registros)
- [ ] Implementar telas principais do frontend
- [ ] Completar a infraestrutura de devops (banco no compose, deploy)

## 🤝 Contribuindo

_A definir._

## 📄 Licença

_A definir._
