"""
SQL Agent API — Production-grade natural language to SQL engine.

Converts natural language questions into SQL queries using Google Gemini,
executes them against a PostgreSQL database, and returns structured results.
"""

import os
import json
import re
import time
import logging
from datetime import datetime, timezone
from collections import defaultdict
from typing import Optional, Dict, List

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, text, inspect
from sqlalchemy.engine import URL
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage, SystemMessage

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
load_dotenv()

API_KEY = os.getenv("API_KEY", "mysecretkey")

connection_url = URL.create(
    drivername="postgresql+psycopg",
    username=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST"),
    port=int(os.getenv("DB_PORT", "5432")),
    database=os.getenv("DB_NAME"),
)

engine = create_engine(connection_url, pool_pre_ping=True, pool_size=5)

# ---------------------------------------------------------------------------
# Structured Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("sql_agent")

# ---------------------------------------------------------------------------
# Rate Limiting
# ---------------------------------------------------------------------------
request_counts: Dict[str, List[float]] = defaultdict(list)


def check_rate_limit(client_ip: str, limit: int = 20, window: int = 60) -> bool:
    """Sliding-window rate limiter per client IP."""
    now = time.time()
    request_counts[client_ip] = [
        t for t in request_counts[client_ip] if now - t < window
    ]
    if len(request_counts[client_ip]) >= limit:
        return False
    request_counts[client_ip].append(now)
    return True


# ---------------------------------------------------------------------------
# FastAPI Application
# ---------------------------------------------------------------------------
app = FastAPI(
    title="SQL Agent API",
    description="AI-powered natural language to SQL query engine",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Request / Response Models
# ---------------------------------------------------------------------------


class QueryRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=1000, description="Natural language question")


class QueryResponse(BaseModel):
    sql_query: str
    result: List[Dict]
    explanation: str
    row_count: int
    execution_time_ms: float


class ErrorResponse(BaseModel):
    error: str
    detail: Optional[str] = None
    timestamp: str


class HealthResponse(BaseModel):
    status: str
    database: str
    uptime_seconds: float
    version: str


class HistoryEntry(BaseModel):
    id: int
    question: str
    sql_query: str
    row_count: int
    execution_time_ms: float
    timestamp: str
    status: str


# ---------------------------------------------------------------------------
# System Prompt
# ---------------------------------------------------------------------------
SYSTEM_PROMPT = """You are an expert SQL engineer working with a PostgreSQL database.

Convert the user's natural language question into a precise SQL query.

Rules:
- ONLY use the provided database schema
- ONLY generate SELECT queries (read-only)
- ALWAYS include a LIMIT clause (max 100 rows) unless the user specifies otherwise
- Do NOT end the SQL with a semicolon
- Use table aliases for readability in JOINs
- Return your answer as a valid JSON object with this exact structure:

{
  "sql_query": "SELECT ...",
  "reasoning": "Step-by-step explanation of how you built the query",
  "result_explanation": "Plain English description of what the results will show"
}
"""

llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",
    google_api_key=os.getenv("GEMINI_API_KEY"),
    temperature=0,
)

# ---------------------------------------------------------------------------
# Schema Introspection (cached at startup)
# ---------------------------------------------------------------------------


def generate_schema_text(db_engine) -> str:
    """Introspect the database and produce a text description of all tables."""
    db_inspector = inspect(db_engine)
    schema_output = ""
    relationships = []

    for table in db_inspector.get_table_names():
        schema_output += f"Table: {table}\nColumns:\n"

        pk = db_inspector.get_pk_constraint(table).get("constrained_columns", [])
        fks = db_inspector.get_foreign_keys(table)
        fk_map = {fk["constrained_columns"][0]: fk for fk in fks}

        for col in db_inspector.get_columns(table):
            name = col["name"]
            dtype = str(col["type"]).upper()

            labels = []
            if name in pk:
                labels.append("PRIMARY KEY")

            if name in fk_map:
                fk = fk_map[name]
                ref = f"{fk['referred_table']}.{fk['referred_columns'][0]}"
                labels.append(f"FOREIGN KEY -> {ref}")
                relationships.append(f"- {table}.{name} = {ref}")

            label_str = f" ({', '.join(labels)})" if labels else ""
            schema_output += f"  - {name} ({dtype}{label_str})\n"

        schema_output += "\n"

    if relationships:
        schema_output += "Relationships:\n" + "\n".join(relationships)

    return schema_output


