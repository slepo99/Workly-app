import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import type { TaskCreateModel } from "~/composables/api/useTasksApi/types";
import { z } from "zod";
import { getFormattedMembersForSelect } from "~/stores/project/helpers";

interface CreateTaskCallbacks {
  onUpdated?: () => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

export function useTaskCreate(
  projectMembers: Ref<ProjectMemberModel[]>,
  project: Ref<ProjectModel>,
  isOpen: Ref<boolean>,
  callbacks?: CreateTaskCallbacks,
) {
  const toast = useToast();
  const { t } = useI18n();

  const isSaving = ref(false);

  const form = reactive<TaskCreateModel>({
    title: "",
    description: "",
    status: "in_progress",
    assigneeIds: [],
    endDate: "",
    startDate: "",
    projectId: project.value.id,
  });

  const memberItems = computed(() =>
    getFormattedMembersForSelect(projectMembers.value),
  );

  function resetForm() {
    form.title = "";
    form.description = "";
    form.status = "in_progress";
    form.assigneeIds = [];
    form.endDate = "";
    form.startDate = "";
  }

  async function createTask() {
    const { postTask } = useTasksApi();

    try {
      isSaving.value = true;
      await postTask(form);
      resetForm();
      isOpen.value = false;
      toast.add({
        title: t("tasks.toast.created"),
        description: t("tasks.toast.createSuccess"),
        color: "success",
      });
      callbacks?.onUpdated?.();
    } catch (error) {
      toast.add({
        title: t("tasks.toast.createFailed"),
        description: t("tasks.toast.createFailedDescription"),
        color: "error",
      });
      console.error("Error creating task:", error);
    } finally {
      isSaving.value = false;
    }
  }

  const taskDates = computed({
    get() {
      return {
        start: form.startDate,
        end: form.endDate,
      };
    },

    set(value) {
      form.startDate = value.start;
      form.endDate = value.end;
    },
  });

  const schema = computed(() => z.object({
    title: z.string().min(1, t("tasks.validation.titleRequired")),
    description: z.string().optional(),
    status: z.string().min(1, t("tasks.validation.statusRequired")),
    assigneeIds: z.array(z.string()),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    projectId: z.string(),
  }));

  return {
    memberItems,
    form,
    isSaving,
    resetForm,
    createTask,
    taskDates,
    schema,
  };
}
