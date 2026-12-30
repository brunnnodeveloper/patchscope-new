import { watch } from "node:fs";

const debounceDelay = 200;

export const isGitPath = (path) => path.split(/[\\/]/).includes(".git");

export function watchRepository(root, review) {
  return new Promise((_, reject) => {
    let timer;
    let running = false;
    let changed = false;
    async function run() {
      if (running) {
        changed = true;
        return;
      }
      running = true;
      do {
        changed = false;
        await review();
      } while (changed);
      running = false;
    }
    function stop(error) {
      clearTimeout(timer);
      changed = false;
      watcher.close();
      reject(error);
    }
    const watcher = watch(root, { recursive: true }, (event, path) => {
      if (path !== null && isGitPath(path)) return;
      clearTimeout(timer);
      timer = setTimeout(() => run().catch(stop), debounceDelay);
    }).on("error", stop);
    run().catch(stop);
  });
}
