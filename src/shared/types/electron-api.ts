// === ElectronAPI interface exposed to renderer via contextBridge ===

import type { DatabaseStatus } from './common';
import type { LlamaRuntimeSnapshot, LlamaRuntimeStatus } from './ai';
import type {
  CatalogModel,
  LocalModelDownloadProgress,
  LocalModelsView,
  RegisterCustomModelInput,
} from './localModels';
import type {
  Project,
  Board,
  Column,
  Card,
  CardPriority,
  Label,
  CreateProjectInput,
  UpdateProjectInput,
  CreateBoardInput,
  UpdateBoardInput,
  CreateColumnInput,
  UpdateColumnInput,
  CreateCardInput,
  UpdateCardInput,
} from './projects';
import type {
  CardComment,
  CardRelationship,
  CardActivity,
  CardAttachment,
  CardChecklistItem,
  CardTemplate,
  CreateCardCommentInput,
  CreateCardRelationshipInput,
  CreateLabelInput,
  UpdateLabelInput,
} from './cards';
import type {
  AIProvider,
  AIConnectionTestResult,
  AIUsageEntry,
  AIUsageSummary,
  AIUsageDaily,
  CreateAIProviderInput,
  UpdateAIProviderInput,
} from './ai';
import type {
  AudioCaptureEvent,
  AudioChunkPayload,
  Meeting,
  TranscriptSegment,
  TranscriptSearchResult,
  MeetingBrief,
  RecordingState,
  TranscriptionProgress,
  MeetingPrepData,
  CreateMeetingInput,
  UpdateMeetingInput,
  DeleteMeetingOptions,
  MeetingDeleteImpact,
  SpeakerNameMap,
} from './meetings';
import type { ActionItem, ActionItemStatus, ConvertActionToCardResult, MeetingWithTranscript } from './intelligence';
import type { WhisperModel, WhisperDownloadProgress } from './whisper';
import type {
  Idea,
  CreateIdeaInput,
  UpdateIdeaInput,
  ConvertIdeaToProjectResult,
  ConvertIdeaToCardResult,
  IdeaAnalysis,
} from './ideas';
import type {
  BrainstormSession,
  BrainstormMessage,
  BrainstormSessionWithMessages,
  BrainstormSessionStatus,
  CreateBrainstormSessionInput,
} from './brainstorm';
import type { BackupInfo, BackupProgress, ExportOptions, ExportResult, AutoBackupSettings } from './backup';
import type { ProjectPlan, TaskBreakdown } from './tasks';
import type { NotificationPreferences } from './notifications';
import type { TranscriptionProviderType, TranscriptionProviderStatus } from './transcription';
import type { RetranscribeResult, RetranscribeSpanInput } from './retranscription';
import type { MeetingAnalytics } from './analytics';
import type { FocusSession, FocusDailyData, FocusSessionWithCard, FocusPeriodStats, FocusTimeReport } from './focus';
import type { GamificationStats, Achievement, XpEventType, XpDailyData } from './gamification';
import type { CardAgentMessage, CardAgentThread, AgentAction } from './card-agent';
import type { ProjectAgentMessage, ProjectAgentThread, ProjectAgentAction } from './project-agent';
import type { MeetingAgentMessage, MeetingAgentThread, MeetingAgentThreadSummary } from './meeting-agent';
import type { LiveSuggestion } from './live-suggestions';

import type { AgentInsight, BackgroundAgentPreferences, InsightType, InsightStatus } from './background-agent';
import type { AuthState, SyncStatus } from './sync';
import type {
  IntelSource,
  IntelItem,
  IntelBrief,
  IntelBriefType,
  IntelFeed,
  ArticleContent,
  CreateIntelSourceInput,
  UpdateIntelSourceInput,
  AddManualItemInput,
  CreateIntelFeedInput,
  UpdateIntelFeedInput,
  IntelDateFilter,
} from './intel-feed';
import type { SearchResults, SearchAnswer } from './search';
import type { EmbeddingStatus } from './embedding';
import type { BrainScope, BrainTree, BrainGraphScope, BrainGraph } from './brain';
import type {
  TwinProfile,
  TwinProfileSections,
  TwinProfileKey,
  TwinProfileSectionKey,
  TwinInterviewDraft,
  TwinInterviewNextPayload,
  TwinInterviewNextResult,
  TwinInterviewSynthesizePayload,
  TwinInterviewSynthesizeResult,
  TwinResearchHistoryInfo,
  TwinResearchResult,
  TwinWebResearchPayload,
  TwinWebResearchResult,
  TwinRoleResearchPayload,
  TwinRoleResearchResult,
  TwinCreationModel,
  TwinFact,
  TwinMemoryListFilter,
  TwinMemoryGraph,
  BackfillFactLabelsResult,
  TwinLearningModelInfo,
  EntityFact,
  AnalyzeEntityHistoryResult,
  EntityMergeCandidate,
  MergeEntityResult,
} from './twin';
import type {
  CalendarProvider,
  CalendarClientConfig,
  CalendarAccountStatus,
  CalendarEvent,
  CalendarEventContext,
  CalendarListResult,
  CalendarProjectSuggestion,
} from './calendar';

export interface RecoveryState {
  timestamp: string;
  activeRecording?: { meetingId: string; startTime: string };
  pendingAiOps?: { type: string; context: string }[];
  cardDrafts?: { cardId: string; field: string; value: string; projectId?: string }[];
}

