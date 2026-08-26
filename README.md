# Vaga Certa

Sistema web de gestão de estacionamentos privados, com controle de vagas, veículos e operações do dia a dia.

## 🚧 Status

<<<<<<< HEAD
Em desenvolvimento — infraestrutura inicial de backend e frontend montada. Devops ainda a definir.
=======
Em desenvolvimento — infraestrutura inicial do front-end montada. Backend e devops ainda a definir.
>>>>>>> 30f541dd2dc5cfd444ec9d802842e6935afcfd7d

## 📁 Estrutura do projeto

```
Vaga Certa/
<<<<<<< HEAD
├── frontend/            # Aplicação web (Nuxt + Vue 3 + TypeScript)
│   ├── app/
│   │   ├── app.vue
│   │   ├── pages/        # Rotas da aplicação (roteamento por arquivo)
│   │   ├── components/   # Componentes Vue reutilizáveis
│   │   ├── services/     # Comunicação com a API do backend
│   │   ├── utils/        # Funções auxiliares
│   │   └── assets/       # CSS, imagens, ícones etc.
│   ├── types/            # Interfaces e tipos TypeScript do domínio
│   ├── nuxt.config.ts
│   └── package.json
├── backend/              # API (NestJS + Node + TypeScript)
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── app.controller.ts
│   │   ├── app.service.ts
│   │   └── types/         # Interfaces e tipos TypeScript do domínio
│   ├── test/
│   └── package.json
├── devops/               # Infraestrutura e containerização (a montar)
└── .github/workflows/
    └── ci.yml             # Build automático de backend e frontend a cada push/PR
=======
├── frontend/           # Aplicação web (Vite + Vue + TypeScript)
│   ├── src/
│   │   ├── App.vue
│   │   ├── main.ts
│   │   ├── components/  # Componentes Vue reutilizáveis
│   │   ├── services/    # Comunicação com a API/backend (quando existir)
│   │   ├── types/       # Interfaces e tipos TypeScript do domínio
│   │   ├── styles/      # CSS global e de componentes
│   │   ├── utils/       # Funções auxiliares
│   │   └── assets/      # Imagens, ícones etc.
│   ├── index.html
│   ├── package.json
│   └── tsconfig*.json
├── backend/            # API/servidor (a definir)
├── devops/             # Infraestrutura e containerização (a montar)
└── .github/workflows/  # Pipelines de CI
    └── ci.yml          # Build automático do frontend a cada push/PR
>>>>>>> 30f541dd2dc5cfd444ec9d802842e6935afcfd7d
```

## 🛠️ Tecnologias

**Frontend**
<<<<<<< HEAD
- Nuxt 4
- Vue 3
- TypeScript

**Backend**
- NestJS
- Node.js
- TypeScript
=======
- Vite
- Vue 3
- TypeScript
- HTML / CSS

**Backend**
- _A definir_
>>>>>>> 30f541dd2dc5cfd444ec9d802842e6935afcfd7d

**Infraestrutura**
- _A definir_

<<<<<<< HEAD
## 📦 Instalação e uso

### Backend

```bash
cd backend
npm install
npm run start:dev
```

### Frontend

```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```

> O flag `--legacy-peer-deps` contorna um bug conhecido do npm 10.x na resolução de peer dependencies do Nuxt 4. Sem ele, o `npm install` pode falhar com o erro `Cannot read properties of null (reading 'edgesOut')`.

### Scripts disponíveis

**Backend**
- `npm run start:dev` — ambiente de desenvolvimento com reload automático
- `npm run build` — build de produção
- `npm run start:prod` — roda o build de produção
- `npm run test` — testes unitários
- `npm run test:e2e` — testes end-to-end

**Frontend**
=======
## 📦 Instalação e uso (frontend)

```bash
cd frontend
npm install
npm run dev
```

### Scripts disponíveis

>>>>>>> 30f541dd2dc5cfd444ec9d802842e6935afcfd7d
- `npm run dev` — ambiente de desenvolvimento
- `npm run build` — build de produção
- `npm run preview` — pré-visualização do build

## 🔄 Integração contínua

<<<<<<< HEAD
O workflow `.github/workflows/ci.yml` builda backend e frontend separadamente a cada `push` ou `pull request` na branch `main`.

## 🎯 Próximos passos

- [ ] Definir modelo de dados e persistência (banco de dados) no backend
- [ ] Definir autenticação (admin/porteiro)
- [ ] Implementar módulos do backend (vagas, veículos, registros)
=======
O workflow `.github/workflows/ci.yml` instala as dependências e executa o build do frontend a cada `push` ou `pull request` na branch `main`.

## 🎯 Próximos passos

- [ ] Definir escopo e módulos do backend
- [ ] Definir modelo de dados e persistência
- [ ] Definir autenticação (admin/porteiro)
>>>>>>> 30f541dd2dc5cfd444ec9d802842e6935afcfd7d
- [ ] Implementar telas principais do frontend
- [ ] Montar infraestrutura de devops (containerização, deploy)

## 🤝 Contribuindo

_A definir._

## 📄 Licença

_A definir._
