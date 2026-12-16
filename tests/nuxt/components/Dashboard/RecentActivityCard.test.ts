import { ref } from "vue";
import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import RecentActivityCard from "~/components/Dashboard/RecentActivityCard.vue";

const mocks = vi.hoisted(() => ({
  onRemoveTask: vi.fn(),
  triggerTaskRemove: vi.fn(),
  isTaskRemoveModalOpen: null as { value: boolean } | null,
  isTaskRemoving: null as { value: boolean } | null,
  navigateTo: vi.fn(),
}));

vi.mock("~/composables/components/dashboard/useRecentActivityCard", () => ({
  useRecentActivityCard: () => ({
    onRemoveTask: mocks.onRemoveTask,
    triggerTaskRemove: mocks.triggerTaskRemove,
    isTaskRemoveModalOpen: mocks.isTaskRemoveModalOpen,
    isTaskRemoving: mocks.isTaskRemoving,
  }),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

mockNuxtImport("navigateTo", () => mocks.navigateTo);

const UCardStub = defineComponent({
  template: `
    <div class="card-stub">
      <header class="card-header">
        <slot name="header" />
      </header>
      <main class="card-body">
        <slot />
      </main>
    </div>
  `,
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

const UButtonStub = defineComponent({
  props: {
    icon: String,
    label: String,
    ariaLabel: String,
    loading: Boolean,
    disabled: Boolean,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :data-label="label"
      :data-icon="icon"
      :aria-label="ariaLabel"
      :data-loading="String(loading)"
      :disabled="disabled"
      @click="$emit('click')"
    >
      {{ label }}
    </button>
  `,
});

const DashboardTaskCardStub = defineComponent({
  props: {
    task: {
      type: Object,
      required: true,
    },
  },
  emits: ["delete-task"],
  template: `
    <div class="task-card-stub" :data-task-id="task.id">
      <span>{{ task.title }}</span>
      <button
        class="delete-task"
        @click="$emit('delete-task', task.id)"
      >
        Delete
      </button>
    </div>
  `,
});

const UModalStub = defineComponent({
  props: {
    open: Boolean,
    title: String,
    description: String,
    dismissible: Boolean,
  },
  emits: ["update:open"],
  setup(_, { emit }) {
    const closeModal = () => emit("update:open", false);

    return { closeModal };
  },
  template: `
    <div
      class="modal-stub"
      :data-open="String(open)"
      :data-dismissible="String(dismissible)"
    >
      <slot name="body" :close="closeModal" />
    </div>
  `,
});

describe("RecentActivityCard", () => {
  const createTask = (overrides: Partial<TasksModel> = {}): TasksModel => ({
    id: "task-1",
    projectId: "project-1",
    title: "Complete dashboard",
    description: "Finish dashboard implementation",
    status: "pending",
    startDate: null,
    endDate: null,
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    assignees: [],
    ...overrides,
  });

  const mountComponent = (tasks: TasksModel[] = []) =>
    mount(RecentActivityCard, {
      props: {
        tasks,
      },
      global: {
        stubs: {
          UCard: UCardStub,
          UIcon: UIconStub,
          UButton: UButtonStub,
          UModal: UModalStub,
          DashboardTaskCard: DashboardTaskCardStub,
        },
      },
    });

  beforeEach(() => {
    mocks.onRemoveTask.mockReset();
    mocks.triggerTaskRemove.mockReset();
    mocks.navigateTo.mockReset();

    mocks.isTaskRemoveModalOpen = ref(false);
    mocks.isTaskRemoving = ref(false);

    mocks.triggerTaskRemove.mockImplementation(() => {
      mocks.isTaskRemoveModalOpen!.value = true;
    });
  });

  it("renders card title", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("dashboard.taskActivity.title");
  });

  it("renders empty state when there are no tasks", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("dashboard.taskActivity.empty");
    expect(wrapper.find(".task-card-stub").exists()).toBe(false);
    expect(wrapper.find(".modal-stub").exists()).toBe(false);
  });

  it("renders all provided tasks", () => {
    const wrapper = mountComponent([
      createTask(),
      createTask({
        id: "task-2",
        title: "Fix authentication",
      }),
    ]);

    expect(wrapper.findAll(".task-card-stub")).toHaveLength(2);
    expect(wrapper.text()).toContain("Complete dashboard");
    expect(wrapper.text()).toContain("Fix authentication");
  });

  it("passes the selected task ID to triggerTaskRemove", async () => {
    const wrapper = mountComponent([createTask()]);

    await wrapper.find(".delete-task").trigger("click");

    expect(mocks.triggerTaskRemove).toHaveBeenCalledWith("task-1");
  });

  it("opens remove modal after selecting a task", async () => {
    const wrapper = mountComponent([createTask()]);

    await wrapper.find(".delete-task").trigger("click");

    expect(wrapper.find(".modal-stub").exists()).toBe(true);
    expect(wrapper.find(".modal-stub").attributes("data-open")).toBe("true");
  });

  it("calls onRemoveTask when confirmation button is clicked", async () => {
    const wrapper = mountComponent([createTask()]);

    await wrapper.find(".delete-task").trigger("click");

    const confirmButton = wrapper.find(
      '[data-label="dashboard.taskActivity.removeDialog.confirm"]',
    );

    await confirmButton.trigger("click");

    expect(mocks.onRemoveTask).toHaveBeenCalledTimes(1);
  });

  it("closes modal when cancel button is clicked", async () => {
    const wrapper = mountComponent([createTask()]);

    await wrapper.find(".delete-task").trigger("click");

    const cancelButton = wrapper.find(
      '[data-label="dashboard.taskActivity.removeDialog.cancel"]',
    );

    await cancelButton.trigger("click");

    expect(mocks.isTaskRemoveModalOpen!.value).toBe(false);
  });

  it("disables modal dismissal and cancel button while removing task", () => {
    mocks.isTaskRemoving = ref(true);

    const wrapper = mountComponent([createTask()]);

    expect(wrapper.find(".modal-stub").attributes("data-dismissible")).toBe(
      "false",
    );

    const cancelButton = wrapper.find(
      '[data-label="dashboard.taskActivity.removeDialog.cancel"]',
    );

    const confirmButton = wrapper.find(
      '[data-label="dashboard.taskActivity.removeDialog.confirm"]',
    );

    expect(cancelButton.attributes("disabled")).toBeDefined();
    expect(confirmButton.attributes("data-loading")).toBe("true");
  });

  it("navigates to tasks when header button is clicked", async () => {
    const wrapper = mountComponent();

    await wrapper.find(".card-header button").trigger("click");

    expect(mocks.navigateTo).toHaveBeenCalledWith("/tasks");
  });
});
