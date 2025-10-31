// Data
const agentRoles = [
  { name: 'Architect', icon: '🏗️', description: 'Designs system architecture and technical specifications', color: '#FF6B6B' },
  { name: 'Developer', icon: '👨\u200d💻', description: 'Implements features and core functionality', color: '#4ECDC4' },
  { name: 'Frontend Designer', icon: '🎨', description: 'Creates user interface and user experience', color: '#95E1D3' },
  { name: 'Backend Designer', icon: '⚙️', description: 'Designs APIs and database architecture', color: '#F38181' },
  { name: 'QA Engineer', icon: '🔍', description: 'Ensures quality standards and requirements', color: '#AA96DA' },
  { name: 'Tester', icon: '🧪', description: 'Writes and executes test cases', color: '#FCBAD3' }
];

const generationPhases = [
  { name: 'Architecture Phase', duration: 8000, tasks: ['Analyzing project requirements', 'Designing system architecture', 'Creating data models', 'Defining API contracts'] },
  { name: 'Development Phase', duration: 25000, tasks: ['Setting up project structure', 'Implementing core features', 'Developing frontend components', 'Building backend services', 'Integrating APIs'] },
  { name: 'Testing Phase', duration: 12000, tasks: ['Writing unit tests', 'Creating integration tests', 'Performing end-to-end testing', 'Running security scans'] },
  { name: 'Quality Assurance Phase', duration: 8000, tasks: ['Code review and refactoring', 'Performance optimization', 'Security compliance check', 'Documentation generation'] }
];

const sampleMessages = {
  Architect: ['Analyzing project requirements and constraints', 'Designing microservices architecture', 'Creating database schema and relationships', 'Defining API endpoints and contracts', 'Documenting system architecture'],
  Developer: ['Setting up development environment', 'Implementing authentication module', 'Building RESTful API endpoints', 'Creating reusable components', 'Integrating third-party services', 'Optimizing database queries'],
  'Frontend Designer': ['Designing responsive UI layouts', 'Creating component library', 'Implementing accessibility features', 'Optimizing frontend performance', 'Adding animations and transitions'],
  'Backend Designer': ['Designing scalable database architecture', 'Implementing caching strategies', 'Setting up API gateway', 'Configuring load balancing', 'Designing event-driven architecture'],
  'QA Engineer': ['Reviewing code quality standards', 'Validating security requirements', 'Checking performance benchmarks', 'Verifying accessibility compliance', 'Ensuring scalability standards'],
  Tester: ['Writing unit test cases', 'Creating integration tests', 'Performing regression testing', 'Running security vulnerability scans', 'Executing load testing scenarios']
};

const fileStructure = [
  { name: 'src', type: 'folder', children: [
    { name: 'components', type: 'folder' },
    { name: 'services', type: 'folder' },
    { name: 'models', type: 'folder' },
    { name: 'utils', type: 'folder' },
    { name: 'config', type: 'folder' },
    { name: 'tests', type: 'folder' }
  ]},
  { name: 'public', type: 'folder' },
  { name: 'docs', type: 'folder' },
  { name: 'README.md', type: 'file' },
  { name: 'package.json', type: 'file' },
  { name: '.env.example', type: 'file' },
  { name: 'docker-compose.yml', type: 'file' }
];

// State management (using in-memory variables instead of localStorage)
let teamConfig = {
  Architect: 0,
  Developer: 0,
  'Frontend Designer': 0,
  'Backend Designer': 0,
  'QA Engineer': 0,
  Tester: 0
};

let appState = {
  status: 'ready', // ready, generating, complete
  progress: 0,
  currentPhaseIndex: 0,
  generationStartTime: null,
  activeAgents: []
};

// After line 60 (after appState definition)
let ws = null;
let isWebSocketConnected = false;

