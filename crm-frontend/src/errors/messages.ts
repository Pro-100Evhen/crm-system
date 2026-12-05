import i18n from '@/i18n';

type ErrorSection = Record<string, string>;

function resolveSection(section: string): ErrorSection {
  return new Proxy({} as ErrorSection, {
    get(_target, key: string) {
      if (key === 'toJSON') return undefined;
      return i18n.t(`errors.${section}.${key}`);
    },
  });
}

export const ERROR_MESSAGES = new Proxy({} as Record<string, ErrorSection>, {
  get(_target, section: string) {
    if (section === 'toJSON') return undefined;
    return resolveSection(section);
  },
}) as {
  auth: {
    loginFailed: string;
    registerFailed: string;
    logoutFailed: string;
    sessionLoadFailed: string;
  };
  admin: {
    logoutFailed: string;
    userRoleChangeFailed: string;
    userCreateFailed: string;
  };
  chat: {
    loadChatsFailed: string;
    loadMessagesFailed: string;
    sendFailed: string;
    editFailed: string;
    deleteFailed: string;
    reactionFailed: string;
    forwardFailed: string;
    clearHistoryFailed: string;
    leaveFailed: string;
    destroyFailed: string;
    rejoinFailed: string;
    createFailed: string;
    kickFailed: string;
    friendsLoadFailed: string;
  };
  schedule: {
    loadFailed: string;
    saveFailed: string;
    deleteFailed: string;
    journalSaveFailed: string;
  };
  teacher: {
    loadFailed: string;
    gradeSaveFailed: string;
  };
  home: {
    logoutFailed: string;
  };
};
