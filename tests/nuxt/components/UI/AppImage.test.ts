import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import AppImage from "~/components/UI/AppImage.vue";

const UIconStub = {
  props: ["name"],
  template: '<span class="icon-stub" :data-name="name" />',
};

describe("AppImage", () => {
  const mountComponent = (props = {}) =>
    mount(AppImage, {
      props,
      global: {
        stubs: {
          UIcon: UIconStub,
        },
      },
    });

  it("renders an image when src is provided", () => {
    const wrapper = mountComponent({
      src: "/images/avatar.png",
      alt: "User avatar",
    });

    const image = wrapper.find("img");

    expect(image.exists()).toBe(true);
    expect(image.attributes("src")).toBe("/images/avatar.png");
    expect(image.attributes("alt")).toBe("User avatar");
    expect(wrapper.find("div").exists()).toBe(false);
  });

  it("renders placeholder when src is not provided", () => {
    const wrapper = mountComponent();

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find("div").exists()).toBe(true);
    expect(wrapper.find(".icon-stub").exists()).toBe(true);
  });

  it("renders placeholder when src is null", () => {
    const wrapper = mountComponent({
      src: null,
    });

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find("div").exists()).toBe(true);
  });

  it("uses default props", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".icon-stub").attributes("data-name")).toBe(
      "i-lucide-image",
    );

    expect(wrapper.find("div").classes()).toContain("h-12");
    expect(wrapper.find("div").classes()).toContain("w-12");
    expect(wrapper.find("div").classes()).toContain("rounded-full");

    expect(wrapper.find(".icon-stub").classes()).toContain("h-6");
    expect(wrapper.find(".icon-stub").classes()).toContain("w-6");
  });

  it("uses custom image and placeholder sizes", () => {
    const wrapper = mountComponent({
      src: "/images/avatar.png",
      imageSize: "h-20 w-20",
    });

    expect(wrapper.find("img").classes()).toContain("h-20");
    expect(wrapper.find("img").classes()).toContain("w-20");

    const placeholder = mountComponent({
      placeholderSize: "h-16 w-16",
    });

    expect(placeholder.find("div").classes()).toContain("h-16");
    expect(placeholder.find("div").classes()).toContain("w-16");
  });

  it("uses custom alt text", () => {
    const wrapper = mountComponent({
      src: "/images/avatar.png",
      alt: "Project image",
    });

    expect(wrapper.find("img").attributes("alt")).toBe("Project image");
  });

  it.each([
    ["circle", "rounded-full"],
    ["rounded", "rounded-xl"],
    ["square", "rounded-none"],
  ])("uses %s shape for image and placeholder", (shape, expectedClass) => {
    const image = mountComponent({
      src: "/images/avatar.png",
      shape,
    });

    const placeholder = mountComponent({
      shape,
    });

    expect(image.find("img").classes()).toContain(expectedClass);
    expect(placeholder.find("div").classes()).toContain(expectedClass);
  });

  it("uses custom fallback icon and icon size", () => {
    const wrapper = mountComponent({
      fallbackIcon: "i-lucide-user",
      iconSize: "h-8 w-8",
    });

    const icon = wrapper.find(".icon-stub");

    expect(icon.attributes("data-name")).toBe("i-lucide-user");
    expect(icon.classes()).toContain("h-8");
    expect(icon.classes()).toContain("w-8");
  });
});
