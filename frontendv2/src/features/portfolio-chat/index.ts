export {
  CAREER_OVERVIEW_PROMPT,
  DEFAULT_PERSONA,
  getLensById,
  LENS_CONFIG,
  type ExplorationLens,
  type PersonaId,
  type SuggestedPrompt,
} from "./lens-config";
export {
  createInitialLensState,
  parsePersonaId,
  resetCanvasToLensCards,
  selectLensFromSidebar,
  selectLensInline,
  type CanvasStep,
  type LensState,
} from "./lens-state";
export {
  LensSelectionCanvas,
  type LensSelectionCanvasProps,
} from "./components/lens-selection-canvas";
export {
  LensSidebarSwitcher,
  type LensSidebarSwitcherProps,
} from "./components/lens-sidebar-switcher";
export {
  CHAT_STORE_STORAGE_KEY,
  CHAT_STORE_VERSION,
  ChatRoleSchema,
  ChatStoreEnvelopeSchema,
  MAX_HISTORY_MESSAGES,
  MAX_HISTORY_TURN_CHARS,
  MAX_STORED_THREADS,
  MAX_THREAD_TITLE_CHARS,
  PersistedChatMessageSchema,
  PersistedChatThreadSchema,
  PersonaIdSchema,
  applyThreadUpsert,
  buildOutgoingHistory,
  createEmptyChatStore,
  deriveThreadTitle,
  readChatStore,
  toPersistedMessage,
  toPersistedThread,
  upsertStoredThread,
  writeChatStore,
  type ApplyThreadUpsertResult,
  type ChatRole,
  type ChatStoreEnvelope,
  type OutgoingHistoryTurn,
  type PersistedChatMessage,
  type PersistedChatThread,
  type RuntimeChatMessage,
  type StorageAdapter,
  type StorageReader,
  type StorageWriter,
  type UpsertThreadInput,
} from "./chat-store";

export {
  useChatStore,
  type SaveCompletedTurnParams,
  type UseChatStoreResult,
} from "./hooks/use-chat-store";

export { RecentChatsList, type RecentChatsListProps } from "./components/recent-chats-list";

export {
  PORTFOLIO_PROFILE,
  PORTFOLIO_PROJECTS,
  PROJECT_CATEGORIES,
  filterProjects,
  type PortfolioProfile,
  type PortfolioProject,
  type ProjectCategory,
  type ProjectFilter,
} from "./portfolio-data";
export { LimitNotice, type LimitNoticeProps } from "./components/limit-notice";
export { ProjectsView, type ProjectsViewProps } from "./components/projects-view";
export { ProfileResumeView, type ProfileResumeViewProps } from "./components/profile-resume-view";
export {
  SidebarViewNav,
  type SidebarViewNavProps,
  type WorkspaceView,
} from "./components/sidebar-view-nav";

export {
  PortfolioChatWorkspace,
  type PortfolioChatWorkspaceProps,
} from "./components/portfolio-chat-workspace";
