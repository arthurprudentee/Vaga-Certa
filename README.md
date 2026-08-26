# Vaga Certa

Sistema web de gestão de estacionamentos privados, com controle de vagas, veículos e operações do dia a dia.

## 🚧 Status

Em desenvolvimento — infraestrutura inicial do front-end montada. Backend e devops ainda a definir.

## 📁 Estrutura do projeto

```
Vaga Certa/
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
```

## 🛠️ Tecnologias

**Frontend**
- Vite
- Vue 3
- TypeScript
- HTML / CSS

**Backend**
- _A definir_

**Infraestrutura**
- _A definir_

## 📦 Instalação e uso (frontend)

```bash
cd frontend
npm install
npm run dev
```

### Scripts disponíveis

- `npm run dev` — ambiente de desenvolvimento
- `npm run build` — build de produção
- `npm run preview` — pré-visualização do build

## 🔄 Integração contínua

O workflow `.github/workflows/ci.yml` instala as dependências e executa o build do frontend a cada `push` ou `pull request` na branch `main`.

## 🎯 Próximos passos

- [ ] Definir escopo e módulos do backend
- [ ] Definir modelo de dados e persistência
- [ ] Definir autenticação (admin/porteiro)
- [ ] Implementar telas principais do frontend
- [ ] Montar infraestrutura de devops (containerização, deploy)

## 🤝 Contribuindo

_A definir._

## 📄 Licença

_A definir._
