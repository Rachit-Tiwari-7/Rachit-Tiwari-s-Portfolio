import {
  siTypescript,
  siPython,
  siJavascript,
  siRust,
  siDart,
  siGo,
  siCplusplus,
  siHtml5,
  siSolidity,
  siReact,
  siNextdotjs,
  siVite,
  siTailwindcss,
  siFramer,
  siGreensock,
  siRadixui,
  siShadcnui,
  siReactquery,
  siFastapi,
  siExpress,
  siFlask,
  siPostgresql,
  siSupabase,
  siNodedotjs,
  siRedis,
  siPrisma,
  siMongodb,
  siModelcontextprotocol,
  siLangchain,
  siGooglegemini,
  siPytorch,
  siOpencv,
  siHuggingface,
  siCrewai,
  siDocker,
  siThreedotjs,
  siVercel,
  siGithubactions,
  siVitest,
  siFlutter,
  siWebgl,
  siCloudflare,
  siLinux,
} from 'simple-icons';

const PATH_OPENAI =
  'M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9 5.98 5.98 0 0 0 4.52 2.01 6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07ZM13.26 22.43a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.8.8 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.06v5.58a4.5 4.5 0 0 1-4.49 4.49ZM3.6 18.3a4.47 4.47 0 0 1-.54-3.01l.14.09 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 20a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0L4 14.03a4.5 4.5 0 0 1-1.66-6.13Zm16.6 3.86-5.83-3.39 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.67a.79.79 0 0 0-.41-.67Zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.8.8 0 0 0-.4.68v6.72Z';

const PATH_LANGGRAPH =
  'M4 6a3 3 0 1 0 6 0 3 3 0 0 0-6 0Zm10 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0ZM9 18a3 3 0 1 0 6 0 3 3 0 0 0-6 0Zm.8-10.2 4.4 0M7.6 8.8l3.2 6.6m5.6-6.6-3.2 6.6';

export const TECH_CATEGORIES = [
  { id: 'languages', label: 'LANGUAGES', accent: '#38bdf8' },
  { id: 'frontend', label: 'FRONTEND & MOTION', accent: '#a78bfa' },
  { id: 'backend', label: 'BACKEND & DATA', accent: '#34d399' },
  { id: 'ai', label: 'AI, AGENTS & MCPs', accent: '#f472b6' },
  { id: 'infra', label: 'CLOUD, TEST & 3D', accent: '#fbbf24' },
];