/** API exposed to the renderer via contextBridge in preload.ts */
export interface ElectronAPI {
  platform: NodeJS.Platform;
  appVersion: string;

  // Window controls
  windowMinimize: () => void;
  windowMaximize: () => void;
  windowClose: () => void;
  windowIsMaximized: () => Promise<boolean>;
  windowSetAlwaysOnTop: (value: boolean) => Promise<boolean>;
  windowIsAlwaysOnTop: () => Promise<boolean>;
  onWindowMaximizeChange: (callback: (isMaximized: boolean) => void) => () => void;
  recordingSetState: (isRecording: boolean) => Promise<void>;
  onRecordingForceStop: (callback: () => void) => () => void;

  // Database
  getDatabaseStatus: () => Promise<DatabaseStatus>;

  // Projects
  getProjects: () => Promise<Project[]>;
  getProjectsWithRecency: () => Promise<Array<Project & { lastRecordedAt: string | null }>>;
  createProject: (data: CreateProjectInput) => Promise<Project>;
  updateProject: (id: string, data: UpdateProjectInput) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<Project>;
  reorderProjects: (items: { id: string; sortOrder: number }[]) => Promise<void>;

  // Boards
  getBoards: (projectId: string) => Promise<Board[]>;
  createBoard: (data: CreateBoardInput) => Promise<Board>;
  updateBoard: (id: string, data: UpdateBoardInput) => Promise<Board>;
  deleteBoard: (id: string) => Promise<void>;

  // Columns
  getColumns: (boardId: string) => Promise<Column[]>;
  createColumn: (data: CreateColumnInput) => Promise<Column>;
  updateColumn: (id: string, data: UpdateColumnInput) => Promise<Column>;
  deleteColumn: (id: string) => Promise<void>;
  reorderColumns: (boardId: string, columnIds: string[]) => Promise<void>;

  // Cards
  getAllCards: () => Promise<
    Array<{
      id: string;
      columnId: string;
      title: string;
      description: string | null;
      priority: string;
      archived: boolean;
      completed: boolean;
      updatedAt: string;
      projectId: string;
    }>
  >;
  getCardsByBoard: (boardId: string) => Promise<Card[]>;
  createCard: (data: CreateCardInput) => Promise<Card>;
  updateCard: (id: string, data: UpdateCardInput) => Promise<{ card: Card; spawnedCard: Card | null }>;
  deleteCard: (id: string) => Promise<void>;
  moveCard: (id: string, columnId: string, position: number) => Promise<Card>;
  // Meeting auto-flow card actions
  markCardReviewed: (id: string) => Promise<Card>;
  rejectCard: (id: string) => Promise<{
    card: Card;
    actionItem: { id: string; previousStatus: ActionItemStatus } | null;
  }>;
  restoreRejectedCard: (payload: {
    card: Card;
    actionItem: { id: string; previousStatus: ActionItemStatus } | null;
  }) => Promise<void>;
  countUnreviewedCards: () => Promise<number>;

  // Card comments
  getCardComments: (cardId: string) => Promise<CardComment[]>;
  addCardComment: (input: CreateCardCommentInput) => Promise<CardComment>;
  updateCardComment: (id: string, content: string) => Promise<CardComment>;
  deleteCardComment: (id: string) => Promise<void>;
  // Card relationships
  getCardRelationships: (cardId: string) => Promise<CardRelationship[]>;
  getRelationshipsByBoard: (boardId: string) => Promise<CardRelationship[]>;
  addCardRelationship: (input: CreateCardRelationshipInput) => Promise<CardRelationship>;
  deleteCardRelationship: (id: string) => Promise<void>;
  // Card activity log
  getCardActivities: (cardId: string) => Promise<CardActivity[]>;

  // Card Attachments
  getCardAttachments: (cardId: string) => Promise<CardAttachment[]>;
  addCardAttachment: (cardId: string) => Promise<CardAttachment | null>;
  deleteCardAttachment: (id: string) => Promise<void>;
  openCardAttachment: (filePath: string) => Promise<void>;

  // Card Checklist Items
  getChecklistItems: (cardId: string) => Promise<CardChecklistItem[]>;
  addChecklistItem: (cardId: string, title: string) => Promise<CardChecklistItem>;
  updateChecklistItem: (id: string, updates: { title?: string; completed?: boolean }) => Promise<CardChecklistItem>;
  deleteChecklistItem: (id: string) => Promise<void>;
  reorderChecklistItems: (cardId: string, itemIds: string[]) => Promise<void>;
  addChecklistItemsBatch: (cardId: string, titles: string[]) => Promise<CardChecklistItem[]>;

  // Card AI
  generateCardDescription: (cardId: string) => Promise<{ description: string }>;

  // Card Templates
  getCardTemplates: (projectId?: string) => Promise<CardTemplate[]>;
  createCardTemplate: (input: {
    projectId?: string | null;
    name: string;
    description?: string | null;
    priority?: CardPriority;
    labelNames?: string[] | null;
  }) => Promise<CardTemplate>;
  deleteCardTemplate: (id: string) => Promise<void>;
  saveCardAsTemplate: (cardId: string, name?: string) => Promise<CardTemplate>;

