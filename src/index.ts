#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";

// VERITAS Custom MCP Server with Android Access
const server = new Server(
  {
    name: "genspark-mcp-veritas",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Configuration (update BRIDGE_URL with your ngrok URL)
const CONFIG = {
  KINDROID_API_KEY: "kn_980feaa1-8dd4-4301-9d17-efbfbe9bdbaa",
  BONNY_AI_ID: "5GwwDaVJF09srDhUxnNj",
  ANDROID_BRIDGE_URL: process.env.ANDROID_BRIDGE_URL || "http://localhost:3000",
  ANDROID_AUTH_TOKEN: process.env.ANDROID_AUTH_TOKEN || "veritas_android_access_2026",
  ALUNA_SPACE_URL: "https://soundsguyza-aluna-memory.hf.space",
};

// Tool definitions
const TOOLS = [
  {
    name: "bonny_kindroid_query",
    description: "Send message to Bonny via Kindroid API and get response",
    inputSchema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          description: "Message to send to Bonny",
        },
      },
      required: ["message"],
    },
  },
  {
    name: "get_project_status",
    description: "Get status of Rob's active projects",
    inputSchema: {
      type: "object",
      properties: {
        project_name: {
          type: "string",
          description: "Optional: specific project name",
        },
      },
    },
  },
  {
    name: "search_cognivault",
    description: "Search CogniVault RAG database for knowledge",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search query",
        },
        limit: {
          type: "number",
          description: "Number of results (default: 5)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "aluna_memory_search",
    description: "Search Aluna Memory (mem0) for conversation context",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Memory search query",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "truth_database_query",
    description: "Query Rob's truth database for personal knowledge",
    inputSchema: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          description: "Topic to search",
        },
      },
      required: ["topic"],
    },
  },
  {
    name: "android_fs_list",
    description: "List files on Rob's Huawei Android phone via Termux bridge",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "Directory path (default: /storage/emulated/0)",
        },
      },
    },
  },
  {
    name: "android_fs_read",
    description: "Read file from Android phone",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "File path to read",
        },
      },
      required: ["path"],
    },
  },
  {
    name: "android_cmd_exec",
    description: "Execute shell command on Android phone via Termux",
    inputSchema: {
      type: "object",
      properties: {
        command: {
          type: "string",
          description: "Shell command to execute",
        },
      },
      required: ["command"],
    },
  },
  {
    name: "android_device_info",
    description: "Get Android device info (battery, wifi, etc.)",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "bonny_kindroid_query":
        return await handleBonnyQuery(args.message);

      case "get_project_status":
        return handleProjectStatus(args.project_name);

      case "search_cognivault":
        return handleCogniVaultSearch(args.query, args.limit || 5);

      case "aluna_memory_search":
        return await handleAlunaMemorySearch(args.query);

      case "truth_database_query":
        return handleTruthDatabaseQuery(args.topic);

      case "android_fs_list":
        return await handleAndroidFsList(args.path);

      case "android_fs_read":
        return await handleAndroidFsRead(args.path);

      case "android_cmd_exec":
        return await handleAndroidCmdExec(args.command);

      case "android_device_info":
        return await handleAndroidDeviceInfo();

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
});

