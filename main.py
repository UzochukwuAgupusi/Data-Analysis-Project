from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
from io import BytesIO
from datetime import datetime

app = FastAPI(title="InsightDash API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def _safe_to_datetime(series):
    try:
        return pd.to_datetime(series, errors="coerce")
    except Exception:
        return pd.Series([pd.NaT] * len(series))

@app.get("/health")
def health():
    return {"status": "ok", "time": datetime.utcnow().isoformat()}

@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    content = await file.read()
    df = pd.read_csv(BytesIO(content))

    # Basic cleaning: strip column names
    df.columns = [c.strip() for c in df.columns]

    # Heuristics: look for common columns
    # Expected: date, amount/value, category/product (optional)
    date_col = next((c for c in df.columns if c.lower() in ["date", "created_at", "timestamp", "time"]), None)
    value_col = next((c for c in df.columns if c.lower() in ["amount", "value", "price", "revenue", "sales"]), None)
    category_col = next((c for c in df.columns if c.lower() in ["category", "product", "item", "type"]), None)

    if value_col is None:
        return {
            "error": "Missing a numeric column like: amount/value/price/revenue/sales",
            "columns_found": df.columns.tolist()
        }

    # Coerce numeric
    df[value_col] = pd.to_numeric(df[value_col], errors="coerce").fillna(0)

    # KPIs
    total = float(df[value_col].sum())
    avg = float(df[value_col].mean())
    count = int(df.shape[0])

    # Time-series (if date exists)
    timeseries = []
    if date_col is not None:
        df[date_col] = _safe_to_datetime(df[date_col])
        d2 = df.dropna(subset=[date_col]).copy()
        if len(d2) > 0:
            d2["day"] = d2[date_col].dt.date.astype(str)
            g = d2.groupby("day")[value_col].sum().reset_index()
            timeseries = [{"day": r["day"], "value": float(r[value_col])} for _, r in g.iterrows()]

    # Top categories
    top_categories = []
    if category_col is not None:
        g2 = df.groupby(category_col)[value_col].sum().sort_values(ascending=False).head(10)
        top_categories = [{"name": str(k), "value": float(v)} for k, v in g2.items()]

    return {
        "meta": {
            "rows": count,
            "columns": df.columns.tolist(),
            "detected": {"date_col": date_col, "value_col": value_col, "category_col": category_col},
        },
        "kpis": {
            "total": total,
            "average": avg,
            "count": count
        },
        "charts": {
            "timeseries": timeseries,
            "top_categories": top_categories
        }
    }