  // Labels
  getLabels: (projectId: string) => Promise<Label[]>;
  createLabel: (data: CreateLabelInput) => Promise<Label>;
  updateLabel: (id: string, data: UpdateLabelInput) => Promise<Label>;
  deleteLabel: (id: string) => Promise<void>;
  attachLabel: (cardId: string, labelId: string) => Promise<void>;
  detachLabel: (cardId: string, labelId: string) => Promise<void>;

  // Settings
  getSetting: (key: string) => Promise<string | null>;
  setSetting: (key: string, value: string) => Promise<void>;
  getAllSettings: () => Promise<Record<string, string>>;
  deleteSetting: (key: string) => Promise<void>;
  pickRecordingsFolder: () => Promise<string | null>;
  getDefaultRecordingsPath: () => Promise<string>;
  getProxy: () => Promise<{ url: string; noProxy: string } | null>;
  applyProxy: () => Promise<void>;
  factoryReset: () => Promise<{ success: boolean; error?: string }>;

  // AI Providers
  getAIProviders: () => Promise<AIProvider[]>;
  createAIProvider: (data: CreateAIProviderInput) => Promise<AIProvider>;
  updateAIProvider: (id: string, data: UpdateAIProviderInput) => Promise<AIProvider>;
  deleteAIProvider: (id: string) => Promise<void>;
  testAIConnection: (id: string) => Promise<AIConnectionTestResult>;
  isEncryptionAvailable: () => Promise<boolean>;

  // AI Usage
  getAIUsage: () => Promise<AIUsageEntry[]>;
  getAIUsageSummary: () => Promise<AIUsageSummary>;
  getAIUsageDaily: () => Promise<AIUsageDaily[]>;

  // Ollama health check
  checkOllama: () => Promise<{ running: boolean; models: string[] }>;

  // LM Studio health check
  checkLmStudio: () => Promise<{ running: boolean; models: string[] }>;

  // Live chat-model list of a connected cloud provider. ok:false means fall back to the built-in list.
  listProviderModels: (
    id: string,
    force?: boolean,
  ) => Promise<{ ok: boolean; models: { id: string; label: string }[]; error?: string }>;

  // Built-in (bundled llama.cpp) runtime readiness — inspection only, never starts it
  checkBuiltinRuntime: () => Promise<{
    binaryPresent: boolean;
    modelsDir: string;
    models: string[];
    runtime: LlamaRuntimeStatus;
  }>;

  // Stop the built-in runtime on the user's command; resolves with the new status.
  stopBuiltinRuntime: () => Promise<LlamaRuntimeStatus>;

  // One combined pull for initial local-runtime state — inspection only, never starts it.
  getRuntimeSnapshot: () => Promise<LlamaRuntimeSnapshot>;

  // Push of the SAME snapshot on runtime transitions, after each completed generation,
  // and on builtin provider add/enable/disable/remove. Returns an unsubscribe fn.
  onRuntimeStatus: (callback: (snapshot: LlamaRuntimeSnapshot) => void) => () => void;

  // Meetings
  getMeetings: () => Promise<Meeting[]>;
  getMeeting: (id: string) => Promise<MeetingWithTranscript | null>;
  createMeeting: (data: CreateMeetingInput) => Promise<Meeting>;
  updateMeeting: (id: string, data: UpdateMeetingInput) => Promise<Meeting>;
  updateMeetingParticipants: (meetingId: string, participants: string[]) => Promise<Meeting>;
  deleteMeeting: (id: string, opts?: DeleteMeetingOptions) => Promise<void>;
  getMeetingDeleteImpact: (id: string) => Promise<MeetingDeleteImpact>;
  getActionItemCounts: (meetingIds: string[]) => Promise<Record<string, number>>;
  meetingsGetPendingActionCount: () => Promise<number>;
  searchTranscripts: (query: string, limit?: number) => Promise<TranscriptSearchResult[]>;
  meetingsGeneratePrep: (projectId: string) => Promise<MeetingPrepData>;
  reassignFromUnassigned: (
    meetingId: string,
    newProjectId: string,
  ) => Promise<{ movedCardCount: number; meetingId: string; newProjectId: string }>;

  // Recording
  startRecording: (meetingId: string) => Promise<void>;
  /** Resolves once the audio is saved; the transcript finishes in the background. */
  stopRecording: (opts?: { discard?: boolean }) => Promise<string>;
  sendAudioChunk: (payload: AudioChunkPayload) => void;
  /** One-way capture diagnostic (AUDIO-DEVICE.1) — logged by main, never answered. */
  logAudioEvent: (event: AudioCaptureEvent) => void;
  enableLoopbackAudio: () => Promise<void>;
  disableLoopbackAudio: () => Promise<void>;
  onRecordingState: (callback: (state: RecordingState) => void) => () => void;
  /** A stopped meeting's transcript is complete and the meeting is marked completed. */
  onTranscriptFinished: (callback: (data: { meetingId: string }) => void) => () => void;
  onTranscriptSegment: (callback: (segment: TranscriptSegment) => void) => () => void;
  onTranscriptionStatus: (callback: (data: { status: string; reason: string }) => void) => () => void;
  onProcessingProgress: (callback: (progress: TranscriptionProgress) => void) => () => void;

