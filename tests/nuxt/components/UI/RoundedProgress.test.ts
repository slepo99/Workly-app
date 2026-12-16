import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import RoundedProgress from "~/components/UI/RoundedProgress.vue";

describe("RoundedProgress", () => {
  it("renders with default dimensions", () => {
    const wrapper = mount(RoundedProgress, {
      props: {
        percent: 50,
      },
    });

    const svg = wrapper.find("svg");
    const circles = wrapper.findAll("circle");

    expect(svg.attributes("width")).toBe("80");
    expect(svg.attributes("height")).toBe("80");

    expect(circles[1].attributes("cx")).toBe("40");
    expect(circles[1].attributes("cy")).toBe("40");
    expect(circles[1].attributes("r")).toBe("39");
    expect(circles[1].attributes("stroke-width")).toBe("2");
  });

  it("uses custom size and stroke width", () => {
    const wrapper = mount(RoundedProgress, {
      props: {
        percent: 50,
        size: "120",
        strokeWidth: 4,
      },
    });

    const svg = wrapper.find("svg");
    const progressCircle = wrapper.findAll("circle")[1];

    expect(svg.attributes("width")).toBe("120");
    expect(svg.attributes("height")).toBe("120");

    expect(progressCircle.attributes("cx")).toBe("60");
    expect(progressCircle.attributes("cy")).toBe("60");
    expect(progressCircle.attributes("r")).toBe("58");
    expect(progressCircle.attributes("stroke-width")).toBe("4");
  });

  it("calculates progress offset for 50 percent", () => {
    const wrapper = mount(RoundedProgress, {
      props: {
        percent: 50,
      },
    });

    const progressCircle = wrapper.findAll("circle")[1];
    const circumference = 2 * Math.PI * 39;

    expect(Number(progressCircle.attributes("stroke-dashoffset"))).toBeCloseTo(
      circumference / 2,
    );
  });

  it("sets offset to full circumference for zero percent", () => {
    const wrapper = mount(RoundedProgress, {
      props: {
        percent: 0,
      },
    });

    const progressCircle = wrapper.findAll("circle")[1];
    const circumference = 2 * Math.PI * 39;

    expect(Number(progressCircle.attributes("stroke-dashoffset"))).toBeCloseTo(
      circumference,
    );
  });

  it("sets offset to zero for 100 percent", () => {
    const wrapper = mount(RoundedProgress, {
      props: {
        percent: 100,
      },
    });

    const progressCircle = wrapper.findAll("circle")[1];

    expect(Number(progressCircle.attributes("stroke-dashoffset"))).toBeCloseTo(
      0,
    );
  });

  it("clamps progress below zero", () => {
    const wrapper = mount(RoundedProgress, {
      props: {
        percent: -20,
      },
    });

    const progressCircle = wrapper.findAll("circle")[1];
    const circumference = 2 * Math.PI * 39;

    expect(Number(progressCircle.attributes("stroke-dashoffset"))).toBeCloseTo(
      circumference,
    );

    expect(progressCircle.classes()).toContain("text-error");
  });

  it("clamps progress above 100", () => {
    const wrapper = mount(RoundedProgress, {
      props: {
        percent: 150,
      },
    });

    const progressCircle = wrapper.findAll("circle")[1];

    expect(Number(progressCircle.attributes("stroke-dashoffset"))).toBeCloseTo(
      0,
    );

    expect(progressCircle.classes()).toContain("text-success");
  });

  it.each([
    [19, "text-error"],
    [20, "text-warning"],
    [39, "text-warning"],
    [40, "text-info"],
    [59, "text-info"],
    [60, "text-success"],
  ])("uses %s percent color correctly", (percent, expectedClass) => {
    const wrapper = mount(RoundedProgress, {
      props: {
        percent,
      },
    });

    const progressCircle = wrapper.findAll("circle")[1];

    expect(progressCircle.classes()).toContain(expectedClass);
  });
});
