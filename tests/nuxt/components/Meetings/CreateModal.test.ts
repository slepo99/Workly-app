import { defineComponent } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { mountSuspended, mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CreateModal from "~/components/Meetings/CreateModal.vue";

const mocks = vi.hoisted(() => ({
  loadAvailableProjects: vi.fn(),
  loadProjectMembers: vi.fn(),
  postMeeting: vi.fn(),
  toastAdd: vi.fn(),

  getMembersForSelect: [
    { label: "John", value: "user-1" },
    { label: "Jane", value: "user-2" },
  ],

  availableProjects: [
    { id: "project-1", name: "Workly" },
    { id: "project-2", name: "Another project" },
  ],

  meetingStatuses: [
    { label: "Scheduled", value: "scheduled" },
    { label: "Cancelled", value: "cancelled" },
  ],
}));

vi.mock("~/stores/meetings", () => ({
  useMeetingsStore: () => ({
    loadAvailableProjects: mocks.loadAvailableProjects,
    loadProjectMembers: mocks.loadProjectMembers,
    getMembersForSelect: mocks.getMembersForSelect,
    availableProjects: mocks.availableProjects,
  }),
}));

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getMeetingStatuses: mocks.meetingStatuses,
  }),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

mockNuxtImport("useToast", () => {
  return () => ({
    add: mocks.toastAdd,
  });
});

mockNuxtImport("useMeetingsApi", () => {
  return () => ({
    postMeeting: mocks.postMeeting,
  });
});

const UModalStub = defineComponent({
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
});

