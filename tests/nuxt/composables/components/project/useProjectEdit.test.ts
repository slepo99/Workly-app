
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useProjectEdit } from "~/composables/components/project/useProjectEdit";
import { PROJECT_STATUSES } from "~/constants/projectStatuses";

import type { ProjectModel } from "~/composables/api/useProjectsApi/types";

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

function createProject(
  overrides: Partial<ProjectModel> = {},
): ProjectModel {
  return {
    id: "project-1",
    name: "Workly",
    description: "Project management platform",
    status: PROJECT_STATUSES.ACTIVE,
    createdAt: "2026-01-01T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    completionPercent: 50,
    tasksCount: 10,
    image: "https://example.com/project.png",
    ...overrides,
  };
}

describe("useProjectEdit", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.useToast.mockReturnValue({
      add: mocks.toastAdd,
    });

    mocks.useI18n.mockReturnValue({
      t: (key: string) => key,
    });
  });

  function setup() {
    const project = ref(createProject());

    const callbacks = {
      onUpdated: vi.fn(),
    };

    const composable = useProjectEdit(project, callbacks);

    return {
      ...composable,
      project,
      callbacks,
    };
  }

  describe("initial state", () => {
    it("initializes form using project data", () => {
      const {
        form,
        isOpen,
        isSaving,
        isImageRemoved,
      } = setup();

      expect(form).toEqual({
        name: "Workly",
        description: "Project management platform",
        status: PROJECT_STATUSES.ACTIVE,
        image: null,
      });

      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);
      expect(isImageRemoved.value).toBe(false);
    });
  });

  describe("schema", () => {
    it("validates project form fields", () => {
      const { form, schema } = setup();

      expect(schema.value.safeParse(form).success).toBe(true);

      form.name = "";

      expect(schema.value.safeParse(form).success).toBe(false);

      form.name = "Workly";
      form.description = "a".repeat(1001);

      expect(schema.value.safeParse(form).success).toBe(false);
    });
  });

  describe("resetForm", () => {
    it("restores form values from the current project", () => {
      const {
        form,
        project,
        resetForm,
        isImageRemoved,
      } = setup();

      form.name = "Updated project";
      form.description = "Updated description";
      form.status = PROJECT_STATUSES.COMPLETED;
      form.image = new File(["image"], "new-image.png", {
        type: "image/png",
      });

      isImageRemoved.value = true;

      project.value = createProject({
        name: "Another project",
        description: "Another description",
        status: PROJECT_STATUSES.ON_HOLD,
        image: "https://example.com/another.png",
      });

      resetForm();

      expect(form).toEqual({
        name: "Another project",
        description: "Another description",
        status: PROJECT_STATUSES.ON_HOLD,
        image: null,
      });

      expect(isImageRemoved.value).toBe(false);
    });
  });

  describe("saveProject", () => {
    it("updates project without uploading a new image", async () => {
      const {
        form,
        isOpen,
        isSaving,
        saveProject,
        callbacks,
      } = setup();

      form.name = "Updated Workly";
      form.description = "Updated description";

      const updateProject = vi.fn().mockResolvedValue(undefined);
      const uploadFile = vi.fn();
      const deleteFile = vi.fn();

      mocks.useProjectsApi.mockReturnValue({ updateProject });
      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      isOpen.value = true;

      await saveProject();

      expect(updateProject).toHaveBeenCalledWith("project-1", {
        name: "Updated Workly",
        description: "Updated description",
        status: PROJECT_STATUSES.ACTIVE,
        image: "https://example.com/project.png",
      });

      expect(uploadFile).not.toHaveBeenCalled();
      expect(deleteFile).not.toHaveBeenCalled();

      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "project.edit.toast.updated",
        description: "project.edit.toast.success",
        color: "success",
      });

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();
    });

    it("uploads a new image before updating the project", async () => {
      const {
        form,
        saveProject,
        isOpen,
        callbacks,
      } = setup();

      const file = new File(["image"], "new-image.png", {
        type: "image/png",
      });

      form.image = file;

      const uploadedImage = {
        url: "https://example.com/new-image.png",
        path: "uploads/new-image.png",
      };

      const uploadFile = vi.fn().mockResolvedValue(uploadedImage);
      const deleteFile = vi.fn();

      const updateProject = vi.fn().mockResolvedValue(undefined);

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      mocks.useProjectsApi.mockReturnValue({
        updateProject,
      });

      await saveProject();

      expect(uploadFile).toHaveBeenCalledWith(file);

      expect(updateProject).toHaveBeenCalledWith("project-1", {
        name: "Workly",
        description: "Project management platform",
        status: PROJECT_STATUSES.ACTIVE,
        image: uploadedImage.url,
      });

      expect(
        uploadFile.mock.invocationCallOrder[0],
      ).toBeLessThan(
        updateProject.mock.invocationCallOrder[0],
      );

      expect(deleteFile).not.toHaveBeenCalled();
      expect(isOpen.value).toBe(false);
      expect(callbacks.onUpdated).toHaveBeenCalledOnce();
    });

    it("removes project image when isImageRemoved is true", async () => {
      const {
        isImageRemoved,
        saveProject,
      } = setup();

      isImageRemoved.value = true;

      const updateProject = vi.fn().mockResolvedValue(undefined);
      const uploadFile = vi.fn();
      const deleteFile = vi.fn();

      mocks.useProjectsApi.mockReturnValue({ updateProject });
      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      await saveProject();

      expect(updateProject).toHaveBeenCalledWith("project-1", {
        name: "Workly",
        description: "Project management platform",
        status: PROJECT_STATUSES.ACTIVE,
        image: null,
      });

      expect(uploadFile).not.toHaveBeenCalled();
      expect(deleteFile).not.toHaveBeenCalled();
    });

    it("deletes uploaded image when project update fails", async () => {
      const {
        form,
        isOpen,
        isSaving,
        saveProject,
        callbacks,
      } = setup();

      const file = new File(["image"], "new-image.png", {
        type: "image/png",
      });

      form.image = file;

      const error = new Error("Failed to update project");

      const uploadFile = vi.fn().mockResolvedValue({
        url: "https://example.com/new-image.png",
        path: "uploads/new-image.png",
      });

      const deleteFile = vi.fn().mockResolvedValue(undefined);

      const updateProject = vi.fn().mockRejectedValue(error);

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      mocks.useProjectsApi.mockReturnValue({
        updateProject,
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      isOpen.value = true;

      await saveProject();

      expect(deleteFile).toHaveBeenCalledWith(
        "uploads/new-image.png",
      );

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "project.edit.toast.failed",
        description: "project.edit.toast.tryAgain",
        color: "error",
      });

      expect(consoleError).toHaveBeenCalledWith(
        "Failed to update project:",
        error,
      );

      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);
      expect(callbacks.onUpdated).not.toHaveBeenCalled();

      consoleError.mockRestore();
    });

    it("handles image upload failure without updating project", async () => {
      const {
        form,
        isOpen,
        isSaving,
        saveProject,
        callbacks,
      } = setup();

      form.image = new File(["image"], "new-image.png", {
        type: "image/png",
      });

      const error = new Error("Image upload failed");

      const uploadFile = vi.fn().mockRejectedValue(error);
      const deleteFile = vi.fn();
      const updateProject = vi.fn();

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      mocks.useProjectsApi.mockReturnValue({
        updateProject,
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      isOpen.value = true;

      await saveProject();

      expect(updateProject).not.toHaveBeenCalled();
      expect(deleteFile).not.toHaveBeenCalled();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "project.edit.toast.failed",
        description: "project.edit.toast.tryAgain",
        color: "error",
      });

      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);
      expect(callbacks.onUpdated).not.toHaveBeenCalled();

      consoleError.mockRestore();
    });

    it("prevents duplicate requests while saving", async () => {
      const {
        form,
        isSaving,
        saveProject,
      } = setup();

      form.name = "Updated Workly";

      let resolveRequest!: () => void;

      const updateProject = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useProjectsApi.mockReturnValue({
        updateProject,
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile: vi.fn(),
        deleteFile: vi.fn(),
      });

      const firstRequest = saveProject();

      expect(isSaving.value).toBe(true);

      await saveProject();

      expect(updateProject).toHaveBeenCalledOnce();

      resolveRequest();

      await firstRequest;

      expect(isSaving.value).toBe(false);
    });
  });
});