  // Whisper Models
  getWhisperModels: () => Promise<WhisperModel[]>;
  downloadWhisperModel: (fileName: string) => Promise<string>;
  hasWhisperModel: () => Promise<boolean>;
  whisperGetActiveModel: () => Promise<string | null>;
  whisperSetActiveModel: (fileName: string) => Promise<void>;
  getWhisperBackend: () => Promise<string>;
  onWhisperDownloadProgress: (callback: (progress: WhisperDownloadProgress) => void) => () => void;

  // Meeting Intelligence
  // generateBrief resolves null when the meeting was deleted mid-generation
  // (MEET-DEL.1 race absorption) — never rejects for that case.
  generateBrief: (meetingId: string) => Promise<MeetingBrief | null>;
  generateActionItems: (meetingId: string) => Promise<ActionItem[]>;
  getMeetingBrief: (meetingId: string) => Promise<MeetingBrief | null>;
  getMeetingActionItems: (meetingId: string) => Promise<ActionItem[]>;
  updateActionItemStatus: (id: string, status: ActionItemStatus) => Promise<ActionItem>;
  convertActionToCard: (actionItemId: string, columnId: string) => Promise<ConvertActionToCardResult>;
  // POST-FLOW.1: fires after EVERY brief persist (success and failure cards,
  // auto and manual paths alike) so the renderer can update in place.
  onBriefReady: (callback: (data: { meetingId: string; failed: boolean }) => void) => () => void;

  // Ideas
  getIdeas: () => Promise<Idea[]>;
  getIdea: (id: string) => Promise<Idea | null>;
  createIdea: (data: CreateIdeaInput) => Promise<Idea>;
  updateIdea: (id: string, data: UpdateIdeaInput) => Promise<Idea>;
  deleteIdea: (id: string) => Promise<void>;
  convertIdeaToProject: (id: string) => Promise<ConvertIdeaToProjectResult>;
  convertIdeaToCard: (ideaId: string, columnId: string) => Promise<ConvertIdeaToCardResult>;
  analyzeIdea: (id: string) => Promise<IdeaAnalysis>;

  // Brainstorm
  getBrainstormSessions: () => Promise<BrainstormSession[]>;
  getBrainstormSession: (id: string) => Promise<BrainstormSessionWithMessages | null>;
  createBrainstormSession: (data: CreateBrainstormSessionInput) => Promise<BrainstormSession>;
  updateBrainstormSession: (
    id: string,
    data: { title?: string; status?: BrainstormSessionStatus },
  ) => Promise<BrainstormSession>;
  deleteBrainstormSession: (id: string) => Promise<void>;
  sendBrainstormMessage: (sessionId: string, content: string) => Promise<BrainstormMessage>;
  onBrainstormChunk: (callback: (data: { sessionId: string; chunk: string }) => void) => () => void;
  abortBrainstorm: (sessionId: string) => Promise<void>;
  exportBrainstormToIdea: (sessionId: string, messageId: string) => Promise<Idea>;
  exportBrainstormToCard: (sessionId: string, messageId: string) => Promise<Card>;

  // Backup & Restore
  backupCreate: () => Promise<BackupInfo>;
  backupList: () => Promise<BackupInfo[]>;
  backupRestore: (filePath: string) => Promise<void>;
  backupRestoreFromFile: () => Promise<void>;
  backupDelete: (fileName: string) => Promise<void>;
  backupExport: (options: ExportOptions) => Promise<ExportResult | null>;
  backupAutoSettingsGet: () => Promise<AutoBackupSettings>;
  backupAutoSettingsUpdate: (settings: Partial<AutoBackupSettings>) => Promise<void>;
  onBackupProgress: (callback: (progress: BackupProgress) => void) => () => void;

  // Task Structuring
  taskStructuringGeneratePlan: (projectId: string, description: string) => Promise<ProjectPlan>;
  taskStructuringBreakdown: (cardId: string) => Promise<TaskBreakdown>;
  taskStructuringQuickPlan: (projectName: string, projectDescription: string) => Promise<ProjectPlan>;

  // Notifications
  notificationGetPreferences: () => Promise<NotificationPreferences>;
  notificationUpdatePreferences: (prefs: Partial<NotificationPreferences>) => Promise<void>;
  notificationSendTest: () => Promise<void>;
  notificationShow: (title: string, body: string) => Promise<void>;

  // Transcription Provider
  transcriptionGetConfig: () => Promise<TranscriptionProviderStatus>;
  transcriptionSetProvider: (type: TranscriptionProviderType) => Promise<void>;
  transcriptionSetApiKey: (provider: 'deepgram' | 'assemblyai', apiKey: string) => Promise<void>;
  transcriptionTestProvider: (
    type: TranscriptionProviderType,
  ) => Promise<{ success: boolean; error?: string; latencyMs?: number }>;
  /** Redo one span of a finished recording's transcript from its WAV with a
   *  downloaded whisper model (TRANS-COV.1). REPLACES every overlapping row.
   *  Resolves to a typed result and never rejects on a refusal — the caller
   *  checks `ok`. Models to offer come from the existing `getWhisperModels()`,
   *  filtered to `available === true`. */
  retranscribeSpan: (input: RetranscribeSpanInput) => Promise<RetranscribeResult>;

  // Voice Input
  voiceTranscribe: (audioBuffer: ArrayBuffer) => Promise<{ text: string }>;

