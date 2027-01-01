import { useCallback, useState } from "react";
import { IFile } from "@/types/definitions";
import { message, open } from "@tauri-apps/plugin-dialog";
import { readDirectory } from "@/api/tauri";
import FileView from "@/components/Sidebar/FileView";
import { useSourceContext } from "@/context/SourceContext";
import { resetFileStore } from "@/stores/FileStore";

export default function Sidebar() {
  const [project, setProject] = useState<string>("No Project Selected");
  const [projectPath, setProjectPath] = useState<string | null>(null);
  const [files, setFiles] = useState<IFile[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const { reset } = useSourceContext();

  const loadProject = async () => {
    console.log("Loading project");
    const selected = await open({
      directory: true,
    });

    if (!selected) return;

    const projectName =
      (selected as string)
        .split(/[/\\]/) // Split on both forward and backslashes
        .pop() || "No Project Selected";
    setProject(projectName);

    const filesList = await readDirectory(selected);
    if (!filesList) return;

    setProjectPath(selected);
    setFiles(filesList);

    // Reset the source code editor content when a new project is loaded
    reset();
    resetFileStore();
  };

  const refreshProject = useCallback(async () => {
    if (!projectPath) return;

    try {
      const filesList = await readDirectory(projectPath);
      setFiles(filesList);
      setRefreshKey((key) => key + 1);
    } catch (error) {
      console.error("Failed to refresh project:", error);
      await message("Failed to refresh project", { kind: "error" });
    }
  }, [projectPath]);

  return (
    <aside className="w-60 shrink-0 h-full bg-darkBackground border-r border-stone flex flex-col">
      <div className="flex flex-col items-center p-4 py-2.5">
        <button
          className="w-full text-left uppercase text-stone text-xs hover:bg-background focus:outline-none"
          onClick={loadProject}
        >
          File explorer
        </button>
        <div className="w-full flex items-center justify-between gap-2">
          <span className="text-left overflow-hidden text-ellipsis whitespace-nowrap text-stone text-xs">
            {project}
          </span>
          {projectPath && (
            <button
              className="shrink-0 px-1 text-stone text-sm hover:bg-background hover:text-ivory focus:outline-none"
              onClick={refreshProject}
              title="Refresh"
              aria-label="Refresh file explorer"
            >
              ↻
            </button>
          )}
        </div>
      </div>
      <div className="flex-grow pl-2 overflow-y-auto">
        <FileView
          visible={true}
          files={files}
          nested={false}
          refreshKey={refreshKey}
          onRefresh={refreshProject}
        />
      </div>
    </aside>
  );
}
