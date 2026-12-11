import { useProjectStore } from "~/stores/project";

export function useProjectMembers(projectId: Ref<string>) {
  const projectStore = useProjectStore();
  const toast = useToast();
  const { t } = useI18n();

  const { updateMemberRole, deleteProjectMember } = useProjectMembersApi();

  const isMmeberUpdating = ref(false);
  const isMemberRemoving = ref(false);
  const isMmeberRemoveModalOpen = ref(false);

  const currentMemberId = ref("");

  async function onLoadProjectMembers() {
    try {
      await callOnce(
        `project-members-${projectId.value}`,
        async () => {
          await projectStore.loadProjectMembers(projectId.value);
        },
        { mode: "navigation" },
      );
    } catch (error) {
      console.error("Failed to load project members:", error);

      toast.add({
        title: t("project.toast.error"),
        description: t("project.members.toast.loadFailed"),
        color: "error",
      });
    }
  }

  async function reloadProjectMembers() {
    try {
      await projectStore.loadProjectMembers(projectId.value);
    } catch (error) {
      console.error("Error loading project members:", error);

      toast.add({
        title: t("project.members.toast.refreshFailed"),
        color: "warning",
      });
    }
  }

  async function onUpdateMemberRole(data: {
    projectId: string;
    userId: string;
    role: string;
  }) {
    isMmeberUpdating.value = true;

    try {
      await updateMemberRole(data.projectId, data.userId, data.role);
    } catch (error) {
      console.error("Error updating member role:", error);

      toast.add({
        title: t("project.members.toast.updateRoleFailed"),
        color: "error",
      });

      return;
    } finally {
      isMmeberUpdating.value = false;
    }

    await reloadProjectMembers();
  }

  async function onRemoveProjectMember() {
    isMemberRemoving.value = true;

    try {
      await deleteProjectMember(currentMemberId.value);
    } catch (error: unknown) {
      console.error("Error removing member:", error);

      toast.add({
        title: t("project.members.toast.removeFailed"),
        description: error instanceof Error ? error.message : undefined,
        color: "error",
      });

      return;
    } finally {
      isMemberRemoving.value = false;
    }

    currentMemberId.value = "";
    isMmeberRemoveModalOpen.value = false;

    await reloadProjectMembers();
  }

  function triggerMemberRemove(id: string) {
    currentMemberId.value = id;
    isMmeberRemoveModalOpen.value = true;
  }

  return {
    onLoadProjectMembers,
    reloadProjectMembers,
    onUpdateMemberRole,
    onRemoveProjectMember,
    triggerMemberRemove,
    isMmeberUpdating,
    isMemberRemoving,
    isMmeberRemoveModalOpen,
  };
}