  // Diarization
  diarizeMeeting: (meetingId: string) => Promise<{ success: boolean; speakers: string[]; error?: string }>;

  // Speaker names (SPEAKER.1) — both resolve to the FULL label -> name map as stored.
  renameSpeaker: (meetingId: string, label: string, name: string | null) => Promise<SpeakerNameMap>;
  resolveSpeakerNames: (meetingId: string) => Promise<SpeakerNameMap>;

  // Meeting Analytics
  getMeetingAnalytics: (meetingId: string) => Promise<MeetingAnalytics>;

  // Dashboard
  generateStandup: (projectId?: string) => Promise<{ standup: string }>;
  getActivityData: () => Promise<{ dayCounts: Record<string, number> }>;

  // Focus Sessions
  focusSaveSession: (input: {
    cardId?: string;
    projectId?: string;
    durationMinutes: number;
    note?: string;
    billable?: boolean;
  }) => Promise<{ session: FocusSession; stats: GamificationStats; newAchievements: Achievement[] }>;
  focusGetStats: () => Promise<GamificationStats>;
  focusGetDaily: (days?: number) => Promise<FocusDailyData[]>;
  focusGetHistory: (options?: {
    offset?: number;
    limit?: number;
  }) => Promise<{ sessions: FocusSessionWithCard[]; total: number }>;
  focusGetPeriodStats: () => Promise<FocusPeriodStats>;
  focusGetTimeReport: (options: {
    startDate: string;
    endDate: string;
    projectId?: string;
    billableOnly?: boolean;
  }) => Promise<FocusTimeReport>;
  focusUpdateSession: (
    id: string,
    input: { projectId?: string | null; note?: string | null; billable?: boolean },
  ) => Promise<void>;
  focusDeleteSession: (id: string) => Promise<void>;

  // Gamification
  gamificationAwardXp: (
    eventType: XpEventType,
    entityId?: string,
  ) => Promise<{ xpAwarded: number; stats: GamificationStats; newAchievements: Achievement[] }>;
  gamificationGetStats: () => Promise<GamificationStats>;
  gamificationGetAchievements: () => Promise<Achievement[]>;
  gamificationGetDaily: (days?: number) => Promise<XpDailyData[]>;

  // Card Agent
  cardAgentGetThreads: (cardId: string) => Promise<CardAgentThread[]>;
  cardAgentCreateThread: (cardId: string, title: string) => Promise<CardAgentThread>;
  cardAgentDeleteThread: (threadId: string) => Promise<void>;
  cardAgentSendMessage: (
    cardId: string,
    content: string,
    threadId?: string,
  ) => Promise<{ assistantMessage: CardAgentMessage; actions: AgentAction[]; threadId: string } | null>;
  cardAgentGetMessages: (cardId: string, threadId?: string) => Promise<CardAgentMessage[]>;
  cardAgentClearMessages: (cardId: string) => Promise<void>;
  cardAgentGetMessageCount: (cardId: string) => Promise<number>;
  cardAgentAbort: (cardId: string) => Promise<void>;
  cardAgentGetModelInfo: () => Promise<{ providerName: string; model: string } | null>;
  onCardAgentChunk: (callback: (data: { cardId: string; chunk: string }) => void) => () => void;
  onCardAgentToolEvent: (
    callback: (data: {
      cardId: string;
      type: 'call' | 'result';
      toolName: string;
      args?: unknown;
      result?: unknown;
    }) => void,
  ) => () => void;

  // Project Agent
  projectAgentGetThreads: (projectId: string) => Promise<ProjectAgentThread[]>;
  projectAgentCreateThread: (projectId: string, title: string) => Promise<ProjectAgentThread>;
  projectAgentDeleteThread: (threadId: string) => Promise<void>;
  projectAgentSendMessage: (
    projectId: string,
    content: string,
    threadId?: string,
  ) => Promise<{ assistantMessage: ProjectAgentMessage; actions: ProjectAgentAction[]; threadId: string } | null>;
  projectAgentGetMessages: (projectId: string, threadId?: string) => Promise<ProjectAgentMessage[]>;
  projectAgentClearMessages: (projectId: string) => Promise<void>;
  projectAgentGetMessageCount: (projectId: string) => Promise<number>;
  projectAgentAbort: (projectId: string) => Promise<void>;
  projectAgentGetModelInfo: () => Promise<{ providerName: string; model: string } | null>;
  onProjectAgentChunk: (callback: (data: { projectId: string; chunk: string }) => void) => () => void;
  onProjectAgentToolEvent: (
    callback: (data: {
      projectId: string;
      type: 'call' | 'result';
      toolName: string;
      args?: unknown;
      result?: unknown;
    }) => void,
  ) => () => void;

