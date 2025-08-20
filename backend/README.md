# Backend (FastAPI)

This is the Python FastAPI backend for the Network Statistics Dashboard.

## Setup

1. Create a virtual environment (optional but recommended):
   ```
   python -m venv venv
   venv\Scripts\activate  # On Windows
   source venv/bin/activate  # On Linux/Mac
   ```
2. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

## Running the Server

```
uvicorn app.main:app --reload
```

## API
- See OpenAPI docs at: http://localhost:8000/docs
