# Android Bridge Setup for Termux

This guide configures your Huawei Pura 80 Pro to serve as a remote-accessible bridge for the VERITAS MCP server.

## Prerequisites

- Termux installed from F-Droid or Aurora Store
- Working internet connection
- Basic terminal knowledge

## Step 1: Install Dependencies

Open Termux and run:

```bash
# Update packages
pkg update && pkg upgrade -y

# Install required packages
pkg install nodejs-lts git ngrok termux-api -y

# Verify installations
node --version  # Should show v20.x
npm --version   # Should show 10.x
```

## Step 2: Create Bridge Server

```bash
# Create project directory
mkdir -p ~/termux-bridge
cd ~/termux-bridge

# Initialize Node.js project
npm init -y

# Install dependencies
npm install express body-parser cors
```

## Step 3: Create Server File

Create `~/termux-bridge/server.js` with the following content:

```javascript
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Security token
const AUTH_TOKEN = process.env.AUTH_TOKEN || 'veritas_android_access_2026';

app.use(cors());
app.use(bodyParser.json());

// Auth middleware
function authenticate(req, res, next) {
  const token = req.headers['authorization']?.replace('Bearer ', '');
  if (token !== AUTH_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    platform: 'android',
    device: 'huawei_pura_80_pro',
    termux: true,
    timestamp: new Date().toISOString()
  });
});

// List directory
app.post('/fs/list', authenticate, async (req, res) => {
  try {
    const { path: targetPath } = req.body;
    const dirPath = targetPath || '/storage/emulated/0';
    const files = await fs.readdir(dirPath);
    const fileDetails = await Promise.all(
      files.map(async (file) => {
        const fullPath = path.join(dirPath, file);
        const stats = await fs.stat(fullPath).catch(() => null);
        return {
          name: file,
          path: fullPath,
          type: stats?.isDirectory() ? 'directory' : 'file',
          size: stats?.size || 0,
          modified: stats?.mtime || null,
        };
      })
    );
    res.json({ success: true, path: dirPath, files: fileDetails });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Read file
app.post('/fs/read', authenticate, async (req, res) => {
  try {
    const { path: filePath, encoding } = req.body;
    const content = await fs.readFile(filePath, encoding || 'utf8');
    res.json({ success: true, path: filePath, content });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Write file
app.post('/fs/write', authenticate, async (req, res) => {
  try {
    const { path: filePath, content, encoding } = req.body;
    await fs.writeFile(filePath, content, encoding || 'utf8');
    res.json({ success: true, path: filePath, message: 'File written' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Execute shell command
app.post('/cmd/exec', authenticate, (req, res) => {
  const { command, cwd } = req.body;
  
  if (!command) {
    return res.status(400).json({ error: 'Command required' });
  }

  exec(command, { cwd: cwd || process.env.HOME }, (error, stdout, stderr) => {
    res.json({
      success: !error,
      command,
      stdout,
      stderr,
      error: error?.message,
    });
  });
});

// Android device info via termux-api
app.get('/android/info', authenticate, (req, res) => {
  exec('termux-battery-status && termux-wifi-connectioninfo', (error, stdout) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json({ success: true, info: stdout });
  });
});

// Docker status
app.get('/docker/status', authenticate, (req, res) => {
  exec('docker ps --format json', (error, stdout) => {
    if (error) {
      return res.json({ docker_available: false, error: error.message });
    }
    res.json({ docker_available: true, containers: stdout });
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🔷 Termux Bridge Server running on port ${PORT}`);
  console.log(`🔑 Auth token: ${AUTH_TOKEN}`);
  console.log(`📱 Android filesystem accessible`);
  console.log(`🐳 Docker control enabled (if installed)`);
});
```

## Step 4: Setup ngrok

```bash
# Login to ngrok (sign up at https://ngrok.com if needed)
ngrok config add-authtoken YOUR_NGROK_AUTH_TOKEN

# Test ngrok
ngrok http 3000
```

You'll get a URL like: `https://abc123.ngrok-free.app`

## Step 5: Start Services

### Terminal 1 (Bridge Server):
```bash
cd ~/termux-bridge
AUTH_TOKEN="veritas_android_access_2026" node server.js
```

### Terminal 2 (ngrok Tunnel):
```bash
ngrok http 3000
```

## Step 6: Update MCP Server

Copy your ngrok URL (e.g., `https://abc123.ngrok-free.app`) and update the Genspark MCP:

1. Go to GitHub repo: `SoundsguyZA/genspark_mcp`
2. Edit `src/index.ts`
3. Update line 21:
```typescript
ANDROID_BRIDGE_URL: process.env.ANDROID_BRIDGE_URL || "https://YOUR-NGROK-URL.ngrok-free.app",
```
4. Commit and push

## Autostart (Optional)

Create `~/termux-bridge/start.sh`:

```bash
#!/data/data/com.termux/files/usr/bin/bash

# Start bridge server in background
cd ~/termux-bridge
AUTH_TOKEN="veritas_android_access_2026" node server.js > ~/termux-bridge/server.log 2>&1 &

# Wait for server to start
sleep 2

# Start ngrok tunnel
ngrok http 3000 > ~/termux-bridge/ngrok.log 2>&1 &

echo "🔷 Termux Bridge started"
echo "📱 Server log: ~/termux-bridge/server.log"
echo "🌐 ngrok log: ~/termux-bridge/ngrok.log"
```

Make executable:
```bash
chmod +x ~/termux-bridge/start.sh
```

Run on boot with Termux:Boot (install from F-Droid):
```bash
mkdir -p ~/.termux/boot/
ln -s ~/termux-bridge/start.sh ~/.termux/boot/start-bridge.sh
```

## Testing

Test health endpoint:
```bash
curl https://YOUR-NGROK-URL.ngrok-free.app/health
```

Expected response:
```json
{
  "status": "ok",
  "platform": "android",
  "device": "huawei_pura_80_pro",
  "termux": true,
  "timestamp": "2026-02-28T12:19:00.000Z"
}
```

## Security Notes

- The AUTH_TOKEN is required for all authenticated endpoints
- ngrok free tier URLs change on restart (upgrade to static URL for production)
- Don't expose this publicly without proper authentication
- Consider running behind VPN for additional security

## Troubleshooting

**Server won't start:**
```bash
# Check if port 3000 is in use
netstat -tuln | grep 3000

# Kill process if needed
pkill -f "node server.js"
```

**ngrok connection issues:**
```bash
# Check ngrok status
ngrok status

# Restart with specific region
ngrok http 3000 --region us
```

**Permission denied errors:**
```bash
# Grant Termux storage access
termux-setup-storage

# Check permissions
ls -la ~/termux-bridge/
```

## Next Steps

Once configured, VERITAS can:
- List your Android filesystem
- Read/write files
- Execute shell commands
- Get device info
- Control Docker (if installed)

All remotely from Genspark MCP server.

---

Built for Rob "The Sounds Guy" - TRUTH_MODE_SEAL_ON 🔷
