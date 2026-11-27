// Quick import-graph + syntax check for the whole app (uses the esbuild that ships with Vite). Run: npm run lint:syntax
import { build } from 'esbuild'
const externals = ['react', 'react-dom', 'react-dom/client', 'react-router-dom', 'framer-motion', 'lucide-react', 'recharts', 'react-hook-form', '@hookform/resolvers/zod', 'zod', '@supabase/supabase-js']
await build({ entryPoints: ['src/main.jsx'], bundle: true, write: false, format: 'esm', loader: { '.js': 'jsx', '.css': 'empty' }, external: externals, define: { 'import.meta.env': '{"PROD":false}' }, logLevel: 'warning' })
console.log('✔ All modules parse and every import/export resolves.')
