import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import app as project
def test_health():
    client=project.app.test_client()
    assert client.get("/health").json["ok"] is True
def test_tool_requires_file():
    client=project.app.test_client()
    response=client.post("/api/tool",data={})
    assert response.status_code==400
def test_home():
    client=project.app.test_client()
    assert response_ok(client.get("/"))
def response_ok(r): return r.status_code==200