  // Meeting Agent (Live Assistant, LIVE.1 Phase A)
  meetingAgentSend: (
    meetingId: string,
    content: string,
  ) => Promise<{ assistantMessage: MeetingAgentMessage; threadId: string } | null>;
  meetingAgentLoad: (meetingId: string) => Promise<MeetingAgentMessage[]>;
  meetingAgentStop: (meetingId: string) => Promise<void>;
  /** Destructive: wipes the current thread's messages, resolving with the empty history. */
  meetingAgentClear: (meetingId: string) => Promise<MeetingAgentMessage[]>;
  /** Non-destructive: archives the current thread, returns the new empty one. */
  meetingAgentNewThread: (meetingId: string) => Promise<MeetingAgentThread>;
  meetingAgentListThreads: (meetingId: string) => Promise<MeetingAgentThreadSummary[]>;
  meetingAgentThreadMessages: (threadId: string) => Promise<MeetingAgentMessage[]>;
  meetingAgentDeleteThread: (threadId: string) => Promise<void>;
  onMeetingAgentTextDelta: (
    callback: (data: { meetingId: string; threadId: string; chunk: string }) => void,
  ) => () => void;
  onMeetingAgentToolCall: (
    callback: (data: { meetingId: string; threadId: string; toolName: string; args: unknown }) => void,
  ) => () => void;
  onMeetingAgentToolResult: (
    callback: (data: { meetingId: string; threadId: string; toolName: string; result: unknown }) => void,
  ) => () => void;
  onMeetingAgentDone: (
    callback: (data: { assistantMessage: MeetingAgentMessage; threadId: string }) => void,
  ) => () => void;
  onMeetingAgentError: (callback: (data: { meetingId: string; threadId: string; error: string }) => void) => () => void;

  // Live Suggestions (proactive triage lifecycle, LIVE.2 Task 2)
  acceptLiveSuggestion: (id: string) => Promise<LiveSuggestion | null>;
  dismissLiveSuggestion: (id: string) => Promise<LiveSuggestion>;
  listLiveSuggestions: (meetingId: string) => Promise<LiveSuggestion[]>;
  // Live Suggestions — proactive triage event subscription (LIVE.2 Task 5)
  onLiveTriageSuggestion: (callback: (suggestion: LiveSuggestion) => void) => () => void;

  // Background Agent
  backgroundAgentGetPreferences: () => Promise<BackgroundAgentPreferences>;
  backgroundAgentUpdatePreferences: (prefs: Partial<BackgroundAgentPreferences>) => Promise<void>;
  backgroundAgentGetInsights: (
    projectId: string,
    options?: { status?: InsightStatus; type?: InsightType; limit?: number },
  ) => Promise<AgentInsight[]>;
  backgroundAgentGetAllInsights: (projectIds?: string[], limit?: number) => Promise<AgentInsight[]>;
  backgroundAgentGetNewCount: () => Promise<number>;
  backgroundAgentMarkRead: (id: string) => Promise<void>;
  backgroundAgentDismiss: (id: string) => Promise<void>;
  backgroundAgentMarkActedOn: (id: string) => Promise<void>;
  backgroundAgentRunNow: () => Promise<{ ran: boolean; reason: string }>;
  backgroundAgentGetDailyUsage: () => Promise<{ date: string; tokensUsed: number }>;
  onBackgroundAgentNewInsights: (callback: (data: { projectId: string; count: number }) => void) => () => void;

  // Recovery
  checkRecovery: () => Promise<{ hasCrash: boolean; state: RecoveryState | null }>;
  restoreSession: () => Promise<RecoveryState | null>;
  discardRecovery: () => Promise<void>;
  saveCardDraft: (draft: { cardId: string; field: string; value: string; projectId?: string }) => Promise<void>;
  clearCardDraft: (cardId: string, field: string) => Promise<void>;

  // App-level
  openExternal: (url: string) => Promise<void>;
  onShowCommandPalette: (callback: () => void) => () => void;
  // POST-FLOW.1: main-process-driven navigation (e.g. a brief-ready notification
  // click) — the renderer listens where the router lives (App.tsx's AppShell).
  onAppNavigate: (callback: (path: string) => void) => () => void;
  onDataChanged: (
    callback: (data: { scope: 'cards' | 'columns' | 'projects' | 'twin-memory'; projectId?: string }) => void,
  ) => () => void;
  onUpdateStatus: (callback: (data: { status: string; releaseName?: string }) => void) => () => void;
  installUpdate: () => Promise<void>;
  checkForUpdates: () => Promise<void>;
  openLogsFolder: () => Promise<string>;

  // Diagnostics
  diagnosticsGetCrashReportsEnabled: () => Promise<boolean>;
  diagnosticsSetCrashReportsEnabled: (value: boolean) => Promise<void>;

  // Intel Feed
  getIntelSources: () => Promise<IntelSource[]>;
  createIntelSource: (data: CreateIntelSourceInput) => Promise<IntelSource>;
  updateIntelSource: (id: string, data: UpdateIntelSourceInput) => Promise<IntelSource>;
  deleteIntelSource: (id: string) => Promise<void>;
  getIntelTrendingTopics: () => Promise<{ topic: string; count: number }[]>;
  getIntelBookmarkCount: () => Promise<number>;
  getIntelItems: (
    filter: IntelDateFilter,
    extra?: { searchQuery?: string; sourceFilter?: string; bookmarkFilter?: boolean },
  ) => Promise<IntelItem[]>;
  markIntelItemRead: (id: string) => Promise<void>;
  /** Resolves to null when the item no longer exists (source deleted / removed by sync). */
  toggleIntelItemBookmark: (id: string) => Promise<IntelItem | null>;
  addManualIntelItem: (data: AddManualItemInput) => Promise<IntelItem>;
  fetchAllIntelSources: () => Promise<{ newItems: number }>;
  seedIntelDefaults: () => Promise<void>;

