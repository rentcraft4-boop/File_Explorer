import TreeNode from './TreeNode'
import type { ExplorerNode } from './types'

interface TreeProps {
  nodes: ExplorerNode[]
  selectedId: string | null
  expandedIds: Set<string>
  onSelect: (id: string) => void
  onToggle: (id: string) => void
  onCreateFile: (parentId: string) => void
  onCreateFolder: (parentId: string) => void
  onRename: (id: string) => void
  onDelete: (id: string) => void
}

function Tree({
  nodes,
  selectedId,
  expandedIds,
  onSelect,
  onToggle,
  onCreateFile,
  onCreateFolder,
  onRename,
  onDelete,
}: TreeProps) {
  return (
    <ul className="tree-list">
      {nodes.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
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
  )
}

export default Tree
