import assert from "node:assert/strict";

import {
  DESKTOP_DOCUMENTS_FOLDER_ID,
  DESKTOP_ROOT_FOLDER_ID,
  activateDesktopIconDoubleClick,
  bootDesktop,
  closeWindow,
  createInitialDesktopState,
  createTextFile,
  focusWindow,
  listFolderChildren,
  minimizeWindow,
  openDesktopApp,
  openLocalFileDoubleClick,
  saveTextFile,
  selectDesktopIcon,
  selectLocalFile,
  shutdownDesktop,
} from "../src/desktop/desktopReducer";

export const tests = [
  {
    name: "single-click selects desktop icons and local files without launching; double-click opens them (D-012)",
    run: () => {
      let state = createInitialDesktopState("on");

      state = selectDesktopIcon(state, "icon_readme");
      assert.equal(state.selectedIconId, "icon_readme");
      assert.equal(state.windows.length, 0);

      state = activateDesktopIconDoubleClick(state, "icon_readme");
      assert.equal(state.windows.length, 1);
      assert.equal(state.windows[0]?.appId, "app_notepad");
      assert.equal(state.windows[0]?.fileId, "file_readme_txt");

      state = selectLocalFile(state, "file_study_notes_txt");
      assert.equal(state.selectedFileId, "file_study_notes_txt");
      assert.equal(state.windows.length, 1);

      state = openLocalFileDoubleClick(state, "file_study_notes_txt");
      assert.equal(state.windows.length, 2);
      assert.equal(state.windows[1]?.fileId, "file_study_notes_txt");
    },
  },
  {
    name: "window manager tracks focus z-index, minimize, close, and 512MB max window cap",
    run: () => {
      let state = createInitialDesktopState("on");
      state = openDesktopApp(state, "app_file_explorer");
      state = openDesktopApp(state, "app_system_info");

      const firstId = state.windows[0]?.windowId;
      const secondId = state.windows[1]?.windowId;
      assert.ok(firstId && secondId);
      assert.equal(state.activeWindowId, secondId);

      state = focusWindow(state, firstId);
      assert.equal(state.activeWindowId, firstId);
      const firstZ =
        state.windows.find((w) => w.windowId === firstId)?.zIndex ?? 0;
      const secondZ =
        state.windows.find((w) => w.windowId === secondId)?.zIndex ?? 0;
      assert.ok(firstZ > secondZ);

      state = minimizeWindow(state, firstId);
      assert.equal(state.activeWindowId, secondId);

      state = closeWindow(state, secondId);
      assert.equal(state.windows.length, 1);

      // Fill up to maxOpenWindows (6) and confirm 7th is blocked
      for (let i = 1; i <= 6; i += 1) {
        state = createTextFile(
          state,
          DESKTOP_DOCUMENTS_FOLDER_ID,
          `note_${i}`,
          `content ${i}`,
          1,
        );
        const createdId = state.selectedFileId;
        assert.ok(createdId);
        state = openLocalFileDoubleClick(state, createdId);
      }

      assert.equal(state.windows.length, state.hardware.maxOpenWindows);
      assert.ok(state.statusMessage?.includes("Memory limit"));
    },
  },
  {
    name: "boot and shutdown preserve local files while clearing open windows",
    run: () => {
      let state = createInitialDesktopState("on");
      state = createTextFile(
        state,
        DESKTOP_DOCUMENTS_FOLDER_ID,
        "journal",
        "Day 1 entry",
        1,
      );
      state = openDesktopApp(state, "app_file_explorer");
      assert.equal(state.windows.length, 1);

      state = shutdownDesktop(state);
      assert.equal(state.power, "off");
      assert.equal(state.windows.length, 0);
      assert.ok(state.files.some((f) => f.name === "journal.txt"));

      state = bootDesktop(state);
      assert.equal(state.power, "on");
      assert.ok(state.files.some((f) => f.name === "journal.txt"));
    },
  },
  {
    name: "local text file editing respects read-only flag and disk quota",
    run: () => {
      let state = createInitialDesktopState("on");
      const beforeReadme = state.files.find(
        (f) => f.fileId === "file_readme_txt",
      )?.content;

      state = saveTextFile(state, "file_readme_txt", "hacked", 2);
      assert.equal(
        state.files.find((f) => f.fileId === "file_readme_txt")?.content,
        beforeReadme,
      );
      assert.ok(state.statusMessage?.includes("read-only"));

      state = saveTextFile(
        state,
        "file_study_notes_txt",
        "Updated study plan",
        3,
      );
      const updated = state.files.find(
        (f) => f.fileId === "file_study_notes_txt",
      );
      assert.equal(updated?.content, "Updated study plan");
      assert.equal(updated?.modifiedDay, 3);

      const oversized = "x".repeat(state.hardware.diskQuotaBytes + 100);
      state = saveTextFile(state, "file_study_notes_txt", oversized, 4);
      assert.ok(state.statusMessage?.includes("disk space"));
    },
  },
  {
    name: "desktop folders list cleanly and all IDs remain colon-free (D-001)",
    run: () => {
      const state = createInitialDesktopState("on");
      const rootChildren = listFolderChildren(
        state.files,
        DESKTOP_ROOT_FOLDER_ID,
      );
      assert.ok(rootChildren.length >= 2);
      assert.equal(rootChildren[0]?.kind, "folder");

      for (const icon of state.icons) {
        assert.ok(!icon.iconId.includes(":"));
        assert.ok(!icon.targetId.includes(":"));
      }
      for (const file of state.files) {
        assert.ok(!file.fileId.includes(":"));
      }
    },
  },
];
