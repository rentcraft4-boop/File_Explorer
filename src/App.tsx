import { type FormEvent, useEffect, useMemo, useState } from 'react'
import Button from './components/Button'
import Tree from './components/Tree'
import type { ExplorerNode, NodeType } from './components/types'

interface NameDialogState {
  mode: 'create-root' | 'create-child' | 'rename'
  type: NodeType
  value: string
  title: string
  submitLabel: string
  parentId?: string
  nodeId?: string
}

interface DeleteDialogState {
  nodeId: string
  name: string
  type: NodeType
}

const createId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

const makeNode = (name: string, type: NodeType): ExplorerNode => ({
  id: createId(),
  name,
  type,
  children: type === 'folder' ? [] : undefined,
  content: type === 'file' ? '' : undefined,
})

const initialNodes: ExplorerNode[] = [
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
          { id: 'button', name: 'Button.tsx', type: 'file', content: 'export default function Button() {}' },
          { id: 'tree', name: 'Tree.tsx', type: 'file', content: 'export default function Tree() {}' },
          { id: 'treenode', name: 'TreeNode.tsx', type: 'file', content: 'export default function TreeNode() {}' },
        ],
      },
      { id: 'app', name: 'App.tsx', type: 'file', content: 'export default function App() { return null }' },
      { id: 'main', name: 'main.tsx', type: 'file', content: '' },
      { id: 'indexcss', name: 'index.css', type: 'file', content: '' },
    ],
  },
  { id: 'public', name: 'public', type: 'folder', children: [] },
  { id: 'pkg', name: 'package.json', type: 'file', content: '{\n  "name": "storebox"\n}' },
  { id: 'readme', name: 'README.md', type: 'file', content: '# Storebox Assignment' },
]

const STORAGE_KEY = 'storebox-explorer-state-v1'

interface PersistedState {
  tree: ExplorerNode[]
  expandedIds: string[]
}

function updateTree(
  nodes: ExplorerNode[],
  nodeId: string,
  transform: (node: ExplorerNode) => ExplorerNode,
): ExplorerNode[] {
  return nodes.map((node) => {
    if (node.id === nodeId) {
      return transform(node)
    }

    if (node.type === 'folder' && node.children) {
      return { ...node, children: updateTree(node.children, nodeId, transform) }
    }

    return node
  })
}

function removeFromTree(nodes: ExplorerNode[], nodeId: string): ExplorerNode[] {
  return nodes
    .filter((node) => node.id !== nodeId)
    .map((node) => {
      if (node.type === 'folder' && node.children) {
        return { ...node, children: removeFromTree(node.children, nodeId) }
      }
      return node
    })
}

function findById(nodes: ExplorerNode[], nodeId: string): ExplorerNode | null {
  for (const node of nodes) {
    if (node.id === nodeId) {
      return node
    }

    if (node.type === 'folder' && node.children) {
      const found = findById(node.children, nodeId)
      if (found) {
        return found
      }
    }
  }

  return null
}

