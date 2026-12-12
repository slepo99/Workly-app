import { useProjectStore } from "~/stores/project";

export function useProjectAddMembers(projectId: Ref<string>) {
  const projectStore = useProjectStore();
  const toast = useToast();
  const { t } = useI18n();

  const isLoading = ref(false);
  const isOpen = ref(false);
  const isSaving = ref(false);
  const selectedUsers = ref<string[]>([]);

  async function loadUsers() {
    isLoading.value = true;

    try {
      await projectStore.loadAvailableUsersForProject(projectId.value);
    } catch (e) {
      toast.add({
        title: t("project.toast.error"),
        description: t("project.members.toast.loadFailed"),
        color: "error",
      });
      console.error("Error loading users:", e);
    } finally {
      isLoading.value = false;
    }
  }

  const getUsersList = computed(() => {
    return projectStore.availableUsers.map((user) => ({
      label: user.name,
      value: user.id,
      email: user.email,
      avatar: {
        src: user.avatar ? user.avatar : "",
        alt: user.name,
        loading: "lazy" as const,
      },
    }));
  });

  async function addMembersToProject() {
    const { addProjectMember } = useProjectMembersApi();

    const data = {
      projectId: projectId.value,
      members: selectedUsers.value.map((userId) => {
        return {
          userId,
          role: "developer",
        };
      }),
    };

    isSaving.value = true;

    try {
      await addProjectMember(data);
      await projectStore.loadProjectMembers(projectId.value);
      toast.add({
        title: t("project.members.toast.added"),
        description: t("project.members.toast.addSuccess"),
        color: "success",
      });
      isOpen.value = false;
      selectedUsers.value = [];
    } catch (e) {
      toast.add({
        title: t("project.members.toast.addFailed"),
        description: t("project.members.toast.addFailedDescription"),
        color: "error",
      });
      console.error("Error adding members:", e);
    } finally {
      isSaving.value = false;
    }
  }

  return {
    addMembersToProject,
    getUsersList,
    isLoading,
    isOpen,
    loadUsers,
    isSaving,
    selectedUsers,
  };
}
