import { useParams, Link } from "react-router-dom";
import ItemLogo from "@/shared/ui/item-logo";
import { ArrowLeft } from "lucide-react";
import Loading from "@/shared/ui/loading";
import { useEffect, useState } from "react";
import { getWorkspace } from "../workspace.api";
import type { Workspace } from "../workspace.types";
import { toSentenceCase, filePathToUrl } from "@/shared/lib/utils";
import { useTranslation } from "react-i18next";

import TasksTab from "../ui/tasks-tab";
import ChatTab from "../ui/chat-tab";
import MembersTab from "../ui/members-tab";
import RequestsTab from "../ui/requests-tab";
import type { ParticipationRequest } from "@/features/participation-requests/participation-requests.types";
import type { WorkspaceTask } from "../workspace.types";
import { socket } from "@/shared/lib/socket";

function WorkspacePage() {
  const { t } = useTranslation();
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openTab, setOpenTab] = useState<WorkspaceTabNames>("TASKS");
  const [pendingRequests, setPendingRequests] = useState<
    ParticipationRequest[]
  >([]);

  useEffect(() => {
    if (!workspaceId) return;
    const id = workspaceId;

    async function loadWorkspace() {
      try {
        setLoading(true);
        setError("");

        const data = await getWorkspace(id);
        setWorkspace(data);
        setPendingRequests(
          data.project.participationRequests.filter(
            (request) => request.status === "PENDING",
          ),
        );
      } catch {
        setError(t("workspace.errorLoading"));
      } finally {
        setLoading(false);
      }
    }

    loadWorkspace();
  }, [workspaceId, t]);

  useEffect(() => {
    function upsertTask(task: WorkspaceTask) {
      setWorkspace((current) => {
        if (!current || task.workspaceId !== current.id) return current;

        const existing = current.tasks.some(({ id }) => id === task.id);
        return {
          ...current,
          tasks: existing
            ? current.tasks.map((item) => (item.id === task.id ? task : item))
            : [...current.tasks, task],
        };
      });
    }

    function removeTask(task: { id: string; workspaceId: string }) {
      setWorkspace((current) => {
        if (!current || task.workspaceId !== current.id) return current;

        return {
          ...current,
          tasks: current.tasks.filter((item) => item.id !== task.id),
        };
      });
    }

    socket.on("task:created", upsertTask);
    socket.on("task:updated", upsertTask);
    socket.on("task:deleted", removeTask);

    return () => {
      socket.off("task:created", upsertTask);
      socket.off("task:updated", upsertTask);
      socket.off("task:deleted", removeTask);
    };
  }, []);

  if (loading) {
    return <Loading fullScreen={true} text={t("workspace.loading")} />;
  }

  if (error || !workspace) {
    return (
      <div className="min-h-screen bg-background p-8 text-danger">
        {error || t("workspace.notFound")}
      </div>
    );
  }

  const { project } = workspace;
  const requestsCount = pendingRequests.length;

  const workspaceTabs = [
    {
      name: "TASKS",
      label: t("workspace.tabs.tasks"),
      element: (
        <TasksTab
          workspaceId={workspace.id}
          tasks={workspace.tasks}
          onTasksChange={(update) =>
            setWorkspace((current) =>
              current
                ? { ...current, tasks: update(current.tasks) }
                : current,
            )
          }
        />
      ),
    },
    {
      name: "CHAT",
      label: t("workspace.tabs.chat"),
      element: <ChatTab conversationId={workspace.conversation.id} />,
    },
    {
      name: "MEMBERS",
      label: t("workspace.tabs.members"),
      element: <MembersTab workspace={workspace} />,
    },
    {
      name: "REQUESTS",
      label: t("workspace.tabs.requests"),
      element: (
        <RequestsTab
          requests={pendingRequests}
          setRequests={setPendingRequests}
        />
      ),
    }
  ] as const;

  type WorkspaceTabNames = (typeof workspaceTabs)[number]["name"];

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-surface pt-4 px-8 border-b border-border">
        <div className="flex justify-between items-center">
          <div className="flex gap-4">
            <ItemLogo
              imageUrl={filePathToUrl(project?.logoLink)}
              type={project.stage}
            />
            <div className="flex flex-col justify-center">
              <div className="text-heading font-heading text-text-primary">
                {project.title}
              </div>
              <div className="text-text-secondary">
                {toSentenceCase(project.stage)} · {project.members.length}{" "}
                {t("workspace.membersCount")}
              </div>
            </div>
          </div>
          <Link
            to={`/project/${project.id}`}
            className="button border border-border text-text-secondary hover:text-primary hover:border-primary transition flex items-center gap-2"
          >
            <ArrowLeft size={16} /> {t("workspace.backToPublic")}
          </Link>
        </div>
        <div className="pt-2">
          {workspaceTabs.map((tabData) => (
            <button
              key={tabData.name}
              className={`border-b-2 ${openTab === tabData.name ? "border-primary" : "border-transparent"} text-text-primary px-4 py-2 transition`}
              onClick={() => setOpenTab(tabData.name)}
            >
              {tabData.label}
              {tabData.name === "REQUESTS" && requestsCount > 0 && (
                <span className="rounded-full bg-primary text-white px-1.5 ml-1.5 text-small">
                  {requestsCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {workspaceTabs.find((tab) => tab.name === openTab)?.element}
    </div>
  );
}

export default WorkspacePage;
