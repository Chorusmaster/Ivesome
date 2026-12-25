import Card from "@/shared/ui/card";
import { SlidersHorizontal } from "lucide-react";
import FilterGroup from "./filter-group";
import type { ProjectStage } from "@/features/projects/projects.types";
import type { FilterOption } from "./filter-group";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  getPopularSkills,
  getPopularTags,
} from "@/features/taxonomy/taxonomy.api";

const MAX_TAG_FILTERS = 8;

export type ProjectFilters = {
  stages?: ProjectStage[];
  tags?: string[];
};

export type UserFilters = {
  skills?: string[];
  roles?: ("ADMIN" | "USER")[];
};

type FiltersCardProps = {
  mode?: "PROJECTS" | "USERS";
  onChange: (filters: ProjectFilters | UserFilters) => void;
};

function FiltersCard({ mode = "PROJECTS", onChange }: FiltersCardProps) {
  const { t } = useTranslation();
  const [selectedStages, setSelectedStages] = useState<ProjectStage[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<("ADMIN" | "USER")[]>([]);
  const [tagsOptions, setTagsOptions] = useState<FilterOption<string>[]>([]);
  const [skillsOptions, setSkillsOptions] = useState<FilterOption<string>[]>([]);

  useEffect(() => {
    let isMounted = true;

    const loadOptions =
      mode === "USERS" ? getPopularSkills() : getPopularTags();

    loadOptions
      .then((options) => {
        if (isMounted) {
          const formatted = options
            .map(({ name }) => ({ value: name, label: name }))
            .slice(0, MAX_TAG_FILTERS);
          if (mode === "USERS") {
            setSkillsOptions(formatted);
          } else {
            setTagsOptions(formatted);
          }
        }
      })
      .catch((error: unknown) => {
        console.error(
          `Failed to load popular ${mode === "USERS" ? "skills" : "tags"}:`,
          error,
        );
      });

    return () => {
      isMounted = false;
    };
  }, [mode]);

  const stageOptions: FilterOption<ProjectStage>[] = [
    { value: "IDEA", label: t("search.filters.groups.stage.options.idea") },
    { value: "TEAM_BUILDING", label: t("search.filters.groups.stage.options.teamBuilding") },
    { value: "DEVELOPMENT", label: t("search.filters.groups.stage.options.development") },
    { value: "LAUNCHED", label: t("search.filters.groups.stage.options.launched") },
  ];

  const handleStageChange = (stages: ProjectStage[]) => {
    setSelectedStages(stages);

    onChange({
      stages,
      tags: selectedTags,
    });
  };

  const handleTagsChange = (tags: string[]) => {
    setSelectedTags(tags);

    onChange({
      stages: selectedStages,
      tags,
    });
  };

  const handleReset = () => {
    setSelectedStages([]);
    setSelectedTags([]);
    setSelectedSkills([]);
    setSelectedRoles([]);

    if (mode === "USERS") {
      onChange({ skills: [], roles: [] });
    } else {
      onChange({
        stages: [],
        tags: [],
      });
    }
  };

  return (
    <Card>
      <div className="flex justify-between items-center mb-4">
        <h2 className="font-semibold text-subheading text-text-primary flex items-center gap-2">
          <SlidersHorizontal size={20} className="text-primary" />
          {t("search.filters.title")}
        </h2>

        <button
          onClick={handleReset}
          className="text-sm text-primary hover:text-primary-hover hover:underline"
        >
          {t("search.filters.reset")}
        </button>
      </div>

      {mode === "PROJECTS" ? (
        <>
          <FilterGroup
            title={t("search.filters.groups.stage.title")}
            options={stageOptions}
            value={selectedStages}
            onChange={handleStageChange}
          />

          <hr className="border-border my-4" />

          <FilterGroup
            title={t("search.filters.groups.tags.title")}
            options={tagsOptions}
            value={selectedTags}
            onChange={handleTagsChange}
          />
        </>
      ) : (
        <>
          <FilterGroup
            title={t("search.filters.groups.role.title")}
            options={[
              {
                value: "ADMIN",
                label: t("search.filters.groups.role.options.admins"),
              },
              {
                value: "USER",
                label: t("search.filters.groups.role.options.users"),
              },
            ]}
            value={selectedRoles}
            onChange={(roles) => {
              setSelectedRoles(roles);
              onChange({ skills: selectedSkills, roles });
            }}
          />

          <hr className="border-border my-4" />

          <FilterGroup
            title={t("search.filters.groups.skills.title")}
            options={skillsOptions}
            value={selectedSkills}
            onChange={(skills) => {
              setSelectedSkills(skills);
              onChange({
                skills,
                roles: selectedRoles,
              });
            }}
          />
        </>
      )}
    </Card>
  );
}

export default FiltersCard;