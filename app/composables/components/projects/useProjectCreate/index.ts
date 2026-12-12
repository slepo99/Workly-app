import { PROJECT_STATUSES } from "~/constants/projectStatuses";
import type { ProjectStatus } from "~/constants/projectStatuses";
import { createProjectFormSchema } from "~/shared/schemas/project.schema";
import { useI18n, useProjectsApi, useToast } from "#imports";
import { useProjectsStore } from "~/stores/projects";
import type { EditProjectFormModel } from "../../project/useProjectEdit";

export function useProjectCreate(isOpen: Ref<boolean>) {
  const projectsStore = useProjectsStore();
  const { t } = useI18n();

  const isSaving = ref(false);
  const toast = useToast();

  function resetForm() {
    form.name = "";
    form.description = "";
    form.status = PROJECT_STATUSES.ACTIVE as ProjectStatus;
    form.image = null;
  }

  const form = reactive<EditProjectFormModel>({
    name: "",
    description: "",
    status: PROJECT_STATUSES.ACTIVE as ProjectStatus,
    image: null,
  });

  const schema = computed(() => createProjectFormSchema(t));

  async function saveProject() {
    if (isSaving.value) return;

    const { createProject } = useProjectsApi();
    const { uploadFile, deleteFile } = useUploadsApi();

    let imagePath: string | null = null;
    let imageUrl: string | null = null;

    isSaving.value = true;

    try {
      if (form.image) {
        const uploadedImage = await uploadFile(form.image);

        imageUrl = uploadedImage.url;
        imagePath = uploadedImage.path;
      }

      await createProject({
        name: form.name,
        description: form.description,
        status: form.status,
        image: imageUrl,
      });
    } catch (error) {
      if (imagePath) {
        await deleteFile(imagePath).catch((deleteError) => {
          console.error("Failed to delete uploaded image:", deleteError);
        });
      }

      console.error("Failed to create project:", error);

      toast.add({
        title: t("projects.toast.createFailed"),
        description: t("projects.toast.tryAgain"),
        color: "error",
      });

      return;
    } finally {
      isSaving.value = false;
    }

    isOpen.value = false;

    toast.add({
      title: t("projects.toast.created"),
      description: t("projects.toast.createSuccess"),
      color: "success",
    });

    try {
      await projectsStore.loadProjects();
    } catch (error) {
      console.error("Failed to refresh projects:", error);

      toast.add({
        title: t("projects.toast.refreshFailed"),
        color: "warning",
      });
    }
  }

  return {
    resetForm,
    saveProject,
    isSaving,
    form,
    schema,
  };
}
