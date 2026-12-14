import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  cancelParticipationRequest,
  getMyParticipationRequests,
  updateParticipationRequestMessage,
} from "../participation-requests.api";
import type { ParticipationRequest } from "../participation-requests.types";
import { formatDate } from "@/shared/lib/utils";
import Card from "@/shared/ui/card";
import { ParticipationRequestDialog } from "@/features/projects/ui/participation-request-dialog";

function ParticipationRequestsPage() {
  const { t } = useTranslation();
  const [requests, setRequests] = useState<ParticipationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let isCurrent = true;

    async function loadRequests() {
      try {
        setLoading(true);
        setError("");
        const data = await getMyParticipationRequests();
        if (isCurrent) setRequests(data);
      } catch {
        if (isCurrent) setError(t("participationRequests.errorLoading"));
      } finally {
        if (isCurrent) setLoading(false);
      }
    }

    void loadRequests();
    return () => {
      isCurrent = false;
    };
  }, [t]);

  async function handleCancel(requestId: string) {
    try {
      setProcessingId(requestId);
      setActionError("");
      await cancelParticipationRequest(requestId);
      setRequests((current) =>
        current.filter((request) => request.id !== requestId),
      );
    } catch {
      setActionError(t("participationRequests.errorCancelling"));
    } finally {
      setProcessingId(null);
    }
  }

  async function handleUpdate(requestId: string, message: string) {
    try {
      setProcessingId(requestId);
      setActionError("");
      const updatedRequest = await updateParticipationRequestMessage(
        requestId,
        message,
      );
      setRequests((current) =>
        current.map((request) =>
          request.id === requestId ? updatedRequest : request,
        ),
      );
      return true;
    } catch {
      setActionError(t("participationRequests.errorUpdating"));
      return false;
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="main-container-narrow">
      <h1 className="font-heading text-title text-text-primary">
        {t("participationRequests.title")}
      </h1>
      <p className="mt-2 text-text-secondary">
        {t("participationRequests.description")}
      </p>

      <div className="mt-8 flex flex-col gap-4">
        {loading ? (
          <p className="text-text-secondary">
            {t("participationRequests.loading")}
          </p>
        ) : error ? (
          <p role="alert" className="text-danger">
            {error}
          </p>
        ) : (
          <>
            {actionError && (
              <p role="alert" className="text-danger">
                {actionError}
              </p>
            )}
            {requests.length === 0 ? (
              <p className="text-text-secondary">
                {t("participationRequests.empty")}
              </p>
            ) : (
              requests.map((request) => (
                <Card key={request.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-medium text-text-primary">
                        {request.project ? (
                          <Link
                            to={`/project/${request.project.id}`}
                            className="hover:text-primary"
                          >
                            {request.project.title}
                          </Link>
                        ) : (
                          t("participationRequests.unknownProject")
                        )}
                      </h2>
                      <p className="mt-1 text-sm text-text-secondary">
                        {t(`participationRequests.types.${request.type}`)}
                        {" · "}
                        {formatDate(request.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-sm ${
                        request.status === "PENDING"
                          ? "bg-primary/10 text-primary"
                          : request.status === "ACCEPTED"
                            ? "bg-success/10 text-success"
                            : "bg-danger/10 text-danger"
                      }`}
                    >
                      {t(`participationRequests.statuses.${request.status}`)}
                    </span>
                  </div>

                  {request.message && (
                    <p className="mt-4 whitespace-pre-wrap text-text-secondary">
                      {request.message}
                    </p>
                  )}

                  {request.status === "PENDING" && (
                    <div className="mt-4 flex justify-end gap-2">
                      <ParticipationRequestDialog
                        mode="update"
                        requestSent={false}
                        initialMessage={request.message ?? ""}
                        requestError={actionError}
                        requestSubmitting={processingId === request.id}
                        disabled={processingId !== null}
                        onParticipationRequest={(message) =>
                          handleUpdate(request.id, message)
                        }
                      />
                      <button
                        type="button"
                        onClick={() => void handleCancel(request.id)}
                        disabled={processingId !== null}
                        className="button border border-danger/40 text-danger hover:bg-danger/10 transition disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {processingId === request.id
                          ? t("participationRequests.cancelling")
                          : t("participationRequests.cancel")}
                      </button>
                    </div>
                  )}
                </Card>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default ParticipationRequestsPage;