def generate_schema_json(db_engine) -> List[Dict]:
    """Introspect the database and return structured JSON schema info."""
    db_inspector = inspect(db_engine)
    tables = []

    for table_name in db_inspector.get_table_names():
        pk = db_inspector.get_pk_constraint(table_name).get("constrained_columns", [])
        fks = db_inspector.get_foreign_keys(table_name)
        fk_map = {fk["constrained_columns"][0]: fk for fk in fks}

        columns = []
        for col in db_inspector.get_columns(table_name):
            name = col["name"]
            col_info = {
                "name": name,
                "type": str(col["type"]).upper(),
                "is_primary_key": name in pk,
                "is_nullable": col.get("nullable", True),
            }
            if name in fk_map:
                fk = fk_map[name]
                col_info["foreign_key"] = {
                    "table": fk["referred_table"],
                    "column": fk["referred_columns"][0],
                }
            columns.append(col_info)

        tables.append({"name": table_name, "columns": columns, "column_count": len(columns)})

    return tables


SCHEMA_CACHE = generate_schema_text(engine)
SCHEMA_JSON_CACHE = generate_schema_json(engine)

# ---------------------------------------------------------------------------
# Query History (in-memory)
# ---------------------------------------------------------------------------
query_history: List[Dict] = []
_history_counter = 0

START_TIME = time.time()

# ---------------------------------------------------------------------------
# Query Validation
# ---------------------------------------------------------------------------


def validate_query(query: str) -> None:
    """Ensure the query is a read-only SELECT statement."""
    q = query.lower().strip().rstrip(";")

    if not q.startswith("select"):
        raise ValueError("Only SELECT queries are allowed")

    forbidden = ["insert", "update", "delete", "drop", "alter", "truncate", "create", "grant", "revoke"]
    for word in forbidden:
        # Use word boundary matching to avoid false positives
        if re.search(rf"\b{word}\b", q):
            raise ValueError(f"Forbidden SQL keyword detected: {word.upper()}")


# ---------------------------------------------------------------------------
# Query Execution
# ---------------------------------------------------------------------------


def execute_query(query: str) -> tuple:
    """Execute a SQL query and return (column_names, rows)."""
    # Strip trailing semicolons to prevent syntax issues with LIMIT injection
    clean_query = query.strip().rstrip(";")

    with engine.connect() as conn:
        result = conn.execute(text(clean_query))
        return list(result.keys()), result.fetchall()


# ---------------------------------------------------------------------------
# JSON Extraction from LLM Response
# ---------------------------------------------------------------------------


def extract_json(text_response: str) -> dict:
    """Extract and parse a JSON object from the LLM response text."""
    match = re.search(r"\{.*\}", text_response, re.DOTALL)
    if not match:
        raise ValueError("No JSON found in LLM response")
    return json.loads(match.group())


# ---------------------------------------------------------------------------
# SQL Generation via LLM
# ---------------------------------------------------------------------------


def generate_sql(question: str, schema: str) -> dict:
    """Use the LLM to generate a SQL query from a natural language question."""
    prompt = f"""
Database Schema:
{schema}

User Question:
{question}
"""
    messages = [
        SystemMessage(content=SYSTEM_PROMPT),
        HumanMessage(content=prompt),
    ]
    result = llm.invoke(messages)
    return extract_json(result.content)


# ---------------------------------------------------------------------------
# Self-Correction
# ---------------------------------------------------------------------------


