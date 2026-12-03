import { useId, useState } from 'react';
import { ChevronDownIcon, FolderGit2Icon } from 'lucide-react';
import { Button } from './components/ui/button';
import { Label } from './components/ui/label';
import { NativeSelect } from './components/ui/native-select';
import { SubmoduleBrowser } from './submodule-browser';
import type { Snapshot } from './types';

export function WorkspaceSwitcher({
  snapshot,
  workspace,
  worktree,
  online,
  onChange,
}: {
  snapshot: Snapshot | null;
  workspace: string;
  worktree: string;
  online: boolean;
  onChange: (workspace: string, worktree: string) => void;
}) {
  const [discover, setDiscover] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const roots = new Map(snapshot?.workspaces.map((item) => [item.root, item.name]));
  for (const tree of snapshot?.worktrees || []) {
    if (tree.workspace && !roots.has(tree.workspace)) {
      roots.set(tree.workspace, tree.workspace.split('/').at(-1) || tree.workspace);
    }
  }
  const trees = snapshot?.worktrees.filter((tree) => tree.workspace === workspace) || [];
  const currentTree = trees.find((tree) => tree.path === worktree);
  const mount = snapshot?.submodules?.find((entry) => entry.workspace === workspace);
  const workspaceName = mount?.name || roots.get(workspace) || 'All workspaces';
  const worktreeName =
    currentTree?.branch || (worktree ? worktree.split('/').at(-1) : 'All worktrees');
  return (
    <div role="region" aria-label="Workspace switcher" className="my-3 min-w-0">
      <Button
        variant="outline"
        className="h-auto min-h-12 w-full min-w-0 justify-between gap-3 px-3 py-2 sm:hidden"
        aria-label={`Switch workspace: ${workspaceName}${workspace ? `, ${worktreeName}` : ''}`}
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded(!expanded)}
      >
        <FolderGit2Icon aria-hidden="true" className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 text-left">
          <span className="block truncate">{workspaceName}</span>
          {workspace && (
            <span className="block truncate text-xs font-normal text-muted-foreground">
              {worktreeName}
            </span>
          )}
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className={`size-4 shrink-0 ${expanded ? 'rotate-180' : ''}`}
        />
      </Button>
      <div
        id={panelId}
        className={`${expanded ? 'grid' : 'hidden'} mt-2 min-w-0 gap-2 rounded-xl border border-border bg-card p-3 sm:mt-0 sm:grid sm:grid-cols-2 sm:items-start sm:border-0 sm:bg-transparent sm:p-0`}
      >
        <Label>
          Workspace scope
          <NativeSelect value={workspace} onChange={(event) => onChange(event.target.value, '')}>
            <option value="">All workspaces</option>
            {[...roots].map(([root, name]) => {
              const mount = snapshot?.submodules?.find((entry) => entry.workspace === root);
              const parent = snapshot?.worktrees.find((tree) => tree.path === mount?.worktree);
              const parentName = parent?.workspace ? roots.get(parent.workspace) : undefined;
              return (
                <option key={root} value={root}>
                  {mount ? `${parentName || 'Parent'} › ${mount.name}` : name}
                </option>
              );
            })}
          </NativeSelect>
        </Label>
        {workspace && (
          <Label>
            Worktree
            <NativeSelect
              value={worktree}
              onChange={(event) => {
                onChange(workspace, event.target.value);
                setExpanded(false);
              }}
            >
              <option value="">All worktrees</option>
              {trees.map((tree) => (
                <option key={tree.path} value={tree.path}>
                  {tree.branch || tree.path.split('/').at(-1)} · {tree.path.split('/').at(-1)}
                </option>
              ))}
            </NativeSelect>
          </Label>
        )}
        <Button
          className="w-full whitespace-normal sm:col-span-2 sm:w-auto sm:justify-self-start"
          variant="ghost"
          aria-expanded={discover}
          onClick={() => setDiscover(!discover)}
        >
          {discover ? 'Hide submodules' : 'Switch to a submodule'}
        </Button>
        {discover && (
          <div className="min-w-0 overflow-x-hidden sm:col-span-2">
            {(workspace ? trees : snapshot?.worktrees || []).map((tree) => (
              <div key={tree.path}>
                <p className="navigation-path">{tree.path}</p>
                {snapshot && (
                  <SubmoduleBrowser
                    tree={tree}
                    snapshot={snapshot}
                    online={online}
                    disabled={!online}
                    onOpen={(path, root) => {
                      const child = snapshot.worktrees.find((item) => item.path === path);
                      onChange(root || child?.workspace || path, path);
                      setDiscover(false);
                      setExpanded(false);
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
