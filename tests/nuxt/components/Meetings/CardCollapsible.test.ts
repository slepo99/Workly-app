import { computed, defineComponent, ref } from "vue";
import { mount, flushPromises } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";
import { formatDateRange } from "~/utils/date";
import CardCollapsible from "~/components/Meetings/CardCollapsible.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn((key: string) => key),
  navigateTo: vi.fn(),
  getMeetingStatusLabel: vi.fn(
    (status: string) => `status:${status}`,
  ),
  useCardCollapsible: vi.fn(),
  useClipboard: vi.fn(),
  copy: vi.fn(),
  onRemoveMeeting: vi.fn(),
  authStore: {
    user: null as null | { id: string },
  },
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
    locale: ref("en"),
  });
});

mockNuxtImport("useStatuses", () => {
  return () => ({
    getMeetingStatusLabel: mocks.getMeetingStatusLabel,
  });
});

mockNuxtImport("navigateTo", () => mocks.navigateTo);

vi.mock("~/composables/components/meetings/useCardCollapsible", () => ({
  useCardCollapsible: mocks.useCardCollapsible,
}));

vi.mock("~/stores/auth", () => ({
  useAuthStore: () => mocks.authStore,
}));

vi.mock("@vueuse/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@vueuse/core")>();

  return {
    ...actual,
    useClipboard: mocks.useClipboard,
  };
});

const UCollapsibleStub = defineComponent({
  props: {
    open: Boolean,
  },
  emits: ["update:open"],
  template: `
    <div class="collapsible-stub" :data-open="open">
      <slot />
      <slot name="content" />
    </div>
  `,
});

const UIIndicatorStub = defineComponent({
  props: {
    indicator: Boolean,
    tooltip: String,
  },
  template: `
    <span
      class="indicator-stub"
      :data-indicator="indicator"
      :data-tooltip="tooltip"
    />
  `,
});

const UBadgeStub = defineComponent({
  props: {
    color: String,
  },
  template: `
    <span class="badge-stub" :data-color="color">
      <slot />
    </span>
  `,
});

const UAvatarGroupStub = defineComponent({
  props: {
    max: [Number, String],
  },
  template: '<div class="avatar-group-stub"><slot /></div>',
});

const UAvatarStub = defineComponent({
  props: {
    src: String,
    alt: String,
    size: String,
  },
  emits: ["click"],
  template: `
    <button
      class="avatar-stub"
      :data-src="src"
      :data-alt="alt"
      :data-size="size"
      @click="$emit('click', $event)"
    />
  `,
});

