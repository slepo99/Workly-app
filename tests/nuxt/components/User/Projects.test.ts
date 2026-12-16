import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import UserProjects from "~/components/User/Projects.vue";

const ProjectsCardStub = defineComponent({
  props: {
    project: {
      type: Object,
      required: true,
    },
  },
  template: `
    <div class="project-card-stub">
      {{ project.name }}
    </div>
  `,
});

describe("User/Projects", () => {
  const createProject = (
    overrides: Partial<ProjectModel> = {},
  ): ProjectModel => ({
    id: "project-1",
    name: "Workly",
    description: "Project management application",
    status: "active",
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    completionPercent: 65,
    tasksCount: 12,
    image: "/images/workly.png",
    ...overrides,
  });

  const mountComponent = (projects: ProjectModel[] = [createProject()]) =>
    mount(UserProjects, {
      props: {
        projects,
      },
      global: {
        stubs: {
          ProjectsCard: ProjectsCardStub,
        },
      },
    });

  it("renders project cards", () => {
    const wrapper = mountComponent([
      createProject(),
      createProject({
        id: "project-2",
        name: "Another project",
      }),
    ]);

    expect(wrapper.findAll(".project-card-stub")).toHaveLength(2);
    expect(wrapper.text()).toContain("Workly");
    expect(wrapper.text()).toContain("Another project");
  });

  it("passes the correct project to each card", () => {
    const projects = [
      createProject(),
      createProject({
        id: "project-2",
        name: "Another project",
      }),
    ];

    const wrapper = mountComponent(projects);
    const cards = wrapper.findAllComponents(ProjectsCardStub);

    expect(cards[0].props("project")).toEqual(projects[0]);
    expect(cards[1].props("project")).toEqual(projects[1]);
  });

  it("renders an empty list when there are no projects", () => {
    const wrapper = mountComponent([]);

    expect(wrapper.findAll(".project-card-stub")).toHaveLength(0);
  });

  it("renders a single project", () => {
    const project = createProject();
    const wrapper = mountComponent([project]);

    expect(wrapper.findAllComponents(ProjectsCardStub)).toHaveLength(1);
    expect(wrapper.text()).toContain(project.name);
  });

  it("updates rendered cards when projects prop changes", async () => {
    const wrapper = mountComponent([createProject()]);

    expect(wrapper.findAll(".project-card-stub")).toHaveLength(1);

    await wrapper.setProps({
      projects: [
        createProject(),
        createProject({
          id: "project-2",
          name: "Another project",
        }),
      ],
    });

    expect(wrapper.findAll(".project-card-stub")).toHaveLength(2);
    expect(wrapper.text()).toContain("Another project");
  });
});