def fix_sql_query(query: str, error: str, schema: str) -> str:
    """Ask the LLM to fix a broken SQL query given the error message."""
    fix_prompt = f"""Fix this SQL query. Return ONLY the corrected SQL, no explanation.

Database Schema:
{schema}

Broken Query:
{query}

Error Message:
{error}

Rules:
- Only SELECT queries
- Do NOT end with a semicolon
- Include a LIMIT clause
"""
    result = llm.invoke([HumanMessage(content=fix_prompt)])
    raw = result.content.strip()
    # Strip markdown code fences if present
    raw = re.sub(r"^```(?:sql)?\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw)
    return raw.strip()


# ---------------------------------------------------------------------------
# Retry Logic
# ---------------------------------------------------------------------------


def execute_with_retry(sql_query: str, schema: str, retries: int = 2) -> tuple:
    """Execute a query with automatic self-correction on failure."""
    for attempt in range(retries + 1):
        try:
            logger.info(f"Attempt {attempt + 1} | SQL: {sql_query[:120]}")
            validate_query(sql_query)

            # Ensure a LIMIT exists
            if "limit" not in sql_query.lower():
                sql_query = sql_query.rstrip(";") + " LIMIT 50"

            cols, rows = execute_query(sql_query)
            return sql_query, cols, rows

        except Exception as e:
            logger.warning(f"Attempt {attempt + 1} failed: {e}")
            if attempt == retries:
                raise
            sql_query = fix_sql_query(sql_query, str(e), schema)
            logger.info(f"Self-corrected SQL: {sql_query[:120]}")


# ---------------------------------------------------------------------------
# API Routes
# ---------------------------------------------------------------------------


@app.get("/health", response_model=HealthResponse, tags=["System"])
def health_check():
    """Health check endpoint for monitoring."""
    db_status = "connected"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        db_status = "disconnected"

    return HealthResponse(
        status="healthy",
        database=db_status,
        uptime_seconds=round(time.time() - START_TIME, 2),
        version="1.0.0",
    )


@app.get("/schema", tags=["Database"])
def get_schema():
    """Return the database schema as structured JSON."""
    return {"tables": SCHEMA_JSON_CACHE, "table_count": len(SCHEMA_JSON_CACHE)}


@app.get("/history", tags=["Queries"])
def get_history(limit: int = 50):
    """Return recent query history, most recent first."""
    return {"queries": list(reversed(query_history[-limit:])), "total": len(query_history)}


@app.post("/query", response_model=QueryResponse, tags=["Queries"])
def query_db(request: QueryRequest, req: Request):
    """Convert a natural language question to SQL, execute it, and return results."""
    global _history_counter

    client_ip = req.client.host

    if not check_rate_limit(client_ip):
        raise HTTPException(
            status_code=429,
            detail="Rate limit exceeded. Please wait before sending more requests.",
        )

    start = time.time()

    try:
        schema = SCHEMA_CACHE
        data = generate_sql(request.question, schema)
        sql_query = data["sql_query"]

        sql_query, cols, rows = execute_with_retry(sql_query, schema)
        result = [dict(zip(cols, r)) for r in rows]

        elapsed_ms = round((time.time() - start) * 1000, 2)

        # Record in history
        _history_counter += 1
        query_history.append({
            "id": _history_counter,
            "question": request.question,
            "sql_query": sql_query,
            "row_count": len(result),
            "execution_time_ms": elapsed_ms,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "status": "success",
        })

        logger.info(
            f"SUCCESS | {request.question[:60]} | {len(result)} rows | {elapsed_ms}ms"
        )

        return QueryResponse(
            sql_query=sql_query,
            result=result,
            explanation=data.get("result_explanation", ""),
            row_count=len(result),
            execution_time_ms=elapsed_ms,
        )

    except Exception as e:
        elapsed_ms = round((time.time() - start) * 1000, 2)

        _history_counter += 1
        query_history.append({
            "id": _history_counter,
            "question": request.question,
            "sql_query": "",
            "row_count": 0,
            "execution_time_ms": elapsed_ms,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "status": "error",
        })

        logger.error(f"FAILURE | {request.question[:60]} | {e}")
        raise HTTPException(status_code=500, detail=str(e))