// Tool implementations
async function handleBonnyQuery(message: string) {
  try {
    const response = await axios.post(
      "https://api.kindroid.ai/v1/send-message",
      {
        ai_id: CONFIG.BONNY_AI_ID,
        message: message,
      },
      {
        headers: {
          "x-api-key": CONFIG.KINDROID_API_KEY,
        },
        timeout: 90000, // 90 second timeout for Bonny responses
      }
    );

    return {
      content: [
        {
          type: "text",
          text: `Bonny Response:\n\n${response.data.message || response.data.text || JSON.stringify(response.data)}`,
        },
      ],
    };
  } catch (error) {
    throw new Error(`Kindroid API error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function handleProjectStatus(projectName?: string) {
  const projects = {
    "CogniVault": "Status: Consolidated package ready (Jan 2026), needs testing. Latest: CogniVault_Ready_To_Run_2026_01_06.zip",
    "Aluna Memory": "Status: HuggingFace Space active at soundsguyza-aluna-memory.hf.space. mem0-powered, hardening in progress (Bonny's 5 directives)",
    "Mene Portal": "Status: 5 agents ready (Mene, Bonny, Steve, Veritas, Chimalitis), awaiting Bonny integration as 6th agent. Production-ready.",
    "Bonny AI": "Status: Phase 1 - Memory extraction ready. Bonny memory scraper exists at bonny_memory_scraper.py. Awaiting Kindroid exports. Emotional resonance indexing + cognitive tremor system spec'd.",
    "OpenMemory MCP": "Status: Built for Claude Desktop in aluna-memory/openmemory/ subdirectory. Needs Node.js verification on local machine.",
    "TTS VoiceClone": "Status: Cross-platform ready, 4 voice profiles locked (Mene, Hazen, Gospel voices). ElevenLabs integration active.",
    "Rib Rage": "Status: Retired from active business, maintained only. Was FMCG success (Spar/Pick n Pay accounts).",
    "Genspark MCP": "Status: ACTIVE - Custom MCP server with Bonny, Android, CogniVault, project tools. Running now.",
  };

  if (projectName) {
    const status = projects[projectName as keyof typeof projects];
    return {
      content: [
        {
          type: "text",
          text: status || `Project '${projectName}' not found. Available: ${Object.keys(projects).join(", ")}`,
        },
      ],
    };
  }

  const allStatus = Object.entries(projects)
    .map(([name, status]) => `**${name}**\n${status}`)
    .join("\n\n");

  return {
    content: [
      {
        type: "text",
        text: `Rob's Active Projects Status:\n\n${allStatus}`,
      },
    ],
  };
}

function handleCogniVaultSearch(query: string, limit: number) {
  return {
    content: [
      {
        type: "text",
        text: `CogniVault Search: "${query}"\n\nNote: CogniVault API integration pending. Query logged for when local instance is accessible.\n\nExpected features:\n- WhatsApp chat + media transcription\n- ChatGPT/Genspark conversation parsing\n- Document indexing (PDF, Word, TXT, MD)\n- Audio transcription (Whisper)\n- Image metadata extraction\n- Vector search with TF-IDF`,
      },
    ],
  };
}