function App() {
  const [tree, setTree] = useState<ExplorerNode[]>(initialNodes)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['src', 'components']))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [nameDialog, setNameDialog] = useState<NameDialogState | null>(null)
  const [deleteDialog, setDeleteDialog] = useState<DeleteDialogState | null>(null)
  const [storageMode, setStorageMode] = useState<'loading' | 'ready' | 'unavailable'>('loading')

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState
        if (Array.isArray(parsed.tree) && Array.isArray(parsed.expandedIds)) {
          setTree(parsed.tree)
          setExpandedIds(new Set(parsed.expandedIds))
        }
      }
      setStorageMode('ready')
    } catch {
      setStorageMode('unavailable')
    }
  }, [])

  useEffect(() => {
    if (storageMode !== 'ready') {
      return
    }

    const payload: PersistedState = {
      tree,
      expandedIds: [...expandedIds],
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  }, [tree, expandedIds, storageMode])

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) {
        return
      }

      try {
        const parsed = JSON.parse(event.newValue) as PersistedState
        if (Array.isArray(parsed.tree) && Array.isArray(parsed.expandedIds)) {
          setTree(parsed.tree)
          setExpandedIds(new Set(parsed.expandedIds))
        }
      } catch {
        // Ignore malformed payloads from other tabs.
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const selectedNode = useMemo(() => (selectedId ? findById(tree, selectedId) : null), [tree, selectedId])

  const handleToggle = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleCreateRoot = (type: NodeType) => {
    setNameDialog({
      mode: 'create-root',
      type,
      value: '',
      title: `Create ${type}`,
      submitLabel: `Create ${type}`,
    })
  }

  const handleCreateInFolder = (folderId: string, type: NodeType) => {
    setNameDialog({
      mode: 'create-child',
      type,
      value: '',
      title: `Create ${type} in folder`,
      submitLabel: `Create ${type}`,
      parentId: folderId,
    })
  }

  const handleRename = (nodeId: string) => {
    const node = findById(tree, nodeId)
    if (!node) {
      return
    }

    setNameDialog({
      mode: 'rename',
      type: node.type,
      value: node.name,
      title: `Rename ${node.type}`,
      submitLabel: 'Save',
      nodeId,
    })
  }

  const handleDelete = (nodeId: string) => {
    const node = findById(tree, nodeId)
    if (!node) {
      return
    }

    setDeleteDialog({
      nodeId,
      name: node.name,
      type: node.type,
    })
  }

  const handleNameDialogSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!nameDialog) {
      return
    }

    const name = nameDialog.value.trim()
    if (!name) {
      return
    }

    if (nameDialog.mode === 'create-root') {
      setTree((prev) => [...prev, makeNode(name, nameDialog.type)])
      setNameDialog(null)
      return
    }

    if (nameDialog.mode === 'create-child' && nameDialog.parentId) {
      const parentId = nameDialog.parentId
      setExpandedIds((prev) => new Set(prev).add(parentId))
      setTree((prev) =>
        updateTree(prev, parentId, (folder) => ({
          ...folder,
          children: [...(folder.children ?? []), makeNode(name, nameDialog.type)],
        })),
      )
      setNameDialog(null)
      return
    }

    if (nameDialog.mode === 'rename' && nameDialog.nodeId) {
      const nodeId = nameDialog.nodeId
      setTree((prev) => updateTree(prev, nodeId, (target) => ({ ...target, name })))
      setNameDialog(null)
    }
  }

  const handleDeleteConfirm = () => {
    if (!deleteDialog) {
      return
    }

    setTree((prev) => removeFromTree(prev, deleteDialog.nodeId))
    setExpandedIds((prev) => {
      const next = new Set(prev)
      next.delete(deleteDialog.nodeId)
      return next
    })
    setSelectedId((prev) => (prev === deleteDialog.nodeId ? null : prev))
    setDeleteDialog(null)
  }

  const handleFileContentChange = (nextContent: string) => {
    if (!selectedNode || selectedNode.type !== 'file') {
      return
    }

    setTree((prev) =>
      updateTree(prev, selectedNode.id, (target) => ({
        ...target,
        content: nextContent,
      })),
    )
  }

  return (
    <main className="shell">
      <section className="explorer-frame">
        <header className="frame-title">
          <div>EXPLORER</div>
          <span className="frame-subtitle">
            {storageMode === 'ready' && 'Live on this system (persists in this browser)'}
            {storageMode === 'loading' && 'Loading local workspace...'}
            {storageMode === 'unavailable' && 'Local persistence unavailable in this environment'}
          </span>
        </header>

        <div className="top-actions">
          <Button onClick={() => handleCreateRoot('file')}>+ New File</Button>
          <Button variant="outline" onClick={() => handleCreateRoot('folder')}>
            + New Folder
          </Button>
        </div>

        <div className="layout">
          <aside className="tree-panel">
            <Tree
              nodes={tree}
              selectedId={selectedId}
              expandedIds={expandedIds}
              onSelect={setSelectedId}
              onToggle={handleToggle}
              onCreateFile={(parentId) => handleCreateInFolder(parentId, 'file')}
              onCreateFolder={(parentId) => handleCreateInFolder(parentId, 'folder')}
              onRename={handleRename}
              onDelete={handleDelete}
            />
          </aside>

          <section className="editor-panel">
            <h2>File Editor</h2>
            {selectedNode?.type === 'file' ? (
              <>
                <p className="editor-path">Editing: {selectedNode.name}</p>
                <textarea
                  className="editor"
                  value={selectedNode.content ?? ''}
                  onChange={(event) => handleFileContentChange(event.target.value)}
                  placeholder="Write file content here..."
                />
              </>
            ) : (
              <p className="editor-empty">Select a file from the tree to edit its content.</p>
            )}
          </section>
        </div>
      </section>

      {nameDialog && (
        <div className="dialog-backdrop" role="presentation">
          <div className="dialog-card" role="dialog" aria-modal="true" aria-label={nameDialog.title}>
            <h3>{nameDialog.title}</h3>
            <form onSubmit={handleNameDialogSubmit}>
              <input
                autoFocus
                className="dialog-input"
                value={nameDialog.value}
                onChange={(event) => setNameDialog((prev) => (prev ? { ...prev, value: event.target.value } : null))}
                placeholder="Enter name"
              />
              <div className="dialog-actions">
                <Button variant="outline" onClick={() => setNameDialog(null)}>
                  Cancel
                </Button>
                <Button type="submit">{nameDialog.submitLabel}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteDialog && (
        <div className="dialog-backdrop" role="presentation">
          <div className="dialog-card" role="dialog" aria-modal="true" aria-label="Delete item confirmation">
            <h3>Delete {deleteDialog.type}</h3>
            <p className="dialog-message">
              Are you sure you want to delete {deleteDialog.type} "{deleteDialog.name}"?
            </p>
            <div className="dialog-actions">
              <Button variant="outline" onClick={() => setDeleteDialog(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleDeleteConfirm}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default App
