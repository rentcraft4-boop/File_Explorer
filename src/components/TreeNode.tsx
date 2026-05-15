import Button from './Button'
import type { ExplorerNode } from './types'

const getFileIcon = (name: string): string => {
  const lower = name.toLowerCase()
  if (lower.endsWith('.tsx') || lower.endsWith('.ts')) {
    return '🟦'
  }
  if (lower.endsWith('.css')) {
    return '🎨'
  }
  if (lower.endsWith('.md')) {
    return '📝'
  }
  if (lower.endsWith('.json')) {
    return '🧩'
  }
  return '📄'
}

interface TreeNodeProps {
  node: ExplorerNode
  depth?: number
  selectedId: string | null
  expandedIds: Set<string>
  onSelect: (id: string) => void
  onToggle: (id: string) => void
  onCreateFile: (parentId: string) => void
  onCreateFolder: (parentId: string) => void
  onRename: (id: string) => void
  onDelete: (id: string) => void
}

function TreeNode({
  node,
  depth = 0,
  selectedId,
  expandedIds,
  onSelect,
  onToggle,
  onCreateFile,
  onCreateFolder,
  onRename,
  onDelete,
}: TreeNodeProps) {
  const isFolder = node.type === 'folder'
  const isExpanded = isFolder && expandedIds.has(node.id)
  const isSelected = selectedId === node.id

  return (
    <li>
      <div
        className={`tree-row ${isSelected ? 'selected' : ''}`}
        style={{ paddingLeft: `${depth * 24 + 8}px` }}
      >
        {isFolder ? (
          <button
            type="button"
            className="toggle"
            onClick={() => onToggle(node.id)}
            aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
          >
            {isExpanded ? '▼' : '▶'}
          </button>
        ) : (
          <span className="toggle-spacer" />
        )}

        <button type="button" className="node-main" onClick={() => onSelect(node.id)}>
          <span className="node-icon" aria-hidden="true">
            {isFolder ? '📁' : getFileIcon(node.name)}
          </span>
          <span>{node.name}</span>
        </button>

        <div className="row-actions">
          {isFolder && (
            <>
              <Button variant="outline" onClick={() => onCreateFile(node.id)}>
                + File
              </Button>
              <Button variant="outline" onClick={() => onCreateFolder(node.id)}>
                + Folder
              </Button>
            </>
          )}
          <button type="button" className="text-action" onClick={() => onRename(node.id)}>
            Rename
          </button>
          <button type="button" className="text-action danger" onClick={() => onDelete(node.id)}>
            Delete
          </button>
        </div>
      </div>

      {isFolder && isExpanded && node.children && node.children.length > 0 && (
        <ul className="tree-list">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              expandedIds={expandedIds}
              onSelect={onSelect}
              onToggle={onToggle}
              onCreateFile={onCreateFile}
              onCreateFolder={onCreateFolder}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export default TreeNode
