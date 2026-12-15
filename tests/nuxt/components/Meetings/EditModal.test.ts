import { reactive, ref } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import EditModal from "~/components/Meetings/EditModal.vue";

const mocks = vi.hoisted(() => ({
  useMeetingsEdit: vi.fn(),

  meetingStatuses: [
    { label: "Scheduled", value: "scheduled" },
    { label: "Cancelled", value: "cancelled" },
  ],

  members: [
    { label: "John", value: "user-1" },
    { label: "Jane", value: "user-2" },
  ],
}));

vi.mock("~/composables/components/meetings/useMeetingsEdit", () => ({
  useMeetingsEdit: mocks.useMeetingsEdit,
}));

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getMeetingStatuses: mocks.meetingStatuses,
  }),
}));

vi.mock("~/stores/meetings", () => ({
  useMeetingsStore: () => ({
    getMembersForSelect: mocks.members,
  }),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

const UModalStub = {
  props: {
    open: Boolean,
    title: String,
    dismissible: Boolean,
  },
  emits: ["update:open", "enter"],
  template: `
    <div
      class="modal-stub"
      :data-open="String(open)"
      :data-dismissible="String(dismissible)"
      :data-title="title"
    >
      <slot />

      <div class="modal-body">
        <slot name="body" />
      </div>

      <button
        class="enter-button"
        @click="$emit('enter')"
      >
        Enter
      </button>

      <button
        class="close-button"
        @click="$emit('update:open', false)"
      >
        Close
      </button>
    </div>
  `,
};

const MeetingsEditFormStub = {
  props: {
    form: Object,
    schema: Object,
    meetingDates: Object,
    selectStatusItems: Array,
    selectMembersItems: Array,
    isSaving: Boolean,
  },
  emits: [
    "update:meetingDates",
    "editMeeting",
    "closeModal",
  ],
  template: `
    <div
      class="edit-form-stub"
      :data-saving="String(isSaving)"
    >
      <button
        class="edit-meeting-button"
        @click="$emit('editMeeting')"
      >
        Save
      </button>

      <button
        class="close-form-button"
        @click="$emit('closeModal')"
      >
        Cancel
      </button>

      <button
        class="update-dates-button"
        @click="$emit('update:meetingDates', {
          start: '2025-03-15T09:00:00.000Z',
          end: '2025-03-15T10:00:00.000Z'
        })"
      >
        Update dates
      </button>
    </div>
  `,
};

describe("Meetings/EditModal", () => {
  const createMeeting = (
    overrides: Partial<MeetingModel> = {},
  ): MeetingModel => ({
    id: "meeting-1",
    projectId: "project-1",
    projectName: "Workly",
    createdBy: "user-1",
    title: "Weekly planning",
    description: "Discuss project progress",
    meetingUrl: "https://meet.example.com/weekly",
    startAt: "2025-03-10T09:00:00.000Z",
    endAt: "2025-03-10T10:00:00.000Z",
    status: "scheduled",
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    assignees: [
      {
        id: "user-1",
        name: "John",
        avatar: null,
      },
    ],
    projectImage: "",
    ...overrides,
  });

  const createComposableState = (
    meeting: MeetingModel,
    isSaving = false,
  ) => ({
    form: reactive({
      title: meeting.title,
      description: meeting.description,
      meetingUrl: meeting.meetingUrl,
      status: meeting.status,
      assigneeIds: ["user-1"],
    }),

    meetingDates: ref({
      start: meeting.startAt,
      end: meeting.endAt,
    }),

    isSaving: ref(isSaving),
    onEnterForm: vi.fn(),
    editMeeting: vi.fn(),
  });

  const mountComponent = (
    meeting = createMeeting(),
    options: {
      open?: boolean;
      isSaving?: boolean;
    } = {},
  ) => {
    const state = createComposableState(
      meeting,
      options.isSaving ?? false,
    );

    let composableArgs: any[] = [];

    mocks.useMeetingsEdit.mockImplementation((...args: any[]) => {
      composableArgs = args;
      return state;
    });

    const wrapper = mount(EditModal, {
      props: {
        meeting,
        open: options.open ?? true,
      },
      global: {
        stubs: {
          UModal: UModalStub,
          MeetingsEditForm: MeetingsEditFormStub,
        },
      },
    });

    return {
      wrapper,
      state,
      meeting,
      getComposableArgs: () => composableArgs,
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders modal with translated title", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find(".modal-stub").attributes("data-title")).toBe(
      "meetings.form.editTitle",
    );
  });

  it("passes open state to UModal", () => {
    const closed = mountComponent(createMeeting(), {
      open: false,
    });

    const opened = mountComponent(createMeeting(), {
      open: true,
    });

    expect(closed.wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "false",
    );

    expect(opened.wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "true",
    );
  });

  it("passes meeting reference and open state to useMeetingsEdit", () => {
    const meeting = createMeeting();

    const { getComposableArgs } = mountComponent(meeting, {
      open: true,
    });

    const [meetingRef, isOpenRef, callbacks] = getComposableArgs();

    expect(meetingRef.value).toEqual(meeting);
    expect(isOpenRef.value).toBe(true);
    expect(callbacks.onUpdated).toEqual(expect.any(Function));
  });

  it("keeps meeting reference reactive when meeting prop changes", async () => {
    const { wrapper, getComposableArgs } = mountComponent();

    const updatedMeeting = createMeeting({
      id: "meeting-2",
      title: "Updated meeting",
    });

    await wrapper.setProps({
      meeting: updatedMeeting,
    });

    const [meetingRef] = getComposableArgs();

    expect(meetingRef.value).toEqual(updatedMeeting);
  });

  it("renders MeetingsEditForm inside modal body", () => {
    const { wrapper } = mountComponent();

    expect(
      wrapper.find(".modal-body .edit-form-stub").exists(),
    ).toBe(true);
  });

  it("passes form data and schema to MeetingsEditForm", () => {
    const { wrapper, state } = mountComponent();

    const form = wrapper.findComponent(MeetingsEditFormStub);

    expect(form.props("form")).toBe(state.form);
    expect(form.props("schema")).toBeDefined();
  });

  it("passes meeting statuses to MeetingsEditForm", () => {
    const { wrapper } = mountComponent();

    const form = wrapper.findComponent(MeetingsEditFormStub);

    expect(form.props("selectStatusItems")).toEqual(
      mocks.meetingStatuses,
    );
  });

  it("passes members to MeetingsEditForm", () => {
    const { wrapper } = mountComponent();

    const form = wrapper.findComponent(MeetingsEditFormStub);

    expect(form.props("selectMembersItems")).toEqual(mocks.members);
  });

  it("passes meeting dates to MeetingsEditForm", () => {
    const meeting = createMeeting();
    const { wrapper } = mountComponent(meeting);

    const form = wrapper.findComponent(MeetingsEditFormStub);

    expect(form.props("meetingDates")).toEqual({
      start: meeting.startAt,
      end: meeting.endAt,
    });
  });

  it("passes saving state to MeetingsEditForm", () => {
    const { wrapper } = mountComponent(createMeeting(), {
      isSaving: true,
    });

    const form = wrapper.findComponent(MeetingsEditFormStub);

    expect(form.props("isSaving")).toBe(true);
  });

  it("disables modal dismissal while saving", () => {
    const { wrapper } = mountComponent(createMeeting(), {
      isSaving: true,
    });

    expect(wrapper.find(".modal-stub").attributes("data-dismissible")).toBe(
      "false",
    );
  });

  it("allows modal dismissal when not saving", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find(".modal-stub").attributes("data-dismissible")).toBe(
      "true",
    );
  });

  it("calls onEnterForm when modal is entered", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".enter-button").trigger("click");

    expect(state.onEnterForm).toHaveBeenCalledTimes(1);
  });

  it("calls editMeeting when form emits editMeeting", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".edit-meeting-button").trigger("click");

    expect(state.editMeeting).toHaveBeenCalledTimes(1);
  });

  it("closes modal when form emits closeModal", async () => {
    const { wrapper } = mountComponent();

    await wrapper.find(".close-form-button").trigger("click");

    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("forwards modal open updates to the parent", async () => {
    const { wrapper } = mountComponent();

    await wrapper.find(".close-button").trigger("click");

    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("updates meeting dates when form emits update:meetingDates", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".update-dates-button").trigger("click");

    expect(state.meetingDates.value).toEqual({
      start: "2025-03-15T09:00:00.000Z",
      end: "2025-03-15T10:00:00.000Z",
    });
  });

  it("emits updated when useMeetingsEdit invokes onUpdated callback", () => {
    const { wrapper, getComposableArgs } = mountComponent();

    const [, , callbacks] = getComposableArgs();

    callbacks.onUpdated();

    expect(wrapper.emitted("updated")).toHaveLength(1);
  });
});