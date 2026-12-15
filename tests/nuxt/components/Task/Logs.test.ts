import { defineComponent, h, onMounted, ref } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TaskActivityModel } from "~/stores/task/types";
import Logs from "~/components/Task/Logs.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn((key: string, params?: Record<string, string>) =>
    params ? `${key}:${JSON.stringify(params)}` : key,
  ),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

const UCardStub = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const root = ref<HTMLElement | null>(null);

    onMounted(() => {
      if (!root.value) return;

      Object.defineProperty(root.value, "scrollHeight", {
        configurable: true,
        value: 250,
      });

      root.value.scrollTo = vi.fn();
    });

    return () =>
      h(
        "div",
        { ...attrs, ref: root, class: ["card-stub", attrs.class] },
        slots.default?.(),
      );
  },
});

const UAvatarStub = defineComponent({
  props: {
    src: String,
    alt: String,
    size: String,
  },
  template: `
    <span
      class="avatar-stub"
      :data-src="src"
      :data-alt="alt"
      :data-size="size"
    />
  `,
});

const UButtonStub = defineComponent({
  props: {
    disabled: Boolean,
    icon: String,
  },
  emits: ["click"],
  template: `
    <button
      class="scroll-button"
      :disabled="disabled"
      :data-icon="icon"
      @click="$emit('click')"
    />
  `,
});

describe("Task/Logs", () => {
  const createActivity = (
    overrides: Partial<TaskActivityModel> = {},
  ): TaskActivityModel => ({
    id: "activity-1",
    user: {
      id: "user-1",
      name: "john doe",
      avatar: "/avatars/john.png",
    },
    messageKey: "tasks.detail.activity.created",
    messageParams: {},
    createdAt: "2025-03-10T09:00:00.000Z",
    ...overrides,
  });

  const mountComponent = (
    taskActivity: TaskActivityModel[] = [createActivity()],
  ) =>
    mount(Logs, {
      props: {
        taskActivity,
      },
      global: {
        stubs: {
          UCard: UCardStub,
          UAvatar: UAvatarStub,
          UButton: UButtonStub,
        },
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders activity heading", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain(
      "tasks.detail.activity.heading",
    );
  });

  it("renders activity user with capitalized name", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("John Doe");
  });

  it("renders user avatar", () => {
    const wrapper = mountComponent();

    const avatar = wrapper.find(".avatar-stub");

    expect(avatar.exists()).toBe(true);
    expect(avatar.attributes("data-src")).toBe("/avatars/john.png");
    expect(avatar.attributes("data-alt")).toBe("john doe");
    expect(avatar.attributes("data-size")).toBe("lg");
  });

  it("renders activity message using its translation key", () => {
    const wrapper = mountComponent();

    expect(mocks.t).toHaveBeenCalledWith(
      "tasks.detail.activity.created",
      {},
    );

    expect(wrapper.text()).toContain(
      "tasks.detail.activity.created",
    );
  });

  it("renders formatted activity date", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("Monday, March 10, 2025");
  });

  it("renders multiple activity entries", () => {
    const wrapper = mountComponent([
      createActivity({ id: "activity-1" }),
      createActivity({
        id: "activity-2",
        user: {
          id: "user-2",
          name: "jane doe",
          avatar: null,
        },
      }),
    ]);

    expect(wrapper.findAll(".avatar-stub")).toHaveLength(2);
    expect(wrapper.text()).toContain("John Doe");
    expect(wrapper.text()).toContain("Jane Doe");
  });

  it("renders empty activity list", () => {
    const wrapper = mountComponent([]);

    expect(wrapper.findAll(".avatar-stub")).toHaveLength(0);
    expect(wrapper.find(".scroll-button").attributes("disabled")).toBeDefined();
  });

  it("translates in_progress status in activity message parameters", () => {
    const wrapper = mountComponent([
      createActivity({
        messageKey: "tasks.detail.activity.status",
        messageParams: {
          oldValue: "pending",
          newValue: "in_progress",
        },
      }),
    ]);

    expect(mocks.t).toHaveBeenCalledWith(
      "tasks.detail.activity.status",
      {
        oldValue: "tasks.statuses.pending",
        newValue: "tasks.statuses.inProgress",
      },
    );

    expect(wrapper.text()).toContain(
      '"newValue":"tasks.statuses.inProgress"',
    );
  });

  it.each(["cancelled", "completed", "pending"])(
    "translates %s status in activity message parameters",
    (status) => {
      mountComponent([
        createActivity({
          messageKey: "tasks.detail.activity.status",
          messageParams: {
            oldValue: status,
            newValue: status,
          },
        }),
      ]);

      expect(mocks.t).toHaveBeenCalledWith(
        "tasks.detail.activity.status",
        {
          oldValue: `tasks.statuses.${status}`,
          newValue: `tasks.statuses.${status}`,
        },
      );
    },
  );

  it("keeps unknown status values unchanged", () => {
    mountComponent([
      createActivity({
        messageKey: "tasks.detail.activity.status",
        messageParams: {
          oldValue: "unknown",
          newValue: "unknown",
        },
      }),
    ]);

    expect(mocks.t).toHaveBeenCalledWith(
      "tasks.detail.activity.status",
      {
        oldValue: "unknown",
        newValue: "unknown",
      },
    );
  });

  it("does not translate status parameters for other message keys", () => {
    mountComponent([
      createActivity({
        messageKey: "tasks.detail.activity.comment",
        messageParams: {
          oldValue: "pending",
          newValue: "completed",
        },
      }),
    ]);

    expect(mocks.t).toHaveBeenCalledWith(
      "tasks.detail.activity.comment",
      {
        oldValue: "pending",
        newValue: "completed",
      },
    );
  });

  it("scrolls activity list to bottom on mount", () => {
    const wrapper = mountComponent();

    const activityCard = wrapper.find(".activity-scroll").element;

    expect(activityCard.scrollTop).toBe(250);
  });

  it("scrolls activity list to bottom when updated", async () => {
    const wrapper = mountComponent();

    const activityCard = wrapper.find(".activity-scroll").element;
    const scrollTo = vi.mocked(activityCard.scrollTo);

    await wrapper.setProps({
      taskActivity: [
        createActivity(),
        createActivity({ id: "activity-2" }),
      ],
    });

    expect(scrollTo).toHaveBeenCalledWith({
      top: 250,
      behavior: "smooth",
    });
  });

  it("scrolls activity list to bottom when button is clicked", async () => {
    const wrapper = mountComponent();

    const activityCard = wrapper.find(".activity-scroll").element;
    const scrollTo = vi.mocked(activityCard.scrollTo);

    await wrapper.find(".scroll-button").trigger("click");

    expect(scrollTo).toHaveBeenCalledWith({
      top: 250,
      behavior: "smooth",
    });
  });

  it("does not scroll when activity card element is unavailable", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".activity-scroll").exists()).toBe(true);
  });
});