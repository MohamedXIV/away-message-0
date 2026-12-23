import assert from "node:assert/strict";

import {
  activateDesktopIconDoubleClick,
  browserGoBack,
  browserGoForward,
  createInitialDesktopState,
  navigateBrowserSingleClick,
  selectDesktopIcon,
  selectEmail,
  selectMessengerThread,
  sendEmailMessage,
  sendMessengerMessage,
  setAwayMessage,
  setMessengerPresence,
} from "../src/desktop/desktopReducer";
import {
  DEFAULT_BROWSER_HOME_URL,
  INITIAL_WEB_PAGES,
  resolveInWorldUrl,
} from "../src/desktop/webCatalog";

export const tests = [
  {
    name: "in-world browser supports single-click navigation, history, and blocks external URLs",
    run: () => {
      let state = createInitialDesktopState("on");
      assert.equal(state.browser.currentUrl, DEFAULT_BROWSER_HOME_URL);

      state = navigateBrowserSingleClick(state, "school.local/exams");
      assert.equal(state.browser.currentUrl, "school.local/exams");

      state = browserGoBack(state);
      assert.equal(state.browser.currentUrl, DEFAULT_BROWSER_HOME_URL);

      state = browserGoForward(state);
      assert.equal(state.browser.currentUrl, "school.local/exams");

      state = navigateBrowserSingleClick(state, "https://example.com");
      assert.equal(state.browser.currentUrl, "browser.local/blocked");
      assert.ok(state.statusMessage?.includes("External URL blocked"));

      const jsBlocked = resolveInWorldUrl("javascript:alert(1)");
      assert.equal(jsBlocked.blockedExternal, true);
    },
  },
  {
    name: "Away Messenger updates presence, away message, and exchanges offline replies",
    run: () => {
      let state = createInitialDesktopState("on");
      state = setAwayMessage(state, "At Corner Mart shift - back at 8pm");
      state = setMessengerPresence(state, "away");
      assert.equal(state.messenger.presence, "away");

      const beforeCount =
        state.messenger.threads.find((t) => t.threadId === "thread_classmate_a")
          ?.messages.length ?? 0;

      state = sendMessengerMessage(
        state,
        "Did you finish the study sheet?",
        2,
        "14:30",
      );
      const thread = state.messenger.threads.find(
        (t) => t.threadId === "thread_classmate_a",
      );
      assert.ok(thread);
      assert.equal(thread.messages.length, beforeCount + 2);
      const lastReply = thread.messages[thread.messages.length - 1];
      assert.ok(lastReply?.text.includes("At Corner Mart shift"));

      state = selectMessengerThread(state, "thread_clerk_a");
      assert.equal(state.messenger.activeThreadId, "thread_clerk_a");
    },
  },
  {
    name: "in-world email marks inbox items read and records sent emails",
    run: () => {
      let state = createInitialDesktopState("on");
      const unread = state.email.messages.find(
        (m) => m.emailId === "email_seed_exam_notice",
      );
      assert.equal(unread?.read, false);

      state = selectEmail(state, "email_seed_exam_notice");
      const afterRead = state.email.messages.find(
        (m) => m.emailId === "email_seed_exam_notice",
      );
      assert.equal(afterRead?.read, true);

      const beforeLen = state.email.messages.length;
      state = sendEmailMessage(
        state,
        "School Office",
        "Exam Room Question",
        "Which room is the Day 14 Midterm in?",
        3,
      );
      assert.equal(state.email.messages.length, beforeLen + 1);
      assert.equal(state.email.messages[0]?.folder, "sent");
      assert.equal(state.email.messages[0]?.subject, "Exam Room Question");
    },
  },
  {
    name: "browser, messenger, and mail desktop icons enforce double-click launch (D-012)",
    run: () => {
      let state = createInitialDesktopState("on");
      state = selectDesktopIcon(state, "icon_browser");
      assert.equal(state.windows.length, 0);

      state = activateDesktopIconDoubleClick(state, "icon_browser");
      state = activateDesktopIconDoubleClick(state, "icon_messenger");
      state = activateDesktopIconDoubleClick(state, "icon_email");
      assert.equal(state.windows.length, 3);
      assert.deepEqual(
        state.windows.map((w) => w.appId),
        ["app_browser", "app_messenger", "app_email"],
      );
    },
  },
  {
    name: "all authored web URLs, page IDs, messenger IDs, and email IDs remain colon-free (D-001)",
    run: () => {
      const state = createInitialDesktopState("on");
      for (const page of INITIAL_WEB_PAGES) {
        assert.ok(!page.pageId.includes(":"));
        assert.ok(!page.url.includes(":"));
        for (const link of page.links) {
          assert.ok(!link.linkId.includes(":"));
          assert.ok(!link.targetUrl.includes(":"));
        }
      }
      for (const thread of state.messenger.threads) {
        assert.ok(!thread.threadId.includes(":"));
        for (const msg of thread.messages) {
          assert.ok(!msg.messageId.includes(":"));
        }
      }
      for (const email of state.email.messages) {
        assert.ok(!email.emailId.includes(":"));
      }
    },
  },
];