const MeetingsCreateFormStub = defineComponent({
  props: {
    form: Object,
    schema: Object,
    meetingDates: Object,
    selectStatusItems: Array,
    selectMembersItems: Array,
    selectAvailableProjects: Array,
    isSaving: Boolean,
  },
  emits: [
    "update:meetingDates",
    "projectChange",
    "closeModal",
    "createMeeting",
  ],
  template: `
    <div
      class="create-form-stub"
      :data-saving="String(isSaving)"
    >
      <button
        class="project-change-button"
        @click="$emit('projectChange', 'project-2')"
      >
        Change project
      </button>

      <button
        class="close-form-button"
        @click="$emit('closeModal')"
      >
        Cancel
      </button>

      <button
        class="create-meeting-button"
        @click="$emit('createMeeting')"
      >
        Create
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
});

describe("Meetings/CreateModal", () => {
  const mountComponent = async (open = false) =>
    mountSuspended(CreateModal, {
      props: {
        open,
      },
      slots: {
        trigger: '<button class="trigger-button">Create meeting</button>',
      },
      global: {
        stubs: {
          UModal: UModalStub,
          MeetingsCreateForm: MeetingsCreateFormStub,
        },
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.loadAvailableProjects.mockResolvedValue(undefined);
    mocks.loadProjectMembers.mockResolvedValue(undefined);
    mocks.postMeeting.mockResolvedValue(undefined);
  });

  it("renders modal with translated title", async () => {
    const wrapper = await mountComponent();

    expect(wrapper.find(".modal-stub").attributes("data-title")).toBe(
      "meetings.form.createTitle",
    );
  });

  it("passes initial open state to UModal", async () => {
    const closedWrapper = await mountComponent(false);
    const openWrapper = await mountComponent(true);

    expect(
      closedWrapper.find(".modal-stub").attributes("data-open"),
    ).toBe("false");

    expect(
      openWrapper.find(".modal-stub").attributes("data-open"),
    ).toBe("true");
  });

  it("renders trigger slot", async () => {
    const wrapper = await mountComponent();

    expect(wrapper.find(".trigger-button").text()).toBe("Create meeting");
  });

  it("loads available projects when component is mounted", async () => {
    await mountComponent();

    expect(mocks.loadAvailableProjects).toHaveBeenCalledTimes(1);
  });

  it("renders MeetingsCreateForm inside modal body", async () => {
    const wrapper = await mountComponent(true);

    expect(
      wrapper.find(".modal-body .create-form-stub").exists(),
    ).toBe(true);
  });

  it("passes form data and schema to MeetingsCreateForm", async () => {
    const wrapper = await mountComponent(true);

    const form = wrapper.findComponent(MeetingsCreateFormStub);

    expect(form.props("form")).toBeDefined();
    expect(form.props("schema")).toBeDefined();
  });

  it("passes meeting statuses to MeetingsCreateForm", async () => {
    const wrapper = await mountComponent(true);

    const form = wrapper.findComponent(MeetingsCreateFormStub);

    expect(form.props("selectStatusItems")).toEqual(
      mocks.meetingStatuses,
    );
  });

  it("passes available projects to MeetingsCreateForm", async () => {
    const wrapper = await mountComponent(true);

    const form = wrapper.findComponent(MeetingsCreateFormStub);

    expect(form.props("selectAvailableProjects")).toEqual(
      mocks.availableProjects,
    );
  });

  it("passes meeting members to MeetingsCreateForm", async () => {
    const wrapper = await mountComponent(true);

    const form = wrapper.findComponent(MeetingsCreateFormStub);

    expect(form.props("selectMembersItems")).toEqual(
      mocks.getMembersForSelect,
    );
  });

  it("passes meeting dates to MeetingsCreateForm", async () => {
    const wrapper = await mountComponent(true);

    const form = wrapper.findComponent(MeetingsCreateFormStub);

    expect(form.props("meetingDates")).toEqual({
      start: "",
      end: "",
    });
  });

  it("resets form when modal is entered", async () => {
    const wrapper = await mountComponent(true);

    const form = wrapper.findComponent(MeetingsCreateFormStub);
    const formState = form.props("form") as {
      title: string;
      description: string;
      projectId: string;
      assigneeIds: string[];
    };

    formState.title = "Previous meeting";
    formState.description = "Previous description";
    formState.projectId = "project-1";
    formState.assigneeIds = ["user-1"];

    await wrapper.find(".enter-button").trigger("click");

    expect(formState.title).toBe("");
    expect(formState.description).toBe("");
    expect(formState.projectId).toBe("");
    expect(formState.assigneeIds).toEqual([]);
  });

  it("loads project members when project changes", async () => {
    const wrapper = await mountComponent(true);

    const form = wrapper.findComponent(MeetingsCreateFormStub);
    const formState = form.props("form") as {
      assigneeIds: string[];
    };

    formState.assigneeIds = ["user-1"];

    await wrapper.find(".project-change-button").trigger("click");

    expect(mocks.loadProjectMembers).toHaveBeenCalledWith("project-2");
    expect(formState.assigneeIds).toEqual([]);
  });

  it("updates meeting dates when form emits update:meetingDates", async () => {
    const wrapper = await mountComponent(true);

    await wrapper.find(".update-dates-button").trigger("click");

    const form = wrapper.findComponent(MeetingsCreateFormStub);

    expect(form.props("meetingDates")).toEqual({
      start: "2025-03-15T09:00:00.000Z",
      end: "2025-03-15T10:00:00.000Z",
    });
  });

  it("closes modal when form emits closeModal", async () => {
    const wrapper = await mountComponent(true);

    await wrapper.find(".close-form-button").trigger("click");

    expect(wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "false",
    );
  });

  it("forwards modal open updates to the parent", async () => {
    const wrapper = await mountComponent(true);

    await wrapper.find(".close-button").trigger("click");

    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("calls postMeeting when form emits createMeeting", async () => {
    const wrapper = await mountComponent(true);

    const form = wrapper.findComponent(MeetingsCreateFormStub);
    const formState = form.props("form");

    await wrapper.find(".create-meeting-button").trigger("click");
    await flushPromises();

    expect(mocks.postMeeting).toHaveBeenCalledWith(formState);
  });

  it("closes modal and emits updated after successful creation", async () => {
    const wrapper = await mountComponent(true);

    await wrapper.find(".create-meeting-button").trigger("click");
    await flushPromises();

    expect(wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "false",
    );

    expect(wrapper.emitted("updated")).toHaveLength(1);

    expect(mocks.toastAdd).toHaveBeenCalledWith({
      title: "meetings.toast.created",
      description: "meetings.toast.createSuccess",
      color: "success",
    });
  });

  it("disables modal dismissal while meeting is being created", async () => {
    let resolvePostMeeting!: () => void;

    mocks.postMeeting.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolvePostMeeting = resolve;
        }),
    );

    const wrapper = await mountComponent(true);

    await wrapper.find(".create-meeting-button").trigger("click");

    await flushPromises();

    expect(wrapper.find(".modal-stub").attributes("data-dismissible")).toBe(
      "false",
    );

    expect(
      wrapper.findComponent(MeetingsCreateFormStub).props("isSaving"),
    ).toBe(true);

    resolvePostMeeting();
    await flushPromises();

    expect(wrapper.find(".modal-stub").attributes("data-dismissible")).toBe(
      "true",
    );

    expect(
      wrapper.findComponent(MeetingsCreateFormStub).props("isSaving"),
    ).toBe(false);
  });

  it("shows error toast when meeting creation fails", async () => {
    mocks.postMeeting.mockRejectedValue(new Error("Creation failed"));

    const wrapper = await mountComponent(true);

    await wrapper.find(".create-meeting-button").trigger("click");
    await flushPromises();

    expect(mocks.toastAdd).toHaveBeenCalledWith({
      title: "meetings.toast.error",
      description: "meetings.toast.createFailed",
      color: "error",
    });

    expect(wrapper.emitted("updated")).toBeUndefined();
  });
});