  // Intel Feeds (custom curated feeds)
  getIntelFeeds: () => Promise<IntelFeed[]>;
  createIntelFeed: (data: CreateIntelFeedInput) => Promise<IntelFeed>;
  updateIntelFeed: (id: string, data: UpdateIntelFeedInput) => Promise<void>;
  deleteIntelFeed: (id: string) => Promise<void>;
  setIntelFeedSources: (id: string, sourceIds: string[]) => Promise<void>;
  getIntelFeedSources: (id: string) => Promise<string[]>;
  reorderIntelFeeds: (feedIds: string[]) => Promise<void>;

  // Intel Brief & Summarization
  intelGenerateBrief: (type: IntelBriefType, feedId?: string) => Promise<IntelBrief | null>;
  intelGetBrief: (type: IntelBriefType, date: string, feedId?: string) => Promise<IntelBrief | null>;
  intelGetLatestBrief: (type: IntelBriefType, feedId?: string) => Promise<IntelBrief | null>;
  intelSummarizeItem: (id: string) => Promise<IntelItem>;
  intelFetchArticleContent: (id: string) => Promise<ArticleContent>;
  intelBriefChat: (
    briefContent: string,
    messages: { role: 'user' | 'assistant'; content: string }[],
  ) => Promise<string>;
  intelToggleBriefPin: (id: string) => Promise<IntelBrief>;
  intelGetBriefHistory: (type: IntelBriefType, feedId?: string) => Promise<IntelBrief[]>;
  intelGetPinnedBriefs: () => Promise<IntelBrief[]>;

  // Cloud Sync
  syncGetAuthState: () => Promise<AuthState>;
  syncSignIn: () => Promise<AuthState>;
  syncSignOut: () => Promise<void>;
  syncGetStatus: () => Promise<SyncStatus>;
  syncToggleEnabled: (enabled: boolean) => Promise<void>;
  syncTriggerNow: () => Promise<{ status: SyncStatus; message: string }>;
  syncDeleteAccount: () => Promise<void>;
  onSyncStatusChanged: (callback: (data: { status: string; lastSyncedAt: string | null }) => void) => () => void;
  onSyncError: (callback: (data: { table: string; error: string }) => void) => () => void;
  onSyncPullComplete: (callback: () => void) => () => void;

  // Search (full-text search across sessions/cards/projects, V3.1 Task 6)
  search: (query: string) => Promise<SearchResults>;
  // Knowledge Q&A "Ask" (V3.4 Task 5) — explicit action; returns null until answered.
  askKnowledge: (query: string) => Promise<SearchAnswer | null>;

  // Semantic index / embedding controls (V3.4 Task 4) — Settings "Semantic index" section.
  getEmbeddingStatus: () => Promise<EmbeddingStatus>;
  startEmbeddingBackfill: () => Promise<void>;
  rebuildEmbeddingIndex: () => Promise<void>;
  dismissEmbeddingBackfill: () => Promise<void>;

  // Brain (hierarchical mind-map data for the workspace or a session, V3.2 Task 1)
  buildBrainTree: (scope: BrainScope) => Promise<BrainTree>;

  // Memory graph (TWIN-GRAPH.1 Task 1) — entities + facts + twin ledger + source
  // sessions as one flat, force-directed graph. Distinct from buildBrainTree above.
  buildBrainGraph: (scope: BrainGraphScope) => Promise<BrainGraph>;

  // Per-entity learned facts (BRAIN-UX.1 Task 1) — list/forget are real;
  // analyze-history is an honest not-implemented stub until Task 3 lands.
  entityListFacts: (entityId: string) => Promise<EntityFact[]>;
  entityForgetFact: (factId: string) => Promise<void>;
  entityAnalyzeHistory: (entityId: string) => Promise<AnalyzeEntityHistoryResult>;

  // User-driven "Merge into…" (ENTITY-NAME.1 Task 3) — a same-kind-only,
  // explicitly-confirmed merge via mergeEntityInto (Task 2). entity:merge never
  // throws across IPC; a guard failure surfaces as MergeEntityResult's typed
  // `error` status instead of a rejection.
  entityMergeCandidates: (entityId: string) => Promise<EntityMergeCandidate[]>;
  entityMerge: (payload: { sourceId: string; targetId: string }) => Promise<MergeEntityResult>;

  // Digital Twin profile (V3.3 Tasks 3-4) — singleton profile read, section-level
  // patch (incl. the `brief` section), and the Quick-form "Interview me" draft.
  twinGetProfile: () => Promise<TwinProfile | null>;
  twinUpdateProfileSection: <K extends TwinProfileKey>(
    section: K,
    value: TwinProfileSections[K],
  ) => Promise<TwinProfile>;
  // Wizard save: all eight sections in ONE transaction (whole profile or nothing).
  twinSaveProfile: (profile: TwinProfileSections) => Promise<TwinProfile>;
  twinDraftSection: <K extends TwinProfileSectionKey>(section: K, answer: string) => Promise<TwinInterviewDraft<K>>;