// DOM Elements
const elements = {
  teamRoles: document.getElementById('teamRoles'),
  totalMembers: document.getElementById('totalMembers'),
  projectRequirements: document.getElementById('projectRequirements'),
  charCounter: document.getElementById('charCounter'),
  clearBtn: document.getElementById('clearBtn'),
  generateBtn: document.getElementById('generateBtn'),
  downloadBtn: document.getElementById('downloadBtn'),
  githubBtn: document.getElementById('githubBtn'),
  statusBadge: document.getElementById('statusBadge'),
  progressSection: document.getElementById('progressSection'),
  progressPercentage: document.getElementById('progressPercentage'),
  circularProgress: document.getElementById('circularProgress'),
  timeEstimate: document.getElementById('timeEstimate'),
  phasesContainer: document.getElementById('phasesContainer'),
  orchestrationDisplay: document.getElementById('orchestrationDisplay'),
  agentsGrid: document.getElementById('agentsGrid'),
  logMessages: document.getElementById('logMessages'),
  outputSection: document.getElementById('outputSection'),
  fileTree: document.getElementById('fileTree'),
  codePreview: document.getElementById('codePreview'),
  securityChecklist: document.getElementById('securityChecklist'),
  scalabilityMetrics: document.getElementById('scalabilityMetrics'),
  testCoverage: document.getElementById('testCoverage'),
  githubModal: document.getElementById('githubModal'),
  githubModalClose: document.getElementById('githubModalClose'),
  githubModalOverlay: document.getElementById('githubModalOverlay'),
  githubCancelBtn: document.getElementById('githubCancelBtn'),
  githubConfirmBtn: document.getElementById('githubConfirmBtn'),
  repoName: document.getElementById('repoName'),
  toast: document.getElementById('toast'),
  toastIcon: document.getElementById('toastIcon'),
  toastMessage: document.getElementById('toastMessage')
};

// Initialize app
function init() {
  renderTeamRoles();
  updateTotalMembers();
  setupEventListeners();
  updateCharCounter();
  initializeWebSocket(); // ✅ ADD THIS LINE
}

