import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import { type ProjectStatus } from "~/constants/projectStatuses";
import { createProjectFormSchema } from "~/shared/schemas/project.schema";

interface ProjectEditCallbacks {
  onUpdated?: () => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

// move interface to separeted file
export interface EditProjectFormModel {
  name: string;
  description: string;
  status: ProjectStatus;
  image: File | null;
}
export function useProjectEdit(
  project: Ref<ProjectModel>,
  callbacks?: ProjectEditCallbacks,
) {
  const isOpen = ref(false);
  const isSaving = ref(false);
  const isImageRemoved = ref(false);
  const toast = useToast();
  const { t } = useI18n();

  const form = reactive<EditProjectFormModel>({
    name: project.value.name,
    description: project.value.description,
    status: project.value.status as ProjectStatus,
    image: null,
  });

  function resetForm() {
    form.name = project.value.name;
    form.description = project.value.description;
    form.status = project.value.status as ProjectStatus;
    form.image = null;
    isImageRemoved.value = false;
  }

  async function saveProject() {
    if (isSaving.value) return;

    const { updateProject } = useProjectsApi();
    const { uploadFile, deleteFile } = useUploadsApi();

    const projectId = project.value.id;
    let uploadedImagePath: string | null = null;

    isSaving.value = true;

    try {
      let imageUrl: string | null = project.value.image;

      if (form.image) {
        const uploadedImage = await uploadFile(form.image);

        imageUrl = uploadedImage.url;
        uploadedImagePath = uploadedImage.path;
      } else if (isImageRemoved.value) {
        imageUrl = null;
      }

      await updateProject(projectId, {
        name: form.name,
        description: form.description,
        status: form.status,
        image: imageUrl,
      });
    } catch (error) {
      if (uploadedImagePath) {
        await deleteFile(uploadedImagePath).catch((deleteError) => {
          console.error("Failed to delete uploaded image:", deleteError);
        });
      }

      console.error("Failed to update project:", error);

      toast.add({
        title: t("project.edit.toast.failed"),
        description: t("project.edit.toast.tryAgain"),
        color: "error",
      });

      return;
    } finally {
      isSaving.value = false;
    }

    isOpen.value = false;

    toast.add({
      title: t("project.edit.toast.updated"),
      description: t("project.edit.toast.success"),
      color: "success",
    });
    callbacks?.onUpdated?.();
  }

  const schema = computed(() => createProjectFormSchema(t, "project.edit"));

  return {
    isOpen,
    isSaving,
    isImageRemoved,
    form,
    resetForm,
    saveProject,
    schema,
  };
}
