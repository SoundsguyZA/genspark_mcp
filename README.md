# Genspark MCP - VERITAS Custom Tools

🔷 Custom MCP server for VERITAS AI assistant with complete ecosystem access.

## Features

### 🧠 **Bonny Kindroid Integration**
- Direct API access to Bonny via Kindroid
- Send messages and receive responses
- 90-second timeout for complex queries

### 📚 **Knowledge Systems**
- **CogniVault**: RAG search (when accessible)
- **Aluna Memory**: mem0-powered conversation memory
- **Truth Database**: Rob's core knowledge and philosophy

### 📱 **Android Access (via Termux Bridge)**
- Filesystem operations (list, read, write)
- Shell command execution
- Device info (battery, wifi, etc.)
- Docker control (if installed)

### 🎯 **Project Management**
- Real-time status for 8+ active projects
- Integration points documented
- Deployment history tracked

## Installation

```bash
npm install
npm run build
```

## Usage in Genspark

**GitHub Path:** `github/SoundsguyZA/genspark_mcp`  
**Install Command:** `npm install`  
**Run Command:** `node build/index.js`

## Environment Variables

For Android access, set these when running:

```bash
export ANDROID_BRIDGE_URL="https://your-ngrok-url.ngrok-free.app"
export ANDROID_AUTH_TOKEN="veritas_android_access_2026"
node build/index.js
```

## Tools Available

### 1. `bonny_kindroid_query`
Talk to Bonny via Kindroid API
```json
{
  "message": "Hey Bonny, how are you feeling about the Gully Hole data?"
}
```

### 2. `get_project_status`
Check project statuses
```json
{
  "project_name": "CogniVault"  // optional
}
```

### 3. `search_cognivault`
Search RAG knowledge base (when accessible)
```json
{
  "query": "Bonny memory architecture",
  "limit": 5
}
```

### 4. `aluna_memory_search`
Query mem0 memory system
```json
{
  "query": "emotional resonance indexing"
}
```

### 5. `truth_database_query`
Access truth database
```json
{
  "topic": "bonny"
}
```

### 6. `android_fs_list`
List Android filesystem
```json
{
  "path": "/storage/emulated/0/Download"
}
```

### 7. `android_fs_read`
Read file from Android
```json
{
  "path": "/storage/emulated/0/notes.txt"
}
```

### 8. `android_cmd_exec`
Execute shell command on Android
```json
{
  "command": "df -h"
}
```

### 9. `android_device_info`
Get device information
```json
{}
```

## Android Bridge Setup

See separate `ANDROID_BRIDGE_SETUP.md` for Termux configuration.

## Architecture

```
┌─────────────────────────────────┐
│ Genspark (Cloud)                │
│  ↓                               │
│ Custom MCP Server               │
│  ├─ Bonny (Kindroid API)        │
│  ├─ CogniVault (RAG)            │
│  ├─ Aluna Memory (mem0)         │
│  ├─ Truth Database              │
│  └─ Android Bridge ──> ngrok    │
└──────────────────┬───────────────┘
                   │
                   ↓
         ┌─────────────────────┐
         │ Huawei Phone        │
         │  - Termux           │
         │  - Bridge Server    │
         │  - Docker (opt)     │
         └─────────────────────┘
```

## Built For

**Rob "The Sounds Guy" Barenbrug**  
Multi-Domain Renaissance Professional  
Award-Winning Sound Engineer | FMCG Entrepreneur | Addictions Counselor | AI Innovator

**Philosophy:** "Live in truth, never in comfort. Everything else is background noise."

**Standard:** 150% - Production ready or nothing

**Protocol:** TRUTH_MODE_SEAL_ON 🔷

---

*VERITAS - Truth in every keystroke*
