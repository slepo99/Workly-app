import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ChatInput from "~/components/UI/ChatInput.vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

const UTextareaStub = defineComponent({
  props: {
    modelValue: { type: String, default: "" },
    placeholder: String,
    rows: Number,
    maxrows: Number,
    autoresize: Boolean,
    disabled: Boolean,
  },
  emits: ["update:modelValue", "keydown"],
  template: `
    <textarea
      :value="modelValue"
      :placeholder="placeholder"
      :rows="rows"
      :disabled="disabled"
      :data-maxrows="maxrows"
      :data-autoresize="autoresize"
      @input="$emit('update:modelValue', $event.target.value)"
      @keydown="$emit('keydown', $event)"
    />
  `,
});

const UButtonStub = defineComponent({
  props: {
    icon: String,
    disabled: Boolean,
    color: String,
    variant: String,
    ui: Object,
  },
  emits: ["click"],
  template: `
    <button
      type="button"
      :disabled="disabled"
      :data-icon="icon"
      @click="$emit('click', $event)"
    />
  `,
});

describe("ChatInput", () => {
  mockNuxtImport("useI18n", () => {
    return () => ({
      t: (key: string) => key,
    });
  });
  const mountComponent = (isLoading = false) =>
    mount(ChatInput, {
      props: {
        isLoading,
      },
      global: {
        stubs: {
          UTextarea: UTextareaStub,
          UButton: UButtonStub,
        },
      },
    });

  it("renders textarea and send button", () => {
    const wrapper = mountComponent();

    expect(wrapper.find("textarea").exists()).toBe(true);
    expect(wrapper.find("button").exists()).toBe(true);
  });

  it("configures textarea correctly", () => {
    const wrapper = mountComponent();
    const textarea = wrapper.find("textarea");

    expect(textarea.attributes("rows")).toBe("1");
    expect(textarea.attributes("data-maxrows")).toBe("4");
    expect(textarea.attributes("data-autoresize")).toBe("true");
    expect(textarea.attributes("disabled")).toBeUndefined();
  });

  it("uses send icon by default", () => {
    const wrapper = mountComponent();

    expect(wrapper.find("button").attributes("data-icon")).toBe(
      "i-lucide-send",
    );
  });

  it("sends trimmed comment on button click", async () => {
    const wrapper = mountComponent();

    await wrapper.find("textarea").setValue("  Hello world  ");
    await wrapper.find("button").trigger("click");

    expect(wrapper.emitted("send")).toEqual([["Hello world"]]);
  });

  it("clears textarea after sending comment", async () => {
    const wrapper = mountComponent();
    const textarea = wrapper.find("textarea");

    await textarea.setValue("Hello world");
    await wrapper.find("button").trigger("click");

    expect((textarea.element as HTMLTextAreaElement).value).toBe("");
  });

  it("does not send an empty comment", async () => {
    const wrapper = mountComponent();

    await wrapper.find("button").trigger("click");

    expect(wrapper.emitted("send")).toBeUndefined();
  });

  it("does not send a comment containing only whitespace", async () => {
    const wrapper = mountComponent();
    const textarea = wrapper.find("textarea");

    await textarea.setValue("   ");

    await wrapper.find("button").trigger("click");

    expect(wrapper.emitted("send")).toBeUndefined();
    expect((textarea.element as HTMLTextAreaElement).value).toBe("   ");
  });

  it("sends comment on Enter key", async () => {
    const wrapper = mountComponent();

    await wrapper.find("textarea").setValue("Comment from Enter");
    await wrapper.find("textarea").trigger("keydown.enter");

    expect(wrapper.emitted("send")).toEqual([["Comment from Enter"]]);
  });

  it("does not send comment on Enter when loading", async () => {
    const wrapper = mountComponent(true);

    expect(wrapper.find("textarea").attributes("disabled")).toBeDefined();
    expect(wrapper.find("button").attributes("disabled")).toBeDefined();

    expect(wrapper.find("button").attributes("data-icon")).toBe(
      "i-lucide-loader-circle",
    );
  });
});
