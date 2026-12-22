import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Avatar from "@/shared/ui/avatar";
import Card from "@/shared/ui/card";
import Tags from "@/shared/ui/tags";
import { getLocalizedCountryName } from "@/shared/lib/country-name";
import type { UserSearchResult } from "@/features/profile/profile.types";

type UserDiscoveryCardProps = {
  user: UserSearchResult;
};

function UserDiscoveryCard({ user }: UserDiscoveryCardProps) {
  const { i18n, t } = useTranslation();
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return (
    <Card hoverable className="flex items-start gap-4">
        <Link to={`/users/${user.id}`}>
          <Avatar
            user={{
              login: user.login,
              firstName: user.firstName ?? undefined,
              lastName: user.lastName ?? undefined,
              avatarLink: user.avatarLink ?? undefined,
            }}
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex justify-between">
            <div>
              <div className="flex gap-2">
                <Link to={`/users/${user.id}`}>
                  <h2 className="font-heading text-heading text-text-primary hover:text-primary transition">
                    {name || user.login}
                  </h2>
                </Link>
                {user.role === "ADMIN" && (
                  <span className="mt-1 inline-block rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-small text-primary">
                    {t("profile.adminLabel")}
                  </span>
                )}
              </div>
              <p className="text-text-secondary">@{user.login}</p>
            </div>
            <div>
              {user.location?.countryCode && (
                <p className="mt-3 flex items-center gap-1.5 text-muted text-small">
                  <MapPin size={16} />
                  {getLocalizedCountryName(
                    user.location.countryCode,
                    i18n.resolvedLanguage ?? i18n.language,
                  )}
                </p>
              )}
            </div>
          </div>

          {user.bio && <p className="mt-2 text-text-secondary">{user.bio}</p>}
          {user.skills.length > 0 && (
            <div className="mt-3">
              <Tags list={user.skills} />
            </div>
          )}
        </div>
    </Card>
  );
}

export default UserDiscoveryCard;
