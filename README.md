# ⏰ Gerenciamento de Horas de Trabalho

Aplicação web para controle de jornada de trabalho, com registro de dias, cálculo automático de saldo de horas, relatórios mensais e painel de configurações. Desenvolvida com Node.js no backend e HTML/CSS/JavaScript no frontend, com banco de dados MongoDB Atlas.

---

## Acesso e organização da jornada

Abra a aplicação e selecione **Criar conta** para cadastrar e-mail e senha. Após entrar, use o **Painel** para consultar o saldo, **Registros** para editar horários, **Calendário** para consultar um dia e **Relatórios** para analisar períodos.

No MongoDB, a aplicação continua usando o banco `Project0`. Contas, sessões e jornadas individuais ficam nas coleções `accounts`, `sessions` e `journals`. Os dados anteriores permanecem nas coleções originais. Como os lançamentos antigos não têm proprietário, a associação a uma conta exige identificar a pessoa responsável. Contas novas começam vazias.

Em produção, use HTTPS e configure `NODE_ENV=production` para que o cookie de sessão seja enviado apenas por HTTPS.

## 🚀 Funcionalidades

- 📅 **Registro de dias trabalhados** com horários de entrada, saída e intervalos
- ⚖️ **Saldo de horas automático** — calcula horas extras ou devidas no mês
- 📊 **Relatórios mensais** com resumo de horas por período
- 🔍 **Filtro por mês** para visualização rápida
- ⚙️ **Painel de configurações** — carga horária diária, tolerâncias, etc.
- 🔄 **Reconexão automática** ao MongoDB em caso de queda de conexão
- 📱 **Interface responsiva**

---

## 🛠️ Tecnologias

| Camada | Tecnologia |
|---|---|
| Backend | Node.js, Express |
| Banco de Dados | MongoDB Atlas (driver nativo) |
| Frontend | HTML, CSS, JavaScript |

---

## ⚙️ Como rodar localmente

### Pré-requisitos

- Node.js 18+
- Conta no [MongoDB Atlas](https://www.mongodb.com/atlas) (gratuita)

### Instalação

```bash
# Clone o repositório
git clone https://github.com/ArthurMCarlos/Projeto-Gerenciamento-de-Horas.git
cd Projeto-Gerenciamento-de-Horas

# Instale as dependências
npm install
```

### Variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
MONGODB_URI=sua_connection_string_mongodb
PORT=3000
```

### Rodando o projeto

```bash
# Modo desenvolvimento (com hot reload)
npm run dev

# Modo produção
npm start
```

Acesse em: `http://localhost:3000`

---

## 📁 Estrutura do projeto

```
Projeto-Gerenciamento-de-Horas/
├── server.js           # Backend Express (API REST)
├── package.json        # Dependências Node.js
├── .gitignore
└── public/
    ├── index.html      # Interface principal
    ├── script.js       # Lógica do frontend
    └── style.css       # Estilos da aplicação
```

---

## 🔌 Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/work-days` | Listar todos os registros |
| POST | `/api/work-days` | Registrar novo dia trabalhado |
| PUT | `/api/work-days/:id` | Atualizar registro |
| DELETE | `/api/work-days/:id` | Excluir registro |

---

## 📦 Modelo de registro

```json
{
  "data": "2025-03-17",
  "entrada": "08:00",
  "saida": "17:00",
  "intervalo": 60,
  "observacao": "Reunião de alinhamento"
}
```

---

## 🔧 Configurações disponíveis

- **Carga horária diária** — define a meta de horas por dia
- **Tolerância** — margem de atraso/saída antecipada sem impacto no saldo
- **Intervalo padrão** — tempo de almoço pré-configurado

---

## 👤 Autor

**Arthur M. Carlos**
- LinkedIn: [linkedin.com/in/arthurcarlos-1142242b6](https://www.linkedin.com/in/arthurcarlos-1142242b6)
- Email: arthur.m.carlos25@gmail.com