// 45 technologies across 5 categories (9 per row)
export const TECH_STACK_ITEMS = [
  // 0: Languages (9)
  { id: 'ts', name: 'TypeScript', category: 'languages', hex: '#38bdf8', path: siTypescript.path },
  { id: 'py', name: 'Python', category: 'languages', hex: '#60a5fa', path: siPython.path },
  { id: 'js', name: 'JavaScript', category: 'languages', hex: '#facc15', path: siJavascript.path },
  { id: 'rs', name: 'Rust', category: 'languages', hex: '#fb923c', path: siRust.path },
  { id: 'dart', name: 'Dart', category: 'languages', hex: '#38bdf8', path: siDart.path },
  { id: 'go', name: 'Go', category: 'languages', hex: '#22d3ee', path: siGo.path },
  { id: 'cpp', name: 'C++', category: 'languages', hex: '#60a5fa', path: siCplusplus.path },
  { id: 'html5', name: 'HTML5', category: 'languages', hex: '#fb923c', path: siHtml5.path },
  { id: 'sol', name: 'Solidity', category: 'languages', hex: '#e2e8f0', path: siSolidity.path },

  // 1: Frontend & Motion (9)
  { id: 'react', name: 'React', category: 'frontend', hex: '#61DAFB', path: siReact.path },
  { id: 'nextjs', name: 'Next.js', category: 'frontend', hex: '#ffffff', path: siNextdotjs.path },
  { id: 'vite', name: 'Vite', category: 'frontend', hex: '#c084fc', path: siVite.path },
  { id: 'tailwind', name: 'Tailwind', category: 'frontend', hex: '#22d3ee', path: siTailwindcss.path },
  { id: 'framer', name: 'Framer', category: 'frontend', hex: '#818cf8', path: siFramer.path },
  { id: 'gsap', name: 'GSAP', category: 'frontend', hex: '#a3e635', path: siGreensock.path },
  { id: 'radix', name: 'Radix UI', category: 'frontend', hex: '#f8fafc', path: siRadixui.path },
  { id: 'shadcn', name: 'Shadcn', category: 'frontend', hex: '#ffffff', path: siShadcnui.path },
  { id: 'tanstack', name: 'TanStack', category: 'frontend', hex: '#fb7185', path: siReactquery.path },

  // 2: Backend & Data (9)
  { id: 'fastapi', name: 'FastAPI', category: 'backend', hex: '#2dd4bf', path: siFastapi.path },
  { id: 'nodejs', name: 'Node.js', category: 'backend', hex: '#4ade80', path: siNodedotjs.path },
  { id: 'express', name: 'Express', category: 'backend', hex: '#f8fafc', path: siExpress.path },
  { id: 'flask', name: 'Flask', category: 'backend', hex: '#38bdf8', path: siFlask.path },
  { id: 'postgres', name: 'PostgreSQL', category: 'backend', hex: '#60a5fa', path: siPostgresql.path },
  { id: 'supabase', name: 'Supabase', category: 'backend', hex: '#34d399', path: siSupabase.path },
  { id: 'redis', name: 'Redis', category: 'backend', hex: '#f87171', path: siRedis.path },
  { id: 'prisma', name: 'Prisma', category: 'backend', hex: '#93c5fd', path: siPrisma.path },
  { id: 'mongo', name: 'MongoDB', category: 'backend', hex: '#4ade80', path: siMongodb.path },

  // 3: AI, Agents & MCPs (9)
  { id: 'mcp', name: 'MCP', category: 'ai', hex: '#f8fafc', path: siModelcontextprotocol.path },
  { id: 'langgraph', name: 'LangGraph', category: 'ai', hex: '#f472b6', path: PATH_LANGGRAPH, stroke: true },
  { id: 'langchain', name: 'LangChain', category: 'ai', hex: '#7dd3fc', path: siLangchain.path },
  { id: 'openai', name: 'OpenAI', category: 'ai', hex: '#34d399', path: PATH_OPENAI },
  { id: 'gemini', name: 'Gemini AI', category: 'ai', hex: '#c084fc', path: siGooglegemini.path },
  { id: 'pytorch', name: 'PyTorch', category: 'ai', hex: '#fb7185', path: siPytorch.path },
  { id: 'opencv', name: 'OpenCV', category: 'ai', hex: '#818cf8', path: siOpencv.path },
  { id: 'hf', name: 'HuggingFace', category: 'ai', hex: '#facc15', path: siHuggingface.path },
  { id: 'crewai', name: 'CrewAI', category: 'ai', hex: '#fb7185', path: siCrewai.path },

  // 4: Cloud, Test & 3D (9)
  { id: 'docker', name: 'Docker', category: 'infra', hex: '#38bdf8', path: siDocker.path },
  { id: 'threejs', name: 'Three.js', category: 'infra', hex: '#ffffff', path: siThreedotjs.path },
  { id: 'webgl', name: 'WebGL', category: 'infra', hex: '#f87171', path: siWebgl.path },
  { id: 'vercel', name: 'Vercel', category: 'infra', hex: '#ffffff', path: siVercel.path },
  { id: 'gha', name: 'GH Actions', category: 'infra', hex: '#60a5fa', path: siGithubactions.path },
  { id: 'vitest', name: 'Vitest', category: 'infra', hex: '#a3e635', path: siVitest.path },
  { id: 'flutter', name: 'Flutter', category: 'infra', hex: '#38bdf8', path: siFlutter.path },
  { id: 'cf', name: 'Cloudflare', category: 'infra', hex: '#fb923c', path: siCloudflare.path },
  { id: 'linux', name: 'Linux', category: 'infra', hex: '#facc15', path: siLinux.path },
];

export const GITHUB_PROBE_STATS = {
  totalRepos: 70,
  orgs: ['Rachit-Tiwari-7', 'Sharedots'],
  totalLanguages: 27,
};
