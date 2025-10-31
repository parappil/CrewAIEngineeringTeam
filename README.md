# CrewAI Engineering Platform - Real Agent Integration

## 🚀 Quick Start

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
```

### 3. Create Directories
```bash
mkdir -p static generated_projects temp
```

### 4. Add Frontend
Create `static/index.html` with the provided HTML code (see FRONTEND.html)

### 5. Run Application
```bash
python main.py
```

### 6. Access
Open browser: http://localhost:8000

## 📚 Features

- ✅ Real CrewAI agent orchestration
- ✅ Live WebSocket streaming
- ✅ GitHub integration
- ✅ Production-ready code generation
- ✅ Professional UI/UX

## 📖 Documentation

See the complete guide PDF for:
- Full source code
- API reference
- Troubleshooting
- Best practices

## 🔑 API Keys Required

- **OPENAI_API_KEY**: Required for AI agents
- **GITHUB_TOKEN**: Optional for GitHub push feature

## 💡 Usage

1. Configure your team (add/remove agents)
2. Enter project requirements
3. Click "Generate Project"
4. Watch real-time agent orchestration
5. Download ZIP or push to GitHub

## 🐛 Troubleshooting

**WebSocket fails**: Check firewall, use 127.0.0.1
**OpenAI error**: Verify API key in .env
**GitHub fails**: Check token permissions

## 📄 License

MIT License
