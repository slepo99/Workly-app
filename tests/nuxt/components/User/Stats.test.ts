import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import type { UserPersonalStatsModel } from "~/composables/api/useUsersApi/types";
import UserStats from "~/components/User/Stats.vue";

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

const UISmallStatStub = defineComponent({
  template: `
    <div class="small-stat-stub">
      <div class="stat-icon">
        <slot name="icon" />
      </div>
      <div class="stat-title">
        <slot name="title" />
      </div>
      <div class="stat-value">
        <slot name="value" />
      </div>
    </div>
  `,
});

describe("User/Stats", () => {
  const stats: UserPersonalStatsModel = {
    activeTasks: 5,
    completedTasks: 12,
    pendingTasks: 3,
    proejctsCount: 4,
    totalTasks: 20,
    tasksCompletitionRate: 60,
  };

  const mountComponent = (
    userStats: UserPersonalStatsModel = stats,
  ) =>
    mount(UserStats, {
      props: {
        stats: userStats,
      },
      global: {
        stubs: {
          UIcon: UIconStub,
          UISmallStat: UISmallStatStub,
        },
      },
    });

  it("renders six statistics", () => {
    const wrapper = mountComponent();

    expect(wrapper.findAll(".small-stat-stub")).toHaveLength(6);
  });

  it("renders active tasks statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[0];

    expect(stat.find(".stat-title").text()).toBe(
      "users.detail.stats.activeTasks",
    );
    expect(stat.find(".stat-value").text()).toBe("5");
  });

  it("renders completed tasks statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[1];

    expect(stat.find(".stat-title").text()).toBe(
      "users.detail.stats.completed",
    );
    expect(stat.find(".stat-value").text()).toBe("12");
  });

  it("renders pending tasks statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[2];

    expect(stat.find(".stat-title").text()).toBe(
      "users.detail.stats.pending",
    );
    expect(stat.find(".stat-value").text()).toBe("3");
  });

  it("renders projects count statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[3];

    expect(stat.find(".stat-title").text()).toBe(
      "users.detail.stats.projects",
    );
    expect(stat.find(".stat-value").text()).toBe("4");
  });

  it("renders total tasks statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[4];

    expect(stat.find(".stat-title").text()).toBe(
      "users.detail.stats.tasks",
    );
    expect(stat.find(".stat-value").text()).toBe("20");
  });

  it("renders task completion rate statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[5];

    expect(stat.find(".stat-title").text()).toBe(
      "users.detail.stats.completionRate",
    );
    expect(stat.find(".stat-value").text()).toBe("60");
  });

  it("renders expected icons for every statistic", () => {
    const wrapper = mountComponent();

    expect(
      wrapper.findAll(".icon-stub").map((icon) =>
        icon.attributes("data-name"),
      ),
    ).toEqual([
      "i-lucide-clipboard-list",
      "i-lucide-square-check",
      "i-lucide-clipboard-clock",
      "i-lucide-folder-kanban",
      "i-lucide-sticky-notes",
      "i-lucide-percent",
    ]);
  });

  it("renders zero values correctly", () => {
    const wrapper = mountComponent({
      activeTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      proejctsCount: 0,
      totalTasks: 0,
      tasksCompletitionRate: 0,
    });

    const values = wrapper
      .findAll(".stat-value")
      .map((element) => element.text());

    expect(values).toEqual(["0", "0", "0", "0", "0", "0"]);
  });
});