// Initialize WebSocket connection
function initializeWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}/ws`;
  
  ws = new WebSocket(wsUrl);
  
  ws.onopen = () => {
    console.log('WebSocket connected');
    isWebSocketConnected = true;
    showToast('✅', 'Connected to server');
  };
  
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    handleWebSocketMessage(data);
  };
  
  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
    isWebSocketConnected = false;
    showToast('⚠️', 'Connection error');
  };
  
  ws.onclose = () => {
    console.log('WebSocket disconnected');
    isWebSocketConnected = false;
    // Reconnect after 3 seconds
    setTimeout(initializeWebSocket, 3000);
  };
}

// Handle incoming WebSocket messages
function handleWebSocketMessage(data) {
  switch(data.type) {
    case 'status':
      handleStatusUpdate(data);
      break;
    case 'agent':
      handleAgentMessage(data);
      break;
    case 'system':
      handleSystemMessage(data);
      break;
    case 'error':
      handleErrorMessage(data);
      break;
    default:
      console.log('Unknown message type:', data);
  }
}

// Handle status updates
function handleStatusUpdate(data) {
  if (data.status === 'initializing') {
    updateStatus('Initializing');
    addLogMessage('System', data.message || 'Initializing AI engineering team...');
  } else if (data.status === 'complete') {
    // Set progress to 100%
    updateProgress(100);
    
    // Complete generation
    completeGeneration();
    
    if (data.result) {
      // Update with real results
      if (data.result.files_generated) {
        updateRealFileStructure(data.result.files_generated);
      }
      
      // Update project ID if provided
      if (data.result.project_id) {
        appState.projectId = data.result.project_id;
      }
    }
    
    showToast('✅', data.message || 'Project generation complete!');
  } else if (data.status === 'generating') {
    updateStatus('Generating');
    if (data.message) {
      addLogMessage('System', data.message);
    }
  }
}

// Handle agent messages
function handleAgentMessage(data) {
  // Add real agent activity to log
  addLogMessage(data.agent, data.message);
  
  // Update agent status if agent is active
  const agentId = findAgentIdByName(data.agent);
  if (agentId) {
    updateAgentStatus(agentId, 'working', data.message);
    
    // Update progress based on activity
    updateProgressFromActivity();
  } else {
    // Agent not found in active list, try to create or find similar
    // This handles cases where backend sends agent names not matching frontend
    console.log('Agent not found:', data.agent);
  }
}

// Update progress based on real agent activity
function updateProgressFromActivity() {
  // Estimate progress based on active agents and messages
  if (!appState.generationStartTime) {
    appState.generationStartTime = Date.now();
  }
  
  // Simple progress estimation: base on time elapsed
  // You can make this more sophisticated based on agent states
  const elapsed = Date.now() - appState.generationStartTime;
  const estimatedDuration = 60000; // 1 minute estimate
  const progress = Math.min((elapsed / estimatedDuration) * 100, 95);
  
  updateProgress(progress);
}

// Handle system messages
function handleSystemMessage(data) {
  addLogMessage('System', data.message);
}

// Handle error messages
function handleErrorMessage(data) {
  showToast('❌', data.message);
  updateStatus('Error');
  elements.generateBtn.disabled = false;
}

// Render team role controls
function renderTeamRoles() {
  elements.teamRoles.innerHTML = agentRoles.map(role => `
    <div class="role-control">
      <div class="role-info">
        <span class="role-icon">${role.icon}</span>
        <div class="role-details">
          <h4>${role.name}</h4>
          <p>${role.description}</p>
        </div>
      </div>
      <div class="role-counter">
        <button class="counter-btn" data-role="${role.name}" data-action="decrease" ${teamConfig[role.name] === 0 ? 'disabled' : ''}>−</button>
        <span class="role-count" data-role="${role.name}">${teamConfig[role.name]}</span>
        <button class="counter-btn" data-role="${role.name}" data-action="increase" ${teamConfig[role.name] === 10 ? 'disabled' : ''}>+</button>
      </div>
    </div>
  `).join('');
}

// Update team member count
function updateTeamMember(role, action) {
  if (action === 'increase' && teamConfig[role] < 10) {
    teamConfig[role]++;
  } else if (action === 'decrease' && teamConfig[role] > 0) {
    teamConfig[role]--;
  }
  
  // Update UI
  const countElement = document.querySelector(`.role-count[data-role="${role}"]`);
  if (countElement) countElement.textContent = teamConfig[role];
  
  // Update buttons
  const decreaseBtn = document.querySelector(`.counter-btn[data-role="${role}"][data-action="decrease"]`);
  const increaseBtn = document.querySelector(`.counter-btn[data-role="${role}"][data-action="increase"]`);
  
  if (decreaseBtn) decreaseBtn.disabled = teamConfig[role] === 0;
  if (increaseBtn) increaseBtn.disabled = teamConfig[role] === 10;
  
  updateTotalMembers();
}

// Update total members count
function updateTotalMembers() {
  const total = Object.values(teamConfig).reduce((sum, count) => sum + count, 0);
  elements.totalMembers.textContent = total;
}

// Update character counter
function updateCharCounter() {
  const count = elements.projectRequirements.value.length;
  elements.charCounter.textContent = `${count} character${count !== 1 ? 's' : ''}`;
}

// Setup event listeners
function setupEventListeners() {
  // Team role counter buttons
  elements.teamRoles.addEventListener('click', (e) => {
    if (e.target.classList.contains('counter-btn')) {
      const role = e.target.dataset.role;
      const action = e.target.dataset.action;
      updateTeamMember(role, action);
    }
      // Add cleanup on page unload
  window.addEventListener('beforeunload', () => {
    if (ws) {
      ws.close();
    }
  });
    
  });
  
  // Project requirements
  elements.projectRequirements.addEventListener('input', updateCharCounter);
  elements.clearBtn.addEventListener('click', () => {
    elements.projectRequirements.value = '';
    updateCharCounter();
  });
  
  // Generate button
  elements.generateBtn.addEventListener('click', startGeneration);
  
  // Download button
  elements.downloadBtn.addEventListener('click', downloadProject);
  
  // GitHub button
  elements.githubBtn.addEventListener('click', openGithubModal);
  
  // GitHub modal
  elements.githubModalClose.addEventListener('click', closeGithubModal);
  elements.githubModalOverlay.addEventListener('click', closeGithubModal);
  elements.githubCancelBtn.addEventListener('click', closeGithubModal);
  elements.githubConfirmBtn.addEventListener('click', pushToGithub);
  
  // Output tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      switchTab(tab);
    });
  });
  
  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      if (appState.status === 'ready') {
        startGeneration();
      }
    }
  });
}

// Start project generation
function startGeneration() {
  // Validation
  const totalMembers = Object.values(teamConfig).reduce((sum, count) => sum + count, 0);
  if (totalMembers === 0) {
    showToast('⚠️', 'Please add at least one team member');
    return;
  }
  
  if (!elements.projectRequirements.value.trim()) {
    showToast('⚠️', 'Please enter project requirements');
    return;
  }
  
  // Reset state
  appState = {
    status: 'generating',
    progress: 0,
    currentPhaseIndex: 0,
    generationStartTime: Date.now(),
    activeAgents: []
  };
  
  // Update UI
  updateStatus('Generating');
  changeTheme('generating');
  elements.generateBtn.disabled = true;
  elements.downloadBtn.disabled = true;
  elements.githubBtn.disabled = true;
  
  // Show progress sections
  elements.progressSection.style.display = 'flex';
  elements.phasesContainer.style.display = 'flex';
  elements.orchestrationDisplay.style.display = 'block';
  elements.outputSection.style.display = 'none';
  
  // Clear logs
  elements.logMessages.innerHTML = '';
  
  // Create active agents
  createActiveAgents();
  
  // Render phases
  renderPhases();
  
  // Start generation process
// runGenerationPhases(); // ❌ REMOVE THIS LINE

// ✅ ADD THIS - Call real API
callGenerationAPI();
}

// Call the real generation API
async function callGenerationAPI() {
  // Generate project ID
  const projectId = `project-${Date.now()}`;
  
  // Convert team config to backend format
  const backendTeamConfig = {
    developers: teamConfig.Developer || 0,
    architects: teamConfig.Architect || 0,
    frontend_designers: teamConfig['Frontend Designer'] || 0,
    backend_designers: teamConfig['Backend Designer'] || 0,
    qa_engineers: teamConfig['QA Engineer'] || 0,
    testers: teamConfig.Tester || 0
  };
  
  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requirements: elements.projectRequirements.value.trim(),
        team_config: backendTeamConfig,
        project_id: projectId
      })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const result = await response.json();
    console.log('Generation started:', result);
    
    // Store project ID for later use
    appState.projectId = projectId;
    
    // Real-time updates will come via WebSocket
    // No need to call runGenerationPhases() - it's simulated
    
  } catch (error) {
    console.error('Error starting generation:', error);
    
    // Try to get error message from response
    let errorMessage = 'Failed to start generation';
    if (error.response) {
      try {
        const errorData = await error.response.json();
        errorMessage = errorData.detail || errorMessage;
      } catch (e) {
        // Ignore JSON parse errors
      }
    }
    
    showToast('❌', errorMessage);
    elements.generateBtn.disabled = false;
    updateStatus('Ready');
  }
}

// Helper function to find agent ID by name
function findAgentIdByName(agentName) {
  // Normalize agent name for matching
  const normalizedName = agentName.toLowerCase().trim();
  
  // Try exact match first
  let agent = appState.activeAgents.find(a => 
    a.name.toLowerCase() === normalizedName
  );
  
  // Try partial match
  if (!agent) {
    agent = appState.activeAgents.find(a => 
      normalizedName.includes(a.role.toLowerCase()) ||
      a.name.toLowerCase().includes(normalizedName) ||
      normalizedName.includes(a.name.toLowerCase())
    );
  }
  
  // Try matching by role (e.g., "Software Architect 1" matches "Architect")
  if (!agent) {
    const roleMatch = agentRoles.find(role => 
      normalizedName.includes(role.name.toLowerCase())
    );
    
    if (roleMatch) {
      // Find first agent with matching role
      agent = appState.activeAgents.find(a => a.role === roleMatch.name);
    }
  }
  
  return agent ? agent.id : null;
}

// Update file structure with real data
function updateRealFileStructure(files) {
  if (!files || Object.keys(files).length === 0) {
    // If no files, use default structure
    generateFileTree();
    return;
  }

  // Convert backend file structure to display format
  const fileTree = buildFileTree(files);
  
  function renderTree(items, level = 0) {
    return items.map(item => {
      const indent = '  '.repeat(level);
      const icon = item.type === 'folder' ? '📁' : '📄';
      let html = `<div class="tree-item ${item.type}">${indent}${icon} ${item.name}</div>`;
      
      if (item.children && item.children.length > 0) {
        html += `<div class="tree-children">${renderTree(item.children, level + 1)}</div>`;
      }
      
      return html;
    }).join('');
  }
  
  elements.fileTree.innerHTML = renderTree(fileTree);
}

// Build hierarchical file tree from flat file list
function buildFileTree(files) {
  const tree = [];
  const pathMap = {};
  
  // Sort files by path
  const sortedFiles = Object.keys(files).sort();
  
  sortedFiles.forEach(filePath => {
    const parts = filePath.split('/');
    let currentLevel = tree;
    let currentPath = '';
    
    parts.forEach((part, index) => {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      
      if (index === parts.length - 1) {
        // It's a file
        currentLevel.push({
          name: part,
          type: 'file',
          size: files[filePath],
          path: filePath
        });
      } else {
        // It's a folder (or should be)
        let folder = pathMap[currentPath];
        if (!folder) {
          folder = {
            name: part,
            type: 'folder',
            path: currentPath,
            children: []
          };
          pathMap[currentPath] = folder;
          currentLevel.push(folder);
        }
        currentLevel = folder.children;
      }
    });
  });
  
  return tree;
}

// Add to setupEventListeners() function (before closing brace)
window.addEventListener('beforeunload', () => {
  if (ws) {
    ws.close();
  }
});

// Create active agents based on team config
function createActiveAgents() {
  appState.activeAgents = [];
  
  agentRoles.forEach(role => {
    const count = teamConfig[role.name];
    for (let i = 0; i < count; i++) {
      appState.activeAgents.push({
        id: `${role.name.toLowerCase().replace(/\s+/g, '-')}-${i + 1}`,
        name: `${role.name} ${count > 1 ? i + 1 : ''}`.trim(),
        role: role.name,
        icon: role.icon,
        status: 'waiting',
        currentTask: null
      });
    }
  });
  
  renderAgents();
}

// Render agents
function renderAgents() {
  elements.agentsGrid.innerHTML = appState.activeAgents.map(agent => `
    <div class="agent-card ${agent.status}" data-agent-id="${agent.id}">
      <div class="agent-header">
        <span class="agent-icon">${agent.icon}</span>
        <span class="agent-name">${agent.name}</span>
      </div>
      <div class="agent-role">${agent.role}</div>
      <div class="agent-status ${agent.status}">
        <span class="status-dot"></span>
        <span>${agent.status}</span>
      </div>
    </div>
  `).join('');
}

// Update agent status
function updateAgentStatus(agentId, status, task = null) {
  const agent = appState.activeAgents.find(a => a.id === agentId);
  if (agent) {
    agent.status = status;
    agent.currentTask = task;
    
    const card = document.querySelector(`[data-agent-id="${agentId}"]`);
    if (card) {
      card.className = `agent-card ${status}`;
      const statusElement = card.querySelector('.agent-status');
      if (statusElement) {
        statusElement.className = `agent-status ${status}`;
        statusElement.innerHTML = `
          <span class="status-dot"></span>
          <span>${status}</span>
        `;
      }
    }
  }
}

// Render phases
function renderPhases() {
  elements.phasesContainer.innerHTML = generationPhases.map((phase, index) => `
    <div class="phase-item" data-phase-index="${index}">
      <div class="phase-header">
        <span class="phase-name">${phase.name}</span>
        <span class="phase-status">Pending</span>
      </div>
      <div class="phase-progress-bar">
        <div class="phase-progress-fill"></div>
      </div>
    </div>
  `).join('');
}

// Run generation phases
async function runGenerationPhases() {
  const totalDuration = generationPhases.reduce((sum, phase) => sum + phase.duration, 0);
  let elapsedTime = 0;
  
  for (let i = 0; i < generationPhases.length; i++) {
    appState.currentPhaseIndex = i;
    const phase = generationPhases[i];
    
    // Update phase status
    updatePhaseStatus(i, 'In Progress');
    
    // Run phase
    await runPhase(phase, i);
    
    elapsedTime += phase.duration;
    const overallProgress = (elapsedTime / totalDuration) * 100;
    updateProgress(overallProgress);
    
    // Update phase status
    updatePhaseStatus(i, 'Completed');
    updatePhaseProgress(i, 100);
  }
  
  // Generation complete
  completeGeneration();
}

// Run single phase
async function runPhase(phase, phaseIndex) {
  const startTime = Date.now();
  const phaseDuration = phase.duration;
  
  // Get agents for this phase
  const relevantAgents = getRelevantAgentsForPhase(phase.name);
  
  // Simulate agent work
  const messageInterval = phaseDuration / (relevantAgents.length * 2); // 2 messages per agent per phase
  const progressInterval = 50; // Update progress every 50ms
  
  return new Promise((resolve) => {
    let messageCount = 0;
    const totalMessages = relevantAgents.length * 2;
    
    const messageTimer = setInterval(() => {
      if (messageCount >= totalMessages) {
        clearInterval(messageTimer);
        return;
      }
      
      const agent = relevantAgents[messageCount % relevantAgents.length];
      const messages = sampleMessages[agent.role] || [];
      const message = messages[Math.floor(Math.random() * messages.length)];
      
      updateAgentStatus(agent.id, 'working', message);
      addLogMessage(agent.name, message);
      
      messageCount++;
      
      // Mark some agents as completed
      if (messageCount > totalMessages / 2) {
        const completedAgents = relevantAgents.slice(0, Math.floor(messageCount / 2));
        completedAgents.forEach(a => {
          if (a.status !== 'completed') {
            updateAgentStatus(a.id, 'completed');
          }
        });
      }
    }, messageInterval);
    
    const progressTimer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const phaseProgress = Math.min((elapsed / phaseDuration) * 100, 100);
      updatePhaseProgress(phaseIndex, phaseProgress);
      
      if (elapsed >= phaseDuration) {
        clearInterval(progressTimer);
        clearInterval(messageTimer);
        
        // Mark all agents as waiting for next phase
        relevantAgents.forEach(agent => {
          updateAgentStatus(agent.id, 'waiting');
        });
        
        resolve();
      }
    }, progressInterval);
  });
}

// Get relevant agents for phase
function getRelevantAgentsForPhase(phaseName) {
  const phaseAgentMap = {
    'Architecture Phase': ['Architect', 'Backend Designer'],
    'Development Phase': ['Developer', 'Frontend Designer', 'Backend Designer'],
    'Testing Phase': ['Tester', 'QA Engineer'],
    'Quality Assurance Phase': ['QA Engineer', 'Architect']
  };
  
  const relevantRoles = phaseAgentMap[phaseName] || [];
  return appState.activeAgents.filter(agent => relevantRoles.includes(agent.role));
}

// Update phase status
function updatePhaseStatus(phaseIndex, status) {
  const phaseItem = document.querySelector(`[data-phase-index="${phaseIndex}"]`);
  if (phaseItem) {
    const statusElement = phaseItem.querySelector('.phase-status');
    if (statusElement) statusElement.textContent = status;
  }
}

// Update phase progress
function updatePhaseProgress(phaseIndex, progress) {
  const phaseItem = document.querySelector(`[data-phase-index="${phaseIndex}"]`);
  if (phaseItem) {
    const progressFill = phaseItem.querySelector('.phase-progress-fill');
    if (progressFill) progressFill.style.width = `${progress}%`;
  }
}

// Update overall progress
function updateProgress(progress) {
  appState.progress = progress;
  elements.progressPercentage.textContent = `${Math.round(progress)}%`;
  
  // Update circular progress
  const circumference = 2 * Math.PI * 85;
  const offset = circumference - (progress / 100) * circumference;
  elements.circularProgress.style.strokeDashoffset = offset;
  
  // Update time estimate
  const totalDuration = generationPhases.reduce((sum, phase) => sum + phase.duration, 0);
  const elapsed = Date.now() - appState.generationStartTime;
  const remaining = totalDuration - elapsed;
  const seconds = Math.ceil(remaining / 1000);
  elements.timeEstimate.textContent = `Estimated time: ~${seconds}s`;
}

// Add log message
function addLogMessage(agentName, message) {
  const messageElement = document.createElement('div');
  messageElement.className = 'log-message';
  messageElement.innerHTML = `<span class="agent-name-tag">${agentName}:</span> ${message}`;
  elements.logMessages.appendChild(messageElement);
  
  // Auto-scroll
  elements.logMessages.scrollTop = elements.logMessages.scrollHeight;
}

// Complete generation
function completeGeneration() {
  appState.status = 'complete';
  updateStatus('Complete');
  changeTheme('success');
  
  // Enable action buttons
  elements.generateBtn.disabled = false;
  elements.downloadBtn.disabled = false;
  elements.githubBtn.disabled = false;
  
  // Show output section
  elements.outputSection.style.display = 'block';
  
  // Generate outputs
  generateFileTree();
  generateCodePreview();
  generateSecurityChecklist();
  generateScalabilityMetrics();
  generateTestCoverage();
  
  // Auto-generate repository name
  const requirements = elements.projectRequirements.value.trim();
  const repoName = requirements.split(' ').slice(0, 3).join('-').toLowerCase().replace(/[^a-z0-9-]/g, '');
  elements.repoName.value = repoName || 'my-project';
  
  showToast('✅', 'Project generated successfully!');
}

// Generate file tree
function generateFileTree() {
  function renderTree(items, level = 0) {
    return items.map(item => {
      const indent = '  '.repeat(level);
      const icon = item.type === 'folder' ? '📁' : '📄';
      let html = `<div class="tree-item ${item.type}">${indent}${icon} ${item.name}</div>`;
      
      if (item.children) {
        html += `<div class="tree-children">${renderTree(item.children, level + 1)}</div>`;
      }
      
      return html;
    }).join('');
  }
  
  elements.fileTree.innerHTML = renderTree(fileStructure);
}

// Generate code preview
function generateCodePreview() {
  const sampleCode = `// Authentication Service
