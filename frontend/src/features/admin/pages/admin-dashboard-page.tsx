import { useEffect, useState } from "react";
import Card from "@/shared/ui/card";
import { getReports, updateReport } from "@/features/reports/reports.api";
import type { Report, ReportStatus } from "@/features/reports/reports.types";
import { Link, useNavigate } from "react-router-dom";
import { getComment } from "@/features/projects/comments.api";
import { ReportResolutionDialog } from "../ui/report-resolution-dialog";
import { useTranslation } from "react-i18next";
import { FilterPills } from "@/shared/ui/filter-pills";
import {
  getBlockedUsers,
  updateUserStatus,
} from "@/features/profile/profile.api";
import type { BlockedUser } from "@/features/profile/profile.types";

function AdminDashboardPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [statusFilter, setStatusFilter] = useState<ReportStatus | "ALL">("ALL");
  const [loading, setLoading] = useState(true);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [blockedUsersLoading, setBlockedUsersLoading] = useState(true);
  const [blockedUsersError, setBlockedUsersError] = useState("");
  const [unblockError, setUnblockError] = useState("");
  const [unblockingUserId, setUnblockingUserId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    async function fetchBlockedUsers() {
      try {
        setBlockedUsersLoading(true);
        setBlockedUsers(await getBlockedUsers());
        setBlockedUsersError("");
      } catch (error) {
        console.error(error);
        setBlockedUsersError(t("admin.blockedUsers.loadError"));
      } finally {
        setBlockedUsersLoading(false);
      }
    }

    fetchBlockedUsers();
  }, [t]);

  useEffect(() => {
    async function fetchReports() {
      try {
        setLoading(true);
        const nextReports = await getReports(
          statusFilter === "ALL" ? undefined : statusFilter,
        );
        setReports(nextReports);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }

    fetchReports();
  }, [statusFilter]);

  const handleMarkAsResolved = async (reportId: string) => {
    try {
      const updatedReport = await updateReport(reportId, "RESOLVED");
      setReports((current) =>
        current.map((report) =>
          report.id === reportId ? { ...report, ...updatedReport } : report,
        ),
      );
    } catch (error) {
      console.error(error);
    }
  };

  const handleUnblockUser = async (userId: string) => {
    setUnblockingUserId(userId);
    setUnblockError("");

    try {
      await updateUserStatus(userId, "ACTIVE");
      setBlockedUsers((current) => current.filter((user) => user.id !== userId));
    } catch (error) {
      console.error(error);
      setUnblockError(t("admin.blockedUsers.unblockError"));
    } finally {
      setUnblockingUserId(null);
    }
  };

  const handleViewReport = async (report: Report) => {
    switch (report.targetType) {
      case "PROJECT":
        navigate(`/project/${report.targetId}`);
        break;
      case "USER":
        navigate(`/users/${report.targetId}`);
        break;
      case "COMMENT":
        const comment = await getComment(report.targetId);
        navigate(`/project/${comment.projectId}/${report.targetId}`);
        break;
      default:
        console.error("Unknown report target type:", report.targetType);
    }
  };

  return (
    <div className="main-container-narrow">
      <h1 className="font-heading pb-2 text-text-primary text-title">
        {t("admin.pageTitle")}
      </h1>
      <div className="text-text-secondary">
        {t("admin.pageDescription")}
      </div>

      <Card className="mt-8">
        <div className="flex justify-between items-center gap-4 flex-wrap">
          <h2 className="text-subheading font-heading text-text-primary">
            {t("admin.reports.heading")}
          </h2>
          <FilterPills
            options={["ALL", "PENDING", "RESOLVED"]}
            value={statusFilter}
            onChange={setStatusFilter}
            labels={{
              ALL: t("admin.reports.filters.all"),
              PENDING: t("admin.reports.filters.pending"),
              RESOLVED: t("admin.reports.filters.resolved"),
            }}
          />
        </div>

        <div className="mt-8 w-full overflow-hidden rounded-lg border border-border">
          <table className="w-full">
            <thead className="bg-surface">
              <tr className="border-b border-border">
                <th className="text-left px-4 py-2 text-small text-text-secondary">
                  {t("admin.reports.table.headings.reportedBy")}
                </th>
                <th className="text-left px-4 py-2 text-small text-text-secondary">
                  {t("admin.reports.table.headings.contentType")}
                </th>
                <th className="text-left px-4 py-2 text-small text-text-secondary">
                  {t("admin.reports.table.headings.reason")}
                </th>
                <th className="text-left px-4 py-2 text-small text-text-secondary">
                  {t("admin.reports.table.headings.status")}
                </th>
                <th className="text-left px-4 py-2 text-small text-text-secondary">
                  {t("admin.reports.table.headings.actions")}
                </th>
              </tr>
            </thead>
            <tbody className="[&>tr:nth-child(odd)]:bg-background [&>tr:nth-child(even)]:bg-surface">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-6 text-center text-small text-text-secondary"
                  >
                    {t("admin.reports.loading")}
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-6 text-center text-small text-text-secondary"
                  >
                    {t("admin.reports.noReports")}
                  </td>
                </tr>
              ) : (
                reports.map((report) => (
                  <tr
                    key={report.id}
                    className="border-b border-border align-center"
                  >
                    <td className="px-4 py-2 text-small text-text-primary">
                      {report.reporter
                        ? report.reporter?.firstName &&
                          report.reporter?.lastName
                          ? `${report.reporter.firstName} ${report.reporter.lastName}`
                          : (report.reporter.login ?? "Anonymous")
                        : "Unknown"}
                    </td>
                    <td className="px-4 py-2 text-small text-text-primary">
                      {report.targetType}
                    </td>
                    <td className="px-4 py-2 text-small text-text-primary max-w-xs wrap-break-word">
                      {report.reason}
                    </td>
                    <td className="px-4 py-2 text-small text-text-primary">
                      {report.status}
                    </td>
                    <td className="px-4 py-2 text-small text-text-primary w-px whitespace-nowrap">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="button border border-border text-text-secondary hover:text-primary hover:border-primary transition"
                          onClick={() => handleViewReport(report)}
                        >
                          {t("admin.reports.actions.view")}
                        </button>
                        {report.status !== "RESOLVED" && (
                          <ReportResolutionDialog
                            onResolve={handleMarkAsResolved}
                            report={report}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-8">
        <h2 className="text-subheading font-heading text-text-primary">
          {t("admin.blockedUsers.heading")}
        </h2>
        {unblockError && (
          <p className="mt-3 text-small text-danger">{unblockError}</p>
        )}
        <div className="mt-4 divide-y divide-border">
          {blockedUsersLoading ? (
            <p className="py-4 text-small text-text-secondary">
              {t("admin.blockedUsers.loading")}
            </p>
          ) : blockedUsersError ? (
            <p className="py-4 text-small text-danger">{blockedUsersError}</p>
          ) : blockedUsers.length === 0 ? (
            <p className="py-4 text-small text-text-secondary">
              {t("admin.blockedUsers.empty")}
            </p>
          ) : (
            blockedUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between gap-4 py-3"
              >
                <Link
                  to={`/users/${user.id}`}
                  className="min-w-0 text-text-primary hover:text-primary"
                >
                  <span className="block truncate">
                    {[user.firstName, user.lastName]
                      .filter(Boolean)
                      .join(" ") || user.login}
                  </span>
                  <span className="block truncate text-small text-text-secondary">
                    @{user.login}
                  </span>
                </Link>
                <button
                  type="button"
                  className="button border border-border text-text-secondary hover:text-primary hover:border-primary transition shrink-0"
                  disabled={unblockingUserId !== null}
                  onClick={() => handleUnblockUser(user.id)}
                >
                  {unblockingUserId === user.id
                    ? t("admin.blockedUsers.unblocking")
                    : t("admin.blockedUsers.unblock")}
                </button>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

export default AdminDashboardPage;
