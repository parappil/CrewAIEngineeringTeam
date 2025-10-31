"""
Main FastAPI application with CrewAI integration for real-time project generation.
"""
import os
import asyncio
import json
import zipfile
import shutil
import requests
from datetime import datetime
from typing import Dict, Set
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from engineering_crew import EngineeringCrew
from github_integration import GitHubManager

# Load environment variables
load_dotenv()

# Connection manager for WebSocket
class ConnectionManager:
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
    
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.add(websocket)
    
    def disconnect(self, websocket: WebSocket):
        self.active_connections.discard(websocket)
    
    async def broadcast(self, message: dict):
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                print(f"Error broadcasting: {e}")
                disconnected.append(connection)
        
        for conn in disconnected:
            self.active_connections.discard(conn)

manager = ConnectionManager()

# Global state for ongoing generations
generation_tasks: Dict[str, asyncio.Task] = {}

# Application lifespan
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🚀 Starting CrewAI Engineering Platform...")

    # Bridge for LiteLLM fallback (if any internal code uses it)
    google_api_key = os.getenv("GOOGLE_API_KEY")
    if google_api_key and not os.getenv("GEMINI_API_KEY"):
        os.environ["GEMINI_API_KEY"] = google_api_key

    # Ensure LiteLLM knows which provider/model to use if CrewAI falls back internally
    # Valid model names for litellm gemini: "gemini/gemini-2.0-flash-001" or "gemini/gemini-1.5-pro"
    if not os.getenv("LLM_PROVIDER"):
        os.environ["LLM_PROVIDER"] = "gemini"
    if not os.getenv("LLM_MODEL"):
        # Map your GOOGLE_MODEL to a litellm model name
        gmodel = os.getenv("GOOGLE_MODEL", "gemini-2.0-flash-001")
        mapped = "gemini/gemini-1.5-pro" if "pro" in gmodel else "gemini/gemini-1.5-flash"
        os.environ["LLM_MODEL"] = mapped

    # Google Gemini configuration
    gemini_model = os.getenv("GOOGLE_MODEL", "gemini-2.0-flash-001")
    if not google_api_key:
        print("⚠️  WARNING: GOOGLE_API_KEY not set! AI agents will not work.")
    else:
        print(f"📦 Using Google Gemini model: {gemini_model}")

    if not os.getenv("GITHUB_TOKEN"):
        print("ℹ️  INFO: GITHUB_TOKEN not set. GitHub push feature will be disabled.")

    # Create necessary directories
    Path("generated_projects").mkdir(exist_ok=True)
    Path("temp").mkdir(exist_ok=True)
    
    yield
    
    # Shutdown
    print("👋 Shutting down...")
    for task in generation_tasks.values():
        task.cancel()

# Initialize FastAPI app
app = FastAPI(
    title="CrewAI Engineering Platform",
    description="AI-powered project generation with real agent orchestration",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request models
class TeamConfig(BaseModel):
    developers: int = 2
    architects: int = 1
    frontend_designers: int = 1
    backend_designers: int = 1
    qa_engineers: int = 1
    testers: int = 1

class ProjectRequest(BaseModel):
    requirements: str
    team_config: TeamConfig
    project_id: str

class GitHubPushRequest(BaseModel):
    project_id: str
    repo_name: str
    visibility: str = "private"
    branch: str = "main"
    commit_message: str = "Initial commit from CrewAI Engineering Platform"

# WebSocket endpoint for real-time updates
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Keep connection alive
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# Project generation endpoint
@app.post("/api/generate")
async def generate_project(request: ProjectRequest):
    """Generate a project using CrewAI agents."""
    project_id = request.project_id
    
    if project_id in generation_tasks:
        raise HTTPException(400, "Generation already in progress for this project")
    
    # Create task for project generation
    task = asyncio.create_task(
        run_crew_generation(request.requirements, request.team_config, project_id)
    )
    generation_tasks[project_id] = task
    
    return {"status": "started", "project_id": project_id}

async def run_crew_generation(requirements: str, team_config: TeamConfig, project_id: str):
    """Run the CrewAI crew for project generation."""
    try:
        # Initialize engineering crew
        crew_manager = EngineeringCrew(team_config, manager)
        
        # Broadcast start message
        await manager.broadcast({
            "type": "status",
            "status": "initializing",
            "message": "Initializing AI engineering team...",
            "project_id": project_id
        })
        
        # Run the crew
        result = await crew_manager.generate_project(requirements, project_id)
        
        # Broadcast completion
        await manager.broadcast({
            "type": "status",
            "status": "complete",
            "message": "Project generation complete!",
            "project_id": project_id,
            "result": result
        })
        
    except Exception as e:
        await manager.broadcast({
            "type": "error",
            "message": f"Error during generation: {str(e)}",
            "project_id": project_id
        })
    finally:
        if project_id in generation_tasks:
            del generation_tasks[project_id]

# Download project as ZIP
@app.get("/api/download/{project_id}")
async def download_project(project_id: str):
    """Download generated project as ZIP file."""
    project_dir = Path(f"generated_projects/{project_id}")
    
    if not project_dir.exists():
        raise HTTPException(404, "Project not found")
    
    # Create ZIP file
    zip_path = Path(f"temp/{project_id}.zip")
    
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for file_path in project_dir.rglob('*'):
            if file_path.is_file():
                arcname = file_path.relative_to(project_dir)
                zipf.write(file_path, arcname)
    
    return FileResponse(
        zip_path,
        media_type="application/zip",
        filename=f"{project_id}.zip"
    )

# GitHub push endpoint
@app.post("/api/github/push")
async def push_to_github(request: GitHubPushRequest):
    """Push generated project to GitHub."""
    project_dir = Path(f"generated_projects/{request.project_id}")
    
    if not project_dir.exists():
        raise HTTPException(404, "Project not found")
    
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        raise HTTPException(400, "GitHub token not configured")
    
    try:
        github_manager = GitHubManager(github_token)
        repo_url = await github_manager.push_project(
            project_dir=project_dir,
            repo_name=request.repo_name,
            visibility=request.visibility,
            branch=request.branch,
            commit_message=request.commit_message
        )
        
        return {
            "status": "success",
            "repo_url": repo_url,
            "message": "Project successfully pushed to GitHub"
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to push to GitHub: {str(e)}")

# Health check
@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "active_generations": len(generation_tasks)
    }

# Serve static files (frontend)
app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