class AuthService {
  constructor(config) {
    this.config = config;
    this.tokenManager = new TokenManager();
  }

  async login(credentials) {
    try {
      const response = await this.api.post('/auth/login', credentials);
      const { token, user } = response.data;
      
      this.tokenManager.setToken(token);
      return { success: true, user };
    } catch (error) {
      throw new AuthError('Login failed', error);
    }
  }

  async validateToken(token) {
    return await this.tokenManager.validate(token);
  }

  logout() {
    this.tokenManager.clearToken();
  }
}

export default AuthService;`;
  
  elements.codePreview.textContent = sampleCode;
}

// Generate security checklist
function generateSecurityChecklist() {
  const checks = [
    'Input validation implemented',
    'SQL injection prevention',
    'XSS protection enabled',
    'CSRF tokens configured',
    'Secure authentication',
    'Rate limiting enabled',
    'HTTPS ready',
    'Data encryption at rest',
    'Secure session management'
  ];
  
  elements.securityChecklist.innerHTML = checks.map(check => `
    <div class="checklist-item">
      <span class="check-icon">✓</span>
      <span class="checklist-text">${check}</span>
    </div>
  `).join('');
}

// Generate scalability metrics
function generateScalabilityMetrics() {
  const metrics = [
    { label: 'Horizontal Scaling', value: 'Supported' },
    { label: 'Load Balancing', value: 'Configured' },
    { label: 'Database Optimization', value: 'Implemented' },
    { label: 'Caching Strategy', value: 'Redis Ready' },
    { label: 'CDN Integration', value: 'Enabled' },
    { label: 'Microservices', value: 'Optional' }
  ];
  
  elements.scalabilityMetrics.innerHTML = metrics.map(metric => `
    <div class="metric-card">
      <div class="metric-label">${metric.label}</div>
      <div class="metric-value">${metric.value}</div>
    </div>
  `).join('');
}

// Generate test coverage
function generateTestCoverage() {
  const coverage = [
    { label: 'Unit Tests', percentage: 92 },
    { label: 'Integration Tests', percentage: 85 },
    { label: 'E2E Tests', percentage: 78 },
    { label: 'Security Tests', percentage: 95 }
  ];
  
  elements.testCoverage.innerHTML = coverage.map(item => `
    <div class="coverage-stat">
      <div class="coverage-header">
        <span class="coverage-label">${item.label}</span>
        <span class="coverage-percentage">${item.percentage}%</span>
      </div>
      <div class="coverage-bar">
        <div class="coverage-fill" style="width: ${item.percentage}%"></div>
      </div>
    </div>
  `).join('');
}

// Extract filename from Content-Disposition header; fallback to default
function getFilenameFromResponse(response, defaultName) {
  try {
    const dispo = response.headers.get('Content-Disposition') || '';
    const match = dispo.match(/filename\*?=(?:UTF-8'')?("?)([^";]+)\1/i);
    if (match && match[2]) {
      return decodeURIComponent(match[2]);
    }
  } catch (_) {}
  return defaultName;
}



// Download project with "Save As" dialog (File System Access API if available)
async function downloadProject() {
  if (!appState.projectId) {
    showToast('⚠️', 'No project available to download');
    return;
  }

  showToast('📦', 'Preparing download...');

  try {
    // Fetch the ZIP from backend
    const response = await fetch(`/api/download/${appState.projectId}`);
    if (!response.ok) {
      throw new Error('Download failed');
    }

    // Get blob and determine filename
    const blob = await response.blob();
    const defaultName = `${appState.projectId}.zip`;
    const suggestedName = getFilenameFromResponse(response, defaultName);

    // If the File System Access API is available (Chromium), show a Save dialog
    const canUseFSA = 'showSaveFilePicker' in window && typeof window.showSaveFilePicker === 'function';

    if (canUseFSA) {
      // Show save dialog
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: 'ZIP archive',
            accept: { 'application/zip': ['.zip'] }
          }
        ],
        excludeAcceptAllOption: false
      });

      // Write the blob to the selected file
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();

      showToast('✅', `Saved ${suggestedName}`);
      return;
    }

    // Fallback for browsers without File System Access API
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = suggestedName;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);

    showToast('✅', `Downloaded ${suggestedName}`);
  } catch (error) {
    console.error('Download error:', error);
    showToast('❌', error.message || 'Download failed');
  }
}

// Open GitHub modal
function openGithubModal() {
  elements.githubModal.classList.add('show');
}

// Close GitHub modal
function closeGithubModal() {
  elements.githubModal.classList.remove('show');
}

// Push to GitHub
async function pushToGithub() {
  if (!appState.projectId) {
    showToast('⚠️', 'No project available to push');
    return;
  }
  
  const repoName = elements.repoName.value.trim();
  const visibility = document.getElementById('repoVisibility').value;
  const branch = document.getElementById('branchName').value.trim() || 'main';
  const commitMessage = document.getElementById('commitMessage').value.trim() || 
    'Initial commit: Project generated by CrewAI';
  
  if (!repoName) {
    showToast('⚠️', 'Please enter a repository name');
    return;
  }
  
  closeGithubModal();
  showToast('⏳', 'Pushing to GitHub...');
  
  try {
    const response = await fetch('/api/github/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        project_id: appState.projectId,
        repo_name: repoName,
        visibility: visibility,
        branch: branch,
        commit_message: commitMessage
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'GitHub push failed');
    }
    
    const result = await response.json();
    showToast('✅', `Successfully pushed to ${repoName}`);
    
    // Optionally open the repo URL
    if (result.repo_url) {
      window.open(result.repo_url, '_blank');
    }
  } catch (error) {
    console.error('GitHub push error:', error);
    showToast('❌', error.message || 'GitHub push failed');
  }
}

// Update status
function updateStatus(status) {
  const statusBadge = elements.statusBadge;
  const statusText = statusBadge.querySelector('.status-text');
  const statusIndicator = statusBadge.querySelector('.status-indicator');
  
  statusText.textContent = status;
  
  // Update indicator color
  statusIndicator.style.background = 
    status === 'Ready' ? 'var(--color-success)' :
    status === 'Generating' ? 'var(--color-warning)' :
    status === 'Complete' ? 'var(--color-success)' :
    'var(--color-text-secondary)';
}

// Change theme
function changeTheme(theme) {
  document.body.className = `theme-${theme}`;
}

// Switch tab
function switchTab(tabName) {
  // Update buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  
  // Update panes
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `tab-${tabName}`);
  });
}

// Show toast notification
function showToast(icon, message) {
  elements.toastIcon.textContent = icon;
  elements.toastMessage.textContent = message;
  elements.toast.classList.add('show');
  
  setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3000);
}

// Initialize on load
init();