// composables/useLatestLoading.ts
export function useLatestLoading() {
  const isLoading = ref(false);
  let currentId = 0;

  async function run<T>(fn: () => Promise<T>): Promise<T> {
    const id = ++currentId;
    isLoading.value = true;
    try {
      return await fn();
    } finally {
      // флаг сбрасывает только последний запущенный вызов
      if (id === currentId) isLoading.value = false;
    }
  }

  return { isLoading, run };
}