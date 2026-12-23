export type MessengerPresence = "online" | "away" | "invisible";

export interface MessengerMessage {
  readonly messageId: string;
  readonly senderKind: "player" | "buddy";
  readonly senderLabel: string;
  readonly text: string;
  readonly dayNumber: number;
  readonly timeLabel: string;
}

export interface MessengerThread {
  readonly threadId: string;
  readonly buddyId: string;
  readonly buddyLabel: string;
  readonly buddyStatus: MessengerPresence;
  readonly messages: readonly MessengerMessage[];
}

export interface MessengerState {
  readonly presence: MessengerPresence;
  readonly awayMessage: string;
  readonly activeThreadId: string;
  readonly threads: readonly MessengerThread[];
  readonly nextMessageSeq: number;
}

export interface InWorldEmail {
  readonly emailId: string;
  readonly folder: "inbox" | "sent";
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly subject: string;
  readonly body: string;
  readonly dayNumber: number;
  readonly read: boolean;
}

export interface EmailClientState {
  readonly messages: readonly InWorldEmail[];
  readonly selectedEmailId: string | null;
  readonly nextEmailSeq: number;
}

export function createInitialMessengerState(): MessengerState {
  return {
    presence: "online",
    awayMessage: "Studying for Senior Year exams - brb.",
    activeThreadId: "thread_classmate_a",
    nextMessageSeq: 1,
    threads: [
      {
        threadId: "thread_classmate_a",
        buddyId: "npc_classmate_a",
        buddyLabel: "Classmate (Study Partner)",
        buddyStatus: "online",
        messages: [
          {
            messageId: "msg_seed_1",
            senderKind: "buddy",
            senderLabel: "Classmate (Study Partner)",
            text: "Hey! Are you reviewing notes for the Day 14 Midterm?",
            dayNumber: 1,
            timeLabel: "08:15",
          },
        ],
      },
      {
        threadId: "thread_clerk_a",
        buddyId: "npc_clerk_a",
        buddyLabel: "Corner Mart Clerk",
        buddyStatus: "away",
        messages: [
          {
            messageId: "msg_seed_2",
            senderKind: "buddy",
            senderLabel: "Corner Mart Clerk",
            text: "Afternoon shift board is up at Corner Mart whenever you need extra cash.",
            dayNumber: 1,
            timeLabel: "09:00",
          },
        ],
      },
    ],
  };
}

export function createInitialEmailState(): EmailClientState {
  return {
    selectedEmailId: "email_seed_exam_notice",
    nextEmailSeq: 1,
    messages: [
      {
        emailId: "email_seed_exam_notice",
        folder: "inbox",
        fromLabel: "School Office",
        toLabel: "Student",
        subject: "Senior Year Midterm & Major Exam Schedule",
        body: "Reminder: Midterms run every 14 days and Major Exams every 28 days. Your results determine your Student Ranking.",
        dayNumber: 1,
        read: false,
      },
      {
        emailId: "email_seed_parcel_notice",
        folder: "inbox",
        fromLabel: "Local Parcel Service",
        toLabel: "Student",
        subject: "Home Hallway Delivery Info",
        body: "Orders placed from home arrive at the Home Hallway after the estimated transit window.",
        dayNumber: 1,
        read: true,
      },
    ],
  };
}

export function buildOfflineBuddyReply(
  buddyId: string,
  playerText: string,
  presence: MessengerPresence,
  awayMessage: string,
): string {
  const lowered = playerText.toLowerCase();
  if (presence === "away") {
    return `Saw your away message ("${awayMessage}"). Catch up after!`;
  }
  if (buddyId === "npc_classmate_a") {
    if (lowered.includes("exam") || lowered.includes("study")) {
      return "Nice, let's compare notes at School or the Library before Day 14.";
    }
    return "Got it! Ping me again if you want to review before class.";
  }
  return "Thanks for the message. Stop by Corner Mart during open hours if you need a shift.";
}
