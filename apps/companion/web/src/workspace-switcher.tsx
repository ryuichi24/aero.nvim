import { useState } from 'react';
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
  const roots = new Map(snapshot?.workspaces.map((item) => [item.root, item.name]));
  for (const tree of snapshot?.worktrees || []) {
    if (tree.workspace && !roots.has(tree.workspace)) {
      roots.set(tree.workspace, tree.workspace.split('/').at(-1) || tree.workspace);
    }
  }
  const trees = snapshot?.worktrees.filter((tree) => tree.workspace === workspace) || [];
  return (
    <section aria-label="Workspace switcher" className="my-4 grid gap-3">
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
            onChange={(event) => onChange(workspace, event.target.value)}
          >
            <option value="">All worktrees</option>
            {trees.map((tree) => (
              <option key={tree.path} value={tree.path}>
                {tree.branch || tree.path} · {tree.path}
              </option>
            ))}
          </NativeSelect>
        </Label>
      )}
      <p className="text-sm text-muted-foreground">
        Choose a workspace or submodule, then open a session below.
      </p>
      <Button variant="outline" aria-expanded={discover} onClick={() => setDiscover(!discover)}>
        Switch to a submodule
      </Button>
      {discover && (
        <div>
          <p>Select a checkout’s Open workspace action to see its sessions.</p>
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
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
