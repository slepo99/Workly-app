import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import UpcomingMeetingCard from "~/components/Dashboard/UpcomingMeetingCard.vue";
import { formatDateRange } from "~/utils/date";

const mocks = vi.hoisted(() => ({
  locale: "en" as string,
  navigateTo: vi.fn(),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
    locale: mocks.locale,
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
      <footer class="card-footer">
        <slot name="footer" />
      </footer>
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
    ariaLabel: String,
    to: String,
    target: String,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :data-icon="icon"
      :aria-label="ariaLabel"
      :data-to="to"
      :data-target="target"
      @click="$emit('click')"
    >
      <slot />
    </button>
  `,
});

const UAvatarGroupStub = defineComponent({
  props: {
    max: Number,
  },
  template: '<div class="avatar-group-stub"><slot /></div>',
});

const UAvatarStub = defineComponent({
  props: {
    src: String,
    alt: String,
  },
  template: `
    <span
      class="avatar-stub"
      :data-src="src"
      :data-alt="alt"
    />
  `,
});

describe("UpcomingMeetingCard", () => {
  const createMeeting = (
    overrides: Partial<MeetingModel> = {},
  ): MeetingModel => ({
    id: "meeting-1",
    projectId: "project-1",
    projectName: "Workly",
    createdBy: "user-1",
    title: "Weekly planning",
    description: "Discuss the progress of the project",
    meetingUrl: "https://meet.example.com/meeting-1",
    startAt: "2025-03-10T09:00:00.000Z",
    endAt: "2025-03-10T10:00:00.000Z",
    status: "scheduled",
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    assignees: [],
    projectImage: "",
    ...overrides,
  });

  const mountComponent = (meeting: MeetingModel | null = null) =>
    mount(UpcomingMeetingCard, {
      props: {
        meeting,
      },
      global: {
        stubs: {
          UCard: UCardStub,
          UIcon: UIconStub,
          UButton: UButtonStub,
          UAvatarGroup: UAvatarGroupStub,
          UAvatar: UAvatarStub,
        },
      },
    });

  beforeEach(() => {
    mocks.locale = "en";
    mocks.navigateTo.mockReset();
  });

  it("renders card title", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("dashboard.upcomingMeeting.title");
  });

  it("renders empty state when meeting is null", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("dashboard.upcomingMeeting.empty");
    expect(wrapper.find(".avatar-group-stub").exists()).toBe(false);
    expect(wrapper.text()).not.toContain("dashboard.upcomingMeeting.joinCall");
  });

  it("renders meeting title and description", () => {
    const wrapper = mountComponent(createMeeting());

    expect(wrapper.text()).toContain("Weekly planning");
    expect(wrapper.text()).toContain("Discuss the progress of the project");
  });

  it("formats meeting date range using English locale", () => {
    const meeting = createMeeting();
    const wrapper = mountComponent(meeting);

    const expected = formatDateRange(meeting.startAt, meeting.endAt, "en-US");

    expect(wrapper.text()).toContain(expected);
  });

  it("uses Ukrainian locale when selected", () => {
    mocks.locale = "uk";

    const meeting = createMeeting();
    const wrapper = mountComponent(meeting);

    const expected = formatDateRange(meeting.startAt, meeting.endAt, "uk-UA");

    expect(wrapper.text()).toContain(expected);
  });

  it("navigates to meetings when header button is clicked", async () => {
    const wrapper = mountComponent(createMeeting());

    await wrapper
      .find('[aria-label="dashboard.upcomingMeeting.viewDetails"]')
      .trigger("click");

    expect(mocks.navigateTo).toHaveBeenCalledWith("/meetings");
  });

  it("navigates to meetings when details button is clicked", async () => {
    const wrapper = mountComponent(createMeeting());

    const detailsButton = wrapper
      .findAll(".button-stub")
      .find((button) =>
        button.text().includes("dashboard.upcomingMeeting.viewDetails"),
      );

    expect(detailsButton).toBeDefined();

    await detailsButton!.trigger("click");

    expect(mocks.navigateTo).toHaveBeenCalledWith("/meetings");
  });

  it("renders join call button with meeting URL", () => {
    const meeting = createMeeting();
    const wrapper = mountComponent(meeting);

    const joinButton = wrapper
      .findAll(".button-stub")
      .find((button) =>
        button.text().includes("dashboard.upcomingMeeting.joinCall"),
      );

    expect(joinButton).toBeDefined();
    expect(joinButton!.attributes("data-to")).toBe(meeting.meetingUrl);
    expect(joinButton!.attributes("data-target")).toBe("_blank");
  });

  it("renders six participant avatars", () => {
    const wrapper = mountComponent(createMeeting());

    const avatars = wrapper.findAll(".avatar-stub");

    expect(avatars).toHaveLength(6);

    avatars.forEach((avatar) => {
      expect(avatar.attributes("data-src")).toBe(
        "https://github.com/benjamincanac.png",
      );
      expect(avatar.attributes("data-alt")).toBe(
        "dashboard.upcomingMeeting.participantAlt",
      );
    });
  });
});
