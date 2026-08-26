# Vaga Certa

Sistema web de gestão de estacionamentos privados, com controle de vagas, veículos e operações do dia a dia.

## 🚧 Status

Em desenvolvimento — infraestrutura inicial de backend e frontend montada. Devops ainda a definir.

## 📁 Estrutura do projeto

```
Vaga Certa/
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
```

## 🛠️ Tecnologias

**Frontend**
- Nuxt 4
- Vue 3
- TypeScript

**Backend**
- NestJS
- Node.js
- TypeScript

**Infraestrutura**
- _A definir_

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
- `npm run dev` — ambiente de desenvolvimento
- `npm run build` — build de produção
- `npm run preview` — pré-visualização do build

## 🔄 Integração contínua

O workflow `.github/workflows/ci.yml` builda backend e frontend separadamente a cada `push` ou `pull request` na branch `main`.

## 🎯 Próximos passos

- [ ] Definir modelo de dados e persistência (banco de dados) no backend
- [ ] Definir autenticação (admin/porteiro)
- [ ] Implementar módulos do backend (vagas, veículos, registros)
- [ ] Implementar telas principais do frontend
- [ ] Montar infraestrutura de devops (containerização, deploy)

## 🤝 Contribuindo

_A definir._

## 📄 Licença

_A definir._
