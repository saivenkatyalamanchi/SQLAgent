# AI-Powered SQL Database Agent

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.13+-blue.svg)
![React](https://img.shields.io/badge/react-19.2+-blue.svg)

A production-grade, full-stack AI database agent that allows non-technical users to query complex PostgreSQL databases using natural language. It abstracts away SQL syntax requirements by automatically translating questions into secure, optimized database queries.

## 🌟 Key Features

- **Natural Language to SQL:** Powered by Google Gemini 2.5 Flash and LangChain.
- **Autonomous Self-Healing Execution:** The agent automatically catches database execution errors, debugs SQL syntax, and retries queries in real-time without user intervention.
- **Dynamic Schema Introspection:** Uses SQLAlchemy to automatically extract table structures and foreign key relationships, injecting precise database context into the LLM prompt.
- **Enterprise-Grade Security:** Enforces strict read-only query validation (blocking `DROP`, `UPDATE`, `INSERT`), automated `LIMIT` pagination, and sliding-window IP rate limiting.
- **Premium User Interface:** Responsive React frontend featuring real-time schema visualization, persistent query history, and syntax-highlighted SQL generation.

## 🛠 Tech Stack

**Backend:**
- Python 3.13+
- FastAPI & Uvicorn
- LangChain & Google GenAI
- PostgreSQL & SQLAlchemy (Psycopg3)
- `uv` (Dependency Management)

**Frontend:**
- Node.js & React 19
- Vite
- Prism.js (Syntax Highlighting)
- Lucide React (Icons)

---

## 🚀 Getting Started

### Prerequisites
- Python 3.13 or higher
- Node.js (v18+)
- PostgreSQL Database
- Google Gemini API Key

### 1. Database Setup
Ensure you have a PostgreSQL database running. Create a database (e.g., `ai_agent_db`) and note your credentials.

### 2. Environment Configuration
Create a `.env` file in the root directory based on `.env.example`:
```bash
cp .env.example .env
```
Fill in your credentials in the `.env` file:
```env
GEMINI_API_KEY=your_gemini_api_key
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ai_agent_db
```

### 3. Running the Backend
The backend utilizes `uv` for lightning-fast dependency management and execution.

Open a terminal in the project root:
```bash
# Start the FastAPI backend
uv run uvicorn backend.agents.sql_agent:app --reload
```
*The backend API will run at `http://127.0.0.1:8000`*

### 4. Running the Frontend
Open a **new, separate terminal** and navigate to the `frontend` directory:

```bash
cd frontend
npm install
npm run dev
```
*The frontend development server will start at `http://localhost:5173`*

## 📖 How it Works
1. **User Input:** User submits a natural language question via the React frontend.
2. **Introspection:** The backend fetches the latest database schema (tables, columns, keys).
3. **LLM Generation:** The schema and question are passed to Gemini 2.5 to generate a SQL query.
4. **Validation:** The query is strictly validated to ensure it is a safe, read-only `SELECT` statement.
5. **Execution & Self-Healing:** The query is executed against PostgreSQL. If an error occurs (e.g., syntax or schema mismatch), the error trace is fed back to the LLM to automatically correct the query and retry.
6. **Results:** The final tabulated results and SQL logic are returned to the frontend for display.