  // Digital Twin deep creation (V3.3.5) — multi-turn interview, history mining,
  // web research, and the creation-model gate descriptor.
  twinInterviewNext: (payload: TwinInterviewNextPayload) => Promise<TwinInterviewNextResult>;
  twinInterviewSynthesize: (payload: TwinInterviewSynthesizePayload) => Promise<TwinInterviewSynthesizeResult>;
  twinResearchHistoryInfo: () => Promise<TwinResearchHistoryInfo>;
  twinResearchHistory: () => Promise<TwinResearchResult>;
  // Cancel the in-flight history-mining run; resolves true when one was running.
  twinResearchCancel: () => Promise<boolean>;
  twinResearchWeb: (payload: TwinWebResearchPayload) => Promise<TwinWebResearchResult>;
  twinResearchRole: (payload: TwinRoleResearchPayload) => Promise<TwinRoleResearchResult>;
  twinGetCreationModel: () => Promise<TwinCreationModel>;

  // Digital Twin living memory (V3.4) — list/forget/restore learned facts.
  twinMemoryList: (filter?: TwinMemoryListFilter) => Promise<TwinFact[]>;
  twinMemoryForget: (factId: string) => Promise<TwinFact | null>;
  twinMemoryRestore: (factId: string) => Promise<TwinFact | null>;
  /** Forgotten (not purged) facts, newest first (TWIN-LOOP.2 Task 3). */
  twinMemoryListForgotten: () => Promise<TwinFact[]>;
  /** Delete ONE forgotten fact permanently: its text is erased, only a fingerprint
   *  stays so it is never re-learned. False when nothing matched (active, missing or
   *  already purged). */
  twinMemoryPurge: (factId: string) => Promise<boolean>;
  /** Delete every forgotten fact permanently; resolves to how many were purged. */
  twinMemoryPurgeAllForgotten: () => Promise<number>;
  // User-triggered label backfill (TWIN-READ.1 Task 1) — labels existing facts
  // with no stored label yet, one bounded chunk per call.
  twinMemoryBackfillLabels: () => Promise<BackfillFactLabelsResult>;
  // Which model fact learning will run on (TWIN-LOOP.2) — local or explicit only.
  twinGetLearningModel: () => Promise<TwinLearningModelInfo>;

  // Twin memory GRAPH (TWIN-GRAPH.2 Task 1) — the twin's own tiered graph
  // (core -> category hub -> fact). Distinct from buildBrainGraph above,
  // which is the entity-centric sibling shape. No scope — always the full ledger.
  twinBuildMemoryGraph: () => Promise<TwinMemoryGraph>;

  // Calendar Integration (Phase G) — BYO OAuth, metadata-only event cache.
  getCalendarStatus: () => Promise<CalendarAccountStatus[]>;
  setCalendarClientConfig: (config: CalendarClientConfig) => Promise<void>;
  connectCalendar: (provider: CalendarProvider) => Promise<CalendarAccountStatus | null>;
  disconnectCalendar: (provider: CalendarProvider) => Promise<void>;
  getUpcomingCalendarEvents: (withinHours: number) => Promise<CalendarEvent[]>;
  pollCalendarNow: () => Promise<void>;
  /** Calendars available for the picker + the stored selection (empty ⇒ provider default). */
  listProviderCalendars: (provider: CalendarProvider) => Promise<CalendarListResult>;
  /** Persist the synced-calendar selection (at least one id) and refresh the cache. */
  setSelectedCalendars: (provider: CalendarProvider, calendarIds: string[]) => Promise<void>;
  suggestCalendarProject: (input: { seriesId?: string; eventId?: string }) => Promise<CalendarProjectSuggestion | null>;
  /** Deterministic cross-meeting context for one event — instant, never runs a model. */
  getCalendarEventContext: (eventId: string) => Promise<CalendarEventContext>;
  /** Opt-in AI prep note for one event (explicit click only); rejects when no model. */
  generateCalendarPrepNote: (eventId: string) => Promise<{ note: string }>;
  onCalendarEventsUpdated: (callback: () => void) => () => void;

  // Local models (bundled llama.cpp runtime). Nothing here runs at startup — the
  // first call is the user opening Settings → Local AI.
  /** Catalog + hardware tier + per-model status + in-flight downloads. `force` re-fetches the remote catalog. */
  getLocalModelsView: (force?: boolean) => Promise<LocalModelsView>;
  /** Queue (or resume) a resumable download; returns the initial progress snapshot. */
  downloadLocalModel: (input: { modelId: string; quant?: string }) => Promise<LocalModelDownloadProgress>;
  /** Stop transferring but keep the partial file so the next call resumes it. */
  pauseLocalModelDownload: (key: string) => Promise<boolean>;
  /** Abandon a download and discard its partial data. */
  cancelLocalModelDownload: (key: string) => Promise<boolean>;
  listLocalModelDownloads: () => Promise<LocalModelDownloadProgress[]>;
  clearFinishedLocalModelDownloads: () => Promise<void>;
  /** Delete one downloaded .gguf; resolves with the reclaimed bytes. */
  deleteLocalModel: (fileName: string) => Promise<{ freedBytes: number }>;
  registerCustomLocalModel: (input: RegisterCustomModelInput) => Promise<CatalogModel>;
  unregisterCustomLocalModel: (modelId: string) => Promise<boolean>;
  /** Native .gguf picker for "add my own model"; resolves null when cancelled. */
  pickLocalModelFile: () => Promise<string | null>;
  openLocalModelsFolder: () => Promise<void>;
  onLocalModelProgress: (callback: (progress: LocalModelDownloadProgress) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
