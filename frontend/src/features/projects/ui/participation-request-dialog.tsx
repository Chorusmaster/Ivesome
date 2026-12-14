import { useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import Textarea from "@/shared/ui/textarea";
import { Users, PenBox } from "lucide-react";
import { useTranslation } from "react-i18next";

type ParticipationRequestDialogProps = {
  mode: "create" | "update";
  requestSent: boolean;
  initialMessage?: string;
  requestError?: string;
  requestSubmitting: boolean;
  disabled?: boolean;
  onParticipationRequest: (message: string) => void | boolean | Promise<void | boolean>;
};

export function ParticipationRequestDialog({
  mode,
  requestSent,
  initialMessage = "",
  requestError,
  requestSubmitting,
  disabled = false,
  onParticipationRequest,
}: ParticipationRequestDialogProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(initialMessage);

  async function handleSubmit() {
    const success = await onParticipationRequest(message.trim());
    if (success !== false) setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setMessage(initialMessage);
        setOpen(nextOpen);
      }}
    >
      <DialogTrigger
        disabled={
          disabled || requestSubmitting || (mode === "create" && requestSent)
        }
        className="button flex items-center justify-center gap-2 bg-primary text-white hover:bg-primary-hover disabled:bg-primary-hover transition"
      >
        {mode === "update" ? <PenBox /> : <Users />}
        {mode === "update"
          ? t("projects.participation.button.edit")
          : requestSent
            ? t("projects.participation.button.sent")
            : t("projects.participation.button.send")}
      </DialogTrigger>

      <DialogContent className="bg-surface border border-border ring-border sm:max-w-md gap-2">
        <DialogHeader className="space-y-4">
          <div>
            <DialogTitle className="text-lg">
              {t(`projects.participation.dialog.${mode}.title`)}
            </DialogTitle>

            <DialogDescription className="mt-1">
              {t(`projects.participation.dialog.${mode}.description`)}
            </DialogDescription>
          </div>

          <div className="space-y-2">
            <Textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="min-h-16 max-h-32"
              maxLength={2000}
            />

            {requestError && (
              <p className="text-sm text-danger">{requestError}</p>
            )}
          </div>
        </DialogHeader>

        <DialogFooter className="flex-row justify-end gap-3 bg-surface border-none">
          <DialogClose
            render={
              <button
                type="button"
                className="button border border-border text-muted hover:text-text-secondary hover:border-text-secondary transition"
              >
                {t("projects.participation.dialog.close")}
              </button>
            }
          />

          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={requestSubmitting}
            className="button bg-primary text-white hover:bg-primary-hover disabled:opacity-50 transition"
          >
            {requestSubmitting
              ? t(`projects.participation.dialog.${mode}.submitting`)
              : t(`projects.participation.dialog.${mode}.submit`)}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
