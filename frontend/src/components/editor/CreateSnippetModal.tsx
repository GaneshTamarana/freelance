'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { X, Code2, Play, Database, FileCode } from 'lucide-react';
import { useEditorStore, EditorFile } from '@/stores/editor-store';
import { v4 as uuidv4 } from 'uuid';

interface CreateSnippetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (category: string) => void;
  theme?: 'light' | 'dark';
}

interface TemplateOption {
  name: string;
  description: string;
  category: string;
  language: string;
  icon: React.ReactNode;
  files: EditorFile[];
}

export const TEMPLATES: TemplateOption[] = [
  {
    name: 'React Sandbox',
    description: 'Interactive React components with Tailwind CSS utility classes.',
    category: 'react',
    language: 'react',
    icon: (
      <svg className="w-8 h-8 text-blue-400 animate-spin-slow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <ellipse cx="12" cy="12" rx="11" ry="4.2" transform="rotate(30 12 12)" />
        <ellipse cx="12" cy="12" rx="11" ry="4.2" transform="rotate(90 12 12)" />
        <ellipse cx="12" cy="12" rx="11" ry="4.2" transform="rotate(150 12 12)" />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
    ),
    files: [
      {
        id: uuidv4(),
        fileName: 'index.html',
        language: 'html',
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>React Sandbox</title>
</head>
<body>
  <div id="root"></div>
</body>
</html>`
      },
      {
        id: uuidv4(),
        fileName: 'App.jsx',
        language: 'javascript',
        code: `import React, { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white gap-4 p-8">
      <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 mb-2">
        <svg className="w-10 h-10 text-blue-400 animate-spin-slow" viewBox="0 0 841.9 595.3">
          <path fill="currentColor" d="M666.3 296.5c0-32.5-40.7-63.3-103.1-82.4 14.4-63.6 8-114.2-20.2-130.4-22.2-12.8-57.5 1.2-98.5 33.4-41-32.2-76.3-46.2-98.5-33.4-28.2 16.2-34.6 66.9-20.2 130.4-62.3 19.1-103.1 49.9-103.1 82.4 0 32.5 40.7 63.3 103.1 82.4-14.4 63.6-8 114.2 20.2 130.4 22.2 12.8 57.5-1.2 98.5-33.4 41 32.2 76.3 46.2 98.5 33.4 28.2-16.2 34.6-66.9 20.2-130.4 62.4-19.1 103.1-50 103.1-82.4zm-245.3 0c0-11.3 9.1-20.4 20.4-20.4 11.3 0 20.4 9.1 20.4 20.4 0 11.3-9.1 20.4-20.4 20.4-11.3 0-20.4-9.1-20.4-20.4z"/>
        </svg>
      </div>
      <h1 className="text-3xl font-extrabold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">React Sandbox</h1>
      <p className="text-slate-400 text-center max-w-sm">Edit code in App.jsx and watch it hot reload instantly in the preview panel.</p>
      <button 
        onClick={() => setCount(c => c + 1)} 
        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 font-semibold rounded-xl transition-all shadow-lg shadow-blue-500/20 active:scale-95 mt-4"
      >
        Count: {count}
      </button>
    </div>
  );
}

import ReactDOM from 'react-dom/client';
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);`
      }
    ]
  },
  {
    name: 'HTML5 Web App',
    description: 'Standard frontend setup with styling and JS event logic.',
    category: 'web',
    language: 'html',
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none">
        <path d="M1.5 1.5h21l-1.9 19.3-8.6 2.4-8.6-2.4L1.5 1.5z" fill="#E34F26" />
        <path d="M12 2.7v18.6l6.9-1.9 1.5-15.3H12z" fill="#EF652A" />
        <path d="M12 10.6H8.2l-.3-3H12V4.6H4.8l.8 8.8H12v-2.8zM12 16.5l-3-.8-.2-2.1H5.7l.4 4.5 5.9 1.6v-3.2z" fill="#EBEBEB" />
        <path d="M12 10.6v2.8h3.5l-.3 3.6-3.2.9v3.2l5.9-1.6.8-9.7H12zM12 4.6v3h5.1l-.3 3H12v-6z" fill="#FFFFFF" />
      </svg>
    ),
    files: [
      {
        id: uuidv4(),
        fileName: 'index.html',
        language: 'html',
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>HTML5 Web App</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body class="bg-slate-900 text-white min-h-screen flex flex-col items-center justify-center p-6">
  <div class="max-w-md text-center bg-slate-800 border border-slate-700 p-8 rounded-2xl shadow-xl">
    <h1 id="headline" class="text-3xl font-extrabold mb-4 text-emerald-400">Classic Web Sandbox</h1>
    <p class="text-slate-400 mb-6">Built using standard HTML, CSS, and Vanilla JavaScript inside an iframe runtime sandbox.</p>
    <button id="actionBtn" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 font-semibold rounded-lg transition-colors">
      Change Title
    </button>
  </div>
  <script src="script.js"></script>
</body>
</html>`
      },
      {
        id: uuidv4(),
        fileName: 'style.css',
        language: 'css',
        code: `body {
  font-family: 'Inter', system-ui, sans-serif;
  margin: 0;
}

#headline {
  transition: transform 0.3s ease;
}

#headline:hover {
  transform: scale(1.05);
}`
      },
      {
        id: uuidv4(),
        fileName: 'script.js',
        language: 'javascript',
        code: `const headline = document.getElementById('headline');
const button = document.getElementById('actionBtn');

const titles = [
  "Interactive Magic!",
  "Powered by Vanilla JS",
  "HTML5 Sandbox Active",
  "Tailwind Utility Ready"
];

let index = 0;

button.addEventListener('click', () => {
  index = (index + 1) % titles.length;
  headline.textContent = titles[index];
  
  // Dynamic color shift
  const colors = ['text-emerald-400', 'text-blue-400', 'text-purple-400', 'text-pink-400'];
  headline.className = 'text-3xl font-extrabold mb-4 ' + colors[index];
});`
      }
    ]
  },
  {
    name: 'SQL Playground',
    description: 'Test Relational SQL Queries against active mock users and products tables.',
    category: 'sql',
    language: 'sql',
    icon: <Database className="w-8 h-8 text-amber-500" />,
    files: [
      {
        id: uuidv4(),
        fileName: 'query.sql',
        language: 'sql',
        code: `-- Relational database workspace (AlaSQL)
-- Prepopulated tables: users (id, name, role, points), products (id, name, category, price)

-- Query 1: Filter users with high points
SELECT name, role, points 
FROM users 
WHERE points > 1500 
ORDER BY points DESC;

-- Query 2: Aggregate products by category
-- SELECT category, COUNT(*) as total_items, SUM(price) as inventory_value FROM products GROUP BY category;
`
      }
    ]
  },
  {
    name: 'Python Compiler',
    description: 'Execute standard scripts and algorithms via backend compilers.',
    category: 'python',
    language: 'python',
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24">
        <path fill="#3776AB" d="M12.12 0c-5.36 0-5.02 2.32-5.02 2.32l.02 2.4h5.08v.72H5.06S2 5.12 2 9.5s3.06 4.23 3.06 4.23h1.63v-2.2c0-2.45 2-4.45 4.45-4.45h5.33V4.98s.18-4.98-5.41-4.98zm-2.27 2.05a.72.72 0 1 1 0 1.44.72.72 0 0 1 0-1.44z" />
        <path fill="#FFD343" d="M11.88 24c5.36 0 5.02-2.32 5.02-2.32l-.02-2.4h-5.08v-.72h7.14s3.06.32 3.06-4.06-3.06-4.23-3.06-4.23h-1.63v2.2c0 2.45-2 4.45-4.45 4.45H7.53v2.1c0 0-.18 4.98 5.41 4.98zm 2.27-2.05a.72.72 0 1 1 0-1.44.72.72 0 0 1 0 1.44z" />
      </svg>
    ),
    files: [
      {
        id: uuidv4(),
        fileName: 'main.py',
        language: 'python',
        code: `# Python Playground
import math

def calculate_fibonacci(n):
    if n <= 0:
        return []
    elif n == 1:
        return [0]
    
    sequence = [0, 1]
    while len(sequence) < n:
        sequence.append(sequence[-1] + sequence[-2])
    return sequence

print("Fibonacci Numbers:")
print(calculate_fibonacci(10))

print("\\nTrigonometric calculation:")
print(f"Sin(45 deg) = {math.sin(math.radians(45)):.4f}")
`
      }
    ]
  },
  {
    name: 'C++ Module',
    description: 'Run native C++ algorithms and control structures.',
    category: 'cpp',
    language: 'cpp',
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none">
        <path d="M12 2L3 7.2v9.6l9 5.2 9-5.2V7.2L12 2z" fill="#00599C" />
        <path d="M10.5 8c-2.2 0-4 1.8-4 4s1.8 4 4 4c1.3 0 2.5-.6 3.2-1.6l-1.3-.8c-.5.6-1.2.9-1.9.9-1.4 0-2.5-1.1-2.5-2.5-1.1-2.5 1.1-2.5 2.5-2.5.7 0 1.4.3 1.9.9l1.3-.8C13 8.6 11.8 8 10.5 8z" fill="#FFFFFF" />
        <path d="M14.5 12.5h-1v-1h-1v1h-1v1h1v1h1v-1h1v-1z" fill="#659AD2" />
        <path d="M18.5 12.5h-1v-1h-1v1h-1v1h1v1h1v-1h1v-1z" fill="#659AD2" />
      </svg>
    ),
    files: [
      {
        id: uuidv4(),
        fileName: 'main.cpp',
        language: 'cpp',
        code: `#include <iostream>
#include <vector>
#include <numeric>

using namespace std;

int main() {
    cout << "Greetings from the C++ playground!" << endl;
    
    vector<int> numbers = {1, 2, 3, 4, 5};
    int sum = accumulate(numbers.begin(), numbers.end(), 0);
    
    cout << "Sum of elements: " << sum << endl;
    return 0;
}
`
      }
    ]
  },
  {
    name: 'Java Blueprint',
    description: 'Clean templates for OOP code execution.',
    category: 'java',
    language: 'java',
    icon: (
      <svg className="w-8 h-8 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        <line x1="6" y1="2" x2="6" y2="4" />
        <line x1="10" y1="2" x2="10" y2="4" />
        <line x1="14" y1="2" x2="14" y2="4" />
      </svg>
    ),
    files: [
      {
        id: uuidv4(),
        fileName: 'Main.java',
        language: 'java',
        code: `public class Main {
    public static void main(String[] args) {
        System.out.println("Java execution sandbox initialized.");
        
        int limit = 5;
        for (int i = 1; i <= limit; i++) {
            System.out.println("Processing iteration " + i + "...");
        }
    }
}
`
      }
    ]
  },
  {
    name: 'JavaScript Module',
    description: 'Vanilla JavaScript with modern ES6+ syntax, DOM manipulation, and async patterns.',
    category: 'javascript',
    language: 'javascript',
    icon: <Code2 className="w-8 h-8 text-amber-400" />,
    files: [
      {
        id: uuidv4(),
        fileName: 'index.html',
        language: 'html',
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>JavaScript Sandbox</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; gap: 16px; }
    button { padding: 10px 24px; background: #f59e0b; color: #000; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; font-size: 15px; transition: background 0.2s; }
    button:hover { background: #fbbf24; }
    #output { background: #1e293b; border: 1px solid #334155; padding: 16px; border-radius: 12px; min-width: 300px; font-family: monospace; font-size: 14px; white-space: pre; }
  </style>
</head>
<body>
  <h1>⚡ JavaScript Sandbox</h1>
  <button onclick="runDemo()">Run Demo</button>
  <div id="output">Click the button to run...</div>
  <script src="main.js"></script>
</body>
</html>`
      },
      {
        id: uuidv4(),
        fileName: 'main.js',
        language: 'javascript',
        code: `// Modern JavaScript Playground

const output = document.getElementById('output');

function runDemo() {
  const results = [];

  // Arrow functions & array methods
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const evens = numbers.filter(n => n % 2 === 0);
  const squared = evens.map(n => n ** 2);
  results.push('Even squares: ' + squared.join(', '));

  // Destructuring & spread
  const [first, second, ...rest] = squared;
  results.push(\`First: \${first}, Second: \${second}, Rest: [\${rest}]\`);

  // Template literals & ternary
  const score = 87;
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : 'C';
  results.push(\`Score: \${score} → Grade: \${grade}\`);

  output.textContent = results.join('\\n');
}
`
      }
    ]
  },
  {
    name: 'TypeScript Workspace',
    description: 'Strongly-typed TypeScript with interfaces, generics, and utility types.',
    category: 'typescript',
    language: 'typescript',
    icon: <Code2 className="w-8 h-8 text-sky-400" />,
    files: [
      {
        id: uuidv4(),
        fileName: 'index.html',
        language: 'html',
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TypeScript Sandbox</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; gap: 16px; }
    #output { background: #1e293b; border: 1px solid #0284c7; padding: 20px; border-radius: 12px; min-width: 340px; font-family: monospace; font-size: 14px; white-space: pre; line-height: 1.6; }
    h1 { color: #38bdf8; }
  </style>
</head>
<body>
  <h1>🔷 TypeScript Sandbox</h1>
  <div id="output">Loading compiled output...</div>
  <script src="main.js"></script>
</body>
</html>`
      },
      {
        id: uuidv4(),
        fileName: 'main.ts',
        language: 'typescript',
        code: `// TypeScript Playground — compiled to JS via Babel in the preview

interface User {
  id: number;
  name: string;
  role: 'admin' | 'student' | 'teacher';
  score: number;
}

function getTopUsers<T extends User>(users: T[], limit: number): T[] {
  return [...users].sort((a, b) => b.score - a.score).slice(0, limit);
}

const users: User[] = [
  { id: 1, name: 'Alice',   role: 'admin',   score: 98 },
  { id: 2, name: 'Bob',     role: 'student', score: 72 },
  { id: 3, name: 'Carol',   role: 'teacher', score: 88 },
  { id: 4, name: 'Dave',    role: 'student', score: 95 },
  { id: 5, name: 'Eve',     role: 'student', score: 61 },
];

const top3 = getTopUsers(users, 3);
const output = document.getElementById('output')!;
output.textContent = 'Top 3 Users:\\n' + top3.map(u =>
  \`  \${u.name.padEnd(8)} [\${u.role}] — \${u.score}pts\`
).join('\\n');
`
      }
    ]
  },
  {
    name: 'Other / Blank',
    description: 'Start from a blank canvas. Add your own files and write any language.',
    category: 'other',
    language: 'text',
    icon: <FileCode className="w-8 h-8 text-slate-400" />,
    files: [
      {
        id: uuidv4(),
        fileName: 'notes.md',
        language: 'markdown',
        code: `# My Snippet

Start writing here. You can add more files using the + button in the editor.

## Notes
- Use the file panel on the left to manage your files
- Rename this file or add new ones as needed
`
      }
    ]
  }
];

export function CreateSnippetModal({ isOpen, onClose, onSelectTemplate, theme = 'light' }: CreateSnippetModalProps) {
  const loadSnippet = useEditorStore(s => s.loadSnippet);
  const isDark = theme === 'dark';

  const handleSelectTemplate = (template: TemplateOption) => {
    // Clear any previous session draft so the fresh template loads cleanly
    localStorage.removeItem('eduprova:editor:draft');
    loadSnippet({
      id: null as any, // New snippet (so projectId stays null to perform POST instead of PUT)
      title: `New ${template.name}`,
      description: template.description,
      category: template.category,
      tags: [template.category],
      files: template.files,
      isPublished: false,
    });
    onSelectTemplate(template.category);
    onClose();
  };

  if (!isOpen) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative border rounded-2xl shadow-2xl w-full max-w-2xl mx-4 p-6 z-10 transition-all ${isDark ? 'bg-[#1a1b26] border-[#2a2b3d]' : 'bg-white border-slate-200'
        }`}>
        <div className={`flex items-center justify-between mb-6 border-b pb-4 ${isDark ? 'border-[#2a2b3d]/50' : 'border-slate-100'
          }`}>
          <div>
            <h2 className={`text-xl font-bold ${isDark ? 'text-[#c0caf5]' : 'text-slate-800'}`}>Create Snippet</h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-[#565f89]' : 'text-slate-400'}`}>Select a pre-configured template to start writing code immediately.</p>
          </div>
          <button onClick={onClose} className={`transition-colors ${isDark ? 'text-[#565f89] hover:text-[#c0caf5]' : 'text-slate-400 hover:text-slate-700'
            }`}>
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 no-scrollbar" data-lenis-prevent>
          {TEMPLATES.map((tmpl) => (
            <button
              key={tmpl.name}
              onClick={() => handleSelectTemplate(tmpl)}
              className={`flex items-start text-left gap-4 p-4 rounded-xl border transition-all group duration-200 ${isDark
                  ? 'border-[#2a2b3d] bg-[#13141f] hover:border-[#7c3aed] hover:bg-[#13141f]/80'
                  : 'border-slate-200/80 bg-slate-50/30 hover:border-blue-500/60 hover:bg-blue-50/10'
                }`}
            >
              <div className={`p-3 border rounded-xl group-hover:scale-105 transition-transform flex-shrink-0 ${isDark ? 'bg-[#1a1b26] border-[#2a2b3d]' : 'bg-white border-slate-150'
                }`}>
                {tmpl.icon}
              </div>
              <div className="flex-1">
                <h3 className={`text-sm font-semibold transition-colors ${isDark ? 'text-[#c0caf5] group-hover:text-[#7c3aed]' : 'text-slate-700 group-hover:text-blue-600'
                  }`}>
                  {tmpl.name}
                </h3>
                <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-[#565f89]' : 'text-slate-450'}`}>
                  {tmpl.description}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <span className={`text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded uppercase ${isDark ? 'text-[#a9b1d6] bg-[#292e42]' : 'text-slate-500 bg-slate-100'
                    }`}>
                    {tmpl.language}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className={`flex justify-end gap-3 mt-6 pt-4 border-t ${isDark ? 'border-[#2a2b3d]/50' : 'border-slate-100'
          }`}>
          <button onClick={onClose} className={`px-5 py-2.5 rounded-xl border text-sm font-medium transition-colors ${isDark
              ? 'border-[#2a2b3d] text-[#565f89] hover:border-[#3b4261] hover:text-[#a9b1d6]'
              : 'border-slate-250 text-slate-500 hover:border-slate-350 hover:text-slate-800 hover:bg-slate-50'
            }`}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}

export default CreateSnippetModal;
