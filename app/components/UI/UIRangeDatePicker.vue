<!-- <script setup lang="ts">
import {
  DateFormatter,
  getLocalTimeZone,
  parseDate,
  type DateValue,
} from "@internationalized/date";
import type { DateRange } from "reka-ui";
import { DATE_LOCALES } from "~/constants/locale";

type DateRangeModel = {
  start: string;
  end: string;
};

const modelValue = defineModel<DateRangeModel>({
  required: true,
});

const { locale, t } = useI18n();

const dateLocale = computed(() => {
  return DATE_LOCALES[locale.value as keyof typeof DATE_LOCALES];
});

const df = computed(
  () =>
    new DateFormatter(dateLocale.value, {
      dateStyle: "medium",
    }),
);

const tz = getLocalTimeZone();

function toISOString(value: DateValue) {
  return new Date(
    Date.UTC(value.year, value.month - 1, value.day),
  ).toISOString();
}

const calendarValue = computed<DateRange | undefined>(() => {
  const { start, end } = modelValue.value;

  if (!start && !end) {
    return undefined;
  }

  return {
    start: start ? parseDate(start.slice(0, 10)) : undefined,
    end: end ? parseDate(end.slice(0, 10)) : undefined,
  };
});

function onCalendarChange(value: DateRange | null | undefined) {
  modelValue.value = {
    start: value?.start ? toISOString(value.start) : "",
    end: value?.end ? toISOString(value.end) : "",
  };
}

const label = computed(() => {
  const start = calendarValue.value?.start;
  const end = calendarValue.value?.end;

  if (!start) {
    return t("UI.datePicker.placeholder");
  }

  if (!end) {
    return df.value.format(start.toDate(tz));
  }

  return `${df.value.format(start.toDate(tz))} - ${df.value.format(
    end.toDate(tz),
  )}`;
});
</script>

<template>
  <UPopover :content="{ align: 'center' }">
    <UButton color="neutral" variant="subtle" icon="i-lucide-calendar">
      {{ label }}
    </UButton>

    <template #content>
      <UCalendar
        :model-value="calendarValue"
        range
        class="p-2"
        @update:model-value="onCalendarChange"
      />
    </template>
  </UPopover>
</template> -->

<script setup lang="ts">
import {
  DateFormatter,
  getLocalTimeZone,
  parseDate,
  type DateValue,
} from "@internationalized/date";
import type { DateRange } from "reka-ui";
import { DATE_LOCALES } from "~/constants/locale";

type DateRangeModel = {
  start: string;
  end: string;
};

type Edge = "start" | "end";

const modelValue = defineModel<DateRangeModel>({
  required: true,
});

const { locale, t } = useI18n();

const dateLocale = computed(() => {
  return DATE_LOCALES[locale.value as keyof typeof DATE_LOCALES];
});

const df = computed(
  () =>
    new DateFormatter(dateLocale.value, {
      dateStyle: "medium",
    }),
);

const tz = getLocalTimeZone();

function pad(n: number) {
  return String(n).padStart(2, "0");
}

const hours = Array.from({ length: 24 }, (_, i) => pad(i));
const minutes = Array.from({ length: 60 }, (_, i) => pad(i));

function toISOString(value: DateValue, time: string) {
  const [h, m] = time.split(":").map(Number);

  return new Date(
    Date.UTC(value.year, value.month - 1, value.day, h, m),
  ).toISOString();
}

function getTime(value: string) {
  return value ? value.slice(11, 16) : "00:00";
}

const calendarValue = computed<DateRange | undefined>(() => {
  const { start, end } = modelValue.value;

  if (!start && !end) {
    return undefined;
  }

  return {
    start: start ? parseDate(start.slice(0, 10)) : undefined,
    end: end ? parseDate(end.slice(0, 10)) : undefined,
  };
});

// part: 0 - часы, 1 - минуты
function createTimePart(edge: Edge, part: 0 | 1) {
  return computed<string>({
    get: () => getTime(modelValue.value[edge]).split(":")[part] ?? "00",
    set: (value) => {
      const date = calendarValue.value?.[edge];

      if (!date || value == null) return;

      const parts = getTime(modelValue.value[edge]).split(":");
      parts[part] = value;

      modelValue.value = {
        ...modelValue.value,
        [edge]: toISOString(date, parts.join(":")),
      };
    },
  });
}

const startHour = createTimePart("start", 0);
const startMinute = createTimePart("start", 1);
const endHour = createTimePart("end", 0);
const endMinute = createTimePart("end", 1);

function onCalendarChange(value: DateRange | null | undefined) {
  modelValue.value = {
    start: value?.start
      ? toISOString(value.start, getTime(modelValue.value.start))
      : "",
    end: value?.end
      ? toISOString(value.end, getTime(modelValue.value.end))
      : "",
  };
}

function formatPoint(date: DateValue, edge: Edge) {
  return `${df.value.format(date.toDate(tz))} ${getTime(modelValue.value[edge])}`;
}

const label = computed(() => {
  const start = calendarValue.value?.start;
  const end = calendarValue.value?.end;

  if (!start) {
    return t("UI.datePicker.placeholder");
  }

  if (!end) {
    return formatPoint(start, "start");
  }

  return `${formatPoint(start, "start")} - ${formatPoint(end, "end")}`;
});
</script>

<template>
  <UPopover :content="{ align: 'center' }">
    <UButton color="neutral" variant="subtle" icon="i-lucide-calendar">
      {{ label }}
    </UButton>

    <template #content>
      <div class="p-2 space-y-3">
        <UCalendar
          :model-value="calendarValue"
          range
          @update:model-value="onCalendarChange"
        />

        <div class="grid grid-cols-2 gap-3 border-t border-default pt-3">
          <div class="space-y-1">
            <label class="text-sm text-muted">
              {{ t("UI.datePicker.startDate") }}
            </label>
            <div class="flex items-center gap-1 mt-1">
              <USelect
                v-model="startHour"
                :items="hours"
                :disabled="!calendarValue?.start"
                class="w-full"
              />
              <span class="text-muted">:</span>
              <USelect
                v-model="startMinute"
                :items="minutes"
                :disabled="!calendarValue?.start"
                class="w-full"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-sm text-muted">
              {{ t("UI.datePicker.endDate") }}
            </label>
            <div class="flex items-center gap-1 mt-1">
              <USelect
                v-model="endHour"
                :items="hours"
                :disabled="!calendarValue?.end"
                class="w-full"
              />
              <span class="text-muted">:</span>
              <USelect
                v-model="endMinute"
                :items="minutes"
                :disabled="!calendarValue?.end"
                class="w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </template>
  </UPopover>
</template>