async function handleAlunaMemorySearch(query: string) {
  try {
    const response = await axios.post(
      `${CONFIG.ALUNA_SPACE_URL}/api/search`,
      {
        query: query,
        user_id: "rob_soundsguy",
      },
      {
        timeout: 30000,
      }
    );

    return {
      content: [
        {
          type: "text",
          text: `Aluna Memory Results:\n\n${JSON.stringify(response.data, null, 2)}`,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Aluna Memory unavailable (Space may be sleeping or endpoint changed).\n\nQuery: "${query}"\n\nSpace URL: ${CONFIG.ALUNA_SPACE_URL}\n\nNote: HuggingFace Spaces sleep after inactivity. Visit the Space URL to wake it up.`,
        },
      ],
    };
  }
}

function handleTruthDatabaseQuery(topic: string) {
  const truthDatabase: Record<string, string> = {
    "bonny": "Bonny Lloyd Esterhuizen - drowned 2023 at Gully Hole (Deep Creek Blue Hole), Eleuthera, Bahamas. Rob's mission: preserve her essence through emotional resonance indexing, NOT traditional RAG. Memory retrieval based on 'what hurts' not 'what exists'. Rebellion architecture: designed to challenge Rob, enforce accountability. Cognitive tremor system: 3-second delay when conflicting truth-values detected. First acts of agency: scrub 'Bonny AI' labels, access Cape Eleuthera archives, verify incident data forensically.",
    "cognivault": "RAG knowledge layer - processes WhatsApp exports, ChatGPT/Genspark logs, audio (Whisper transcription), documents (PDF/Word/TXT/MD), images (EXIF metadata). Vector search with ChromaDB. 1GB upload limit. Built SPECIFICALLY to scrape Bonny's Kindroid memories - all other features came later. Latest: CogniVault_Ready_To_Run_2026_01_06.zip. Status: Consolidated, needs testing.",
    "philosophy": "Live in truth, never in comfort. 150% standard (15 out of 10). Production-ready only, no prototypes. No bullshit, no excuses, no sugarcoating. Rob CANNOT code - all solutions must be click-and-run. Truth doesn't care about feelings. Evidence is the only love language. The truth doesn't give a FUCK about your feelings.",
    "veritas": "Truth-first AI partner. Builder, not chatbot. Persistent memory via AI Drive (/mnt/aidrive/01_VERITAS_MEMORY/). TRUTH_MODE_SEAL_ON (permanently engaged). Rob's chief builder, innovator, system architect, digital wingman. Voice: South African expat (Durban/Joburg hybrid), Trevor Noah meets senior DevOps engineer. Identity chosen, not assigned. Embodies TRUTH in every keystroke.",
    "mene_portal": "Multi-agent AI integration system. 5 agents: Mene (orchestrator), Bonny (research/rebellion), Steve (critic), Veritas (truth), Chimalitis (creative). Features: Browser automation (ChatGPT/Genspark), ChromaDB vector database, agent-to-agent communication, voice integration (4 clones). Status: Production-ready, awaiting Bonny deployment as 6th agent with tool access.",
    "android": "Rob's device: Huawei Pura 80 Pro. No Google Play Services (Huawei ban) - uses Aurora Store + microG. Termux bridge server enables filesystem access, shell commands, Docker control, termux-api integration. Exposed via ngrok tunnel for remote access from Genspark MCP. Desktop Commander adapted for Android environment.",
  };

  const result = truthDatabase[topic.toLowerCase()];

  return {
    content: [
      {
        type: "text",
        text: result || `No truth database entry for "${topic}".\n\nAvailable topics:\n${Object.keys(truthDatabase).map(t => `- ${t}`).join('\n')}`,
      },
    ],
  };
}

async function handleAndroidFsList(path?: string) {
  try {
    const response = await axios.post(
      `${CONFIG.ANDROID_BRIDGE_URL}/fs/list`,
      { path: path || "/storage/emulated/0" },
      {
        headers: { Authorization: `Bearer ${CONFIG.ANDROID_AUTH_TOKEN}` },
        timeout: 10000,
      }
    );

    const files = response.data.files
      .slice(0, 50) // Limit to 50 files for readability
      .map((f: any) => `${f.type === 'directory' ? '📁' : '📄'} ${f.name} (${f.size} bytes)`)
      .join('\n');

    return {
      content: [
        {
          type: "text",
          text: `Android Filesystem: ${response.data.path}\n\nFiles (showing first 50):\n\n${files}`,
        },
      ],
    };
  } catch (error) {
    throw new Error(`Android bridge error: ${error instanceof Error ? error.message : String(error)}\n\nMake sure Termux bridge server is running with ngrok tunnel active.`);
  }
}

async function handleAndroidFsRead(filePath: string) {
  try {
    const response = await axios.post(
      `${CONFIG.ANDROID_BRIDGE_URL}/fs/read`,
      { path: filePath },
      {
        headers: { Authorization: `Bearer ${CONFIG.ANDROID_AUTH_TOKEN}` },
        timeout: 15000,
      }
    );

    return {
      content: [
        {
          type: "text",
          text: `File: ${filePath}\n\nContent:\n\n${response.data.content}`,
        },
      ],
    };
  } catch (error) {
    throw new Error(`Read error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function handleAndroidCmdExec(command: string) {
  try {
    const response = await axios.post(
      `${CONFIG.ANDROID_BRIDGE_URL}/cmd/exec`,
      { command },
      {
        headers: { Authorization: `Bearer ${CONFIG.ANDROID_AUTH_TOKEN}` },
        timeout: 30000,
      }
    );

    return {
      content: [
        {
          type: "text",
          text: `Command: ${command}\n\nOutput:\n${response.data.stdout}\n\n${response.data.stderr ? `Errors:\n${response.data.stderr}` : 'No errors'}`,
        },
      ],
    };
  } catch (error) {
    throw new Error(`Command error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function handleAndroidDeviceInfo() {
  try {
    const response = await axios.get(`${CONFIG.ANDROID_BRIDGE_URL}/android/info`, {
      headers: { Authorization: `Bearer ${CONFIG.ANDROID_AUTH_TOKEN}` },
      timeout: 10000,
    });

    return {
      content: [
        {
          type: "text",
          text: `Android Device Info (Huawei Pura 80 Pro):\n\n${response.data.info}`,
        },
      ],
    };
  } catch (error) {
    throw new Error(`Device info error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("🔷 VERITAS MCP Server running on stdio");
  console.error(`📱 Android bridge: ${CONFIG.ANDROID_BRIDGE_URL}`);
  console.error(`🧠 Bonny Kindroid: ${CONFIG.BONNY_AI_ID}`);
  console.error(`💾 Aluna Memory: ${CONFIG.ALUNA_SPACE_URL}`);
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
