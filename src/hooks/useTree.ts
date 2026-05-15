import { useCallback, useState } from 'react'
import type { ExplorerNode, NodeType, PendingCreate } from '../components/types'

const STORAGE_KEY = 'sb-explorer-tree-v1'

const createId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

const makeNode = (name: string, type: NodeType): ExplorerNode => ({
  id: createId(),
  name,
  type,
  children: type === 'folder' ? [] : undefined,
  content: type === 'file' ? '' : undefined,
})

const INITIAL_NODES: ExplorerNode[] = [
  {
    id: 'src',
    name: 'src',
    type: 'folder',
    children: [
      {
        id: 'components',
        name: 'components',
        type: 'folder',
        children: [
          { id: 'btn', name: 'Button.tsx', type: 'file', content: 'export default function Button() {}\n' },
          { id: 'tr', name: 'Tree.tsx', type: 'file', content: 'export default function Tree() {}\n' },
          { id: 'trn', name: 'TreeNode.tsx', type: 'file', content: 'export default function TreeNode() {}\n' },
        ],
      },
      {
        id: 'app',
        name: 'App.tsx',
        type: 'file',
        content: "import './index.css'\n\nexport default function App() {\n  return <h1>Hello World</h1>\n}\n",
      },
      { id: 'maintsx', name: 'main.tsx', type: 'file', content: '' },
      { id: 'indexcss', name: 'index.css', type: 'file', content: 'body {\n  margin: 0;\n}\n' },
    ],
  },
  { id: 'pub', name: 'public', type: 'folder', children: [] },
  { id: 'pkg', name: 'package.json', type: 'file', content: '{\n  "name": "my-app",\n  "version": "1.0.0"\n}\n' },
  { id: 'rm', name: 'README.md', type: 'file', content: '# My App\n\nA React application.\n' },
]

// ── tree utilities ───────────────────────────────────────────────────────────

function updateNode(
  nodes: ExplorerNode[],
  id: string,
  fn: (n: ExplorerNode) => ExplorerNode,
): ExplorerNode[] {
  return nodes.map((n) => {
    if (n.id === id) return fn(n)
    if (n.children) return { ...n, children: updateNode(n.children, id, fn) }
    return n
  })
}

function removeNode(nodes: ExplorerNode[], id: string): ExplorerNode[] {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => (n.children ? { ...n, children: removeNode(n.children, id) } : n))
}

export function findNode(nodes: ExplorerNode[], id: string): ExplorerNode | null {
  for (const n of nodes) {
    if (n.id === id) return n
    if (n.children) {
      const found = findNode(n.children, id)
      if (found) return found
    }
  }
  return null
}

function loadTree(): ExplorerNode[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as ExplorerNode[]
  } catch { /* noop */ }
  return INITIAL_NODES
}

// ── hook ─────────────────────────────────────────────────────────────────────

export function useTree() {
  const [tree, setTreeInternal] = useState<ExplorerNode[]>(loadTree)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['src', 'components']))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pendingCreate, setPendingCreate] = useState<PendingCreate | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)

  const setTree = useCallback(
    (updater: ExplorerNode[] | ((p: ExplorerNode[]) => ExplorerNode[])) => {
      setTreeInternal((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* noop */ }
        return next
      })
    },
    [],
  )

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const startCreate = useCallback((parentId: string | null, type: NodeType) => {
    if (parentId) setExpandedIds((prev) => new Set(prev).add(parentId))
    setPendingCreate({ parentId, type })
    setRenamingId(null)
  }, [])

  const commitCreate = useCallback(
    (name: string) => {
      const trimmed = name.trim()
      if (!trimmed || !pendingCreate) { setPendingCreate(null); return }
      const node = makeNode(trimmed, pendingCreate.type)
      const { parentId, type } = pendingCreate
      setTree((prev) => {
        if (!parentId) return [...prev, node]
        return updateNode(prev, parentId, (f) => ({
          ...f,
          children: [...(f.children ?? []), node],
        }))
      })
      if (type === 'file') setSelectedId(node.id)
      setPendingCreate(null)
    },
    [pendingCreate, setTree],
  )

  const cancelCreate = useCallback(() => setPendingCreate(null), [])

  const startRename = useCallback((id: string) => {
    setRenamingId(id)
    setPendingCreate(null)
  }, [])

  const commitRename = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim()
      if (trimmed) setTree((prev) => updateNode(prev, id, (n) => ({ ...n, name: trimmed })))
      setRenamingId(null)
    },
    [setTree],
  )

  const cancelRename = useCallback(() => setRenamingId(null), [])

  const deleteNode = useCallback(
    (id: string) => {
      setTree((prev) => removeNode(prev, id))
      setExpandedIds((prev) => { const n = new Set(prev); n.delete(id); return n })
      setSelectedId((prev) => (prev === id ? null : prev))
    },
    [setTree],
  )

  const updateContent = useCallback(
    (id: string, content: string) => {
      setTree((prev) => updateNode(prev, id, (n) => ({ ...n, content })))
    },
    [setTree],
  )

  const resetTree = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setTreeInternal(INITIAL_NODES)
    setExpandedIds(new Set(['src', 'components']))
    setSelectedId(null)
    setPendingCreate(null)
    setRenamingId(null)
  }, [])

  return {
    tree,
    expandedIds,
    selectedId,
    selectedNode: selectedId ? findNode(tree, selectedId) : null,
    pendingCreate,
    renamingId,
    setSelectedId,
    toggleExpand,
    startCreate,
    commitCreate,
    cancelCreate,
    startRename,
    commitRename,
    cancelRename,
    deleteNode,
    updateContent,
    resetTree,
  }
}
