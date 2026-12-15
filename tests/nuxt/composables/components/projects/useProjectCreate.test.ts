
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useProjectCreate } from "~/composables/components/projects/useProjectCreate";
import { useProjectsStore } from "~/stores/projects";
import { PROJECT_STATUSES } from "~/constants/projectStatuses";

const mocks = vi.hoisted(() => ({
  useProjectsApi: vi.fn(),
  useUploadsApi: vi.fn(),
  useToast: vi.fn(),
  useI18n: vi.fn(),
  toastAdd: vi.fn(),
}));

mockNuxtImport("useProjectsApi", () => mocks.useProjectsApi);
mockNuxtImport("useUploadsApi", () => mocks.useUploadsApi);
mockNuxtImport("useToast", () => mocks.useToast);
mockNuxtImport("useI18n", () => mocks.useI18n);

describe("useProjectCreate", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();

    mocks.useToast.mockReturnValue({
      add: mocks.toastAdd,
    });

    mocks.useI18n.mockReturnValue({
      t: (key: string) => key,
    });
  });

  function setup() {
    const isOpen = ref(true);

    const projectsStore = useProjectsStore();

    const loadProjects = vi
      .spyOn(projectsStore, "loadProjects")
      .mockResolvedValue(undefined);

    const composable = useProjectCreate(isOpen);

    return {
      ...composable,
      isOpen,
      projectsStore,
      loadProjects,
    };
  }

  describe("initial state", () => {
    it("initializes form with default values", () => {
      const { form, isSaving } = setup();

      expect(form).toEqual({
        name: "",
        description: "",
        status: PROJECT_STATUSES.ACTIVE,
        image: null,
      });

      expect(isSaving.value).toBe(false);
    });
  });

  describe("schema", () => {
    it("validates required project fields", () => {
      const { form, schema } = setup();

      const invalidResult = schema.value.safeParse(form);

      expect(invalidResult.success).toBe(false);

      form.name = "Workly";
      form.description = "Project management platform";

      const validResult = schema.value.safeParse(form);

      expect(validResult.success).toBe(true);
    });
  });

  describe("resetForm", () => {
    it("resets form fields to their default values", () => {
      const { form, resetForm } = setup();

      form.name = "Workly";
      form.description = "Project description";
      form.status = PROJECT_STATUSES.COMPLETED;
      form.image = new File(["image"], "project.png", {
        type: "image/png",
      });

      resetForm();

      expect(form).toEqual({
        name: "",
        description: "",
        status: PROJECT_STATUSES.ACTIVE,
        image: null,
      });
    });
  });

  describe("saveProject", () => {
    it("creates a project without an image", async () => {
      const {
        form,
        isOpen,
        saveProject,
        isSaving,
        loadProjects,
      } = setup();

      form.name = "Workly";
      form.description = "Project management platform";

      const createProject = vi.fn().mockResolvedValue(undefined);
      const uploadFile = vi.fn();
      const deleteFile = vi.fn();

      mocks.useProjectsApi.mockReturnValue({
        createProject,
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      await saveProject();

      expect(createProject).toHaveBeenCalledWith({
        name: "Workly",
        description: "Project management platform",
        status: PROJECT_STATUSES.ACTIVE,
        image: null,
      });

      expect(uploadFile).not.toHaveBeenCalled();
      expect(deleteFile).not.toHaveBeenCalled();

      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "projects.toast.created",
        description: "projects.toast.createSuccess",
        color: "success",
      });

      expect(loadProjects).toHaveBeenCalledOnce();
    });

    it("uploads an image before creating a project", async () => {
      const {
        form,
        saveProject,
        isOpen,
        loadProjects,
      } = setup();

      const file = new File(["image"], "project.png", {
        type: "image/png",
      });

      form.name = "Workly";
      form.description = "Project management platform";
      form.image = file;

      const uploadedImage = {
        url: "https://example.com/project.png",
        path: "uploads/project.png",
      };

      const uploadFile = vi.fn().mockResolvedValue(uploadedImage);
      const deleteFile = vi.fn();
      const createProject = vi.fn().mockResolvedValue(undefined);

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      mocks.useProjectsApi.mockReturnValue({
        createProject,
      });

      await saveProject();

      expect(uploadFile).toHaveBeenCalledWith(file);

      expect(createProject).toHaveBeenCalledWith({
        name: "Workly",
        description: "Project management platform",
        status: PROJECT_STATUSES.ACTIVE,
        image: uploadedImage.url,
      });

      expect(deleteFile).not.toHaveBeenCalled();

      expect(isOpen.value).toBe(false);
      expect(loadProjects).toHaveBeenCalledOnce();
    });

    it("deletes the uploaded image when project creation fails", async () => {
      const {
        form,
        saveProject,
        isOpen,
        isSaving,
        loadProjects,
      } = setup();

      const file = new File(["image"], "project.png", {
        type: "image/png",
      });

      form.name = "Workly";
      form.image = file;

      const error = new Error("Failed to create project");

      const uploadFile = vi.fn().mockResolvedValue({
        url: "https://example.com/project.png",
        path: "uploads/project.png",
      });

      const deleteFile = vi.fn().mockResolvedValue(undefined);

      const createProject = vi.fn().mockRejectedValue(error);

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      mocks.useProjectsApi.mockReturnValue({
        createProject,
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await saveProject();

      expect(deleteFile).toHaveBeenCalledWith(
        "uploads/project.png",
      );

      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);

      expect(loadProjects).not.toHaveBeenCalled();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "projects.toast.createFailed",
        description: "projects.toast.tryAgain",
        color: "error",
      });

      expect(consoleError).toHaveBeenCalledWith(
        "Failed to create project:",
        error,
      );

      consoleError.mockRestore();
    });

    it("handles image upload failure without creating a project", async () => {
      const {
        form,
        saveProject,
        isOpen,
        isSaving,
        loadProjects,
      } = setup();

      form.name = "Workly";
      form.image = new File(["image"], "project.png", {
        type: "image/png",
      });

      const error = new Error("Upload failed");

      const uploadFile = vi.fn().mockRejectedValue(error);
      const deleteFile = vi.fn();
      const createProject = vi.fn();

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      mocks.useProjectsApi.mockReturnValue({
        createProject,
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await saveProject();

      expect(uploadFile).toHaveBeenCalledOnce();
      expect(createProject).not.toHaveBeenCalled();
      expect(deleteFile).not.toHaveBeenCalled();

      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);
      expect(loadProjects).not.toHaveBeenCalled();

      expect(consoleError).toHaveBeenCalledWith(
        "Failed to create project:",
        error,
      );

      consoleError.mockRestore();
    });

    it("shows a warning when refreshing projects fails", async () => {
      const {
        form,
        saveProject,
        isOpen,
        isSaving,
        loadProjects,
      } = setup();

      form.name = "Workly";

      const error = new Error("Failed to refresh projects");

      const createProject = vi.fn().mockResolvedValue(undefined);

      mocks.useProjectsApi.mockReturnValue({
        createProject,
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile: vi.fn(),
        deleteFile: vi.fn(),
      });

      loadProjects.mockRejectedValue(error);

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await saveProject();

      expect(createProject).toHaveBeenCalledOnce();

      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "projects.toast.created",
        description: "projects.toast.createSuccess",
        color: "success",
      });

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "projects.toast.refreshFailed",
        color: "warning",
      });

      expect(consoleError).toHaveBeenCalledWith(
        "Failed to refresh projects:",
        error,
      );

      consoleError.mockRestore();
    });

    it("prevents duplicate requests while saving", async () => {
      const {
        form,
        saveProject,
        isSaving,
      } = setup();

      form.name = "Workly";

      let resolveRequest!: () => void;

      const createProject = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useProjectsApi.mockReturnValue({
        createProject,
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile: vi.fn(),
        deleteFile: vi.fn(),
      });

      const firstRequest = saveProject();

      expect(isSaving.value).toBe(true);

      await saveProject();

      expect(createProject).toHaveBeenCalledOnce();

      resolveRequest();

      await firstRequest;

      expect(isSaving.value).toBe(false);
    });
  });
});
