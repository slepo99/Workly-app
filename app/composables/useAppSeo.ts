import type { MaybeRefOrGetter } from "vue";

interface AppSeoOptions {
  title: MaybeRefOrGetter<string>;
  description: MaybeRefOrGetter<string>;
  indexable?: boolean;
}

export function useAppSeo({
  title: titleSource,
  description: descriptionSource,
  indexable = false,
}: AppSeoOptions) {
  const { locale } = useI18n();
  const title = computed(() => toValue(titleSource));
  const description = computed(() => toValue(descriptionSource));
  const robots = indexable ? "index, follow" : "noindex, nofollow";

  useSeoMeta({
    title,
    description,
    robots,
    ogTitle: title,
    ogDescription: description,
    ogType: "website",
    ogSiteName: "Workly",
    ogLocale: computed(() => (locale.value === "uk" ? "uk_UA" : "en_US")),
    twitterCard: "summary",
  });

  useHead({
    htmlAttrs: {
      lang: computed(() => locale.value),
    },
  });
}
