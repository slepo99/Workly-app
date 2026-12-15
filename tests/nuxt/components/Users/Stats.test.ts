import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import type { UsersStatsModel } from "~/composables/api/useUsersApi/types";
import UsersStats from "~/components/Users/Stats.vue";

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

describe("Users/Stats", () => {
  const stats: UsersStatsModel = {
    totalUsers: 25,
    totalAdmins: 3,
    totalManagers: 7,
    totalWorkers: 15,
  };

  const mountComponent = (
    userStats: UsersStatsModel = stats,
  ) =>
    mount(UsersStats, {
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

  it("renders four statistics", () => {
    const wrapper = mountComponent();

    expect(wrapper.findAll(".small-stat-stub")).toHaveLength(4);
  });

  it("renders total users statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[0];

    expect(stat.find(".stat-title").text()).toBe("users.stats.totalUsers");
    expect(stat.find(".stat-value").text()).toBe("25");
  });

  it("renders admins statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[1];

    expect(stat.find(".stat-title").text()).toBe("users.stats.admins");
    expect(stat.find(".stat-value").text()).toBe("3");
  });

  it("renders managers statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[2];

    expect(stat.find(".stat-title").text()).toBe("users.stats.managers");
    expect(stat.find(".stat-value").text()).toBe("7");
  });

  it("renders workers statistic", () => {
    const wrapper = mountComponent();
    const stat = wrapper.findAll(".small-stat-stub")[3];

    expect(stat.find(".stat-title").text()).toBe("users.stats.workers");
    expect(stat.find(".stat-value").text()).toBe("15");
  });

  it("renders expected icons", () => {
    const wrapper = mountComponent();

    expect(
      wrapper.findAll(".icon-stub").map((icon) =>
        icon.attributes("data-name"),
      ),
    ).toEqual([
      "i-lucide-users",
      "i-lucide-crown",
      "i-lucide-user-round-pen",
      "i-lucide-user",
    ]);
  });

  it("renders zero values correctly", () => {
    const wrapper = mountComponent({
      totalUsers: 0,
      totalAdmins: 0,
      totalManagers: 0,
      totalWorkers: 0,
    });

    expect(
      wrapper.findAll(".stat-value").map((element) => element.text()),
    ).toEqual(["0", "0", "0", "0"]);
  });

  it("updates statistics when stats prop changes", async () => {
    const wrapper = mountComponent();

    await wrapper.setProps({
      stats: {
        totalUsers: 30,
        totalAdmins: 4,
        totalManagers: 8,
        totalWorkers: 18,
      },
    });

    expect(
      wrapper.findAll(".stat-value").map((element) => element.text()),
    ).toEqual(["30", "4", "8", "18"]);
  });
});