const UButtonStub = defineComponent({
  inheritAttrs: false,
  props: {
    icon: String,
    label: String,
    color: String,
    variant: String,
    loading: Boolean,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      v-bind="$attrs"
      :data-icon="icon"
      :data-color="color"
      :data-loading="loading"
      @click="$emit('click', $event)"
    >
      {{ label }}
      <slot />
    </button>
  `,
});

const UModalStub = defineComponent({
  props: {
    open: Boolean,
  },
  emits: ["update:open"],
  template: `
    <div class="modal-stub" :data-open="open">
      <slot />
      <slot name="content" />
    </div>
  `,
});

const UTooltipStub = defineComponent({
  props: {
    open: Boolean,
    text: String,
  },
  emits: ["update:open"],
  template: `
    <div
      class="tooltip-stub"
      :data-open="open"
      :data-text="text"
    >
      <slot />
    </div>
  `,
});

const USeparatorStub = defineComponent({
  template: '<div class="separator-stub" />',
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

const UIAppImageStub = defineComponent({
  props: {
    src: String,
    alt: String,
    imageSize: String,
    placeholderSize: String,
    iconSize: String,
    shape: String,
    fallbackIcon: String,
  },
  template: `
    <span
      class="app-image-stub"
      :data-src="src"
      :data-alt="alt"
      :data-fallback-icon="fallbackIcon"
      :data-shape="shape"
    />
  `,
});

const MeetingsEditModalStub = defineComponent({
  props: {
    meeting: Object,
  },
  emits: ["updated"],
  template: `
    <div class="edit-modal-stub">
      <slot name="trigger" />
    </div>
  `,
});

describe("Meetings/CardCollapsible", () => {
  const createMeeting = (
    overrides: Partial<MeetingModel> = {},
  ): MeetingModel => ({
    id: "meeting-1",
    projectId: "project-1",
    projectName: "Workly",
    createdBy: "user-1",
    title: "Sprint planning",
    description: "Discuss current sprint",
    meetingUrl: "https://meet.example.com/room",
    startAt: "2026-12-20T10:00:00.000Z",
    endAt: "2026-12-20T11:00:00.000Z",
    status: MEETING_STATUSES.SCHEDULED,
    createdAt: "2026-12-15T10:00:00.000Z",
    updatedAt: "2026-12-15T10:00:00.000Z",
    assignees: [
      {
        id: "user-1",
        name: "john doe",
        avatar: "/avatars/john.png",
      },
      {
        id: "user-2",
        name: "jane doe",
        avatar: null,
      },
    ],
    projectImage: "/images/workly.png",
    ...overrides,
  });

  const mountComponent = (
    options: {
      meeting?: MeetingModel;
      authUserId?: string | null;
      copied?: boolean;
      deleting?: boolean;
    } = {},
  ) => {
    const meeting = options.meeting ?? createMeeting();
    const copied = ref(options.copied ?? false);
    const isDeleting = ref(options.deleting ?? false);
    const isDeleteModalOpen = ref(false);

    mocks.authStore.user =
      options.authUserId === undefined
        ? { id: "user-1" }
        : options.authUserId
          ? { id: options.authUserId }
          : null;

    mocks.copy.mockResolvedValue(undefined);

    mocks.useClipboard.mockReturnValue({
      copy: mocks.copy,
      copied,
    });

    let composableCallback: (() => void) | undefined;

    mocks.useCardCollapsible.mockImplementation(
      (
        meetingRef: { value: MeetingModel },
        onDeleted?: () => void,
      ) => {
        composableCallback = onDeleted;

        return {
          getMeetingCreator: computed(() =>
            meetingRef.value.assignees.find(
              (user) => user.id === meetingRef.value.createdBy,
            ),
          ),
          isDeleting,
          isDeleteModalOpen,
          onRemoveMeeting: mocks.onRemoveMeeting,
        };
      },
    );

    const wrapper = mount(CardCollapsible, {
      props: {
        meeting,
      },
      global: {
        stubs: {
          UCollapsible: UCollapsibleStub,
          UIIndicator: UIIndicatorStub,
          UBadge: UBadgeStub,
          UAvatarGroup: UAvatarGroupStub,
          UAvatar: UAvatarStub,
          UButton: UButtonStub,
          UModal: UModalStub,
          UTooltip: UTooltipStub,
          USeparator: USeparatorStub,
          UIcon: UIconStub,
          UIAppImage: UIAppImageStub,
          MeetingsEditModal: MeetingsEditModalStub,
        },
      },
    });

    return {
      wrapper,
      meeting,
      copied,
      isDeleting,
      isDeleteModalOpen,
      getComposableCallback: () => composableCallback,
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.getMeetingStatusLabel.mockImplementation(
      (status) => `status:${status}`,
    );

    mocks.onRemoveMeeting.mockReset();
  });

  it("renders meeting title and project name", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.text()).toContain("Sprint planning");
    expect(wrapper.text()).toContain("Workly");
  });

  it("renders formatted meeting date range", () => {
    const meeting = createMeeting();
    const { wrapper } = mountComponent({ meeting });

    expect(wrapper.text()).toContain(
      formatDateRange(meeting.startAt, meeting.endAt, "en-US"),
    );
  });

  it("renders upcoming indicator for a future meeting", () => {
    const meeting = createMeeting({
      endAt: new Date(Date.now() + 86400000).toISOString(),
    });

    const { wrapper } = mountComponent({ meeting });

    const indicator = wrapper.find(".indicator-stub");

    expect(indicator.attributes("data-indicator")).toBe("true");
    expect(indicator.attributes("data-tooltip")).toBe(
      "meetings.card.upcoming",
    );
  });

  it("renders overdue indicator for an expired meeting", () => {
    const meeting = createMeeting({
      endAt: new Date(Date.now() - 86400000).toISOString(),
    });

    const { wrapper } = mountComponent({ meeting });

    const indicator = wrapper.find(".indicator-stub");

    expect(indicator.attributes("data-indicator")).toBe("false");
    expect(indicator.attributes("data-tooltip")).toBe(
      "meetings.card.overdue",
    );
  });

  it("renders scheduled status with primary color", () => {
    const { wrapper } = mountComponent();

    const badge = wrapper.find(".badge-stub");

    expect(badge.text()).toBe("status:scheduled");
    expect(badge.attributes("data-color")).toBe("primary");

    expect(mocks.getMeetingStatusLabel).toHaveBeenCalledWith("scheduled");
  });

  it("renders cancelled status with error color", () => {
    const { wrapper } = mountComponent({
      meeting: createMeeting({
        status: MEETING_STATUSES.CANCELLED,
      }),
    });

    const badge = wrapper.find(".badge-stub");

    expect(badge.text()).toBe("status:cancelled");
    expect(badge.attributes("data-color")).toBe("error");
  });

  it("renders assignee avatars", () => {
    const { wrapper } = mountComponent();

    const avatars = wrapper.findAll(".avatar-stub");

    expect(avatars.length).toBeGreaterThanOrEqual(4);

    expect(avatars[0].attributes("data-src")).toBe(
      "/avatars/john.png",
    );
    expect(avatars[0].attributes("data-alt")).toBe("john doe");

    expect(avatars[1].attributes("data-src")).toBeUndefined();
    expect(avatars[1].attributes("data-alt")).toBe("jane doe");
  });

  it("renders edit and delete buttons for the meeting creator", () => {
    const { wrapper } = mountComponent({
      authUserId: "user-1",
    });

    expect(
      wrapper.find('[aria-label="meetings.card.edit"]').exists(),
    ).toBe(true);

    expect(
      wrapper.find('[aria-label="meetings.card.delete"]').exists(),
    ).toBe(true);
  });

  it("hides edit and delete buttons for another user", () => {
    const { wrapper } = mountComponent({
      authUserId: "user-2",
    });

    expect(
      wrapper.find('[aria-label="meetings.card.edit"]').exists(),
    ).toBe(false);

    expect(
      wrapper.find('[aria-label="meetings.card.delete"]').exists(),
    ).toBe(false);
  });

  it("hides edit and delete buttons when there is no authenticated user", () => {
    const { wrapper } = mountComponent({
      authUserId: null,
    });

    expect(
      wrapper.find('[aria-label="meetings.card.edit"]').exists(),
    ).toBe(false);

    expect(
      wrapper.find('[aria-label="meetings.card.delete"]').exists(),
    ).toBe(false);
  });

  it("emits meetingUpdated when edit modal emits updated", async () => {
    const { wrapper } = mountComponent();

    await wrapper
      .findComponent(MeetingsEditModalStub)
      .vm.$emit("updated");

    expect(wrapper.emitted("meetingUpdated")).toHaveLength(1);
  });

  it("passes meeting to MeetingsEditModal", () => {
    const meeting = createMeeting();
    const { wrapper } = mountComponent({ meeting });

    expect(
      wrapper.findComponent(MeetingsEditModalStub).props("meeting"),
    ).toEqual(meeting);
  });

  it("renders meeting creator", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.text()).toContain("John Doe");

    const creatorAvatar = wrapper
      .findAll(".avatar-stub")
      .find((avatar) => avatar.attributes("data-size") === "lg");

    expect(creatorAvatar).toBeDefined();
    expect(creatorAvatar!.attributes("data-src")).toBe(
      "/avatars/john.png",
    );
  });

  it("does not render creator section when creator is not an assignee", () => {
    const { wrapper } = mountComponent({
      meeting: createMeeting({
        createdBy: "user-3",
      }),
    });

    expect(wrapper.text()).not.toContain("meetings.card.creator");
  });

  it("navigates to creator profile when creator is clicked", async () => {
    const { wrapper } = mountComponent();

    const creator = wrapper
      .findAll(".group")
      .find((element) => element.text().includes("John Doe"));

    expect(creator).toBeDefined();

    await creator!.trigger("click");

    expect(mocks.navigateTo).toHaveBeenCalledWith("/users/user-1");
  });

  it("passes project image data to UIAppImage", () => {
    const { wrapper } = mountComponent();

    const image = wrapper.findComponent(UIAppImageStub);

    expect(image.props("src")).toBe("/images/workly.png");
    expect(image.props("alt")).toBe("meetings.card.projectImageAlt");
    expect(image.props("fallbackIcon")).toBe("i-lucide-image");
    expect(image.props("shape")).toBe("rounded");
  });

  it("navigates to project when project block is clicked", async () => {
    const { wrapper } = mountComponent();

    const project = wrapper
      .findAll(".group")
      .find((element) => element.text().includes("Workly"));

    expect(project).toBeDefined();

    await project!.trigger("click");

    expect(mocks.navigateTo).toHaveBeenCalledWith("/projects/project-1");
  });

  it("renders meeting description and URL", () => {
    const meeting = createMeeting();
    const { wrapper } = mountComponent({ meeting });

    expect(wrapper.text()).toContain("Discuss current sprint");
    expect(wrapper.text()).toContain(meeting.meetingUrl);

    expect(
      wrapper.find(`a[href="${meeting.meetingUrl}"]`).exists(),
    ).toBe(true);
  });

  it("opens delete modal when its open state is updated", async () => {
    const { wrapper, isDeleteModalOpen } = mountComponent();

    await wrapper
      .findComponent(UModalStub)
      .vm.$emit("update:open", true);

    expect(isDeleteModalOpen.value).toBe(true);
  });

  it("closes delete modal when cancel is clicked", async () => {
    const { wrapper, isDeleteModalOpen } = mountComponent();

    isDeleteModalOpen.value = true;
    await wrapper.vm.$nextTick();

    const cancelButton = wrapper
      .findAll("button")
      .find((button) => button.text() === "meetings.card.cancel");

    expect(cancelButton).toBeDefined();

    await cancelButton!.trigger("click");

    expect(isDeleteModalOpen.value).toBe(false);
  });

  it("calls onRemoveMeeting when delete is confirmed", async () => {
    const { wrapper } = mountComponent();

    const confirmButton = wrapper
      .findAll("button")
      .find((button) => button.text() === "meetings.card.confirmDelete");

    expect(confirmButton).toBeDefined();

    await confirmButton!.trigger("click");

    expect(mocks.onRemoveMeeting).toHaveBeenCalledOnce();
  });

  it("passes deleting state to confirm delete button", async () => {
    const { wrapper, isDeleting } = mountComponent({
      deleting: true,
    });

    const confirmButton = wrapper
      .findAll("button")
      .find((button) => button.text() === "meetings.card.confirmDelete");

    expect(confirmButton).toBeDefined();
    expect(confirmButton!.attributes("data-loading")).toBe("true");

    isDeleting.value = false;
    await wrapper.vm.$nextTick();

    expect(confirmButton!.attributes("data-loading")).toBe("false");
  });

  it("copies meeting URL when copy button is clicked", async () => {
    const meeting = createMeeting();
    const { wrapper } = mountComponent({ meeting });

    const copyButton = wrapper
      .findAllComponents(UButtonStub)
      .find(
        (button) =>
          button.attributes("aria-label") === "meetings.card.copyLink",
      );

    expect(copyButton).toBeDefined();

    await copyButton!.trigger("click");
    await flushPromises();

    expect(mocks.useClipboard).toHaveBeenCalled();
    expect(mocks.copy).toHaveBeenCalledWith(meeting.meetingUrl);

    expect(
      wrapper.findComponent(UTooltipStub).props("open"),
    ).toBe(true);
  });

  it("shows copied tooltip text when URL has been copied", () => {
    const { wrapper } = mountComponent({
      copied: true,
    });

    expect(
      wrapper.findComponent(UTooltipStub).props("text"),
    ).toBe("meetings.card.copied");
  });

  it("shows copy link tooltip text before copying", () => {
    const { wrapper } = mountComponent();

    expect(
      wrapper.findComponent(UTooltipStub).props("text"),
    ).toBe("meetings.card.copyLink");
  });

  it("emits meetingUpdated when useCardCollapsible invokes its callback", () => {
    const { wrapper, getComposableCallback } = mountComponent();

    expect(mocks.useCardCollapsible).toHaveBeenCalledOnce();

    const callback = getComposableCallback();

    expect(callback).toEqual(expect.any(Function));

    callback!();

    expect(wrapper.emitted("meetingUpdated")).toEqual([[]]);
  });
});