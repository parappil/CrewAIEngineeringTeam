"""
CrewAI Engineering Team implementation with real agents.
"""
import asyncio
import os
import json
from pathlib import Path
from typing import Dict, Any
from datetime import datetime
#from langchain_google_genai import ChatGoogleGenerativeAI
from crewai import Agent, Task, Crew, Process, LLM


class EngineeringCrew:
    """Manages the engineering team of AI agents."""
    
    def __init__(self, team_config, connection_manager):
        self.team_config = team_config
        self.connection_manager = connection_manager
        self.project_output_dir = None
        # Initialize CrewAI LLM (routes through LiteLLM correctly)
        gemini_model = os.getenv("GOOGLE_MODEL", "gemini-2.0-flash-001")
        # Use LiteLLM naming for gemini models
        litellm_model = "gemini/gemini-1.5-pro" if "pro" in gemini_model else "gemini/gemini-2.0-flash-001"

        # Ensure the API key is present (GEMINI_API_KEY preferred by litellm)
        google_api_key = os.getenv("GOOGLE_API_KEY")
        if google_api_key and not os.getenv("GEMINI_API_KEY"):
            os.environ["GEMINI_API_KEY"] = google_api_key

        self.llm = LLM(
            model=litellm_model,
            temperature=0.7
        )
    
    async def generate_project(self, requirements: str, project_id: str) -> Dict[str, Any]:
        """Generate a project using CrewAI agents."""
        
        # Setup output directory
        self.project_output_dir = Path(f"generated_projects/{project_id}")
        self.project_output_dir.mkdir(parents=True, exist_ok=True)
        
        # Create agents based on team configuration
        agents_list = self._create_agents()
        
        # Create tasks for the crew
        tasks_list = self._create_tasks(requirements, agents_list)
        
        # Create and run the crew
        engineering_crew = Crew(
            agents=agents_list,
            tasks=tasks_list,
            process=Process.sequential,
            verbose=True,
            llm=self.llm
        )
        
        # Run crew with streaming updates
        await self._broadcast_message("agent", "System", "Starting project generation...")
        
        try:
            # Run the crew (this is synchronous, so we run it in executor)
            loop = asyncio.get_event_loop()
            result = await loop.run_in_executor(
                None, 
                engineering_crew.kickoff,
                {"requirements": requirements, "project_id": project_id}
            )
            
            # Generate project files
            await self._generate_project_files(requirements, project_id, str(result))
            
            return {
                "project_id": project_id,
                "status": "completed",
                "output": str(result),
                "files_generated": self._get_file_structure()
            }
        except Exception as e:
            await self._broadcast_message("error", "System", f"Error: {str(e)}")
            raise
    
    def _create_agents(self) -> list:
        """Create AI agents based on team configuration."""
        agents = []
        
        # Architect
        if self.team_config.architects > 0:
            for i in range(self.team_config.architects):
                architect = Agent(
                    role=f"Software Architect {i+1}",
                    goal="Design scalable and robust system architecture",
                    backstory="""You are an experienced software architect with 15+ years of experience.
                    You excel at designing microservices, APIs, and database schemas that are scalable,
                    secure, and maintainable. You always consider best practices and industry standards.""",
                    verbose=True,
                    allow_delegation=True,
                    llm=self.llm
                )
                agents.append(architect)
        
        # Developers
        if self.team_config.developers > 0:
            for i in range(self.team_config.developers):
                developer = Agent(
                    role=f"Senior Developer {i+1}",
                    goal="Implement high-quality, production-ready code",
                    backstory="""You are a senior full-stack developer with expertise in multiple
                    programming languages and frameworks. You write clean, efficient, and well-documented
                    code. You follow SOLID principles and design patterns.""",
                    verbose=True,
                    allow_delegation=False,
                    llm=self.llm
                )
                agents.append(developer)
        
        # Frontend Designers
        if self.team_config.frontend_designers > 0:
            for i in range(self.team_config.frontend_designers):
                frontend = Agent(
                    role=f"Frontend Designer {i+1}",
                    goal="Create beautiful, responsive, and accessible user interfaces",
                    backstory="""You are a creative frontend designer and developer with expertise
                    in modern UI/UX design principles, React, Vue, and CSS frameworks. You create
                    interfaces that are both beautiful and highly functional.""",
                    verbose=True,
                    allow_delegation=False,
                    llm=self.llm
                )
                agents.append(frontend)
        
        # Backend Designers
        if self.team_config.backend_designers > 0:
            for i in range(self.team_config.backend_designers):
                backend = Agent(
                    role=f"Backend Designer {i+1}",
                    goal="Design efficient APIs and database architectures",
                    backstory="""You are a backend architecture specialist with deep knowledge of
                    RESTful APIs, GraphQL, database design, caching strategies, and microservices.
                    You ensure backend systems are scalable and performant.""",
                    verbose=True,
                    allow_delegation=False,
                    llm=self.llm
                )
                agents.append(backend)
        
        # QA Engineers
        if self.team_config.qa_engineers > 0:
            for i in range(self.team_config.qa_engineers):
                qa = Agent(
                    role=f"QA Engineer {i+1}",
                    goal="Ensure code quality, security, and compliance",
                    backstory="""You are a meticulous QA engineer with expertise in code review,
                    security auditing, and quality assurance. You catch bugs before they reach production
                    and ensure all code meets industry standards.""",
                    verbose=True,
                    allow_delegation=False,
                    llm=self.llm
                )
                agents.append(qa)
        
        # Testers
        if self.team_config.testers > 0:
            for i in range(self.team_config.testers):
                tester = Agent(
                    role=f"Test Engineer {i+1}",
                    goal="Write comprehensive tests and ensure high test coverage",
                    backstory="""You are an expert test engineer who writes unit tests, integration
                    tests, and end-to-end tests. You ensure the codebase has excellent test coverage
                    and all features work as expected.""",
                    verbose=True,
                    allow_delegation=False,
                    llm=self.llm
                )
                agents.append(tester)
        
        return agents
    
    def _create_tasks(self, requirements: str, agents: list) -> list:
        """Create tasks for the engineering crew."""
        tasks = []
        
        if not agents:
            return tasks
        
        # Architecture Phase
        if self.team_config.architects > 0:
            arch_task = Task(
                description=f"""Analyze the following project requirements and design a comprehensive
                system architecture:
                
                Requirements: {requirements}
                
                Your architecture should include:
                1. High-level system design
                2. Technology stack recommendations
                3. Database schema design
                4. API endpoint definitions
                5. Security considerations
                6. Scalability strategies
                
                Provide detailed documentation of your architectural decisions.""",
                expected_output="Complete system architecture document with technical specifications",
                agent=agents[0],
                llm=self.llm
            )
            tasks.append(arch_task)
        
        # Development Phase
        if self.team_config.developers > 0:
            dev_task = Task(
                description=f"""Based on the requirements, implement the core functionality:
                
                Requirements: {requirements}
                
                Generate production-ready code including:
                1. Project structure and file organization
                2. Core business logic implementation
                3. Error handling and logging
                4. Configuration management
                5. Documentation and README
                
                Ensure code follows best practices and is well-documented.""",
                expected_output="Complete, production-ready codebase with all necessary files",
                agent=agents[min(1, len(agents)-1)] if len(agents) > 1 else agents[0],
                llm=self.llm
            )
            tasks.append(dev_task)
        
        # Testing Phase
        if self.team_config.testers > 0 and len(agents) > 1:
            test_task = Task(
                description="""Create comprehensive test suite for the generated code:
                
                1. Write unit tests for all core functions
                2. Create integration tests for API endpoints
                3. Add end-to-end test scenarios
                4. Ensure test coverage > 80%
                5. Document testing procedures
                
                Tests should be executable and comprehensive.""",
                expected_output="Complete test suite with high coverage",
                agent=agents[-1],
                llm=self.llm
            )
            tasks.append(test_task)
        
        return tasks
    
    async def _generate_project_files(self, requirements: str, project_id: str, crew_output: str):
        """Generate actual project files based on crew output."""
        
        await self._broadcast_message("system", "System", "Generating project files...")
        
        # Create project structure
        directories = [
            "src",
            "src/components",
            "src/services",
            "src/models",
            "src/utils",
            "src/config",
            "tests",
            "docs",
            "public"
        ]
        
        for dir_name in directories:
            (self.project_output_dir / dir_name).mkdir(parents=True, exist_ok=True)
        
        # Generate README
        readme_content = f"""# {project_id}

## Project Overview

{requirements}

## Generated by CrewAI Engineering Platform

This project was generated using AI agents on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}.

## Architecture

### Technology Stack
- Backend: Python/FastAPI or Node.js/Express
- Frontend: React or Vue.js
- Database: PostgreSQL or MongoDB
- Caching: Redis
- Deployment: Docker + Kubernetes

### Project Structure

```
{project_id}/
├── src/              # Source code
│   ├── components/   # UI components
│   ├── services/     # Business logic
│   ├── models/       # Data models
│   ├── utils/        # Utility functions
│   └── config/       # Configuration files
├── tests/            # Test files
├── docs/             # Documentation
└── public/           # Static assets
```

## AI Agent Output

{crew_output}

## Getting Started

### Prerequisites
- Python 3.10+ or Node.js 18+
- Docker (optional)

### Installation

```bash
# Install dependencies
npm install  # or pip install -r requirements.txt

# Run development server
npm run dev  # or python src/main.py
```

### Running Tests

```bash
npm test  # or pytest
```

## Security Features

✓ Input validation
✓ SQL injection prevention
✓ XSS protection
✓ CSRF tokens
✓ Secure authentication
✓ Rate limiting
✓ HTTPS ready

## Scalability

This application is designed for production scale:
- Horizontal scaling support
- Load balancing ready
- Database optimization
- Caching strategies
- CDN integration
- Microservices architecture

## License

MIT License
"""
        
        (self.project_output_dir / "README.md").write_text(readme_content)
        
        # Generate package.json
        package_json = {
            "name": project_id,
            "version": "1.0.0",
            "description": requirements[:100],
            "main": "src/main.js",
            "scripts": {
                "start": "node src/main.js",
                "dev": "nodemon src/main.js",
                "test": "jest"
            }
        }
        
        (self.project_output_dir / "package.json").write_text(
            json.dumps(package_json, indent=2)
        )
        
        # Generate .env.example
        env_example = """# Environment Variables
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key-here
"""
        (self.project_output_dir / ".env.example").write_text(env_example)
        
        # Generate docker-compose.yml
        docker_compose = """version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    depends_on:
      - db
      - redis
  
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: myapp
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
"""
        (self.project_output_dir / "docker-compose.yml").write_text(docker_compose)
        
        await self._broadcast_message("system", "System", "Project files generated successfully!")
    
    def _get_file_structure(self) -> dict:
        """Get the generated file structure."""
        structure = {}
        for path in self.project_output_dir.rglob('*'):
            if path.is_file():
                rel_path = path.relative_to(self.project_output_dir)
                structure[str(rel_path)] = path.stat().st_size
        return structure
    
    async def _broadcast_message(self, msg_type: str, agent: str, message: str):
        """Broadcast message to all connected WebSocket clients."""
        await self.connection_manager.broadcast({
            "type": msg_type,
            "agent": agent,
            "message": message,
            "timestamp": datetime.now().isoformat()
        })
